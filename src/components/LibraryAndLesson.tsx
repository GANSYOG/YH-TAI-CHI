import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  Heart,
  Repeat,
  Search,
  Sparkles,
  Volume2,
  Wind,
} from 'lucide-react';
import { useTaiChi } from '../context/TaiChiContext';
import { audioEngine } from '../audio/TaiChiAudioEngine';
import type { CurriculumTrack, DifficultyLevel } from '../types';

const TRACKS: { id: CurriculumTrack; title: string; subtitle: string }[] = [
  { id: 'yang24', title: 'Yang Style 24 Form', subtitle: 'Complete traditional 1–24 sequence' },
  { id: 'beginner', title: 'Beginner Foundations', subtitle: 'Stance, posture, breath & balance' },
  { id: 'advanced', title: 'Advanced Flow', subtitle: 'Extended Yang continuity drills' },
  { id: 'exploration', title: 'Style Introductions', subtitle: 'Chen, Wu & Sun introductory lessons' },
];

export const LibraryScreen: React.FC = () => {
  const {
    movements,
    masteryMap,
    profile,
    offlineMovementIds,
    downloadMovementsForOffline,
    openLesson,
    openStudio,
    toggleFavoriteMovement,
  } = useTaiChi();

  const [track, setTrack] = useState<CurriculumTrack>('yang24');
  const [difficulty, setDifficulty] = useState<'All' | DifficultyLevel>('All');
  const [queryText, setQueryText] = useState('');

  const filtered = useMemo(() => {
    return movements
      .filter((m) => m.track === track)
      .filter((m) => (difficulty === 'All' ? true : m.difficulty === difficulty))
      .filter((m) => {
        if (!queryText.trim()) return true;
        const q = queryText.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.chineseName.includes(q) ||
          m.pinyin.toLowerCase().includes(q) ||
          String(m.sequenceNumber) === q
        );
      })
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  }, [movements, track, difficulty, queryText]);

  const yang24List = useMemo(() => movements.filter((m) => m.track === 'yang24'), [movements]);
  const allYangOffline = yang24List.length > 0 && yang24List.every((m) => offlineMovementIds.has(m.id));

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
            Structured Tai Chi Curriculum
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">Movement Library</h1>
          <p className="mt-1 text-sm opacity-75">
            Every movement opens with rigged 3D skeletal demonstration, step-by-step instructions, and breathing cues.
          </p>
        </div>

        <button
          id="btn-download-all-yang24"
          type="button"
          onClick={() => downloadMovementsForOffline(yang24List)}
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#2D6A4F]/30 bg-[#2D6A4F]/10 px-4 py-2 text-xs font-semibold text-[#2D6A4F] transition hover:bg-[#2D6A4F] hover:text-[#F7F4EC] dark:text-[#D8E8DF]"
        >
          {allYangOffline ? <CheckCircle2 className="h-4 w-4 text-[#C6A15B]" /> : <Download className="h-4 w-4" />}
          <span>{allYangOffline ? 'Yang 24 Saved Offline' : 'Download Full Yang 24 Offline'}</span>
        </button>
      </div>

      {/* Track Tabs */}
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {TRACKS.map((t) => {
          const active = track === t.id;
          const count = movements.filter((m) => m.track === t.id).length;
          return (
            <button
              key={t.id}
              id={`track-${t.id}`}
              type="button"
              onClick={() => setTrack(t.id)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'border-[#2D6A4F] bg-[#1B4332] text-[#F7F4EC] shadow-md'
                  : 'surface-card hover:border-[#C6A15B]/60'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{t.title}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] ${active ? 'bg-[#C6A15B] text-[#111916]' : 'bg-black/5 dark:bg-white/10'}`}>
                  {count}
                </span>
              </div>
              <div className={`mt-1 text-[11px] ${active ? 'text-[#D8E8DF]' : 'opacity-65'}`}>{t.subtitle}</div>
            </button>
          );
        })}
      </div>

      {track === 'exploration' && (
        <div className="rounded-2xl border border-[#C6A15B]/40 bg-[#C6A15B]/10 px-4 py-3 text-xs">
          <strong>Curriculum Transparency:</strong> Release 1 teaches the complete traditional Yang Style 24 Form. The
          Chen, Wu, and Sun lessons below are curated <em>introductory explorations</em> of each style’s core principle—not full traditional forms.
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search by form number, English name, Pinyin, or Chinese..."
            className="surface-card w-full rounded-xl py-2.5 pr-4 pl-10 text-sm outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          />
        </div>
        <div className="flex gap-1.5">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setDifficulty(lvl)}
              className={`rounded-xl px-3 py-2 text-xs font-medium transition ${
                difficulty === lvl
                  ? 'bg-[#2D6A4F] text-[#F7F4EC]'
                  : 'surface-card opacity-80 hover:opacity-100'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Movement Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((m) => {
          const mastery = masteryMap[m.id]?.masteryPercent || 0;
          const isFav = profile?.favoriteMovementIds?.includes(m.id);
          const isOfflineReady = offlineMovementIds.has(m.id);
          return (
            <div key={m.id} className="surface-card flex flex-col justify-between rounded-2xl p-5 transition hover:-translate-y-0.5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1B4332] text-xs font-bold text-[#C6A15B]">
                      {String(m.sequenceNumber).padStart(2, '0')}
                    </span>
                    <div>
                      <h2 className="font-display text-xl leading-snug font-semibold">{m.name}</h2>
                      <div className="flex items-center gap-2 text-xs opacity-70">
                        <span className="font-chinese text-[#2D6A4F] dark:text-[#C6A15B]">{m.chineseName}</span>
                        <span>·</span>
                        <span>{m.pinyin}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteMovement(m.id)}
                    aria-label="Toggle favorite movement"
                    className="rounded-lg p-1.5 transition hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-[#C6A15B] text-[#C6A15B]' : 'opacity-45'}`} />
                  </button>
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed opacity-80">{m.summary}</p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full bg-[#2D6A4F]/12 px-2.5 py-0.5 font-medium text-[#2D6A4F] dark:text-[#95D5B2]">
                    {m.difficulty}
                  </span>
                  <span className="inline-flex items-center gap-1 opacity-70">
                    <Clock className="h-3 w-3" /> {m.durationSeconds}s
                  </span>
                  <span className="inline-flex items-center gap-1 opacity-70">
                    <Repeat className="h-3 w-3" /> {m.recommendedReps} reps
                  </span>
                  {isOfflineReady && (
                    <span className="inline-flex items-center gap-1 text-[#2D6A4F] dark:text-[#C6A15B]">
                      <CheckCircle2 className="h-3 w-3" /> Offline ready
                    </span>
                  )}
                </div>

                <div className="mt-3.5">
                  <div className="flex justify-between text-[11px] opacity-65">
                    <span>Mastery</span>
                    <span>{mastery}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div className="h-full rounded-full bg-[#2D6A4F]" style={{ width: `${mastery}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex gap-2 border-t border-current/10 pt-3.5">
                <button
                  id={`lesson-open-${m.id}`}
                  type="button"
                  onClick={() => openLesson(m.id)}
                  className="flex-1 rounded-xl border border-current/15 py-2 text-xs font-semibold transition hover:border-[#2D6A4F]"
                >
                  Open Lesson
                </button>
                <button
                  id={`studio-open-${m.id}`}
                  type="button"
                  onClick={() => openStudio(m.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2D6A4F] py-2 text-xs font-semibold text-[#F7F4EC] transition hover:bg-[#1B4332]"
                >
                  <Compass className="h-3.5 w-3.5 text-[#C6A15B]" />
                  <span>3D Practice</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

export const MovementLessonScreen: React.FC = () => {
  const {
    movements,
    activeMovementId,
    masteryMap,
    profile,
    language,
    offlineMovementIds,
    downloadMovementsForOffline,
    toggleFavoriteMovement,
    openStudio,
    openLesson,
    setScreen,
  } = useTaiChi();

  const movement = movements.find((m) => m.id === activeMovementId) || movements[0];
  const sameTrack = movements
    .filter((m) => m.track === movement.track)
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  const currentIdx = sameTrack.findIndex((m) => m.id === movement.id);
  const prevMove = currentIdx > 0 ? sameTrack[currentIdx - 1] : null;
  const nextMove = currentIdx >= 0 && currentIdx < sameTrack.length - 1 ? sameTrack[currentIdx + 1] : null;

  const mastery = masteryMap[movement.id];
  const isFav = profile?.favoriteMovementIds?.includes(movement.id);
  const isOffline = offlineMovementIds.has(movement.id);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setScreen('library')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75 hover:opacity-100"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Movement Library
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              audioEngine.speak(
                `${movement.name}. ${movement.summary}. ${movement.steps.map((s) => `Step ${s.stepNumber}: ${s.instruction}`).join(' ')}`,
                language
              )
            }
            className="surface-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#C6A15B]" /> Listen
          </button>
          <button
            type="button"
            onClick={() => downloadMovementsForOffline([movement])}
            className="surface-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold"
          >
            {isOffline ? <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Download className="h-3.5 w-3.5" />}
            <span>{isOffline ? 'Saved Offline' : 'Download'}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleFavoriteMovement(movement.id)}
            className="surface-card rounded-full p-2"
            aria-label="Favorite movement"
          >
            <Heart className={`h-4 w-4 ${isFav ? 'fill-[#C6A15B] text-[#C6A15B]' : 'opacity-50'}`} />
          </button>
        </div>
      </div>

      {/* Hero Lesson Header */}
      <section className="rounded-3xl bg-[#1B4332] p-6 text-[#F7F4EC] shadow-lg md:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#C6A15B] uppercase">
              <span>Form #{movement.sequenceNumber}</span>
              <span>·</span>
              <span>{movement.style} Style</span>
              <span>·</span>
              <span>{movement.difficulty}</span>
            </div>
            <h1 className="font-display text-3xl font-semibold md:text-4xl">{movement.name}</h1>
            <div className="flex items-center gap-3 text-sm text-[#D8E8DF]">
              <span className="font-chinese text-lg text-[#C6A15B]">{movement.chineseName}</span>
              <span>{movement.pinyin}</span>
            </div>
            <p className="max-w-2xl pt-1 text-sm leading-relaxed text-[#E3EFE8]">{movement.summary}</p>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5">
            <button
              id="lesson-launch-3d"
              type="button"
              onClick={() => openStudio(movement.id)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C6A15B] px-6 py-3 text-sm font-semibold text-[#111916] shadow-md transition hover:bg-[#d5b36d]"
            >
              <Compass className="h-4 w-4" />
              <span>Practice in 3D Studio</span>
            </button>
            <div className="text-center text-xs text-[#D8E8DF]">
              {movement.durationSeconds}s · {movement.recommendedReps} recommended reps · Mastery{' '}
              {mastery?.masteryPercent || 0}%
            </div>
          </div>
        </div>
      </section>

      {/* Weight Transfer & Direction Focus */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="surface-card rounded-2xl p-5">
          <div className="text-xs font-semibold tracking-wider text-[#C6A15B] uppercase">Weight Transfer Pattern</div>
          <p className="mt-1.5 text-sm font-medium">{movement.weightShift}</p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <div className="text-xs font-semibold tracking-wider text-[#2D6A4F] uppercase dark:text-[#95D5B2]">
            Movement Direction & Energy Focus
          </div>
          <p className="mt-1.5 text-sm font-medium">{movement.directionFocus}</p>
        </div>
      </div>

      {/* Step-by-Step Instructions */}
      <section className="surface-card rounded-2xl p-6">
        <h2 className="font-display text-2xl font-semibold">Step-by-Step Biomechanical Instructions</h2>
        <div className="mt-4 grid gap-3.5 md:grid-cols-2">
          {movement.steps.map((s) => (
            <div key={s.stepNumber} className="rounded-xl border border-current/10 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#2D6A4F] dark:text-[#C6A15B]">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2D6A4F]/15">
                  {s.stepNumber}
                </span>
                <span>{s.title}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed opacity-85">{s.instruction}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Breathing Coordination & Benefits */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="surface-card rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Wind className="h-5 w-5 text-[#2D6A4F]" />
            <h2 className="font-display text-2xl font-semibold">Breathing Coordination</h2>
          </div>
          <div className="mt-4 space-y-3">
            {movement.breathingCues.map((cue, idx) => (
              <div key={idx} className="rounded-xl border border-current/10 p-3.5">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    cue.phase === 'inhale'
                      ? 'bg-[#2D6A4F]/15 text-[#2D6A4F] dark:text-[#95D5B2]'
                      : cue.phase === 'exhale'
                        ? 'bg-[#C6A15B]/20 text-[#9A7837] dark:text-[#C6A15B]'
                        : 'bg-black/10 dark:bg-white/10'
                  }`}
                >
                  {cue.phase}
                </span>
                <p className="mt-1.5 text-xs leading-relaxed opacity-85">{cue.instruction}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#C6A15B]" />
            <h2 className="font-display text-2xl font-semibold">Health & Mindful Benefits</h2>
          </div>
          <ul className="mt-4 space-y-2.5">
            {movement.benefits.map((b, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4F]" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Common Mistakes & Corrections */}
      <section className="surface-card rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-[#C6A15B]" />
          <h2 className="font-display text-2xl font-semibold">Common Mistakes & Instructor Corrections</h2>
        </div>
        <div className="mt-4 grid gap-3.5 md:grid-cols-3">
          {movement.commonMistakes.map((item, idx) => (
            <div key={idx} className="rounded-xl border border-current/10 p-4">
              <div className="text-xs font-semibold text-[#A44A3F] dark:text-[#E5989B]">Avoid: {item.mistake}</div>
              <div className="mt-2 text-xs leading-relaxed opacity-85">
                <strong className="text-[#2D6A4F] dark:text-[#95D5B2]">Fix:</strong> {item.correction}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sequential Navigation */}
      <div className="flex items-center justify-between gap-3 pt-2">
        {prevMove ? (
          <button
            type="button"
            onClick={() => openLesson(prevMove.id)}
            className="surface-card rounded-xl px-4 py-2.5 text-xs font-semibold transition hover:border-[#2D6A4F]"
          >
            ← #{prevMove.sequenceNumber} {prevMove.name}
          </button>
        ) : (
          <div />
        )}
        {nextMove && (
          <button
            type="button"
            onClick={() => openLesson(nextMove.id)}
            className="rounded-xl bg-[#2D6A4F] px-4 py-2.5 text-xs font-semibold text-[#F7F4EC] transition hover:bg-[#1B4332]"
          >
            Next: #{nextMove.sequenceNumber} {nextMove.name} →
          </button>
        )}
      </div>
    </motion.div>
  );
};
