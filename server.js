import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, applicationDefault, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
const DATABASE_ID = firebaseConfig.firestoreDatabaseId || 'taichi-flow-db';
const OWNER_ADMIN_EMAILS = new Set(['gani890@gmail.com']);

let adminApp;
let adminDb = null;
let adminAuth = null;

try {
  adminApp =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: applicationDefault(),
          projectId: firebaseConfig.projectId,
        });
  adminDb = getFirestore(adminApp, DATABASE_ID);
  adminAuth = getAuth(adminApp);
} catch (err) {
  console.warn('Firebase Admin SDK initialization deferred:', err instanceof Error ? err.message : String(err));
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Security & CORS headers (enables GitHub Pages frontend at https://gansyog.github.io)
const ALLOWED_CORS_ORIGINS = new Set([
  'https://gansyog.github.io',
  'http://localhost:5173',
  'http://localhost:8080',
]);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  const origin = req.headers.origin;
  if (origin && ALLOWED_CORS_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

async function verifyBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token || !adminAuth) return null;
  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    return null;
  }
}

async function isAuthorizedAdmin(decoded) {
  if (!decoded) return false;
  if (decoded.email && OWNER_ADMIN_EMAILS.has(decoded.email.toLowerCase())) return true;
  if (adminDb && decoded.uid) {
    try {
      const snap = await adminDb.collection('user_profiles').doc(decoded.uid).get();
      if (snap.exists && snap.data()?.role === 'admin') return true;
    } catch {
      return false;
    }
  }
  return false;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'taichi-flow',
    firestoreReady: Boolean(adminDb),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/movements', async (_req, res) => {
  if (!adminDb) {
    return res.status(503).json({ error: 'Database unavailable' });
  }
  try {
    const snap = await adminDb.collection('movements').get();
    const movements = snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => (a.sequenceNumber || 0) - (b.sequenceNumber || 0));
    return res.json({ movements });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load movements' });
  }
});

app.post('/api/admin/movements', async (req, res) => {
  const decoded = await verifyBearerToken(req);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!(await isAuthorizedAdmin(decoded))) {
    return res.status(403).json({ error: 'Admin privileges required to manage curriculum content' });
  }
  if (!adminDb) {
    return res.status(503).json({ error: 'Database unavailable' });
  }

  const m = req.body?.movement;
  if (!m || typeof m.id !== 'string' || !/^[a-z0-9-]+$/.test(m.id) || typeof m.name !== 'string' || m.name.trim().length < 2) {
    return res.status(400).json({ error: 'Invalid movement payload' });
  }

  const sanitized = {
    id: m.id.trim(),
    sequenceNumber: Math.max(1, Math.min(99, Number(m.sequenceNumber) || 1)),
    name: String(m.name).trim().slice(0, 140),
    chineseName: String(m.chineseName || '').trim().slice(0, 60),
    pinyin: String(m.pinyin || '').trim().slice(0, 100),
    track: ['beginner', 'yang24', 'advanced', 'exploration'].includes(m.track) ? m.track : 'yang24',
    style: ['Yang', 'Foundations', 'Chen', 'Wu', 'Sun'].includes(m.style) ? m.style : 'Yang',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'].includes(m.difficulty) ? m.difficulty : 'Intermediate',
    durationSeconds: Math.max(20, Math.min(600, Number(m.durationSeconds) || 60)),
    recommendedReps: Math.max(1, Math.min(24, Number(m.recommendedReps) || 3)),
    summary: String(m.summary || '').trim().slice(0, 500),
    steps: Array.isArray(m.steps) ? m.steps.slice(0, 6) : [],
    breathingCues: Array.isArray(m.breathingCues) ? m.breathingCues.slice(0, 6) : [],
    commonMistakes: Array.isArray(m.commonMistakes) ? m.commonMistakes.slice(0, 6) : [],
    benefits: Array.isArray(m.benefits) ? m.benefits.slice(0, 8) : [],
    weightShift: String(m.weightShift || '').trim().slice(0, 200),
    directionFocus: String(m.directionFocus || '').trim().slice(0, 200),
    poseKey: String(m.poseKey || 'commencing').trim().slice(0, 64),
    published: m.published !== false,
    updatedAt: new Date().toISOString(),
  };

  try {
    await adminDb.collection('movements').doc(sanitized.id).set(sanitized, { merge: true });
    return res.json({ ok: true, movement: sanitized });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save movement' });
  }
});

