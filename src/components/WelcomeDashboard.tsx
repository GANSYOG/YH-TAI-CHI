import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Compass,
  Flame,
  Heart,
  LogIn,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import { useTaiChi } from '../context/TaiChiContext';
import {
  computeStreaksFromSessions,
  evaluateBadges,
  getLevelInfo,
  PRACTICE_GOALS,
} from '../utils/gamification';
import type { CoachLanguage, PracticeGoalId } from '../types';

export const WelcomeScreen: React.FC = () => {
  const { selectedGoal, language, completeOnboarding, signIn, user, setScreen } = useTaiChi();
  const [goalChoice, setGoalChoice] = useState<PracticeGoalId>(selectedGoal);
  const [langChoice, setLangChoice] = useState<CoachLanguage>(language);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-[#1B4332] px-6 py-10 text-[#F7F4EC] shadow-xl md:px-12 md:py-14">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#C6A15B]/15 blur-3xl" />
        <div className="max-w-2xl space-y-5">
          <div className="font-chinese text-sm tracking-[0.25em] text-[#C6A15B] uppercase">
            太极流 · TAICHI FLOW
          </div>
          <h1 className="font-display text-4xl leading-tight font-semibold tracking-tight md:text-5xl">
            Move with balance. Breathe with purpose. Progress every day.
          </h1>
          <p className="text-sm leading-relaxed text-[#D8E8DF] md:text-base">
            Your personal 3D Tai Chi studio—featuring the complete, traditionally sequenced Yang Style 24 Form,
            real-time skeletal demonstrations, synchronized breathwork, acoustic focus soundscapes, and verified
            mastery tracking.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              id="welcome-start-btn"
              type="button"
              onClick={() => completeOnboarding(goalChoice, langChoice)}
              className="inline-flex items-center gap-2 rounded-full bg-[#C6A15B] px-6 py-3 text-sm font-semibold text-[#111916] shadow-md transition hover:bg-[#d6b46f]"
            >
              <span>Enter Your Sanctuary</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => signIn()}
                className="inline-flex items-center gap-2 rounded-full border border-[#F7F4EC]/30 px-5 py-3 text-sm font-medium text-[#F7F4EC] transition hover:bg-white/10"
              >
                <LogIn className="h-4 w-4 text-[#C6A15B]" />
                <span>Sign in with Google</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setScreen('studio')}
              className="inline-flex items-center gap-2 rounded-full border border-[#C6A15B]/40 px-5 py-3 text-sm font-medium text-[#F7F4EC] transition hover:bg-white/10"
            >
              <Compass className="h-4 w-4 text-[#C6A15B]" />
              <span>Preview 3D Instructor</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="surface-card rounded-2xl p-6 md:col-span-2">
          <h2 className="font-display text-2xl font-semibold">Choose Your Primary Practice Goal</h2>
          <p className="mt-1 text-sm opacity-70">
            Your guided sessions and daily recommendations adapt automatically.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {PRACTICE_GOALS.map((g) => {
              const active = goalChoice === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoalChoice(g.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-[#2D6A4F] bg-[#2D6A4F]/10 ring-1 ring-[#2D6A4F]'
                      : 'border-current/10 hover:border-[#C6A15B]/50'
                  }`}
                >
                  <div className="text-sm font-semibold">{g.label}</div>
                  <div className="mt-1 text-xs opacity-70">{g.tagline}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="surface-card flex flex-col justify-between rounded-2xl p-6">
          <div>
            <h2 className="font-display text-2xl font-semibold">Voice Coach Language</h2>
            <p className="mt-1 text-sm opacity-70">
              Spoken practice guidance and AI Tai Chi Coach support multilingual training.
            </p>
            <div className="mt-4 space-y-2.5">
              {(
                [
                  ['en', 'English', 'Clear studio biomechanics & breath cues'],
                  ['hi', 'हिन्दी (Hindi)', 'शांत हिंदी मार्गदर्शन और श्वास निर्देश'],
                  ['hinglish', 'Hinglish', 'Natural everyday Hindi + English cues'],
                ] as [CoachLanguage, string, string][]
              ).map(([id, title, desc]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLangChoice(id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    langChoice === id
                      ? 'border-[#2D6A4F] bg-[#2D6A4F]/10 ring-1 ring-[#2D6A4F]'
                      : 'border-current/10 hover:border-[#C6A15B]/50'
                  }`}
                >
                  <div className="text-sm font-semibold">{title}</div>
                  <div className="text-xs opacity-70">{desc}</div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => completeOnboarding(goalChoice, langChoice)}
            className="mt-6 w-full rounded-xl bg-[#2D6A4F] py-3 text-sm font-semibold text-[#F7F4EC] transition hover:bg-[#1B4332]"
          >
            Save Preferences & Begin
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export const DashboardScreen: React.FC = () => {
  const {
    user,
    signIn,
    profile,
    sessions,
    masteryMap,
    movements,
    selectedGoal,
    setScreen,
    openStudio,
    openLesson,
  } = useTaiChi();

  const totalXp = profile?.totalXp || 0;
  const levelInfo = getLevelInfo(totalXp);
  const streakInfo = computeStreaksFromSessions(sessions);
  const totalMinutes = Math.floor((profile?.totalPracticeSeconds || 0) / 60);
  const badges = evaluateBadges(sessions, masteryMap, streakInfo);
  const earnedBadgesCount = badges.filter((b) => b.earned).length;

  const yangMovements = movements
    .filter((m) => m.track === 'yang24')
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  const yangPracticed = yangMovements.filter((m) => (masteryMap[m.id]?.practiceCount || 0) > 0).length;
  const nextYangMovement =
    yangMovements.find((m) => (masteryMap[m.id]?.masteryPercent || 0) < 80) || yangMovements[0];

  const goalInfo = PRACTICE_GOALS.find((g) => g.id === selectedGoal) ?? PRACTICE_GOALS[0];
  const favoriteMoves = movements.filter((m) => profile?.favoriteMovementIds?.includes(m.id));

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Sanctuary Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-[#1B4332] p-6 text-[#F7F4EC] shadow-lg md:p-8">
        <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-[#C6A15B]/15 blur-3xl" />
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2.5">
            <div className="text-xs font-medium tracking-[0.2em] text-[#C6A15B] uppercase">
              {user ? `Welcome back, ${user.displayName?.split(' ')[0] || 'Practitioner'}` : 'TAICHI FLOW Sanctuary'}
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Move with balance. Breathe with purpose.
            </h1>
            <p className="max-w-xl text-sm text-[#D8E8DF]">
              Active goal: <span className="font-semibold text-[#F7F4EC]">{goalInfo.label}</span> — {goalInfo.tagline}.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                id="dash-start-guided"
                type="button"
                onClick={() => setScreen('guided')}
                className="inline-flex items-center gap-2 rounded-full bg-[#C6A15B] px-5 py-2.5 text-sm font-semibold text-[#111916] shadow-sm transition hover:bg-[#d6b46f]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start Guided Session</span>
              </button>
              <button
                id="dash-open-studio"
                type="button"
                onClick={() => openStudio(nextYangMovement?.id || 'yang-01')}
                className="inline-flex items-center gap-2 rounded-full border border-[#F7F4EC]/30 px-5 py-2.5 text-sm font-medium text-[#F7F4EC] transition hover:bg-white/10"
              >
                <Compass className="h-4 w-4 text-[#C6A15B]" />
                <span>3D Studio: #{nextYangMovement?.sequenceNumber} {nextYangMovement?.name}</span>
              </button>
            </div>
          </div>

          {/* Level Card */}
          <div className="min-w-[230px] rounded-2xl border border-[#C6A15B]/30 bg-black/20 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between text-xs text-[#C6A15B]">
              <span>Level {levelInfo.level}</span>
              <span>{totalXp} XP</span>
            </div>
            <div className="mt-1 font-display text-xl font-semibold">{levelInfo.title}</div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#C6A15B] transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <div className="mt-1.5 text-[11px] text-[#D8E8DF]/80">
              {levelInfo.nextLevelXp
                ? `${levelInfo.nextLevelXp - totalXp} verified XP to Level ${levelInfo.level + 1}`
                : 'Highest mastery tier achieved'}
            </div>
          </div>
        </div>

        {!user && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C6A15B]/25 bg-black/20 px-4 py-3 text-xs">
            <span>
              Explore every 3D movement freely. Sign in with Google to save verified XP, streaks, mastery, and sessions.
            </span>
            <button
              id="dash-sign-in-btn"
              type="button"
              onClick={() => signIn()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F4EC] px-3.5 py-1.5 font-semibold text-[#1B4332] hover:bg-white"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign in with Google</span>
            </button>
          </div>
        )}
      </section>

      {/* Real Verified Metrics Row */}
      <section className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>Daily Streak</span>
            <Flame className="h-4 w-4 text-[#C6A15B]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold">{streakInfo.currentStreak}</div>
          <div className="mt-0.5 text-xs opacity-65">Best: {streakInfo.longestStreak} days</div>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>Practice Time</span>
            <Clock className="h-4 w-4 text-[#2D6A4F]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold">{totalMinutes}m</div>
          <div className="mt-0.5 text-xs opacity-65">{sessions.length} verified sessions</div>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>Yang 24 Form</span>
            <BookOpen className="h-4 w-4 text-[#2D6A4F]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold">{yangPracticed}/24</div>
          <div className="mt-0.5 text-xs opacity-65">Forms practiced</div>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>Achievements</span>
            <Award className="h-4 w-4 text-[#C6A15B]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold">
            {earnedBadgesCount}/{badges.length}
          </div>
          <div className="mt-0.5 text-xs opacity-65">Badges unlocked</div>
        </div>
      </section>

      {/* Main Split: Next Curriculum Step + Recent History / Favorites */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card space-y-4 rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold">Yang Style 24 Form Journey</h2>
              <p className="text-xs opacity-70">Complete 24-movement curriculum — click any posture to learn or enter 3D Studio.</p>
            </div>
            <button
              type="button"
              onClick={() => setScreen('library')}
              className="text-xs font-semibold text-[#2D6A4F] hover:underline dark:text-[#C6A15B]"
            >
              View Full Library →
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {yangMovements.map((m) => {
              const pct = masteryMap[m.id]?.masteryPercent || 0;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => openLesson(m.id)}
                  title={`#${m.sequenceNumber} ${m.name} (${pct}% mastery)`}
                  className={`group rounded-xl border p-2.5 text-left transition ${
                    pct >= 80
                      ? 'border-[#2D6A4F] bg-[#2D6A4F]/15'
                      : pct > 0
                        ? 'border-[#C6A15B]/50 bg-[#C6A15B]/10'
                        : 'border-current/10 hover:border-[#2D6A4F]/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span>#{m.sequenceNumber}</span>
                    <span className="text-[10px] opacity-70">{pct}%</span>
                  </div>
                  <div className="mt-1 truncate text-[11px] font-medium opacity-85">{m.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold">Favorite Movements</h3>
              <Heart className="h-4 w-4 text-[#C6A15B]" />
            </div>
            {favoriteMoves.length === 0 ? (
              <p className="mt-2 text-xs opacity-65">
                Tap the heart icon on any movement lesson to pin your favorite forms here.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {favoriteMoves.slice(0, 4).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => openStudio(m.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-current/10 px-3 py-2 text-left text-xs transition hover:border-[#2D6A4F]"
                  >
                    <span className="truncate font-medium">
                      #{m.sequenceNumber} {m.name}
                    </span>
                    <span className="font-chinese text-[#C6A15B]">{m.chineseName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold">Quick Actions</h3>
              <Sparkles className="h-4 w-4 text-[#2D6A4F]" />
            </div>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => setScreen('coach')}
                className="flex w-full items-center justify-between rounded-xl bg-[#2D6A4F]/10 px-3.5 py-2.5 text-xs font-semibold text-[#2D6A4F] transition hover:bg-[#2D6A4F]/15 dark:text-[#D8E8DF]"
              >
                <span>Ask AI Tai Chi Coach (EN / HI / Hinglish)</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setScreen('posture')}
                className="flex w-full items-center justify-between rounded-xl border border-current/10 px-3.5 py-2.5 text-xs font-medium transition hover:border-[#C6A15B]"
              >
                <span>Open Camera Posture Feedback</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setScreen('welcome')}
                className="flex w-full items-center justify-between rounded-xl border border-current/10 px-3.5 py-2.5 text-xs font-medium transition hover:border-[#C6A15B]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-[#C6A15B]" /> Change Practice Goal
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
