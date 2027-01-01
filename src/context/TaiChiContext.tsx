import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  getStandaloneBrowserUrl,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutPractitioner,
} from '../firebase';
import { CANONICAL_MOVEMENTS } from '../data/movements';
import { apiUrl } from '../utils/api';
import { calculateSessionXp, formatDateKey } from '../utils/gamification';
import { getInitialScreenFromDocument, getMovementIdFromUrl, getPageUrl } from '../utils/navigation';
import {
  deletePendingOfflineSession,
  getOfflineMovements,
  getPendingOfflineSessions,
  queueOfflineSession,
  removeOfflineMovement,
  saveMovementsOffline,
  type PendingOfflineSession,
} from '../utils/offlineStore';
import { audioEngine } from '../audio/TaiChiAudioEngine';
import type {
  AppScreen,
  AudioSettings,
  CoachLanguage,
  LeaderboardEntry,
  MovementMastery,
  PracticeGoalId,
  PracticeSession,
  StudioThemeId,
  TaiChiMovement,
  ThemeMode,
  UserProfile,
} from '../types';

const ADMIN_EMAILS = new Set(['gani890@gmail.com']);

interface AuthBannerState {
  message: string;
  needsExternalBrowser?: boolean;
}

interface TaiChiContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authBanner: AuthBannerState | null;
  clearAuthBanner: () => void;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<void>;

  screen: AppScreen;
  setScreen: (screen: AppScreen) => void;
  activeMovementId: string;
  openLesson: (movementId: string) => void;
  openStudio: (movementId: string) => void;

  movements: TaiChiMovement[];
  profile: UserProfile | null;
  sessions: PracticeSession[];
  masteryMap: Record<string, MovementMastery>;
  leaderboard: LeaderboardEntry[];

  // Active UI preferences (synced to Firestore profile when signed in)
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  language: CoachLanguage;
  setLanguage: (lang: CoachLanguage) => void;
  selectedGoal: PracticeGoalId;
  setSelectedGoal: (goal: PracticeGoalId) => void;
  studioTheme: StudioThemeId;
  setStudioTheme: (theme: StudioThemeId) => void;

  // Audio state
  audioSettings: AudioSettings;
  audioPlaying: boolean;
  updateAudioSettings: (patch: Partial<AudioSettings>) => void;
  toggleAudioPlayback: () => void;

  // Verified persistence actions (deferred Google Sign-In on save)
  recordPracticeSession: (params: {
    mode: 'guided' | 'studio';
    goal: PracticeGoalId;
    targetMinutes: number;
    durationSeconds: number;
    movementIds: string[];
  }) => Promise<{ saved: boolean; offlineQueued?: boolean; xpEarned: number; reason?: string }>;
  toggleFavoriteMovement: (movementId: string) => Promise<void>;
  toggleChallenge: (challengeId: string) => Promise<void>;
  setLeaderboardOptIn: (optIn: boolean) => Promise<void>;
  completeOnboarding: (goal: PracticeGoalId, lang: CoachLanguage) => Promise<void>;

  // Offline support
  isOnline: boolean;
  offlineMovementIds: Set<string>;
  pendingOfflineSessions: PendingOfflineSession[];
  downloadMovementsForOffline: (items: TaiChiMovement[]) => Promise<void>;
  removeOfflineLesson: (movementId: string) => Promise<void>;
  syncOfflineQueueNow: () => Promise<number>;

  // Admin actions
  saveAdminMovement: (movement: TaiChiMovement) => Promise<{ ok: boolean; error?: string }>;
  seedCanonicalToFirestore: () => Promise<{ ok: boolean; count?: number; error?: string }>;

  toast: string | null;
  showToast: (msg: string) => void;
}

const TaiChiContext = createContext<TaiChiContextValue | null>(null);