app.post('/api/admin/seed-movements', async (req, res) => {
  const decoded = await verifyBearerToken(req);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!(await isAuthorizedAdmin(decoded))) {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  if (!adminDb) {
    return res.status(503).json({ error: 'Database unavailable' });
  }
  const list = req.body?.movements;
  if (!Array.isArray(list) || list.length === 0 || list.length > 60) {
    return res.status(400).json({ error: 'Expected movement array (1-60 items)' });
  }
  try {
    const batch = adminDb.batch();
    const now = new Date().toISOString();
    for (const m of list) {
      if (!m?.id || !/^[a-z0-9-]+$/.test(m.id)) continue;
      batch.set(adminDb.collection('movements').doc(m.id), { ...m, updatedAt: now }, { merge: true });
    }
    await batch.commit();
    return res.json({ ok: true, count: list.length });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Seed failed' });
  }
});

const LEVELS_SERVER = [
  { level: 1, title: 'Seeker of Stillness', minXp: 0 },
  { level: 2, title: 'Rooted Beginner', minXp: 150 },
  { level: 3, title: 'Flowing Practitioner', minXp: 450 },
  { level: 4, title: 'Jade Disciple', minXp: 1000 },
  { level: 5, title: 'Harmony Keeper', minXp: 2000 },
  { level: 6, title: 'Tai Chi Master', minXp: 4000 },
];

function serverLevelTitle(totalXp) {
  let title = LEVELS_SERVER[0].title;
  for (const lvl of LEVELS_SERVER) {
    if (totalXp >= lvl.minXp) title = lvl.title;
  }
  return title;
}

function serverComputeStreaks(sessions, todayKey) {
  const validDates = Array.from(
    new Set(
      sessions
        .filter((s) => Number(s.durationSeconds) >= 30 && /^\d{4}-\d{2}-\d{2}$/.test(String(s.dateKey || '')))
        .map((s) => s.dateKey)
    )
  ).sort();
  if (validDates.length === 0) return { currentStreak: 0, longestStreak: 0 };

  const toDayNum = (key) => {
    const [y, m, d] = key.split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  };

  let longest = 1;
  let running = 1;
  for (let i = 1; i < validDates.length; i++) {
    if (toDayNum(validDates[i]) - toDayNum(validDates[i - 1]) === 1) {
      running++;
      if (running > longest) longest = running;
    } else {
      running = 1;
    }
  }

  const todayNum = toDayNum(todayKey);
  const lastNum = toDayNum(validDates[validDates.length - 1]);
  let current = 0;
  if (todayNum - lastNum <= 1) {
    current = 1;
    for (let i = validDates.length - 2; i >= 0; i--) {
      if (toDayNum(validDates[i + 1]) - toDayNum(validDates[i]) === 1) current++;
      else break;
    }
  }
  return { currentStreak: current, longestStreak: Math.max(longest, current) };
}

function serverUnlockedRewards(totalXp) {
  const rewards = ['theme-jade-courtyard'];
  if (totalXp >= 150) rewards.push('theme-golden-dusk');
  if (totalXp >= 300) rewards.push('routine-cloud-hands');
  if (totalXp >= 450) rewards.push('theme-midnight-bamboo');
  return rewards;
}

async function ensureServerProfile(decoded) {
  const ref = adminDb.collection('user_profiles').doc(decoded.uid);
  const snap = await ref.get();
  if (snap.exists) return snap.data();
  const initial = {
    uid: decoded.uid,
    displayName: String(decoded.name || 'Tai Chi Practitioner').slice(0, 80),
    email: decoded.email_verified ? String(decoded.email || '').slice(0, 160) : '',
    photoURL: String(decoded.picture || '').slice(0, 500),
    role: 'member',
    selectedGoal: 'learn_yang24',
    language: 'en',
    themeMode: 'ivory',
    studioTheme: 'jade_courtyard',
    onboardingCompleted: false,
    favoriteMovementIds: [],
    activeChallengeIds: ['challenge-7d'],
    unlockedRewards: ['theme-jade-courtyard'],
    leaderboardOptIn: false,
    totalXp: 0,
    totalPracticeSeconds: 0,
    completedSessions: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastPracticeDate: '',
    updatedAt: new Date().toISOString(),
  };
  await ref.set(initial);
  return initial;
}

