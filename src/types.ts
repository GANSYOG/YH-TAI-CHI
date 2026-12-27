export type CurriculumTrack = 'beginner' | 'yang24' | 'advanced' | 'exploration';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CoachLanguage = 'en' | 'hi' | 'hinglish';
export type ThemeMode = 'ivory' | 'charcoal';
export type StudioThemeId = 'jade_courtyard' | 'golden_dusk' | 'midnight_bamboo';
export type CameraPreset = 'front' | 'side_left' | 'side_right' | 'rear' | 'orbit';
export type MusicCategoryId =
  | 'chinese_instrumental'
  | 'bamboo_flute'
  | 'nature_water'
  | 'meditation'
  | 'uplifting_focus'
  | 'silent';

export type PracticeGoalId =
  | 'improve_balance'
  | 'improve_flexibility'
  | 'build_coordination'
  | 'relax_stress'
  | 'daily_discipline'
  | 'learn_yang24';

export type AppScreen =
  | 'welcome'
  | 'dashboard'
  | 'library'
  | 'lesson'
  | 'studio'
  | 'guided'
  | 'audio'
  | 'challenges'
  | 'achievements'
  | 'analytics'
  | 'coach'
  | 'posture'
  | 'profile'
  | 'admin';

export interface BreathCue {
  phase: 'inhale' | 'exhale' | 'hold';
  fromProgress: number; // 0..1
  toProgress: number; // 0..1
  instruction: string;
}

export interface MovementStep {
  stepNumber: number;
  title: string;
  instruction: string;
  progressStart: number; // 0..1
  progressEnd: number; // 0..1
}

export interface TaiChiMovement {
  id: string;
  sequenceNumber: number;
  name: string;
  chineseName: string;
  pinyin: string;
  track: CurriculumTrack;
  style: 'Yang' | 'Foundations' | 'Chen' | 'Wu' | 'Sun';
  difficulty: DifficultyLevel;
  durationSeconds: number;
  recommendedReps: number;
  summary: string;
  steps: MovementStep[];
  breathingCues: BreathCue[];
  commonMistakes: { mistake: string; correction: string }[];
  benefits: string[];
  weightShift: string;
  directionFocus: string;
  poseKey: string;
  published: boolean;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'member' | 'admin';
  selectedGoal: PracticeGoalId;
  language: CoachLanguage;
  themeMode: ThemeMode;
  studioTheme: StudioThemeId;
  onboardingCompleted: boolean;
  favoriteMovementIds: string[];
  activeChallengeIds: string[];
  unlockedRewards: string[];
  leaderboardOptIn: boolean;
  totalXp: number;
  totalPracticeSeconds: number;
  completedSessions: number;
  currentStreak: number;
  longestStreak: number;
  lastPracticeDate: string;
  updatedAt: string;
}

export interface PracticeSession {
  id?: string;
  ownerId: string;
  mode: 'guided' | 'studio';
  goal: PracticeGoalId;
  targetMinutes: number;
  durationSeconds: number;
  movementIds: string[];
  xpEarned: number;
  dateKey: string; // YYYY-MM-DD
  syncedFromOffline?: boolean;
  completedAt: string;
}

export interface MovementMastery {
  id?: string;
  ownerId: string;
  movementId: string;
  practiceCount: number;
  totalSeconds: number;
  masteryPercent: number;
  lastPracticedAt: string;
}

export interface LeaderboardEntry {
  ownerId: string;
  displayName: string;
  levelTitle: string;
  totalXp: number;
  currentStreak: number;
  completedSessions: number;
  optedIn: boolean;
  updatedAt: string;
}

export interface AudioSettings {
  category: MusicCategoryId;
  musicVolume: number; // 0..1
  voiceVolume: number; // 0..1
  natureVolume: number; // 0..1
  musicEnabled: boolean;
  voiceEnabled: boolean;
  continuousPlay: boolean;
}

export interface GuidedPhase {
  id: string;
  title: string;
  durationSeconds: number;
  description: string;
  movementIds: string[];
  voicePromptEn: string;
  voicePromptHi: string;
  voicePromptHinglish: string;
}