export const TaiChiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBanner, setAuthBanner] = useState<AuthBannerState | null>(null);

  const [screen] = useState<AppScreen>(() => getInitialScreenFromDocument());
  const [activeMovementId] = useState<string>(() => getMovementIdFromUrl('yang-01'));

  const [movements, setMovements] = useState<TaiChiMovement[]>(CANONICAL_MOVEMENTS);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [masteryMap, setMasteryMap] = useState<Record<string, MovementMastery>>({});
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const [themeMode, setThemeModeState] = useState<ThemeMode>('ivory');
  const [language, setLanguageState] = useState<CoachLanguage>('en');
  const [selectedGoal, setSelectedGoalState] = useState<PracticeGoalId>('learn_yang24');
  const [studioTheme, setStudioThemeState] = useState<StudioThemeId>('jade_courtyard');

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => audioEngine.getSettings());
  const [audioPlaying, setAudioPlaying] = useState(false);

  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [offlineMovementIds, setOfflineMovementIds] = useState<Set<string>>(new Set());
  const [pendingOfflineSessions, setPendingOfflineSessions] = useState<PendingOfflineSession[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  // Register PWA service worker at app root scope
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      const base = import.meta.env.BASE_URL || '/';
      navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => {});
    }
  }, []);

  // Apply light/dark body class
  useEffect(() => {
    document.body.classList.toggle('dark-mode', themeMode === 'charcoal');
  }, [themeMode]);

  // Monitor network connectivity
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load IndexedDB offline lessons & pending queue
  useEffect(() => {
    getOfflineMovements().then((items) => {
      setOfflineMovementIds(new Set(items.map((m) => m.id)));
      if (!navigator.onLine && items.length > 0) {
        setMovements((prev) => {
          const map = new Map(prev.map((m) => [m.id, m]));
          items.forEach((m) => map.set(m.id, m));
          return Array.from(map.values()).sort((a, b) => a.sequenceNumber - b.sequenceNumber);
        });
      }
    });
    getPendingOfflineSessions().then(setPendingOfflineSessions);
  }, []);

  // Load published curriculum updates from server API for all visitors (falls back seamlessly to CANONICAL_MOVEMENTS)
  useEffect(() => {
    fetch(apiUrl('/api/movements'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.movements?.length) return;
        const map = new Map(CANONICAL_MOVEMENTS.map((m) => [m.id, m]));
        for (const item of data.movements as TaiChiMovement[]) {
          if (item && item.id && item.published !== false) {
            map.set(item.id, item);
          }
        }
        setMovements(Array.from(map.values()));
      })
      .catch(() => {});
  }, []);

  // Auth state & user-scoped Firestore listeners (strictly gated on auth.currentUser!)
  useEffect(() => {
    let unsubMovements: Unsubscribe | null = null;
    let unsubProfile: Unsubscribe | null = null;
    let unsubSessions: Unsubscribe | null = null;
    let unsubMastery: Unsubscribe | null = null;
    let unsubLeaderboard: Unsubscribe | null = null;

    const cleanup = () => {
      unsubMovements?.();
      unsubProfile?.();
      unsubSessions?.();
      unsubMastery?.();
      unsubLeaderboard?.();
      unsubMovements = null;
      unsubProfile = null;
      unsubSessions = null;
      unsubMastery = null;
      unsubLeaderboard = null;
    };

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      cleanup();
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setProfile(null);
        setSessions([]);
        setMasteryMap({});
        setLeaderboard([]);
        return;
      }

      unsubMovements = onSnapshot(
        collection(db, 'movements'),
        (snap) => {
          if (snap.empty) return;
          const map = new Map(CANONICAL_MOVEMENTS.map((m) => [m.id, m]));
          snap.docs.forEach((d) => {
            const data = d.data() as TaiChiMovement;
            if (data && data.id && data.published !== false) {
              map.set(data.id, data);
            }
          });
          setMovements(Array.from(map.values()));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'movements')
      );

      const profileRef = doc(db, 'user_profiles', currentUser.uid);
      unsubProfile = onSnapshot(
        profileRef,
        (snap) => {
          if (snap.exists()) {
            const p = snap.data() as UserProfile;
            setProfile(p);
            if (p.themeMode) setThemeModeState(p.themeMode);
            if (p.language) setLanguageState(p.language);
            if (p.selectedGoal) setSelectedGoalState(p.selectedGoal);
            if (p.studioTheme) setStudioThemeState(p.studioTheme);
          } else {
            const initial: UserProfile = {
              uid: currentUser.uid,
              displayName: (currentUser.displayName || 'Tai Chi Practitioner').slice(0, 80),
              email: currentUser.emailVerified ? (currentUser.email || '').slice(0, 160) : '',
              photoURL: (currentUser.photoURL || '').slice(0, 500),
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
            setDoc(profileRef, initial).catch((err) =>
              handleFirestoreError(err, OperationType.CREATE, `user_profiles/${currentUser.uid}`)
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `user_profiles/${currentUser.uid}`)
      );

      unsubSessions = onSnapshot(
        query(collection(db, 'practice_sessions'), where('ownerId', '==', currentUser.uid)),
        (snap) => {
          const list: PracticeSession[] = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<PracticeSession, 'id'>) }))
            .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
          setSessions(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'practice_sessions')
      );

      unsubMastery = onSnapshot(
        query(collection(db, 'movement_mastery'), where('ownerId', '==', currentUser.uid)),
        (snap) => {
          const nextMap: Record<string, MovementMastery> = {};
          snap.docs.forEach((d) => {
            const data = d.data() as MovementMastery;
            nextMap[data.movementId] = { id: d.id, ...data };
          });
          setMasteryMap(nextMap);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'movement_mastery')
      );

      unsubLeaderboard = onSnapshot(
        query(collection(db, 'leaderboard'), where('optedIn', '==', true)),
        (snap) => {
          const rows = snap.docs
            .map((d) => d.data() as LeaderboardEntry)
            .sort((a, b) => b.totalXp - a.totalXp)
            .slice(0, 25);
          setLeaderboard(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
      );
    });

    return () => {
      cleanup();
      unsubAuth();
    };
  }, []);

  const signIn = useCallback(async (): Promise<boolean> => {
    setAuthBanner(null);
    const res = await signInWithGooglePopup();
    if (res.success) {
      showToast('Signed in with Google. Your Tai Chi progress now syncs automatically.');
      return true;
    }
    if (res.needsExternalBrowser) {
      setAuthBanner({
        message: 'Google Sign-In popup was blocked or opened in an embedded frame. Open TAICHI FLOW in a full browser tab to sign in.',
        needsExternalBrowser: true,
      });
    } else if (res.errorMessage) {
      setAuthBanner({ message: res.errorMessage });
    }
    return false;
  }, [showToast]);

  const signOut = useCallback(async () => {
    await signOutPractitioner();
    showToast('Signed out cleanly.');
  }, [showToast]);

  const ensureUserProfileExists = useCallback(async (currentUser: User): Promise<void> => {
    const ref = doc(db, 'user_profiles', currentUser.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return;
    const initial: UserProfile = {
      uid: currentUser.uid,
      displayName: (currentUser.displayName || 'Tai Chi Practitioner').slice(0, 80),
      email: currentUser.emailVerified ? (currentUser.email || '').slice(0, 160) : '',
      photoURL: (currentUser.photoURL || '').slice(0, 500),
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
    await setDoc(ref, initial);
  }, []);

  const persistProfilePatch = useCallback(
    async (
      patch: Partial<
        Pick<
          UserProfile,
          | 'displayName'
          | 'selectedGoal'
          | 'language'
          | 'themeMode'
          | 'studioTheme'
          | 'onboardingCompleted'
          | 'favoriteMovementIds'
          | 'activeChallengeIds'
        >
      >,
      requireAuthPrompt = false
    ) => {
      let current = auth.currentUser;
      if (!current) {
        if (!requireAuthPrompt) return;
        const ok = await signIn();
        if (!ok || !auth.currentUser) return;
        current = auth.currentUser;
      }
      const ref = doc(db, 'user_profiles', current.uid);
      try {
        await ensureUserProfileExists(current);
        await setDoc(ref, { ...patch, updatedAt: new Date().toISOString() }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `user_profiles/${current.uid}`);
      }
    },
    [ensureUserProfileExists, signIn]
  );

  const submitVerifiedSessionToServer = useCallback(
    async (
      currentUser: User,
      payload: {
        mode: 'guided' | 'studio';
        goal: PracticeGoalId;
        targetMinutes: number;
        durationSeconds: number;
        movementIds: string[];
        dateKey: string;
        syncedFromOffline: boolean;
      }
    ): Promise<{ xpEarned: number }> => {
      const idToken = await currentUser.getIdToken();
      const resp = await fetch(apiUrl('/api/sessions'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to verify and save session');
      }
      return { xpEarned: Number(data.xpEarned || 0) };
    },
    []
  );

  const syncOfflineQueueNow = useCallback(async (): Promise<number> => {
    const current = auth.currentUser;
    if (!current || !navigator.onLine) return 0;
    const queued = await getPendingOfflineSessions();
    if (queued.length === 0) return 0;

    let syncedCount = 0;
    for (const item of queued) {
      try {
        await submitVerifiedSessionToServer(current, {
          mode: item.mode,
          goal: item.goal,
          targetMinutes: item.targetMinutes,
          durationSeconds: item.durationSeconds,
          movementIds: item.movementIds,
          dateKey: item.dateKey,
          syncedFromOffline: true,
        });
        await deletePendingOfflineSession(item.localId);
        syncedCount++;
      } catch (err) {
        console.error('Offline session sync failed:', err);
      }
    }
    setPendingOfflineSessions(await getPendingOfflineSessions());
    if (syncedCount > 0) {
      showToast(`Synced ${syncedCount} offline practice session${syncedCount > 1 ? 's' : ''} to your account.`);
    }
    return syncedCount;
  }, [submitVerifiedSessionToServer, showToast]);

  // Auto-sync queued offline sessions once online + authenticated
  useEffect(() => {
    if (isOnline && user && pendingOfflineSessions.length > 0) {
      syncOfflineQueueNow();
    }
  }, [isOnline, user, pendingOfflineSessions.length, syncOfflineQueueNow]);

  const recordPracticeSession = useCallback(
    async (params: {
      mode: 'guided' | 'studio';
      goal: PracticeGoalId;
      targetMinutes: number;
      durationSeconds: number;
      movementIds: string[];
    }) => {
      const cleanDuration = Math.floor(params.durationSeconds);
      if (cleanDuration < 30) {
        return {
          saved: false,
          xpEarned: 0,
          reason: 'Practice for at least 30 active seconds to earn verified XP and log a session.',
        };
      }
      const uniqueMoves = Array.from(new Set(params.movementIds)).slice(0, 24);
      const estimatedXp = calculateSessionXp(cleanDuration, uniqueMoves.length, params.mode);
      const nowIso = new Date().toISOString();
      const dateKey = formatDateKey();

      if (!navigator.onLine) {
        const queued = await queueOfflineSession({
          ownerId: auth.currentUser?.uid || 'pending_sync',
          mode: params.mode,
          goal: params.goal,
          targetMinutes: params.targetMinutes,
          durationSeconds: cleanDuration,
          movementIds: uniqueMoves,
          xpEarned: estimatedXp,
          dateKey,
          syncedFromOffline: true,
          completedAt: nowIso,
        });
        setPendingOfflineSessions((prev) => [...prev, queued]);
        showToast(`Saved offline (+${estimatedXp} XP). Will sync automatically when back online.`);
        return { saved: true, offlineQueued: true, xpEarned: estimatedXp };
      }

      let current = auth.currentUser;
      if (!current) {
        const ok = await signIn();
        if (!ok || !auth.currentUser) {
          return { saved: false, xpEarned: 0, reason: 'Sign in with Google to save verified progress.' };
        }
        current = auth.currentUser;
      }

      try {
        const { xpEarned } = await submitVerifiedSessionToServer(current, {
          mode: params.mode,
          goal: params.goal,
          targetMinutes: params.targetMinutes,
          durationSeconds: cleanDuration,
          movementIds: uniqueMoves,
          dateKey,
          syncedFromOffline: false,
        });
        showToast(`Verified practice logged! +${xpEarned} XP earned.`);
        return { saved: true, xpEarned };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to save session right now.';
        showToast(msg);
        return { saved: false, xpEarned: 0, reason: msg };
      }
    },
    [submitVerifiedSessionToServer, showToast, signIn]
  );

  const toggleFavoriteMovement = useCallback(
    async (movementId: string) => {
      const currentFavs = profile?.favoriteMovementIds || [];
      const next = currentFavs.includes(movementId)
        ? currentFavs.filter((id) => id !== movementId)
        : [...currentFavs, movementId];
      await persistProfilePatch({ favoriteMovementIds: next }, true);
    },
    [persistProfilePatch, profile]
  );

  const toggleChallenge = useCallback(
    async (challengeId: string) => {
      const current = profile?.activeChallengeIds || [];
      const next = current.includes(challengeId)
        ? current.filter((id) => id !== challengeId)
        : [...current, challengeId];
      await persistProfilePatch({ activeChallengeIds: next }, true);
      showToast(next.includes(challengeId) ? 'Challenge joined!' : 'Challenge paused.');
    },
    [persistProfilePatch, profile, showToast]
  );

  const setLeaderboardOptIn = useCallback(
    async (optIn: boolean) => {
      let current = auth.currentUser;
      if (!current) {
        const ok = await signIn();
        if (!ok || !auth.currentUser) return;
        current = auth.currentUser;
      }
      try {
        const idToken = await current.getIdToken();
        const resp = await fetch(apiUrl('/api/leaderboard/opt-in'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ optedIn: optIn }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Leaderboard update failed');
        showToast(optIn ? 'Joined the community leaderboard.' : 'Hidden from community leaderboard.');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update leaderboard preference.');
      }
    },
    [showToast, signIn]
  );

  const completeOnboarding = useCallback(
    async (goal: PracticeGoalId, lang: CoachLanguage) => {
      setSelectedGoalState(goal);
      setLanguageState(lang);
      await persistProfilePatch({ selectedGoal: goal, language: lang, onboardingCompleted: true }, false);
      setScreen('dashboard');
      showToast('Your personalized Tai Chi path is ready.');
    },
    [persistProfilePatch, showToast]
  );

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      setThemeModeState(mode);
      persistProfilePatch({ themeMode: mode }, false);
    },
    [persistProfilePatch]
  );

  const setLanguage = useCallback(
    (lang: CoachLanguage) => {
      setLanguageState(lang);
      persistProfilePatch({ language: lang }, false);
    },
    [persistProfilePatch]
  );

  const setSelectedGoal = useCallback(
    (goal: PracticeGoalId) => {
      setSelectedGoalState(goal);
      persistProfilePatch({ selectedGoal: goal }, false);
    },
    [persistProfilePatch]
  );

  const setStudioTheme = useCallback(
    (theme: StudioThemeId) => {
      setStudioThemeState(theme);
      persistProfilePatch({ studioTheme: theme }, false);
    },
    [persistProfilePatch]
  );

  const updateAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    audioEngine.updateSettings(patch);
    setAudioSettings(audioEngine.getSettings());
    setAudioPlaying(audioEngine.getPlayingState());
  }, []);

  const toggleAudioPlayback = useCallback(() => {
    if (audioEngine.getPlayingState()) {
      audioEngine.fadeOutAndStop();
      setAudioPlaying(false);
    } else {
      audioEngine.updateSettings({ musicEnabled: true });
      audioEngine.start();
      setAudioSettings(audioEngine.getSettings());
      setAudioPlaying(true);
    }
  }, []);

  const downloadMovementsForOffline = useCallback(
    async (items: TaiChiMovement[]) => {
      await saveMovementsOffline(items);
      const all = await getOfflineMovements();
      setOfflineMovementIds(new Set(all.map((m) => m.id)));
      showToast(`Downloaded ${items.length} lesson${items.length > 1 ? 's' : ''} for offline practice.`);
    },
    [showToast]
  );

  const removeOfflineLesson = useCallback(
    async (movementId: string) => {
      await removeOfflineMovement(movementId);
      const all = await getOfflineMovements();
      setOfflineMovementIds(new Set(all.map((m) => m.id)));
      showToast('Removed offline copy.');
    },
    [showToast]
  );

  const saveAdminMovement = useCallback(
    async (movement: TaiChiMovement): Promise<{ ok: boolean; error?: string }> => {
      const current = auth.currentUser;
      if (!current) return { ok: false, error: 'Sign in with an admin account first.' };
      const idToken = await current.getIdToken();
      const resp = await fetch(apiUrl('/api/admin/movements'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ movement }),
      });
      const data = await resp.json();
      if (!resp.ok) return { ok: false, error: data.error || 'Failed to save movement' };
      setMovements((prev) => {
        const exists = prev.some((m) => m.id === data.movement.id);
        return exists
          ? prev.map((m) => (m.id === data.movement.id ? data.movement : m))
          : [...prev, data.movement];
      });
      showToast(`Saved "${data.movement.name}" to curriculum.`);
      return { ok: true };
    },
    [showToast]
  );

  const seedCanonicalToFirestore = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return { ok: false, error: 'Sign in with an admin account first.' };
    const idToken = await current.getIdToken();
    const resp = await fetch(apiUrl('/api/admin/seed-movements'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ movements: CANONICAL_MOVEMENTS }),
    });
    const data = await resp.json();
    if (!resp.ok) return { ok: false, error: data.error || 'Seed failed' };
    showToast(`Synced ${data.count} canonical curriculum movements.`);
    return { ok: true, count: data.count };
  }, [showToast]);

  const setScreen = useCallback((nextScreen: AppScreen) => {
    window.location.assign(getPageUrl(nextScreen));
  }, []);

  const openLesson = useCallback((movementId: string) => {
    window.location.assign(getPageUrl('lesson', { id: movementId }));
  }, []);

  const openStudio = useCallback((movementId: string) => {
    window.location.assign(getPageUrl('studio', { id: movementId }));
  }, []);

  const isAdmin = useMemo(() => {
    if (!user) return false;
    if (profile?.role === 'admin') return true;
    return Boolean(user.email && ADMIN_EMAILS.has(user.email.toLowerCase()));
  }, [profile?.role, user]);

  const value: TaiChiContextValue = {
    user,
    authReady,
    isAdmin,
    authBanner,
    clearAuthBanner: () => setAuthBanner(null),
    signIn,
    signOut,
    screen,
    setScreen,
    activeMovementId,
    openLesson,
    openStudio,
    movements,
    profile,
    sessions,
    masteryMap,
    leaderboard,
    themeMode,
    setThemeMode,
    language,
    setLanguage,
    selectedGoal,
    setSelectedGoal,
    studioTheme,
    setStudioTheme,
    audioSettings,
    audioPlaying,
    updateAudioSettings,
    toggleAudioPlayback,
    recordPracticeSession,
    toggleFavoriteMovement,
    toggleChallenge,
    setLeaderboardOptIn,
    completeOnboarding,
    isOnline,
    offlineMovementIds,
    pendingOfflineSessions,
    downloadMovementsForOffline,
    removeOfflineLesson,
    syncOfflineQueueNow,
    saveAdminMovement,
    seedCanonicalToFirestore,
    toast,
    showToast,
  };

  return (
    <TaiChiContext.Provider value={value}>
      {children}
      {authBanner && (
        <div
          role="alert"
          className="fixed top-4 right-4 left-4 z-50 mx-auto max-w-lg rounded-2xl border border-[#C6A15B]/40 bg-[#1B4332] px-4 py-3 text-sm text-[#F7F4EC] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium">{authBanner.message}</p>
              {authBanner.needsExternalBrowser && (
                <a
                  href={getStandaloneBrowserUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block rounded-lg bg-[#C6A15B] px-3 py-1.5 text-xs font-semibold text-[#111916] hover:bg-[#d5b36d]"
                >
                  Open in Browser to Sign In
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => setAuthBanner(null)}
              className="rounded-md px-2 py-1 text-xs opacity-75 hover:opacity-100"
            >
              Close
            </button>
          </div>
        </div>
      )}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#C6A15B]/40 bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-[#F7F4EC] shadow-xl md:bottom-6"
        >
          {toast}
        </div>
      )}
    </TaiChiContext.Provider>
  );
};

export function useTaiChi() {
  const ctx = useContext(TaiChiContext);
  if (!ctx) throw new Error('useTaiChi must be used inside TaiChiProvider');
  return ctx;
}
