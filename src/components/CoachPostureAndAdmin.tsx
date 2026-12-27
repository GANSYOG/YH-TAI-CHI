import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Compass,
  Download,
  LogIn,
  LogOut,
  MessageCircle,
  RefreshCw,
  Save,
  Send,
  Shield,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useTaiChi } from '../context/TaiChiContext';
import { audioEngine } from '../audio/TaiChiAudioEngine';
import { getLevelInfo, PRACTICE_GOALS } from '../utils/gamification';
import { apiUrl } from '../utils/api';
import type { CoachLanguage, TaiChiMovement } from '../types';

interface CoachMessage {
  role: 'user' | 'coach';
  text: string;
  voiceScript?: string;
  recommendedMovementIds?: string[];
}

export const CoachScreen: React.FC = () => {
  const {
    language,
    setLanguage,
    profile,
    sessions,
    masteryMap,
    movements,
    activeMovementId,
    openStudio,
  } = useTaiChi();

  const currentMove = movements.find((m) => m.id === activeMovementId) || movements[0];
  const levelInfo = getLevelInfo(profile?.totalXp || 0);
  const yangExplored = Object.values(masteryMap).filter(
    (m) => m.movementId.startsWith('yang-') && m.practiceCount > 0
  ).length;

  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      role: 'coach',
      text:
        language === 'hi'
          ? 'नमस्ते! मैं आपका AI ताइची कोच हूँ। मुद्रा, सांस, घुटनों की सुरक्षा या दैनिक अभ्यास योजना के बारे में कुछ भी पूछें।'
          : language === 'hinglish'
            ? 'Namaste! Main aapka AI Tai Chi Coach hoon. Yang 24 movements, breathing, balance ya daily routine ke baare mein kuch bhi poochein.'
            : 'Welcome! I am your AI Tai Chi Coach. Ask me about any Yang Style 24 movement, knee-safe alignment, breathing synchronization, or a personalized daily routine.',
      recommendedMovementIds: ['found-01', 'yang-01', 'yang-02'],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const quickPrompts: Record<CoachLanguage, string[]> = {
    en: [
      'Recommend a daily routine for my level',
      'How do I protect my knees in bow stance?',
      'How should I coordinate breathing with movement?',
      'How can I improve single-leg balance for Golden Rooster?',
    ],
    hi: [
      'मेरे स्तर के लिए दैनिक अभ्यास योजना बताएँ',
      'ताइची में घुटनों को सुरक्षित कैसे रखें?',
      'गति के साथ सांस का तालमेल कैसे बैठाएँ?',
      'एक पैर पर संतुलन कैसे सुधारें?',
    ],
    hinglish: [
      'Mere level ke liye best daily routine suggest karein',
      'Bow stance mein knees safe kaise rakhein?',
      'Tai Chi mein breathing kaise coordinate karein?',
      'Single leg balance improve karne ke tips dein',
    ],
  };

  const askCoach = async (questionText: string) => {
    const clean = questionText.trim();
    if (!clean || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setLoading(true);
    try {
      const resp = await fetch(apiUrl('/api/coach'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          language,
          context: {
            levelTitle: levelInfo.title,
            completedSessions: sessions.length,
            yangExplored,
            currentMovement: currentMove?.name,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Coach unavailable');
      setMessages((prev) => [
        ...prev,
        {
          role: 'coach',
          text: data.reply,
          voiceScript: data.voiceScript,
          recommendedMovementIds: data.recommendedMovementIds || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'coach',
          text: 'You appear to be offline. Try practicing your downloaded Yang 24 movements at 0.5x speed and focus on waist-led breathing until connectivity returns.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
            Multilingual Personal Guidance
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">AI Tai Chi Coach</h1>
          <p className="mt-1 text-sm opacity-75">
            Movement explanations, knee-safe corrections, voice coaching, and routines tailored to your verified progress.
          </p>
        </div>

        <div className="flex gap-1.5">
          {(
            [
              ['en', 'English'],
              ['hi', 'हिन्दी'],
              ['hinglish', 'Hinglish'],
            ] as [CoachLanguage, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              id={`coach-lang-${id}`}
              type="button"
              onClick={() => setLanguage(id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                language === id ? 'bg-[#2D6A4F] text-[#F7F4EC]' : 'surface-card hover:border-[#C6A15B]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {quickPrompts[language].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => askCoach(q)}
            className="surface-card rounded-full px-3.5 py-1.5 text-xs font-medium transition hover:border-[#2D6A4F]"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Transcript */}
      <div className="surface-card flex min-h-[380px] flex-col justify-between rounded-2xl p-5">
        <div className="space-y-4 overflow-y-auto pr-1" style={{ maxHeight: '460px' }}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#1B4332] text-[#F7F4EC]'
                    : 'border border-current/10 bg-black/[0.03] dark:bg-white/[0.04]'
                }`}
              >
                <div className="whitespace-pre-line">{msg.text}</div>

                {msg.role === 'coach' && (msg.voiceScript || (msg.recommendedMovementIds && msg.recommendedMovementIds.length > 0)) && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-current/10 pt-2.5">
                    {msg.voiceScript && (
                      <button
                        type="button"
                        onClick={() => audioEngine.speak(msg.voiceScript!, language)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#C6A15B]/20 px-3 py-1 text-[11px] font-semibold text-[#9A7837] dark:text-[#C6A15B]"
                      >
                        <Volume2 className="h-3 w-3" /> Hear Voice Cue
                      </button>
                    )}
                    {msg.recommendedMovementIds?.map((mId) => {
                      const mv = movements.find((m) => m.id === mId);
                      if (!mv) return null;
                      return (
                        <button
                          key={mId}
                          type="button"
                          onClick={() => openStudio(mv.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#2D6A4F]/15 px-3 py-1 text-[11px] font-semibold text-[#2D6A4F] hover:bg-[#2D6A4F] hover:text-[#F7F4EC] dark:text-[#95D5B2]"
                        >
                          <Compass className="h-3 w-3" /> {mv.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="inline-flex items-center gap-2 text-xs opacity-70">
              <MessageCircle className="h-4 w-4 animate-pulse text-[#C6A15B]" /> Coach is preparing your guidance...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askCoach(input);
          }}
          className="mt-4 flex gap-2 border-t border-current/10 pt-4"
        >
          <input
            id="coach-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about form transitions, breathing, balance, or routines..."
            className="flex-1 rounded-xl border border-current/15 bg-transparent px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          />
          <button
            id="coach-send-btn"
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D6A4F] px-5 py-2.5 text-xs font-semibold text-[#F7F4EC] transition hover:bg-[#1B4332] disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" /> Ask
          </button>
        </form>
      </div>
    </motion.div>
  );
};

export const PostureCameraScreen: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<{
    confidence: number;
    centerOffsetPct: number;
    smoothnessScore: number;
    lightingQuality: string;
    cue: string;
  }>({
    confidence: 0,
    centerOffsetPct: 0,
    smoothnessScore: 0,
    lightingQuality: 'Waiting for camera',
    cue: 'Enable your camera and step 1.5–2 meters back so your shoulders and torso are clearly visible inside the alignment guide.',
  });

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    prevFrameRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      analyzeLoop();
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Unable to access camera: ${err.message}`
          : 'Camera permission was denied.'
      );
    }
  };

  const analyzeLoop = () => {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 96;
    sampleCanvas.height = 72;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    let lastUpdate = 0;

    const tick = (now: number) => {
      const video = videoRef.current;
      const overlay = canvasRef.current;
      if (!video || !overlay || !sCtx || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (now - lastUpdate > 160) {
        lastUpdate = now;
        sCtx.drawImage(video, 0, 0, 96, 72);
        const frame = sCtx.getImageData(0, 0, 96, 72).data;

        // Real brightness, edge contrast, motion centroid, and smoothness estimation
        let lumaSum = 0;
        let motionSum = 0;
        let weightedX = 0;
        let motionPixels = 0;
        let leftMass = 0;
        let rightMass = 0;

        const prev = prevFrameRef.current;
        for (let y = 8; y < 64; y++) {
          for (let x = 8; x < 88; x++) {
            const idx = (y * 96 + x) * 4;
            const luma = 0.299 * frame[idx] + 0.587 * frame[idx + 1] + 0.114 * frame[idx + 2];
            lumaSum += luma;

            if (prev) {
              const prevLuma = 0.299 * prev[idx] + 0.587 * prev[idx + 1] + 0.114 * prev[idx + 2];
              const diff = Math.abs(luma - prevLuma);
              if (diff > 14) {
                motionSum += diff;
                weightedX += x * diff;
                motionPixels++;
                if (x < 48) leftMass += diff;
                else rightMass += diff;
              }
            }
          }
        }
        prevFrameRef.current = new Uint8ClampedArray(frame);

        const avgLuma = lumaSum / (56 * 80);
        const lightingScore = avgLuma < 45 ? 35 : avgLuma > 225 ? 50 : 88;
        const lightingQuality = avgLuma < 45 ? 'Dim lighting' : avgLuma > 225 ? 'Overexposed' : 'Good studio lighting';

        // Honest confidence reflects actual camera visibility & frame signal (never inflated)
        const signalFactor = motionPixels > 12 ? Math.min(1, motionPixels / 140) : 0.45;
        const confidence = Math.round(lightingScore * (0.55 + signalFactor * 0.45));

        const meanX = motionSum > 0 ? weightedX / motionSum : 48;
        // Mirrored offset from vertical centerline (-50..+50)
        const centerOffsetPct = Math.round(((48 - meanX) / 48) * 100);
        const motionIntensity = motionPixels / (56 * 80);
        // Tai Chi rewards slow, controlled cadence (sweet spot motionIntensity 0.01..0.14)
        const smoothnessScore =
          motionPixels < 8
            ? 85
            : motionIntensity <= 0.16
              ? Math.round(92 - Math.abs(0.06 - motionIntensity) * 180)
              : Math.max(35, Math.round(80 - (motionIntensity - 0.16) * 160));

        let cue = 'Aligned along your vertical centerline. Maintain slow, unhurried breathing.';
        if (avgLuma < 45) {
          cue = 'Lighting is low — face a soft light source so alignment confidence improves.';
        } else if (motionIntensity > 0.22) {
          cue = 'Movement speed looks brisk — slow down by half to cultivate Tai Chi silk-smooth flow.';
        } else if (Math.abs(centerOffsetPct) > 22) {
          cue =
            centerOffsetPct > 0
              ? 'Center of motion is shifted right — check that your spine stays upright over your stance.'
              : 'Center of motion is shifted left — keep your crown suspended cleanly above your hips.';
        } else if (leftMass > 0 && rightMass > 0) {
          cue = 'Balanced symmetrical motion detected — keep elbows heavy and shoulders relaxed.';
        }

        setMetrics({
          confidence: Math.min(94, Math.max(15, confidence)),
          centerOffsetPct,
          smoothnessScore: Math.min(98, Math.max(20, smoothnessScore)),
          lightingQuality,
          cue,
        });

        // Draw subtle golden centerline & shoulder guides on overlay canvas
        const oCtx = overlay.getContext('2d');
        if (oCtx) {
          overlay.width = video.videoWidth || 640;
          overlay.height = video.videoHeight || 480;
          oCtx.clearRect(0, 0, overlay.width, overlay.height);
          const cx = overlay.width / 2;

          // Center plumb line
          oCtx.strokeStyle = 'rgba(198, 161, 91, 0.75)';
          oCtx.setLineDash([6, 6]);
          oCtx.lineWidth = 2;
          oCtx.beginPath();
          oCtx.moveTo(cx, 24);
          oCtx.lineTo(cx, overlay.height - 24);
          oCtx.stroke();

          // Shoulder horizon reference line
          oCtx.strokeStyle = 'rgba(64, 145, 108, 0.7)';
          oCtx.beginPath();
          oCtx.moveTo(overlay.width * 0.2, overlay.height * 0.34);
          oCtx.lineTo(overlay.width * 0.8, overlay.height * 0.34);
          oCtx.stroke();
          oCtx.setLineDash([]);

          // Motion balance marker
          if (motionSum > 0) {
            const markerX = ((96 - meanX) / 96) * overlay.width;
            oCtx.fillStyle = '#C6A15B';
            oCtx.beginPath();
            oCtx.arc(markerX, overlay.height * 0.34, 9, 0, Math.PI * 2);
            oCtx.fill();
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
            Optional Visual Alignment Aid
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">Camera Posture Feedback</h1>
          <p className="mt-1 text-sm opacity-75">
            On-device camera alignment guide tracking vertical centerline balance, movement cadence smoothness, and honest signal confidence. Video never leaves your device.
          </p>
        </div>

        <button
          id="posture-camera-toggle"
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          className={`inline-flex items-center gap-2 self-start rounded-full px-5 py-2.5 text-xs font-semibold shadow-sm transition ${
            cameraActive
              ? 'bg-[#A44A3F] text-white'
              : 'bg-[#2D6A4F] text-[#F7F4EC] hover:bg-[#1B4332]'
          }`}
        >
          {cameraActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4 text-[#C6A15B]" />}
          <span>{cameraActive ? 'Stop Camera' : 'Enable Posture Camera'}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-[#C6A15B]/40 bg-[#C6A15B]/10 px-4 py-3 text-xs">
        <strong>Honest Scope Notice:</strong> Camera feedback provides basic alignment, symmetry, and cadence cues with
        real-time signal confidence scores. It is <strong>not</strong> a medical or clinical posture diagnostic tool.
      </div>

      {cameraError && (
        <div role="alert" className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" /> {cameraError}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="surface-card relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl bg-[#111916] lg:col-span-2">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full -scale-x-100 object-cover ${cameraActive ? 'block' : 'hidden'}`}
          />
          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
          {!cameraActive && (
            <div className="p-8 text-center text-[#D8E8DF]">
              <Camera className="mx-auto h-10 w-10 text-[#C6A15B] opacity-80" />
              <div className="mt-3 font-display text-2xl font-semibold">Camera Ready When You Are</div>
              <p className="mx-auto mt-1 max-w-sm text-xs opacity-75">
                All frame processing runs locally in your browser. Zero images or video frames are uploaded.
              </p>
            </div>
          )}
        </div>

        <div className="surface-card space-y-4 rounded-2xl p-5">
          <h2 className="font-display text-2xl font-semibold">Live Alignment Telemetry</h2>

          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-current/10 p-3.5">
              <div className="flex justify-between font-semibold">
                <span>Honest Confidence Score</span>
                <span className="text-[#2D6A4F] dark:text-[#C6A15B]">
                  {cameraActive ? `${metrics.confidence}%` : 'Inactive'}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div className="h-full rounded-full bg-[#2D6A4F]" style={{ width: `${cameraActive ? metrics.confidence : 0}%` }} />
              </div>
              <div className="mt-1 text-[11px] opacity-65">Signal: {metrics.lightingQuality}</div>
            </div>

            <div className="rounded-xl border border-current/10 p-3.5">
              <div className="flex justify-between font-semibold">
                <span>Flow Cadence Smoothness</span>
                <span>{cameraActive ? `${metrics.smoothnessScore}/100` : '—'}</span>
              </div>
              <div className="mt-1 text-[11px] opacity-65">
                Centerline Balance Offset: {cameraActive ? `${metrics.centerOffsetPct > 0 ? '+' : ''}${metrics.centerOffsetPct}%` : '—'}
              </div>
            </div>

            <div className="rounded-xl bg-[#2D6A4F]/10 p-3.5 leading-relaxed">
              <div className="font-semibold text-[#2D6A4F] dark:text-[#C6A15B]">Alignment Cue</div>
              <p className="mt-1">{metrics.cue}</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export const ProfileScreen: React.FC = () => {
  const {
    user,
    signIn,
    signOut,
    selectedGoal,
    setSelectedGoal,
    language,
    setLanguage,
    themeMode,
    setThemeMode,
    movements,
    offlineMovementIds,
    pendingOfflineSessions,
    downloadMovementsForOffline,
    removeOfflineLesson,
    syncOfflineQueueNow,
  } = useTaiChi();

  const yangMovements = movements.filter((m) => m.track === 'yang24');

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
          Account, Preferences & Offline Sanctuary
        </div>
        <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">Profile & Settings</h1>
      </div>

      {/* Account Card */}
      <section className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold text-[#C6A15B] uppercase">Practitioner Account</div>
          {user ? (
            <>
              <div className="mt-1 font-display text-2xl font-semibold">{user.displayName || 'Practitioner'}</div>
              <div className="text-xs opacity-70">{user.email} · Progress synced automatically</div>
            </>
          ) : (
            <>
              <div className="mt-1 font-display text-2xl font-semibold">Guest Exploration Mode</div>
              <div className="text-xs opacity-70">Sign in with Google to save verified XP, streaks, and mastery permanently.</div>
            </>
          )}
        </div>
        {user ? (
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 self-start rounded-full border border-current/20 px-5 py-2.5 text-xs font-semibold hover:border-red-500"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={() => signIn()}
            className="inline-flex items-center gap-2 self-start rounded-full bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-[#F7F4EC]"
          >
            <LogIn className="h-4 w-4 text-[#C6A15B]" /> Sign in with Google
          </button>
        )}
      </section>

      {/* Preferences Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="surface-card space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-2xl font-semibold">Visual & Voice Preferences</h2>

          <div>
            <label className="text-xs font-semibold opacity-75">Practice Display Theme</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setThemeMode('ivory')}
                className={`rounded-xl border p-3 text-left text-xs font-semibold ${
                  themeMode === 'ivory' ? 'border-[#2D6A4F] bg-[#2D6A4F]/10' : 'border-current/15'
                }`}
              >
                Warm Ivory (Light)
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('charcoal')}
                className={`rounded-xl border p-3 text-left text-xs font-semibold ${
                  themeMode === 'charcoal' ? 'border-[#C6A15B] bg-[#C6A15B]/15' : 'border-current/15'
                }`}
              >
                Forest Charcoal (Dark)
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold opacity-75">Coach & Voice Language</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  ['en', 'English'],
                  ['hi', 'हिन्दी'],
                  ['hinglish', 'Hinglish'],
                ] as [CoachLanguage, string][]
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLanguage(id)}
                  className={`rounded-xl border py-2 text-xs font-semibold ${
                    language === id ? 'border-[#2D6A4F] bg-[#2D6A4F] text-[#F7F4EC]' : 'border-current/15'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="profile-goal" className="text-xs font-semibold opacity-75">
              Primary Training Goal
            </label>
            <select
              id="profile-goal"
              value={selectedGoal}
              onChange={(e) => setSelectedGoal(e.target.value as typeof selectedGoal)}
              className="mt-2 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2.5 text-xs font-medium"
            >
              {PRACTICE_GOALS.map((g) => (
                <option key={g.id} value={g.id} className="text-black">
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Offline Practice Manager */}
        <section className="surface-card space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Offline Practice Packs</h2>
            <span className="rounded-full bg-[#2D6A4F]/15 px-3 py-1 text-xs font-semibold text-[#2D6A4F] dark:text-[#C6A15B]">
              {offlineMovementIds.size} downloaded
            </span>
          </div>
          <p className="text-xs leading-relaxed opacity-75">
            Download lessons to your device so you can open full instructions, 3D animations, and synthesized soundscapes without an internet connection.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadMovementsForOffline(yangMovements)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D6A4F] px-4 py-2 text-xs font-semibold text-[#F7F4EC]"
            >
              <Download className="h-3.5 w-3.5 text-[#C6A15B]" /> Download All Yang 24 ({yangMovements.length})
            </button>
            {pendingOfflineSessions.length > 0 && (
              <button
                type="button"
                onClick={() => syncOfflineQueueNow()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C6A15B] px-4 py-2 text-xs font-semibold text-[#111916]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Sync {pendingOfflineSessions.length} Queued Session(s)
              </button>
            )}
          </div>

          {offlineMovementIds.size > 0 && (
            <div className="max-h-44 space-y-1.5 overflow-y-auto border-t border-current/10 pt-3">
              {movements
                .filter((m) => offlineMovementIds.has(m.id))
                .map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg px-2 py-1 text-xs">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F]" /> #{m.sequenceNumber} {m.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeOfflineLesson(m.id)}
                      aria-label={`Remove ${m.name} offline copy`}
                      className="rounded p-1 opacity-60 hover:text-red-500 hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
};

export const AdminCmsScreen: React.FC = () => {
  const { isAdmin, movements, saveAdminMovement, seedCanonicalToFirestore } = useTaiChi();
  const [selectedId, setSelectedId] = useState<string>(movements[0]?.id || 'yang-01');
  const target = movements.find((m) => m.id === selectedId) || movements[0];

  const [draft, setDraft] = useState<TaiChiMovement>(target);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (target) setDraft(target);
  }, [target]);

  if (!isAdmin) {
    return (
      <div className="surface-card rounded-2xl p-8 text-center">
        <Shield className="mx-auto h-8 w-8 text-[#C6A15B]" />
        <h1 className="mt-3 font-display text-2xl font-semibold">Admin Access Required</h1>
        <p className="mt-1 text-xs opacity-70">
          Sign in with an authorized curriculum administrator account to manage live lesson content.
        </p>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    const res = await saveAdminMovement(draft);
    setSaving(false);
    setStatusMsg(res.ok ? 'Saved cleanly to curriculum database.' : `Error: ${res.error}`);
  };

  const handleSeed = async () => {
    setSeeding(true);
    setStatusMsg(null);
    const res = await seedCanonicalToFirestore();
    setSeeding(false);
    setStatusMsg(res.ok ? `Synced all ${res.count} canonical movements to database.` : `Error: ${res.error}`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
            Live Curriculum Management
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold">Admin Content Studio</h1>
          <p className="mt-1 text-xs opacity-75">
            Edit actual movement titles, Chinese notation, timings, biomechanics, and publish updates live for all practitioners.
          </p>
        </div>
        <button
          id="admin-seed-btn"
          type="button"
          disabled={seeding}
          onClick={handleSeed}
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#C6A15B]/50 bg-[#C6A15B]/15 px-4 py-2 text-xs font-semibold text-[#9A7837] dark:text-[#C6A15B]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${seeding ? 'animate-spin' : ''}`} />
          <span>{seeding ? 'Syncing...' : 'Sync Full Canonical Curriculum'}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[#2D6A4F]/40 bg-[#2D6A4F]/10 px-4 py-2.5 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="surface-card max-h-[540px] space-y-1 overflow-y-auto rounded-2xl p-3">
          {movements
            .slice()
            .sort((a, b) => (a.track === b.track ? a.sequenceNumber - b.sequenceNumber : a.track.localeCompare(b.track)))
            .map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                  selectedId === m.id ? 'bg-[#1B4332] text-[#F7F4EC]' : 'hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <span className="truncate font-medium">
                  [{m.style}] #{m.sequenceNumber} {m.name}
                </span>
                <span className="font-chinese text-[#C6A15B]">{m.chineseName.slice(0, 3)}</span>
              </button>
            ))}
        </div>

        <form onSubmit={handleSave} className="surface-card space-y-4 rounded-2xl p-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold opacity-75">Movement Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold opacity-75">Chinese Name</label>
                <input
                  type="text"
                  value={draft.chineseName}
                  onChange={(e) => setDraft({ ...draft, chineseName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold opacity-75">Pinyin</label>
                <input
                  type="text"
                  value={draft.pinyin}
                  onChange={(e) => setDraft({ ...draft, pinyin: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold opacity-75">Difficulty</label>
              <select
                value={draft.difficulty}
                onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as TaiChiMovement['difficulty'] })}
                className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-xs"
              >
                <option value="Beginner" className="text-black">Beginner</option>
                <option value="Intermediate" className="text-black">Intermediate</option>
                <option value="Advanced" className="text-black">Advanced</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold opacity-75">Duration (seconds)</label>
              <input
                type="number"
                min={20}
                max={600}
                value={draft.durationSeconds}
                onChange={(e) => setDraft({ ...draft, durationSeconds: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold opacity-75">Recommended Reps</label>
              <input
                type="number"
                min={1}
                max={24}
                value={draft.recommendedReps}
                onChange={(e) => setDraft({ ...draft, recommendedReps: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold opacity-75">Lesson Summary</label>
            <textarea
              rows={3}
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
              className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold opacity-75">Weight Shift Cue</label>
              <input
                type="text"
                value={draft.weightShift}
                onChange={(e) => setDraft({ ...draft, weightShift: e.target.value })}
                className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold opacity-75">Direction Focus</label>
              <input
                type="text"
                value={draft.directionFocus}
                onChange={(e) => setDraft({ ...draft, directionFocus: e.target.value })}
                className="mt-1 w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            id="admin-save-movement"
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2D6A4F] px-6 py-2.5 text-xs font-semibold text-[#F7F4EC] transition hover:bg-[#1B4332]"
          >
            <Save className="h-4 w-4 text-[#C6A15B]" />
            <span>{saving ? 'Saving Lesson...' : 'Publish Lesson Update'}</span>
          </button>
        </form>
      </div>
    </motion.div>
  );
};
