import type {
  GuidedPhase,
  MovementMastery,
  PracticeGoalId,
  PracticeSession,
  StudioThemeId,
} from '../types';

export interface LevelInfo {
  level: number;
  title: string;
  minXp: number;
  nextLevelXp: number | null;
  progressPercent: number;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  requirement: string;
  earned: boolean;
  progressText: string;
}

export interface ChallengeDefinition {
  id: string;
  title: string;
  daysRequired: number;
  description: string;
  xpBonusLabel: string;
  completedDays: number;
  percent: number;
  completed: boolean;
}

export interface RewardDefinition {
  id: string;
  title: string;
  type: 'studio_theme' | 'routine';
  studioThemeId?: StudioThemeId;
  description: string;
  requiredXp: number;
  unlocked: boolean;
}

export const LEVELS = [
  { level: 1, title: 'Seeker of Stillness', minXp: 0 },
  { level: 2, title: 'Rooted Beginner', minXp: 150 },
  { level: 3, title: 'Flowing Practitioner', minXp: 450 },
  { level: 4, title: 'Jade Disciple', minXp: 1000 },
  { level: 5, title: 'Harmony Keeper', minXp: 2000 },
  { level: 6, title: 'Tai Chi Master', minXp: 4000 },
] as const;

export const PRACTICE_GOALS: {
  id: PracticeGoalId;
  label: string;
  tagline: string;
  focusMovementIds: string[];
}[] = [
  {
    id: 'learn_yang24',
    label: 'Learn a Complete Tai Chi Form',
    tagline: 'Master all 24 Yang Style movements in traditional sequence',
    focusMovementIds: ['yang-01', 'yang-02', 'yang-03', 'yang-04', 'yang-05', 'yang-06', 'yang-07', 'yang-08'],
  },
  {
    id: 'improve_balance',
    label: 'Improve Balance',
    tagline: 'Rooted stances, single-leg stability, and smooth weight transfer',
    focusMovementIds: ['found-04', 'yang-03', 'yang-16', 'yang-17', 'yang-18', 'yang-09'],
  },
  {
    id: 'improve_flexibility',
    label: 'Improve Flexibility',
    tagline: 'Open hips, supple spine, and graceful sweeping arcs',
    focusMovementIds: ['found-02', 'yang-16', 'yang-17', 'yang-19', 'yang-20', 'yang-14'],
  },
  {
    id: 'build_coordination',
    label: 'Build Coordination',
    tagline: 'Synchronize upper spirals with lower-body stepping',
    focusMovementIds: ['yang-04', 'yang-06', 'yang-10', 'yang-13', 'yang-15', 'yang-18'],
  },
  {
    id: 'relax_stress',
    label: 'Relax & Reduce Stress',
    tagline: 'Deep abdominal breath and silk-smooth meditative flow',
    focusMovementIds: ['found-01', 'found-03', 'yang-01', 'yang-10', 'yang-23', 'yang-24'],
  },
  {
    id: 'daily_discipline',
    label: 'Develop Daily Movement Discipline',
    tagline: 'Consistent mindful sessions that build lifelong vitality',
    focusMovementIds: ['found-01', 'yang-01', 'yang-02', 'yang-07', 'yang-10', 'yang-24'],
  },
];

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Computes verified XP strictly from actual elapsed practice duration and movements completed.
 * Minimum 30 seconds of active practice required to earn XP.
 */
export function calculateSessionXp(durationSeconds: number, movementCount: number, mode: 'guided' | 'studio'): number {
  if (durationSeconds < 30) return 0;
  const minutes = Math.floor(durationSeconds / 60);
  const baseXp = Math.max(10, minutes * 8);
  const movementBonus = Math.min(movementCount, 24) * 4;
  const modeBonus = mode === 'guided' && durationSeconds >= 300 ? 25 : 0;
  return baseXp + movementBonus + modeBonus;
}

export function getLevelInfo(totalXp: number): LevelInfo {
  let current: (typeof LEVELS)[number] = LEVELS[0];
  let next: (typeof LEVELS)[number] | null = LEVELS[1];

  for (let i = 0; i < LEVELS.length; i++) {
    if (totalXp >= LEVELS[i].minXp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      minXp: current.minXp,
      nextLevelXp: null,
      progressPercent: 100,
    };
  }

  const span = next.minXp - current.minXp;
  const earnedInTier = Math.max(0, totalXp - current.minXp);
  const progressPercent = Math.min(100, Math.round((earnedInTier / span) * 100));

  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextLevelXp: next.minXp,
    progressPercent,
  };
}

