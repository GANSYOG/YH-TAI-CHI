import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  SkipForward,
  Square,
  Volume2,
  Wind,
} from 'lucide-react';
import { useTaiChi } from '../context/TaiChiContext';
import { TaiChiInstructor3D } from '../three/TaiChiInstructor3D';
import { audioEngine } from '../audio/TaiChiAudioEngine';
import { buildGuidedSessionPlan, PRACTICE_GOALS } from '../utils/gamification';
import type { PracticeGoalId } from '../types';

const DURATIONS = [10, 15, 30, 45, 60] as const;

export const GuidedPracticeScreen: React.FC = () => {
  const {
    movements,
    selectedGoal,
    setSelectedGoal,
    language,
    studioTheme,
    recordPracticeSession,
    audioPlaying,
    toggleAudioPlayback,
    showToast,
  } = useTaiChi();

  const [durationMinutes, setDurationMinutes] = useState<10 | 15 | 30 | 45 | 60>(30);
  const [goalId, setGoalId] = useState<PracticeGoalId>(selectedGoal);

  const phases = useMemo(() => buildGuidedSessionPlan(durationMinutes, goalId), [durationMinutes, goalId]);

  const [sessionActive, setSessionActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseRemaining, setPhaseRemaining] = useState(phases[0]?.durationSeconds || 180);
  const [totalElapsed, setTotalElapsed] = useState(0);
  const [completedMoveIds, setCompletedMoveIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const progressRef = useRef(0);
  const [breathState, setBreathState] = useState<'inhale' | 'exhale' | 'hold'>('inhale');

  const currentPhase = phases[phaseIdx] || phases[0];

  // Rotate movement inside multi-movement phases smoothly every 45 seconds
  const currentMovementId = useMemo(() => {
    const ids = currentPhase?.movementIds || ['yang-01'];
    const sliceIdx = Math.floor(totalElapsed / 45) % ids.length;
    return ids[sliceIdx];
  }, [currentPhase, totalElapsed]);

  const currentMovement = useMemo(
    () => movements.find((m) => m.id === currentMovementId) || movements[0],
    [movements, currentMovementId]
  );

  const speakPhaseCue = (phaseIndex: number) => {
    const p = phases[phaseIndex];
    if (!p) return;
    const text =
      language === 'hi'
        ? p.voicePromptHi
        : language === 'hinglish'
          ? p.voicePromptHinglish
          : p.voicePromptEn;
    audioEngine.speak(text, language);
  };

  const handleStartSession = () => {
    setSelectedGoal(goalId);
    setSessionActive(true);
    setPaused(false);
    setPhaseIdx(0);
    setPhaseRemaining(phases[0].durationSeconds);
    setTotalElapsed(0);
    setCompletedMoveIds([...phases[0].movementIds]);
    if (!audioPlaying) {
      toggleAudioPlayback();
    }
    speakPhaseCue(0);
  };

  useEffect(() => {
    if (!sessionActive || paused) return;
    const timer = window.setInterval(() => {
      setTotalElapsed((t) => t + 1);
      setPhaseRemaining((rem) => {
        if (rem <= 1) {
          if (phaseIdx < phases.length - 1) {
            const nextIdx = phaseIdx + 1;
            setPhaseIdx(nextIdx);
            setCompletedMoveIds((prev) => Array.from(new Set([...prev, ...phases[nextIdx].movementIds])));
            speakPhaseCue(nextIdx);
            return phases[nextIdx].durationSeconds;
          } else {
            setPaused(true);
            audioEngine.speak('Session complete. Rest in calm stillness and log your verified practice.', language);
            return 0;
          }
        }
        return rem - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionActive, paused, phaseIdx, phases]);

  const handleSkipPhase = () => {
    if (phaseIdx < phases.length - 1) {
      const nextIdx = phaseIdx + 1;
      setPhaseIdx(nextIdx);
      setPhaseRemaining(phases[nextIdx].durationSeconds);
      setCompletedMoveIds((prev) => Array.from(new Set([...prev, ...phases[nextIdx].movementIds])));
      speakPhaseCue(nextIdx);
    }
  };

  const handleFinishAndLog = async () => {
    setSaving(true);
    audioEngine.stopSpeech();
    try {
      const res = await recordPracticeSession({
        mode: 'guided',
        goal: goalId,
        targetMinutes: durationMinutes,
        durationSeconds: totalElapsed,
        movementIds: completedMoveIds.length > 0 ? completedMoveIds : ['yang-01'],
      });
      if (res.saved) {
        setSessionActive(false);
        setTotalElapsed(0);
      } else if (res.reason) {
        showToast(res.reason);
      }
    } finally {
      setSaving(false);
    }
  };

  const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  if (!sessionActive) {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
            Intelligent Guided Practice
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">Design Your Session</h1>
          <p className="mt-1 text-sm opacity-75">
            Every guided session balances breathing preparation, joint warm-up, form study, continuous flow, balance, and cooldown.
          </p>
        </div>

        {/* Duration Picker */}
        <section className="surface-card rounded-2xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="h-4 w-4 text-[#C6A15B]" /> Session Duration
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {DURATIONS.map((mins) => (
              <button
                key={mins}
                id={`guided-dur-${mins}`}
                type="button"
                onClick={() => setDurationMinutes(mins)}
                className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                  durationMinutes === mins
                    ? 'bg-[#1B4332] text-[#F7F4EC] shadow-md'
                    : 'border border-current/15 hover:border-[#2D6A4F]'
                }`}
              >
                {mins} min
              </button>
            ))}
          </div>
        </section>

        {/* Goal Selector */}
        <section className="surface-card rounded-2xl p-6">
          <h2 className="font-display text-2xl font-semibold">Select Your Training Goal</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PRACTICE_GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGoalId(g.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  goalId === g.id
                    ? 'border-[#2D6A4F] bg-[#2D6A4F]/10 ring-1 ring-[#2D6A4F]'
                    : 'border-current/10 hover:border-[#C6A15B]'
                }`}
              >
                <div className="text-sm font-semibold">{g.label}</div>
                <div className="mt-1 text-xs opacity-70">{g.tagline}</div>
              </button>
            ))}
          </div>
        </section>

        {/* 6-Phase Session Preview */}
        <section className="surface-card rounded-2xl p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-2xl font-semibold">{durationMinutes}-Minute Session Flow</h2>
              <p className="text-xs opacity-70">Proportional 6-stage Tai Chi structure with synchronized 3D instructor & voice coaching.</p>
            </div>
            <button
              id="guided-begin-btn"
              type="button"
              onClick={handleStartSession}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2D6A4F] px-7 py-3 text-sm font-semibold text-[#F7F4EC] shadow-md transition hover:bg-[#1B4332]"
            >
              <Play className="h-4 w-4 fill-current text-[#C6A15B]" />
              <span>Begin Guided Practice</span>
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {phases.map((p, i) => (
              <div key={p.id} className="rounded-xl border border-current/10 p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#2D6A4F] dark:text-[#C6A15B]">
                  <span>
                    Stage {i + 1}: {p.title}
                  </span>
                  <span>{Math.round(p.durationSeconds / 60)} min</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed opacity-75">{p.description}</p>
              </div>
            ))}
          </div>
        </section>
      </motion.div>
    );
  }

  // Active Guided Practice Session View
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      <div className="rounded-3xl bg-[#1B4332] p-5 text-[#F7F4EC] shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold tracking-wider text-[#C6A15B] uppercase">
              Stage {phaseIdx + 1} of {phases.length} · {currentPhase.title}
            </div>
            <h1 className="font-display text-2xl font-semibold md:text-3xl">
              {currentMovement.name}{' '}
              <span className="font-chinese text-xl text-[#C6A15B]">{currentMovement.chineseName}</span>
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[10px] tracking-wider uppercase opacity-70">Phase Remaining</div>
              <div className="font-mono text-2xl font-bold text-[#C6A15B]">{fmt(phaseRemaining)}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] tracking-wider uppercase opacity-70">Verified Active</div>
              <div className="font-mono text-2xl font-bold">{fmt(totalElapsed)}</div>
            </div>
          </div>
        </div>

        {/* Phase Progress Pills */}
        <div className="mt-4 grid grid-cols-6 gap-1.5">
          {phases.map((p, idx) => (
            <div
              key={p.id}
              className={`h-1.5 rounded-full ${
                idx < phaseIdx ? 'bg-[#C6A15B]' : idx === phaseIdx ? 'bg-[#F7F4EC]' : 'bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="surface-card relative h-[420px] overflow-hidden rounded-3xl lg:col-span-2">
          <TaiChiInstructor3D
            poseKey={currentMovement.poseKey}
            playing={!paused}
            speed={0.7}
            loop={true}
            mirrorMode={true}
            cameraPreset="front"
            studioTheme={studioTheme}
            showOverlays={true}
            progressRef={progressRef}
            stepLoopRange={null}
            onProgressTick={(_, __, b) => setBreathState(b)}
          />
          <div className="pointer-events-none absolute top-3.5 left-3.5 rounded-full bg-[#111916]/80 px-3.5 py-1.5 text-xs font-semibold text-[#F7F4EC] backdrop-blur-md">
            <span className="inline-flex items-center gap-1.5">
              <Wind className="h-3.5 w-3.5 text-[#C6A15B]" />
              {breathState === 'inhale' ? 'Slow Nasal Inhale' : breathState === 'exhale' ? 'Calm Full Exhale' : 'Centered Stillness'}
            </span>
          </div>
        </div>

        <div className="surface-card flex flex-col justify-between space-y-4 rounded-2xl p-5">
          <div className="space-y-3">
            <h2 className="font-display text-xl font-semibold">Instructor Guidance</h2>
            <p className="text-xs leading-relaxed opacity-85">{currentPhase.description}</p>
            <div className="rounded-xl bg-[#2D6A4F]/10 p-3.5 text-xs leading-relaxed">
              {language === 'hi'
                ? currentPhase.voicePromptHi
                : language === 'hinglish'
                  ? currentPhase.voicePromptHinglish
                  : currentPhase.voicePromptEn}
            </div>
            <button
              type="button"
              onClick={() => speakPhaseCue(phaseIdx)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D6A4F] hover:underline dark:text-[#C6A15B]"
            >
              <Volume2 className="h-3.5 w-3.5" /> Repeat Spoken Cue
            </button>
          </div>

          <div className="space-y-2.5 border-t border-current/10 pt-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                id="guided-pause-resume"
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2D6A4F] py-2.5 text-xs font-semibold text-[#F7F4EC]"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span>{paused ? 'Resume' : 'Pause'}</span>
              </button>
              <button
                id="guided-next-phase"
                type="button"
                disabled={phaseIdx >= phases.length - 1}
                onClick={handleSkipPhase}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-current/15 py-2.5 text-xs font-semibold disabled:opacity-40"
              >
                <SkipForward className="h-3.5 w-3.5" /> Next Stage
              </button>
            </div>

            <button
              id="guided-complete-btn"
              type="button"
              disabled={saving || totalElapsed < 30}
              onClick={handleFinishAndLog}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6A15B] py-2.5 text-xs font-bold text-[#111916] transition hover:bg-[#d5b36d] disabled:opacity-45"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {saving
                  ? 'Logging Verified Session...'
                  : totalElapsed < 30
                    ? `Practice ${30 - totalElapsed}s to Log`
                    : 'Complete & Save Session'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                setSessionActive(false);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs opacity-70 hover:opacity-100"
            >
              <Square className="h-3 w-3" /> Exit Without Saving
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
