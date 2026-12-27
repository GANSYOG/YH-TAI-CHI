import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Award, Calendar, CheckCircle2, Flame, Lock, Sparkles, Trophy, Users } from 'lucide-react';
import { useTaiChi } from '../context/TaiChiContext';
import {
  computeStreaksFromSessions,
  evaluateBadges,
  evaluateChallenges,
  evaluateRewards,
  formatDateKey,
  getLevelInfo,
} from '../utils/gamification';

export const ChallengesScreen: React.FC = () => {
  const { sessions, masteryMap, profile, toggleChallenge, setScreen } = useTaiChi();
  const challenges = useMemo(() => evaluateChallenges(sessions, masteryMap), [sessions, masteryMap]);
  const activeIds = profile?.activeChallengeIds || [];

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
          Consistent Mindful Discipline
        </div>
        <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">Daily Challenges</h1>
        <p className="mt-1 text-sm opacity-75">
          All challenge progress is computed strictly from your verified completed practice days—never simulated.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {challenges.map((ch) => {
          const joined = activeIds.includes(ch.id);
          return (
            <div key={ch.id} className="surface-card flex flex-col justify-between rounded-2xl p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-[#C6A15B]">
                    <Flame className="h-5 w-5" />
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      ch.completed
                        ? 'bg-[#2D6A4F] text-[#F7F4EC]'
                        : joined
                          ? 'bg-[#C6A15B]/20 text-[#9A7837] dark:text-[#C6A15B]'
                          : 'bg-black/5 dark:bg-white/10'
                    }`}
                  >
                    {ch.completed ? 'Completed' : joined ? 'Active' : `${ch.daysRequired} Days`}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-2xl font-semibold">{ch.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed opacity-75">{ch.description}</p>
                <div className="mt-3 text-xs font-medium text-[#2D6A4F] dark:text-[#C6A15B]">{ch.xpBonusLabel}</div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>
                      {ch.completedDays} / {ch.daysRequired} days
                    </span>
                    <span>{ch.percent}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div className="h-full rounded-full bg-[#2D6A4F] transition-all" style={{ width: `${ch.percent}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleChallenge(ch.id)}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                    joined
                      ? 'border border-current/20 hover:border-[#2D6A4F]'
                      : 'bg-[#2D6A4F] text-[#F7F4EC] hover:bg-[#1B4332]'
                  }`}
                >
                  {joined ? 'Leave Challenge' : 'Join Challenge'}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('guided')}
                  className="rounded-xl bg-[#C6A15B]/20 px-3 py-2.5 text-xs font-semibold text-[#9A7837] dark:text-[#C6A15B]"
                >
                  Practice
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

export const AchievementsScreen: React.FC = () => {
  const {
    user,
    profile,
    sessions,
    masteryMap,
    leaderboard,
    setLeaderboardOptIn,
    setStudioTheme,
    setScreen,
  } = useTaiChi();

  const totalXp = profile?.totalXp || 0;
  const level = getLevelInfo(totalXp);
  const streakInfo = computeStreaksFromSessions(sessions);
  const badges = useMemo(() => evaluateBadges(sessions, masteryMap, streakInfo), [sessions, masteryMap, streakInfo]);
  const rewards = useMemo(() => evaluateRewards(totalXp), [totalXp]);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-7">
      <div className="rounded-3xl bg-[#1B4332] p-6 text-[#F7F4EC] shadow-lg">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
              Verified Progression · Level {level.level}
            </div>
            <h1 className="mt-1 font-display text-3xl font-semibold">{level.title}</h1>
            <p className="mt-1 text-xs text-[#D8E8DF]">
              {totalXp} verified XP earned from {sessions.length} completed sessions.
            </p>
          </div>
          <div className="w-full max-w-xs">
            <div className="flex justify-between text-xs">
              <span>Level {level.level}</span>
              <span>{level.nextLevelXp ? `Next: ${level.nextLevelXp} XP` : 'Master Tier'}</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-[#C6A15B]" style={{ width: `${level.progressPercent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Badges */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[#C6A15B]" />
          <h2 className="font-display text-2xl font-semibold">Achievements & Badges</h2>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`surface-card rounded-2xl p-5 transition ${b.earned ? 'ring-1 ring-[#C6A15B]/60' : 'opacity-80'}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    b.earned ? 'bg-[#1B4332] text-[#C6A15B]' : 'bg-black/10 dark:bg-white/10'
                  }`}
                >
                  {b.earned ? <CheckCircle2 className="h-5 w-5" /> : <Lock className="h-4 w-4 opacity-60" />}
                </span>
                <span className="text-[11px] font-semibold opacity-70">{b.progressText}</span>
              </div>
              <div className="mt-3 font-display text-xl font-semibold">{b.title}</div>
              <p className="mt-1 text-xs opacity-75">{b.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Unlockable Rewards */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#2D6A4F]" />
          <h2 className="font-display text-2xl font-semibold">Unlockable Studio Themes & Routines</h2>
        </div>
        <div className="grid gap-3.5 md:grid-cols-2">
          {rewards.map((r) => (
            <div key={r.id} className="surface-card flex items-center justify-between gap-4 rounded-2xl p-5">
              <div>
                <div className="text-xs font-semibold text-[#C6A15B] uppercase">
                  {r.unlocked ? 'Unlocked' : `Unlocks at ${r.requiredXp} XP`}
                </div>
                <div className="mt-0.5 font-display text-xl font-semibold">{r.title}</div>
                <p className="mt-1 text-xs opacity-75">{r.description}</p>
              </div>
              {r.unlocked && r.studioThemeId && (
                <button
                  type="button"
                  onClick={() => {
                    setStudioTheme(r.studioThemeId!);
                    setScreen('studio');
                  }}
                  className="shrink-0 rounded-xl bg-[#2D6A4F] px-3.5 py-2 text-xs font-semibold text-[#F7F4EC]"
                >
                  Apply
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Optional Community Leaderboard */}
      <section className="surface-card rounded-2xl p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#C6A15B]" />
              <h2 className="font-display text-2xl font-semibold">Community Leaderboard (Optional)</h2>
            </div>
            <p className="mt-0.5 text-xs opacity-70">
              Opt in to celebrate consistency with fellow Tai Chi practitioners. You can leave anytime.
            </p>
          </div>
          <button
            id="leaderboard-optin-btn"
            type="button"
            onClick={() => setLeaderboardOptIn(!profile?.leaderboardOptIn)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              profile?.leaderboardOptIn
                ? 'bg-[#2D6A4F] text-[#F7F4EC]'
                : 'border border-current/20 hover:border-[#2D6A4F]'
            }`}
          >
            {profile?.leaderboardOptIn ? 'Opted In (Click to Hide)' : 'Opt In to Leaderboard'}
          </button>
        </div>

        {!user ? (
          <p className="mt-4 text-xs opacity-65">Sign in with Google to view or join the community leaderboard.</p>
        ) : leaderboard.length === 0 ? (
          <p className="mt-4 text-xs opacity-65">No practitioners opted in yet—be the first to share your streak!</p>
        ) : (
          <div className="mt-4 divide-y divide-current/10">
            {leaderboard.map((row, idx) => (
              <div key={row.ownerId} className="flex items-center justify-between py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1B4332]/15 text-xs font-bold text-[#2D6A4F] dark:text-[#C6A15B]">
                    {idx === 0 ? <Trophy className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <div>
                    <div className="font-semibold">
                      {row.displayName} {row.ownerId === user.uid && <span className="text-xs text-[#C6A15B]">(You)</span>}
                    </div>
                    <div className="text-[11px] opacity-65">{row.levelTitle}</div>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="font-bold text-[#2D6A4F] dark:text-[#C6A15B]">{row.totalXp} XP</div>
                  <div className="opacity-65">{row.currentStreak}d streak</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
};

export const AnalyticsScreen: React.FC = () => {
  const { sessions, masteryMap, movements, openStudio } = useTaiChi();

  const last7Days = useMemo(() => {
    const days: { key: string; label: string; minutes: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = formatDateKey(d);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const mins = Math.round(
        sessions.filter((s) => s.dateKey === key).reduce((acc, s) => acc + s.durationSeconds, 0) / 60
      );
      days.push({ key, label, minutes: mins });
    }
    return days;
  }, [sessions]);

  const maxMinutes = Math.max(15, ...last7Days.map((d) => d.minutes));
  const last30Minutes = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const cutIso = cutoff.toISOString();
    return Math.round(
      sessions.filter((s) => s.completedAt >= cutIso).reduce((sum, s) => sum + s.durationSeconds, 0) / 60
    );
  }, [sessions]);

  const yangMoves = movements
    .filter((m) => m.track === 'yang24')
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
          Real Practice Intelligence
        </div>
        <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">Progress Analytics</h1>
        <p className="mt-1 text-sm opacity-75">
          Weekly consistency, 30-day volume ({last30Minutes} verified minutes), Yang 24 mastery map, and session history.
        </p>
      </div>

      {/* Weekly Minutes Bar Chart */}
      <section className="surface-card rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">Last 7 Days Practice (Minutes)</h2>
          <span className="inline-flex items-center gap-1.5 text-xs opacity-70">
            <Calendar className="h-3.5 w-3.5" /> 30-Day Total: {last30Minutes} min
          </span>
        </div>

        <div className="mt-6 grid h-44 grid-cols-7 items-end gap-2 sm:gap-4">
          {last7Days.map((d) => {
            const pct = Math.max(4, Math.round((d.minutes / maxMinutes) * 100));
            return (
              <div key={d.key} className="flex h-full flex-col items-center justify-end gap-2">
                <span className="text-[11px] font-semibold opacity-75">{d.minutes}m</span>
                <div className="flex w-full max-w-[44px] flex-1 items-end rounded-xl bg-black/5 p-1 dark:bg-white/5">
                  <div
                    className="w-full rounded-lg bg-[#2D6A4F] transition-all duration-500"
                    style={{ height: `${d.minutes > 0 ? pct : 6}%`, opacity: d.minutes > 0 ? 1 : 0.25 }}
                  />
                </div>
                <span className="text-xs font-medium opacity-75">{d.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Yang 24 Mastery Heatmap */}
      <section className="surface-card rounded-2xl p-6">
        <h2 className="font-display text-2xl font-semibold">Yang 24 Form Mastery Map</h2>
        <p className="mt-0.5 text-xs opacity-70">Tap any movement tile to practice it immediately in the 3D Studio.</p>
        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
          {yangMoves.map((m) => {
            const rec = masteryMap[m.id];
            const pct = rec?.masteryPercent || 0;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => openStudio(m.id)}
                className="rounded-xl border border-current/10 p-2.5 text-left transition hover:border-[#C6A15B]"
                style={{
                  backgroundColor:
                    pct >= 80
                      ? 'rgba(45, 106, 79, 0.28)'
                      : pct > 0
                        ? 'rgba(198, 161, 91, 0.2)'
                        : undefined,
                }}
              >
                <div className="text-[11px] font-bold">#{m.sequenceNumber}</div>
                <div className="font-chinese text-xs opacity-80">{m.chineseName.slice(0, 4)}</div>
                <div className="mt-1 text-[10px] font-semibold">{pct}%</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Practice History Log */}
      <section className="surface-card rounded-2xl p-6">
        <h2 className="font-display text-2xl font-semibold">Verified Practice History</h2>
        {sessions.length === 0 ? (
          <p className="mt-3 text-xs opacity-65">
            Complete a guided session or 3D Studio drill (at least 30 seconds) to see your verified history here.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-current/10">
            {sessions.slice(0, 20).map((s, idx) => (
              <div key={s.id || idx} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                <div>
                  <div className="font-semibold capitalize">
                    {s.mode === 'guided' ? 'Guided Practice Session' : '3D Studio Drill'} ·{' '}
                    {Math.max(1, Math.round(s.durationSeconds / 60))} min ({s.durationSeconds}s)
                  </div>
                  <div className="mt-0.5 opacity-65">
                    {s.dateKey} · {s.movementIds.length} movement(s){s.syncedFromOffline ? ' · Synced from offline' : ''}
                  </div>
                </div>
                <span className="rounded-full bg-[#2D6A4F]/15 px-3 py-1 font-bold text-[#2D6A4F] dark:text-[#C6A15B]">
                  +{s.xpEarned} XP
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
};