/**
 * Computes real consecutive-day streak from verified session date keys (YYYY-MM-DD).
 */
export function computeStreaksFromSessions(sessions: PracticeSession[], todayKey: string = formatDateKey()): {
  currentStreak: number;
  longestStreak: number;
  uniquePracticeDays: number;
} {
  const validDates = Array.from(
    new Set(
      sessions
        .filter((s) => s.durationSeconds >= 30 && /^\d{4}-\d{2}-\d{2}$/.test(s.dateKey))
        .map((s) => s.dateKey)
    )
  ).sort();

  if (validDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, uniquePracticeDays: 0 };
  }

  const toDayNum = (key: string) => {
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
      if (toDayNum(validDates[i + 1]) - toDayNum(validDates[i]) === 1) {
        current++;
      } else {
        break;
      }
    }
  }

  return {
    currentStreak: current,
    longestStreak: Math.max(longest, current),
    uniquePracticeDays: validDates.length,
  };
}

export function computeMasteryPercent(practiceCount: number, totalSeconds: number): number {
  const countScore = Math.min(60, practiceCount * 12);
  const timeScore = Math.min(40, Math.floor(totalSeconds / 20));
  return Math.min(100, countScore + timeScore);
}

export function evaluateBadges(
  sessions: PracticeSession[],
  masteryMap: Record<string, MovementMastery>,
  streakInfo: { currentStreak: number; longestStreak: number; uniquePracticeDays: number }
): BadgeDefinition[] {
  const totalSeconds = sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const yangPracticed = Object.values(masteryMap).filter(
    (m) => m.movementId.startsWith('yang-') && m.practiceCount > 0
  ).length;
  const yangMastered = Object.values(masteryMap).filter(
    (m) => m.movementId.startsWith('yang-') && m.masteryPercent >= 80
  ).length;
  const has30MinSession = sessions.some((s) => s.durationSeconds >= 1740);

  return [
    {
      id: 'first-breath',
      title: 'First Breath',
      description: 'Complete your first verified Tai Chi practice session.',
      requirement: '1 verified session',
      earned: sessions.length >= 1,
      progressText: `${Math.min(sessions.length, 1)} / 1 session`,
    },
    {
      id: 'three-day-root',
      title: 'Rooted Rhythm',
      description: 'Maintain a 3-day consecutive practice streak.',
      requirement: '3-day streak',
      earned: streakInfo.longestStreak >= 3,
      progressText: `${Math.min(streakInfo.longestStreak, 3)} / 3 days`,
    },
    {
      id: 'seven-day-stillness',
      title: 'Seven Days of Stillness',
      description: 'Practice consecutively for a full 7-day cycle.',
      requirement: '7-day streak',
      earned: streakInfo.longestStreak >= 7,
      progressText: `${Math.min(streakInfo.longestStreak, 7)} / 7 days`,
    },
    {
      id: 'yang-initiate',
      title: 'Yang 24 Initiate',
      description: 'Practice at least 6 movements from the Yang Style 24 Form.',
      requirement: '6 / 24 Yang movements',
      earned: yangPracticed >= 6,
      progressText: `${Math.min(yangPracticed, 6)} / 6 movements`,
    },
    {
      id: 'halfway-harmony',
      title: 'Halfway to Harmony',
      description: 'Practice 12 movements from the Yang Style 24 Form.',
      requirement: '12 / 24 Yang movements',
      earned: yangPracticed >= 12,
      progressText: `${Math.min(yangPracticed, 12)} / 12 movements`,
    },
    {
      id: 'yang24-complete',
      title: 'Yang 24 Form Explorer',
      description: 'Practice every single movement in the complete Yang 24 Form.',
      requirement: '24 / 24 Yang movements',
      earned: yangPracticed >= 24,
      progressText: `${Math.min(yangPracticed, 24)} / 24 movements`,
    },
    {
      id: 'yang24-master',
      title: 'Form Mastery',
      description: 'Reach 80%+ mastery across 12 Yang 24 Form movements.',
      requirement: '12 mastered forms',
      earned: yangMastered >= 12,
      progressText: `${Math.min(yangMastered, 12)} / 12 mastered`,
    },
    {
      id: 'deep-practice',
      title: 'Deep Practice',
      description: 'Complete a full 30-minute guided session.',
      requirement: '1 x 30-min session',
      earned: has30MinSession,
      progressText: has30MinSession ? 'Completed' : '0 / 1 session',
    },
    {
      id: 'hour-of-calm',
      title: 'Hour of Calm',
      description: 'Accumulate 60 verified minutes of mindful practice.',
      requirement: '60 total minutes',
      earned: totalMinutes >= 60,
      progressText: `${Math.min(totalMinutes, 60)} / 60 min`,
    },
  ];
}