/**
 * Authoritative verified practice session recorder.
 * Computes XP, streaks, unlocked rewards, per-movement mastery, and optional leaderboard standing server-side.
 */
app.post('/api/sessions', async (req, res) => {
  const decoded = await verifyBearerToken(req);
  if (!decoded) return res.status(401).json({ error: 'Authentication required' });
  if (!adminDb) return res.status(503).json({ error: 'Database unavailable' });

  const mode = req.body?.mode === 'guided' ? 'guided' : 'studio';
  const validGoals = new Set([
    'improve_balance',
    'improve_flexibility',
    'build_coordination',
    'relax_stress',
    'daily_discipline',
    'learn_yang24',
  ]);
  const goal = validGoals.has(req.body?.goal) ? req.body.goal : 'learn_yang24';
  const durationSeconds = Math.floor(Number(req.body?.durationSeconds) || 0);
  if (durationSeconds < 30 || durationSeconds > 7200) {
    return res.status(400).json({ error: 'Session duration must be between 30 and 7200 active seconds.' });
  }
  const targetMinutes = Math.max(1, Math.min(120, Math.round(Number(req.body?.targetMinutes) || Math.ceil(durationSeconds / 60))));
  const rawMoveIds = Array.isArray(req.body?.movementIds) ? req.body.movementIds : ['yang-01'];
  const movementIds = Array.from(
    new Set(rawMoveIds.filter((id) => typeof id === 'string' && /^[a-z0-9-]+$/.test(id)))
  ).slice(0, 24);
  if (movementIds.length === 0) movementIds.push('yang-01');

  const dateKey =
    typeof req.body?.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.dateKey)
      ? req.body.dateKey
      : new Date().toISOString().slice(0, 10);
  const syncedFromOffline = Boolean(req.body?.syncedFromOffline);
  const completedAt = new Date().toISOString();

  const minutes = Math.floor(durationSeconds / 60);
  const baseXp = Math.max(10, minutes * 8);
  const movementBonus = Math.min(movementIds.length, 24) * 4;
  const modeBonus = mode === 'guided' && durationSeconds >= 300 ? 25 : 0;
  const xpEarned = Math.min(1200, baseXp + movementBonus + modeBonus);

  try {
    const profile = await ensureServerProfile(decoded);

    const sessionPayload = {
      ownerId: decoded.uid,
      mode,
      goal,
      targetMinutes,
      durationSeconds,
      movementIds,
      xpEarned,
      dateKey,
      syncedFromOffline,
      completedAt,
    };

    const sessionRef = await adminDb.collection('practice_sessions').add(sessionPayload);

    // Update per-movement mastery deterministically
    const perMoveSec = Math.max(15, Math.round(durationSeconds / movementIds.length));
    for (const mId of movementIds) {
      const mRef = adminDb.collection('movement_mastery').doc(`${decoded.uid}_${mId}`);
      const mSnap = await mRef.get();
      const prev = mSnap.exists ? mSnap.data() : { practiceCount: 0, totalSeconds: 0 };
      const nextCount = Number(prev.practiceCount || 0) + 1;
      const nextSecs = Number(prev.totalSeconds || 0) + perMoveSec;
      const masteryPercent = Math.min(100, Math.min(60, nextCount * 12) + Math.min(40, Math.floor(nextSecs / 20)));
      await mRef.set(
        {
          ownerId: decoded.uid,
          movementId: mId,
          practiceCount: nextCount,
          totalSeconds: nextSecs,
          masteryPercent,
          lastPracticedAt: completedAt,
        },
        { merge: true }
      );
    }

    // Recompute aggregate stats authoritatively from all persisted verified sessions
    const allSnap = await adminDb.collection('practice_sessions').where('ownerId', '==', decoded.uid).get();
    const allSessions = allSnap.docs.map((d) => d.data());
    const totalXp = allSessions.reduce((sum, s) => sum + Number(s.xpEarned || 0), 0);
    const totalPracticeSeconds = allSessions.reduce((sum, s) => sum + Number(s.durationSeconds || 0), 0);
    const completedSessions = allSessions.length;
    const { currentStreak, longestStreak } = serverComputeStreaks(allSessions, dateKey);
    const unlockedRewards = serverUnlockedRewards(totalXp);

    await adminDb.collection('user_profiles').doc(decoded.uid).set(
      {
        totalXp,
        totalPracticeSeconds,
        completedSessions,
        currentStreak,
        longestStreak,
        lastPracticeDate: dateKey,
        unlockedRewards,
        updatedAt: completedAt,
      },
      { merge: true }
    );

    if (profile.leaderboardOptIn) {
      await adminDb.collection('leaderboard').doc(decoded.uid).set(
        {
          ownerId: decoded.uid,
          displayName: String(profile.displayName || decoded.name || 'Practitioner').slice(0, 80),
          levelTitle: serverLevelTitle(totalXp),
          totalXp,
          currentStreak,
          completedSessions,
          optedIn: true,
          updatedAt: completedAt,
        },
        { merge: true }
      );
    }

    return res.json({ ok: true, sessionId: sessionRef.id, xpEarned, totalXp, currentStreak });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to log practice session' });
  }
});

