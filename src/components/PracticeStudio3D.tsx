import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  Eye,
  FlipHorizontal2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Timer,
  Volume2,
  Wind,
} from 'lucide-react';
import { useTaiChi } from '../context/TaiChiContext';
import { TaiChiInstructor3D } from '../three/TaiChiInstructor3D';
import { audioEngine } from '../audio/TaiChiAudioEngine';
import { evaluateRewards } from '../utils/gamification';
import type { CameraPreset, StudioThemeId } from '../types';

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1] as const;

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'side_left', label: 'Left Side' },
  { id: 'side_right', label: 'Right Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'orbit', label: '360° Free' },
];

export const PracticeStudio3DScreen: React.FC = () => {
  const {
    movements,
    activeMovementId,
    openStudio,
    openLesson,
    profile,
    selectedGoal,
    language,
    studioTheme,
    setStudioTheme,
    recordPracticeSession,
    showToast,
  } = useTaiChi();

  const movement = useMemo(
    () => movements.find((m) => m.id === activeMovementId) || movements[0],
    [movements, activeMovementId]
  );

  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(0.75);
  const [loop, setLoop] = useState(true);
  const [mirrorMode, setMirrorMode] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('front');
  const [showOverlays, setShowOverlays] = useState(true);
  const [selectedStepIdx, setSelectedStepIdx] = useState<number | null>(null);

  const progressRef = useRef(0);
  const [displayProgress, setDisplayProgress] = useState(0);
  const [leftWeight, setLeftWeight] = useState(0.5);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'exhale' | 'hold'>('inhale');

  // Verified active practice timer (only ticks while playing)
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [logging, setLogging] = useState(false);

  const rewards = useMemo(() => evaluateRewards(profile?.totalXp || 0), [profile?.totalXp]);
  const studioThemeRewards = rewards.filter((r) => r.type === 'studio_theme');

  useEffect(() => {
    progressRef.current = 0;
    setDisplayProgress(0);
    setSelectedStepIdx(null);
  }, [movement.id]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing]);

  const stepLoopRange = useMemo<[number, number] | null>(() => {
    if (selectedStepIdx === null) return null;
    const step = movement.steps[selectedStepIdx];
    if (!step) return null;
    return [step.progressStart, step.progressEnd];
  }, [movement.steps, selectedStepIdx]);

  const activeStepIndex = useMemo(() => {
    const idx = movement.steps.findIndex(
      (s) => displayProgress >= s.progressStart && displayProgress <= s.progressEnd
    );
    return idx >= 0 ? idx : 0;
  }, [displayProgress, movement.steps]);

  const handleProgressTick = useCallback(
    (progress: number, lw: number, breath: 'inhale' | 'exhale' | 'hold') => {
      setDisplayProgress(progress);
      setLeftWeight(lw);
      setBreathPhase(breath);
    },
    []
  );

  const handleReplay = () => {
    progressRef.current = stepLoopRange ? stepLoopRange[0] : 0;
    setDisplayProgress(progressRef.current);
    setPlaying(true);
  };

  const handleStepSelect = (index: number) => {
    if (selectedStepIdx === index) {
      setSelectedStepIdx(null);
      return;
    }
    setSelectedStepIdx(index);
    const step = movement.steps[index];
    if (step) {
      progressRef.current = step.progressStart;
      setDisplayProgress(step.progressStart);
      audioEngine.speak(`Step ${step.stepNumber}: ${step.title}. ${step.instruction}`, language);
    }
  };

  const handleCompleteAndLog = async () => {
    setLogging(true);
    try {
      const res = await recordPracticeSession({
        mode: 'studio',
        goal: selectedGoal,
        targetMinutes: Math.max(1, Math.round(movement.durationSeconds / 60)),
        durationSeconds: elapsedSeconds,
        movementIds: [movement.id],
      });
      if (res.saved) {
        setElapsedSeconds(0);
      } else if (res.reason) {
        showToast(res.reason);
      }
    } finally {
      setLogging(false);
    }
  };

  const leftPct = Math.round(leftWeight * 100);
  const rightPct = 100 - leftPct;
  const activeStep = movement.steps[activeStepIndex] || movement.steps[0];
  const activeBreathCue =
    movement.breathingCues.find((c) => c.phase === breathPhase) || movement.breathingCues[0];

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      {/* Studio Top Bar */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
            3D Rigged Skeletal Instructor Studio
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
            <h1 className="font-display text-2xl font-semibold md:text-3xl">
              #{movement.sequenceNumber} {movement.name}
            </h1>
            <span className="font-chinese text-lg text-[#2D6A4F] dark:text-[#C6A15B]">
              {movement.chineseName}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            id="studio-movement-select"
            aria-label="Select Tai Chi movement"
            value={movement.id}
            onChange={(e) => openStudio(e.target.value)}
            className="surface-card rounded-xl px-3 py-2 text-xs font-medium outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          >
            {movements
              .slice()
              .sort((a, b) => (a.track === b.track ? a.sequenceNumber - b.sequenceNumber : a.track.localeCompare(b.track)))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.style}] #{m.sequenceNumber} {m.name}
                </option>
              ))}
          </select>

          <button
            type="button"
            onClick={() => openLesson(movement.id)}
            className="surface-card rounded-xl px-3.5 py-2 text-xs font-semibold hover:border-[#2D6A4F]"
          >
            Full Lesson Notes
          </button>
        </div>
      </div>

      {/* Main 3D Viewport + Side Telemetry */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="surface-card relative h-[430px] overflow-hidden rounded-3xl sm:h-[490px]">
            <TaiChiInstructor3D
              poseKey={movement.poseKey}
              playing={playing}
              speed={speed}
              loop={loop}
              mirrorMode={mirrorMode}
              cameraPreset={cameraPreset}
              studioTheme={studioTheme}
              showOverlays={showOverlays}
              progressRef={progressRef}
              stepLoopRange={stepLoopRange}
              onProgressTick={handleProgressTick}
            />

            {/* Top Left Floating Telemetry Badges */}
            <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#111916]/75 px-3 py-1 text-[11px] font-semibold text-[#F7F4EC] backdrop-blur-md">
                {mirrorMode ? 'Mirror Mode ON' : 'Standard View'}
              </span>
              <span className="rounded-full bg-[#1B4332]/85 px-3 py-1 text-[11px] font-semibold text-[#C6A15B] backdrop-blur-md">
                {speed}x Speed
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-md ${
                  breathPhase === 'inhale'
                    ? 'bg-[#2D6A4F]/90 text-[#F7F4EC]'
                    : breathPhase === 'exhale'
                      ? 'bg-[#C6A15B]/90 text-[#111916]'
                      : 'bg-black/70 text-[#F7F4EC]'
                }`}
              >
                <Wind className="h-3 w-3" />
                {breathPhase === 'inhale' ? 'Inhale · Gather' : breathPhase === 'exhale' ? 'Exhale · Expand' : 'Balanced Pause'}
              </span>
            </div>

            {/* Bottom Floating Playback Progress Bar */}
            <div className="absolute right-3.5 bottom-3.5 left-3.5 rounded-2xl bg-[#111916]/78 p-3 text-[#F7F4EC] backdrop-blur-md">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    id="studio-play-pause"
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    aria-label={playing ? 'Pause animation' : 'Play animation'}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C6A15B] text-[#111916] transition hover:bg-[#d6b46f]"
                  >
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                  </button>
                  <button
                    id="studio-replay"
                    type="button"
                    onClick={handleReplay}
                    aria-label="Replay movement"
                    className="rounded-lg bg-white/10 p-2 hover:bg-white/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    id="studio-loop"
                    type="button"
                    onClick={() => setLoop((l) => !l)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                      loop ? 'bg-[#2D6A4F] text-[#F7F4EC]' : 'bg-white/10 text-white/70'
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    <span>Loop</span>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {SPEED_OPTIONS.map((sp) => (
                    <button
                      key={sp}
                      id={`studio-speed-${sp}`}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                        speed === sp ? 'bg-[#C6A15B] text-[#111916]' : 'bg-white/10 hover:bg-white/20'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Timeline Scrubber */}
              <div className="mt-2.5 flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(displayProgress * 100)}
                  onChange={(e) => {
                    const next = Number(e.target.value) / 100;
                    progressRef.current = next;
                    setDisplayProgress(next);
                  }}
                  aria-label="Movement phase scrubber"
                  className="taichi-slider flex-1"
                />
                <span className="w-10 text-right font-mono text-[11px] opacity-80">
                  {Math.round(displayProgress * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Camera, Mirror, Overlay & Studio Environment Controls */}
          <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold opacity-70">
                <Camera className="h-3.5 w-3.5" /> Camera:
              </span>
              {CAMERA_PRESETS.map((c) => (
                <button
                  key={c.id}
                  id={`cam-${c.id}`}
                  type="button"
                  onClick={() => setCameraPreset(c.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    cameraPreset === c.id
                      ? 'bg-[#2D6A4F] text-[#F7F4EC]'
                      : 'bg-black/5 hover:bg-black/10 dark:bg-white/10'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                id="studio-mirror-toggle"
                type="button"
                onClick={() => setMirrorMode((m) => !m)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mirrorMode ? 'bg-[#C6A15B] text-[#111916]' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" /> Mirror
              </button>
              <button
                id="studio-overlay-toggle"
                type="button"
                onClick={() => setShowOverlays((o) => !o)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  showOverlays ? 'bg-[#2D6A4F] text-[#F7F4EC]' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                <Eye className="h-3.5 w-3.5" /> Guides
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Live Weight Transfer, Breathing, Step-by-Step Loop & Verified Practice Timer */}
        <div className="space-y-4">
          {/* Verified Practice Timer Card */}
          <div className="rounded-2xl bg-[#1B4332] p-5 text-[#F7F4EC] shadow-md">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C6A15B]">
                <Timer className="h-4 w-4" /> Verified Practice Timer
              </div>
              <span className="font-mono text-2xl font-bold">{formatTimer(elapsedSeconds)}</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#D8E8DF]">
              Practice at least 30 active seconds to log this movement and earn real XP & mastery.
            </p>
            <button
              id="studio-log-practice"
              type="button"
              disabled={logging || elapsedSeconds < 30}
              onClick={handleCompleteAndLog}
              className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6A15B] py-2.5 text-xs font-bold text-[#111916] transition hover:bg-[#d6b46f] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {logging
                  ? 'Saving Verified Practice...'
                  : elapsedSeconds < 30
                    ? `Practice ${30 - elapsedSeconds}s More to Log`
                    : 'Complete & Log Verified Practice'}
              </span>
            </button>
          </div>

          {/* Live Weight Distribution & Breathing Sync */}
          <div className="surface-card space-y-3.5 rounded-2xl p-4">
            <div>
              <div className="flex justify-between text-xs font-semibold">
                <span>Left Leg {leftPct}%</span>
                <span className="opacity-60">Weight Transfer</span>
                <span>Right Leg {rightPct}%</span>
              </div>
              <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div className="bg-[#2D6A4F] transition-all duration-150" style={{ width: `${leftPct}%` }} />
                <div className="bg-[#C6A15B] transition-all duration-150" style={{ width: `${rightPct}%` }} />
              </div>
            </div>

            <div className="rounded-xl border border-current/10 p-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#2D6A4F] dark:text-[#C6A15B]">
                  <Wind className="h-3.5 w-3.5" /> Breath Cue ({breathPhase})
                </span>
                <button
                  type="button"
                  onClick={() => audioEngine.speak(activeBreathCue?.instruction || '', language)}
                  className="rounded-md p-1 opacity-75 hover:opacity-100"
                  title="Speak breathing cue"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed opacity-80">{activeBreathCue?.instruction}</p>
            </div>
          </div>

          {/* Step-by-Step Phase Scrubber */}
          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Step-by-Step Playback</h2>
              {selectedStepIdx !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedStepIdx(null)}
                  className="text-[11px] font-semibold text-[#2D6A4F] hover:underline dark:text-[#C6A15B]"
                >
                  Full Flow
                </button>
              )}
            </div>
            <p className="mt-0.5 text-[11px] opacity-65">Tap any step to loop & hear voice guidance for that phase.</p>
            <div className="mt-2.5 space-y-2">
              {movement.steps.map((s, idx) => {
                const isActive = idx === activeStepIndex;
                const isPinned = selectedStepIdx === idx;
                return (
                  <button
                    key={s.stepNumber}
                    type="button"
                    onClick={() => handleStepSelect(idx)}
                    className={`w-full rounded-xl border p-2.5 text-left transition ${
                      isPinned
                        ? 'border-[#C6A15B] bg-[#C6A15B]/15'
                        : isActive
                          ? 'border-[#2D6A4F] bg-[#2D6A4F]/10'
                          : 'border-current/10 hover:border-[#2D6A4F]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>
                        {s.stepNumber}. {s.title}
                      </span>
                      {isPinned && <span className="text-[10px] text-[#C6A15B]">LOOPING</span>}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug opacity-80">{s.instruction}</p>
                  </button>
                );
              })}
            </div>
            {activeStep && (
              <button
                type="button"
                onClick={() => audioEngine.speak(`${activeStep.title}. ${activeStep.instruction}`, language)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-current/15 py-2 text-xs font-semibold hover:border-[#2D6A4F]"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#C6A15B]" /> Speak Active Step
              </button>
            )}
          </div>

          {/* Studio Environment Theme Selector (Unlockable Rewards) */}
          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-[#C6A15B]" /> Studio Atmosphere
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {studioThemeRewards.map((r) => {
                const id = r.studioThemeId as StudioThemeId;
                const active = studioTheme === id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={!r.unlocked}
                    onClick={() => setStudioTheme(id)}
                    className={`rounded-xl border px-2 py-2 text-center text-[11px] font-medium transition ${
                      active
                        ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#F7F4EC]'
                        : r.unlocked
                          ? 'border-current/15 hover:border-[#C6A15B]'
                          : 'cursor-not-allowed border-current/10 opacity-45'
                    }`}
                  >
                    <div className="truncate">{r.title.split(' ')[0]}</div>
                    <div className="text-[9px] opacity-75">{r.unlocked ? 'Ready' : `${r.requiredXp} XP`}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