export function evaluateChallenges(
  sessions: PracticeSession[],
  masteryMap: Record<string, MovementMastery>
): ChallengeDefinition[] {
  const uniqueDays = new Set(sessions.filter((s) => s.durationSeconds >= 30).map((s) => s.dateKey)).size;
  const yangCount = Object.values(masteryMap).filter(
    (m) => m.movementId.startsWith('yang-') && m.practiceCount > 0
  ).length;

  return [
    {
      id: 'challenge-7d',
      title: '7-Day Balance Reset',
      daysRequired: 7,
      description: 'Practice for at least 5 minutes across 7 distinct days to cultivate rooted posture.',
      xpBonusLabel: 'Unlocks Golden Lotus Dusk Studio',
      completedDays: Math.min(uniqueDays, 7),
      percent: Math.min(100, Math.round((uniqueDays / 7) * 100)),
      completed: uniqueDays >= 7,
    },
    {
      id: 'challenge-21d',
      title: '21-Day Mindful Discipline',
      daysRequired: 21,
      description: 'Build an unshakable daily Tai Chi ritual across 21 verified practice days.',
      xpBonusLabel: 'Unlocks Deep Evening Unwind Flow',
      completedDays: Math.min(uniqueDays, 21),
      percent: Math.min(100, Math.round((uniqueDays / 21) * 100)),
      completed: uniqueDays >= 21,
    },
    {
      id: 'challenge-30d',
      title: '30-Day Yang 24 Journey',
      daysRequired: 30,
      description: 'Combine 30 verified practice days with exploring the complete 24-movement Yang curriculum.',
      xpBonusLabel: `Yang 24 explored: ${yangCount}/24`,
      completedDays: Math.min(uniqueDays, 30),
      percent: Math.min(100, Math.round((uniqueDays / 30) * 100)),
      completed: uniqueDays >= 30 && yangCount >= 24,
    },
  ];
}

export function evaluateRewards(totalXp: number): RewardDefinition[] {
  return [
    {
      id: 'theme-jade-courtyard',
      title: 'Jade Pavilion Courtyard',
      type: 'studio_theme',
      studioThemeId: 'jade_courtyard',
      description: 'Warm sunlit ivory stone courtyard with jade accents.',
      requiredXp: 0,
      unlocked: true,
    },
    {
      id: 'theme-golden-dusk',
      title: 'Golden Lotus Dusk',
      type: 'studio_theme',
      studioThemeId: 'golden_dusk',
      description: 'Amber twilight courtyard illumination for restorative evening practice.',
      requiredXp: 150,
      unlocked: totalXp >= 150,
    },
    {
      id: 'theme-midnight-bamboo',
      title: 'Midnight Bamboo Sanctuary',
      type: 'studio_theme',
      studioThemeId: 'midnight_bamboo',
      description: 'Forest Charcoal night studio with muted gold moonlight rim lighting.',
      requiredXp: 450,
      unlocked: totalXp >= 450,
    },
    {
      id: 'routine-cloud-hands',
      title: 'Cloud Hands Meditative Loop',
      type: 'routine',
      description: 'Continuous 15-minute spinal silk-reeling and Wave Hands Like Clouds sequence.',
      requiredXp: 300,
      unlocked: totalXp >= 300,
    },
  ];
}

/**
 * Generates a proportional 6-phase guided session plan for 10, 15, 30, 45, or 60 minutes.
 * Exact 30-min default matches spec: 3 / 5 / 7 / 10 / 3 / 2 minutes.
 */