/**
 * Authoritative leaderboard opt-in toggle. Copies only server-verified stats from user_profiles.
 */
app.post('/api/leaderboard/opt-in', async (req, res) => {
  const decoded = await verifyBearerToken(req);
  if (!decoded) return res.status(401).json({ error: 'Authentication required' });
  if (!adminDb) return res.status(503).json({ error: 'Database unavailable' });

  const optedIn = Boolean(req.body?.optedIn);
  const now = new Date().toISOString();

  try {
    const profile = await ensureServerProfile(decoded);
    const totalXp = Number(profile.totalXp || 0);
    const currentStreak = Number(profile.currentStreak || 0);
    const completedSessions = Number(profile.completedSessions || 0);

    await adminDb.collection('user_profiles').doc(decoded.uid).set(
      { leaderboardOptIn: optedIn, updatedAt: now },
      { merge: true }
    );

    await adminDb.collection('leaderboard').doc(decoded.uid).set(
      {
        ownerId: decoded.uid,
        displayName: String(profile.displayName || decoded.name || 'Tai Chi Practitioner').slice(0, 80),
        levelTitle: serverLevelTitle(totalXp),
        totalXp,
        currentStreak,
        completedSessions,
        optedIn,
        updatedAt: now,
      },
      { merge: true }
    );

    return res.json({ ok: true, optedIn });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update leaderboard setting' });
  }
});

/**
 * Intelligent Multilingual Tai Chi Coach API (English, Hindi, Hinglish).
 * Provides accurate biomechanical guidance, Yang 24 movement explanations,
 * and personalized routine recommendations grounded in the user's real progress.
 */
app.post('/api/coach', (req, res) => {
  const question = String(req.body?.question || '').trim().slice(0, 600);
  const language = ['en', 'hi', 'hinglish'].includes(req.body?.language) ? req.body.language : 'en';
  const context = req.body?.context || {};
  const levelTitle = String(context.levelTitle || 'Seeker of Stillness');
  const completedSessions = Number(context.completedSessions || 0);
  const yangExplored = Number(context.yangExplored || 0);
  const currentMovement = String(context.currentMovement || 'Commencing Form');

  if (!question) {
    return res.status(400).json({ error: 'Please ask a Tai Chi training question.' });
  }

  const q = question.toLowerCase();
  let reply = '';
  let recommendedMovementIds = ['yang-01', 'yang-02', 'found-02'];
  let voiceScript = '';

  const isKnee = /knee|ghutn|pain|joint|dard/.test(q);
  const isBreath = /breath|saans|inhale|exhale|dantian|stress|relax|calm/.test(q);
  const isBalance = /balance|fall|kick|rooster|crane|single|santulan/.test(q);
  const isRoutine = /routine|plan|recommend|beginner|start|daily|shuru|kaise/.test(q);
  const isCloud = /cloud|yun|sparrow|whip|horse|lute|yang 24|24/.test(q);

  if (language === 'hi') {
    if (isKnee) {
      reply =
        'घुटनों की सुरक्षा ताइची में सबसे महत्वपूर्ण है:\n' +
        '1. आगे का घुटना हमेशा पंजे की दिशा में रखें — उसे अंदर की ओर न झुकने दें।\n' +
        '2. मुड़ते समय पैर से वजन हटाकर एड़ी या पंजे पर घूमने दें, घुटने पर मोड़ न डालें।\n' +
        '3. ऊँची और आरामदायक मुद्रा में अभ्यास करें — गहराई से अधिक सही संरेखण (alignment) महत्वपूर्ण है।\n\n' +
        'सुझाव: पहले "Wuji Posture" और "Bow Stance Weight Shifting" का धीमी गति (0.5x) पर अभ्यास करें।';
      recommendedMovementIds = ['found-01', 'found-02', 'yang-01'];
      voiceScript = 'घुटनों को सुरक्षित रखने के लिए आगे का घुटना हमेशा पंजे की सीध में रखें और आरामदायक ऊँची मुद्रा में धीमे अभ्यास करें।';
    } else if (isBreath) {
      reply =
        'ताइची में सांस प्राकृतिक, शांत और नाभि के नीचे (डैनटियन) से जुड़ी होती है:\n' +
        '• ऊर्जा समेटते या पीछे हटते समय नाक से धीमी सांस अंदर लें (Inhale)।\n' +
        '• हाथ आगे फैलाते या धक्का देते समय आराम से सांस बाहर छोड़ें (Exhale)।\n' +
        '• कभी भी सांस रोककर तनाव न बनाएं।\n\n' +
        'आज का अभ्यास: 10-मिनट के "Relax & Reduce Stress" सत्र के साथ "Wave Hands Like Clouds" आज़माएँ।';
      recommendedMovementIds = ['found-03', 'yang-01', 'yang-10', 'yang-24'];
      voiceScript = 'ताइची में सांस को बिल्कुल शांत रखें। ऊर्जा समेटते समय सांस अंदर लें और आगे बढ़ते समय धीरे से छोड़ें।';
    } else if (isBalance) {
      reply =
        'संतुलन बढ़ाने का मूल सिद्धांत है "खाली और भरे पैर को अलग करना" (Empty vs Full):\n' +
        '1. कदम उठाने से पहले 100% वजन सहारे वाले पैर में पूरी तरह टिका लें।\n' +
        '2. खड़े पैर के घुटने को हल्का नरम रखें (लॉक न करें)।\n' +
        '3. दृष्टि सामने एक शांत बिंदु पर टिकाएँ।\n\n' +
        'अनुशंसित अभ्यास: Rooting Balance, White Crane Spreads Its Wings (#3) और Golden Rooster (#16)।';
      recommendedMovementIds = ['found-04', 'yang-03', 'yang-16'];
      voiceScript = 'बेहतर संतुलन के लिए कदम उठाने से पहले पूरा वजन खड़े पैर में जमाएँ और घुटने को हल्का मुलायम रखें।';
    } else {
      reply =
        `आप अभी "${levelTitle}" स्तर पर हैं (${completedSessions} पूर्ण सत्र, Yang 24 के ${yangExplored}/24 अभ्यास)।\n\n` +
        `वर्तमान फोकस (${currentMovement}) के लिए सुझाव:\n` +
        '1. 3D स्टूडियो में 0.5x स्लो-मोशन और मिरर मोड चालू करें।\n' +
        '2. पहले केवल पैरों के वजन परिवर्तन पर ध्यान दें, फिर हाथों की गति जोड़ें।\n' +
        '3. हर दिन 15 मिनट का नियमित अभ्यास आपकी स्थिरता को तेजी से बढ़ाएगा।';
      recommendedMovementIds = yangExplored < 4 ? ['found-01', 'yang-01', 'yang-02', 'yang-03'] : ['yang-07', 'yang-10', 'yang-23'];
      voiceScript = 'धीमी गति और शांत सांस के साथ रोज़ाना 15 मिनट अभ्यास करें। हर गति की शुरुआत कमर से करें।';
    }
  } else if (language === 'hinglish') {
    if (isKnee) {
      reply =
        'Knee safety Tai Chi ka sabse zaroori rule hai:\n' +
        '1. Front knee ko hamesha apne toes ki direction mein rakhein — andar collapse mat hone dein.\n' +
        '2. Pivot karte waqt pehle us pair se weight hatayein, phir heel ya ball of foot par ghoomein.\n' +
        '3. High stance mein practice karein — deep crouch zaroori nahi hai, clean alignment zyada important hai.\n\n' +
        'Suggested drills: Wuji Posture aur Bow Stance Weight Shifting ko 0.5x slow motion mein try karein.';
      recommendedMovementIds = ['found-01', 'found-02', 'yang-01'];
      voiceScript = 'Knee safety ke liye front knee ko toes ke upar align rakhein, aur comfortable high stance mein smoothly practice karein.';
    } else if (isBreath) {
      reply =
        'Tai Chi breathing bilkul natural aur relaxed hoti hai:\n' +
        '• Jab aap gather karte hain ya weight peeche shift karte hain -> smoothly Inhale karein.\n' +
        '• Jab aap expand karte hain ya palm push karte hain -> dheere se Exhale karein.\n' +
        '• Shoulders bilkul drop rakhein aur Dantian (lower belly) se breathe karein.\n\n' +
        'Best combo: Dantian Breathing + Commencing Form + Wave Hands Like Clouds.';
      recommendedMovementIds = ['found-03', 'yang-01', 'yang-10', 'yang-24'];
      voiceScript = 'Tai Chi breathing slow aur natural rakhein. Gather karte waqt inhale karein aur expand karte waqt smoothly exhale karein.';
    } else if (isBalance) {
      reply =
        'Solid balance ka secret hai "Full vs Empty" separation:\n' +
        '1. Step lene se pehle 100% weight apni standing leg mein pour karein.\n' +
        '2. Standing knee mein tiny micro-bend rakhein — kabhi lock mat karein.\n' +
        '3. 3D Studio mein Weight Transfer ground rings on karke apna shift match karein.\n\n' +
        'Try karein: Rooting Balance, White Crane (#3), aur Snake Creeps Down / Golden Rooster (#16).';
      recommendedMovementIds = ['found-04', 'yang-03', 'yang-16'];
      voiceScript = 'Balance ke liye step lene se pehle poora weight standing leg mein settle karein aur breath bilkul calm rakhein.';
    } else if (isRoutine) {
      reply =
        `Aapke current level ("${levelTitle}", ${completedSessions} sessions) ke hisaab se best daily plan:\n` +
        '• 3 min: Wuji Stance & Dantian Breathing\n' +
        '• 5 min: Bow Stance Weight Shifting warm-up\n' +
        '• 7 min: Yang 24 ke 2 naye movements 0.5x Mirror Mode mein seekhein\n' +
        '• 10 min: Continuous Guided Flow + Closing Form\n\n' +
        'Guided Practice tab mein "15 min" ya "30 min" select karke aaj ka session start karein!';
      recommendedMovementIds = ['found-01', 'found-02', 'yang-01', 'yang-02'];
      voiceScript = 'Roz 15 minute guided practice karein: pehle breathing, phir weight shifting, aur phir Yang 24 form ke 2 movements.';
    } else {
      reply =
        `Great question! Abhi aap "${levelTitle}" level par hain (${yangExplored}/24 Yang movements explored).\n\n` +
        `"${currentMovement}" ko master karne ke 3 golden tips:\n` +
        '1. Har movement waist (kamar) se start karein — haath sirf waist ko follow karte hain.\n' +
        '2. 3D Studio mein Mirror Mode aur 0.5x speed use karke ek-ek step loop karein.\n' +
        '3. Head height steady rakhein — upar-neeche bobbing avoid karein.';
      recommendedMovementIds = isCloud ? ['yang-07', 'yang-09', 'yang-10'] : ['yang-01', 'yang-02', 'yang-04'];
      voiceScript = 'Har movement apni waist se lead karein, 0.5x speed aur mirror mode use karein, aur head height bilkul steady rakhein.';
    }
  } else {
    if (isKnee) {
      reply =
        'Protecting your knees is foundational to lifelong Tai Chi:\n' +
        '1. Track the front knee directly over the middle of the foot—never let it cave inward or travel far past the toes.\n' +
        '2. Always unweight a foot slightly before pivoting on the heel or ball so rotational torque stays in the hip, not the knee.\n' +
        '3. Practice in a higher, relaxed stance—smooth alignment beats a deep crouch every time.\n\n' +
        'Recommended drills: Wuji Posture and Bow Stance Weight Shifting at 0.5x speed.';
      recommendedMovementIds = ['found-01', 'found-02', 'yang-01'];
      voiceScript = 'Protect your knees by aligning the front knee over your toes, unweighting before you pivot, and practicing in a comfortable upright stance.';
    } else if (isBreath) {
      reply =
        'Tai Chi breathing should feel quiet, deep, and unforced:\n' +
        '• Inhale smoothly into your lower Dantian as you gather, withdraw, or rise.\n' +
        '• Exhale softly as you shift forward, expand, or root downward.\n' +
        '• Keep your jaw, throat, and shoulders melted down so breath moves freely.\n\n' +
        'Try the Dantian Breathing foundation paired with Commencing Form and Wave Hands Like Clouds.';
      recommendedMovementIds = ['found-03', 'yang-01', 'yang-10', 'yang-24'];
      voiceScript = 'Keep your breath quiet and effortless. Inhale as you gather inward, and exhale smoothly as you expand outward.';
    } else if (isBalance) {
      reply =
        'True Tai Chi balance comes from separating Full (weighted) and Empty (unweighted) legs:\n' +
        '1. Pour 100% of your weight into the standing leg before lifting the other heel.\n' +
        '2. Keep a soft micro-bend in the standing knee so the ankle can stabilize naturally.\n' +
        '3. Watch the 3D Weight Transfer rings in Practice Studio to mirror exact left-to-right distribution.\n\n' +
        'Recommended focus: Rooting Balance, White Crane (#3), and Snake Creeps Down / Golden Rooster (#16).';
      recommendedMovementIds = ['found-04', 'yang-03', 'yang-16'];
      voiceScript = 'Root completely into your standing leg before lifting the opposite foot, keep a soft bend in the knee, and breathe calmly.';
    } else if (isRoutine) {
      reply =
        `Based on your current level (${levelTitle}, ${completedSessions} verified sessions, ${yangExplored}/24 Yang movements explored), here is your optimal daily structure:\n` +
        '• 3 min: Wuji Posture & Dantian Breathing\n' +
        '• 5 min: Bow Stance Weight Shifting & Rooting\n' +
        '• 7 min: Learn 2 sequential Yang 24 movements at 0.5x speed with Mirror Mode\n' +
        '• 10 min: Continuous Guided Flow + Closing Form\n\n' +
        'Open Guided Practice to run this automatically with synchronized voice coaching.';
      recommendedMovementIds = yangExplored < 6 ? ['found-01', 'yang-01', 'yang-02', 'yang-03'] : ['yang-07', 'yang-09', 'yang-10', 'yang-24'];
      voiceScript = 'Start with three minutes of calm breathing, warm up your stances, learn two Yang twenty-four movements slowly, and close with continuous flow.';
    } else {
      reply =
        `Here is your coaching cue for ${currentMovement} (${levelTitle}, ${yangExplored}/24 Yang movements explored):\n` +
        '1. Lead every motion from the waist (Dantian) so your arms move like silk ribbons attached to a turning core.\n' +
        '2. Keep your crown gently lifted and head height level during weight transfers.\n' +
        '3. Practice individual phases in the 3D Studio using Step-by-Step loop at 0.5x speed before flowing at 1x.';
      recommendedMovementIds = isCloud ? ['yang-07', 'yang-09', 'yang-10'] : ['yang-01', 'yang-02', 'yang-04', 'yang-07'];
      voiceScript = 'Lead every movement from your waist, keep your shoulders heavy and relaxed, and practice each phase smoothly at half speed before flowing.';
    }
  }

  return res.json({
    reply,
    voiceScript,
    language,
    recommendedMovementIds,
  });
});

// Serve built Vite SPA
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(`TAICHI FLOW listening at http://localhost:${PORT}`);
});