export function buildGuidedSessionPlan(totalMinutes: 10 | 15 | 30 | 45 | 60, goalId: PracticeGoalId): GuidedPhase[] {
  const goal = PRACTICE_GOALS.find((g) => g.id === goalId) ?? PRACTICE_GOALS[0];
  const scale = totalMinutes / 30;
  const r = (mins: number) => Math.max(30, Math.round(mins * scale * 60));

  const learnIds = goal.focusMovementIds.slice(0, 3);
  const flowIds = goal.focusMovementIds;

  return [
    {
      id: 'breathing-prep',
      title: 'Breathing & Preparation',
      durationSeconds: r(3),
      description: 'Settle into Wuji stance. Soften the knees, lengthen the crown, and deepen abdominal breath.',
      movementIds: ['found-01', 'found-03'],
      voicePromptEn: 'Stand tall in Wuji stance. Soften your knees, relax your shoulders, and draw a slow breath deep into your lower belly.',
      voicePromptHi: 'वूजी मुद्रा में शांत खड़े हों। घुटनों को हल्का ढीला रखें, कंधे आराम से नीचे छोड़ें, और गहरी शांत सांस पेट के निचले हिस्से तक लें।',
      voicePromptHinglish: 'Wuji stance mein araam se khade ho jayein. Ghutne halka soft rakhein, shoulders relax karein, aur dheere se gehri saans lein.',
    },
    {
      id: 'joint-warmup',
      title: 'Joint & Body Warm-up',
      durationSeconds: r(5),
      description: 'Lubricate ankles, knees, hips, and shoulders with gentle weight-shifting and bow-stance alignment.',
      movementIds: ['found-02', 'found-04'],
      voicePromptEn: 'Shift your weight smoothly from left to right like water pouring between two vessels. Keep your spine upright and knees aligned over your toes.',
      voicePromptHi: 'अपना वजन धीरे-धीरे बाएं से दाएं पैर पर ले जाएं। रीढ़ की हड्डी सीधी रखें और घुटने पंजों की दिशा में रखें।',
      voicePromptHinglish: 'Apna weight smoothly left se right shift karein, bilkul paani ke flow ki tarah. Spine seedhi aur relaxed rakhein.',
    },
    {
      id: 'movement-learning',
      title: 'Tai Chi Movement Learning',
      durationSeconds: r(7),
      description: 'Break down your focus postures step-by-step with synchronized breath and weight transfer.',
      movementIds: learnIds,
      voicePromptEn: 'Now focus on form precision. Lead every movement from your waist, keeping your elbows heavy and your wrists soft.',
      voicePromptHi: 'अब हर मुद्रा को सटीकता से सीखें। हर गति की शुरुआत कमर से करें, कोहनियाँ नीचे और कलाइयाँ कोमल रखें।',
      voicePromptHinglish: 'Ab form precision par dhyaan dein. Har movement waist se lead karein, elbows heavy aur wrists bilkul soft rakhein.',
    },
    {
      id: 'guided-flow',
      title: 'Guided Tai Chi Flow',
      durationSeconds: r(10),
      description: 'Link movements together into one unbroken river of motion — continuous, unhurried, and balanced.',
      movementIds: flowIds,
      voicePromptEn: 'Flow continuously without stopping. Inhale as you gather energy inward; exhale as you expand smoothly outward.',
      voicePromptHi: 'बिना रुके निरंतर प्रवाहित हों। ऊर्जा समेटते समय सांस अंदर लें, और आगे बढ़ते समय धीरे से सांस छोड़ें।',
      voicePromptHinglish: 'Bina ruke continuously flow karein. Energy gather karte waqt inhale karein, aur expand karte waqt smoothly exhale karein.',
    },
    {
      id: 'balance-relaxation',
      title: 'Balance & Relaxation',
      durationSeconds: r(3),
      description: 'Slow your cadence further, anchoring your center of gravity and releasing residual tension.',
      movementIds: ['yang-10', 'yang-23'],
      voicePromptEn: 'Let your movements become even softer. Feel the ground supporting your feet and notice the stillness within motion.',
      voicePromptHi: 'अपनी गति को और धीमा व शांत करें। पैरों के नीचे धरती के सहारे को महसूस करें और गति के भीतर स्थिरता का अनुभव करें।',
      voicePromptHinglish: 'Apni speed ko aur slow karein. Pairon ke neeche ground ka support feel karein aur shaanti mehsoos karein.',
    },
    {
      id: 'cooldown',
      title: 'Cooldown & Closing',
      durationSeconds: r(2),
      description: 'Gather Qi back to the Dantian with Closing Form and rest in serene awareness.',
      movementIds: ['yang-24'],
      voicePromptEn: 'Draw your palms gently down to your lower Dantian. Exhale completely and carry this calm balance into your day.',
      voicePromptHi: 'अपनी हथेलियों को धीरे-धीरे नाभि के नीचे लाएं। पूरी तरह शांत सांस छोड़ें और इस संतुलन को पूरे दिन साथ रखें।',
      voicePromptHinglish: 'Apni palms ko dheere se Dantian par laayein. Poori tarah exhale karein aur is calm balance ko apne din mein le jayein.',
    },
  ];
}
