import React from 'react';
import { motion } from 'framer-motion';
import { Music, Pause, Play, Volume2, VolumeX, Waves } from 'lucide-react';
import { useTaiChi } from '../context/TaiChiContext';
import { audioEngine } from '../audio/TaiChiAudioEngine';
import type { MusicCategoryId } from '../types';

const CATEGORIES: { id: MusicCategoryId; title: string; subtitle: string }[] = [
  {
    id: 'chinese_instrumental',
    title: 'Peaceful Chinese Instrumental',
    subtitle: 'Plucked D-major pentatonic Guzheng harp arpeggios with soft acoustic shimmer',
  },
  {
    id: 'bamboo_flute',
    title: 'Soft Bamboo Flute',
    subtitle: 'Breath-modulated Xiao & Dizi melodic phrasing over a warm harmonic bed',
  },
  {
    id: 'nature_water',
    title: 'Nature Ambience & Flowing Water',
    subtitle: 'Filtered mountain stream water flow with occasional gentle wind chimes',
  },
  {
    id: 'meditation',
    title: 'Gentle Meditation Soundscapes',
    subtitle: 'Resonant Tibetan singing bowls and deeply calming overtone harmonics',
  },
  {
    id: 'uplifting_focus',
    title: 'Uplifting Focus Music',
    subtitle: 'Warm rhythmic pentatonic kalimba phrasing to sustain mindful morning energy',
  },
  {
    id: 'silent',
    title: 'Silent Practice (Guided Voice Only)',
    subtitle: 'Zero background music — crystal-clear spoken Tai Chi coaching only',
  },
];

export const AudioSettingsScreen: React.FC = () => {
  const { audioSettings, audioPlaying, updateAudioSettings, toggleAudioPlayback, language } = useTaiChi();

  const handleSelectCategory = (id: MusicCategoryId) => {
    updateAudioSettings({ category: id, musicEnabled: id !== 'silent' });
    if (id !== 'silent' && !audioPlaying) {
      toggleAudioPlayback();
    }
  };

  const handleTestVoiceDucking = () => {
    const sample =
      language === 'hi'
        ? 'ध्यान दें कि मार्गदर्शन बोलते समय संगीत अपने आप धीमा हो जाता है ताकि आपकी एकाग्रता बनी रहे।'
        : language === 'hinglish'
          ? 'Notice karein jab instructor bolta hai, background music smoothly soft ho jaata hai taaki voice bilkul clear rahe.'
          : 'Notice how the background soundscape smoothly lowers whenever your instructor speaks, so voice guidance always stays crystal clear.';
    audioEngine.speak(sample, language);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold tracking-[0.2em] text-[#C6A15B] uppercase">
            Integrated Acoustic Engine
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold md:text-4xl">Music & Focus Mode</h1>
          <p className="mt-1 text-sm opacity-75">
            Real-time synthesized meditative soundscapes with independent channels, smooth fade-in/out, and automatic voice ducking.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            id="audio-master-toggle"
            type="button"
            onClick={toggleAudioPlayback}
            className="inline-flex items-center gap-2 rounded-full bg-[#2D6A4F] px-5 py-2.5 text-xs font-semibold text-[#F7F4EC] shadow-md transition hover:bg-[#1B4332]"
          >
            {audioPlaying ? <Pause className="h-4 w-4 text-[#C6A15B]" /> : <Play className="h-4 w-4 fill-current text-[#C6A15B]" />}
            <span>{audioPlaying ? 'Fade Out & Pause' : 'Fade In Soundscape'}</span>
          </button>
          <button
            id="audio-test-voice"
            type="button"
            onClick={handleTestVoiceDucking}
            className="surface-card inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
          >
            <Volume2 className="h-4 w-4 text-[#C6A15B]" />
            <span>Test Voice Clarity</span>
          </button>
        </div>
      </div>

      {/* Soundscape Categories */}
      <section className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((cat) => {
          const active = audioSettings.category === cat.id;
          return (
            <button
              key={cat.id}
              id={`music-cat-${cat.id}`}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              className={`rounded-2xl border p-5 text-left transition ${
                active
                  ? 'border-[#2D6A4F] bg-[#1B4332] text-[#F7F4EC] shadow-md'
                  : 'surface-card hover:border-[#C6A15B]'
              }`}
            >
              <div className="flex items-center justify-between">
                <Music className={`h-4 w-4 ${active ? 'text-[#C6A15B]' : 'text-[#2D6A4F]'}`} />
                {active && (
                  <span className="rounded-full bg-[#C6A15B] px-2.5 py-0.5 text-[10px] font-bold text-[#111916]">
                    ACTIVE
                  </span>
                )}
              </div>
              <div className="mt-3 font-display text-xl font-semibold">{cat.title}</div>
              <p className={`mt-1 text-xs leading-relaxed ${active ? 'text-[#D8E8DF]' : 'opacity-70'}`}>
                {cat.subtitle}
              </p>
            </button>
          );
        })}
      </section>

      {/* Independent Mixer Controls */}
      <section className="surface-card rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <Waves className="h-5 w-5 text-[#C6A15B]" />
          <h2 className="font-display text-2xl font-semibold">Independent Audio Mixer</h2>
        </div>
        <p className="mt-1 text-xs opacity-70">
          Voice ducking is always enabled: music lowers gently whenever spoken instructions play.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>Music Volume</span>
              <span>{Math.round(audioSettings.musicVolume * 100)}%</span>
            </div>
            <input
              id="slider-music-vol"
              type="range"
              min={0}
              max={100}
              value={Math.round(audioSettings.musicVolume * 100)}
              onChange={(e) => updateAudioSettings({ musicVolume: Number(e.target.value) / 100 })}
              className="taichi-slider w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>Voice Instruction Volume</span>
              <span>{Math.round(audioSettings.voiceVolume * 100)}%</span>
            </div>
            <input
              id="slider-voice-vol"
              type="range"
              min={0}
              max={100}
              value={Math.round(audioSettings.voiceVolume * 100)}
              onChange={(e) => updateAudioSettings({ voiceVolume: Number(e.target.value) / 100 })}
              className="taichi-slider w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>Nature & Water Ambience</span>
              <span>{Math.round(audioSettings.natureVolume * 100)}%</span>
            </div>
            <input
              id="slider-nature-vol"
              type="range"
              min={0}
              max={100}
              value={Math.round(audioSettings.natureVolume * 100)}
              onChange={(e) => updateAudioSettings({ natureVolume: Number(e.target.value) / 100 })}
              className="taichi-slider w-full"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-current/10 pt-5">
          <button
            type="button"
            onClick={() => updateAudioSettings({ musicEnabled: !audioSettings.musicEnabled })}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              audioSettings.musicEnabled
                ? 'bg-[#2D6A4F]/15 text-[#2D6A4F] dark:text-[#95D5B2]'
                : 'bg-black/10 dark:bg-white/10'
            }`}
          >
            {audioSettings.musicEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{audioSettings.musicEnabled ? 'Background Music Enabled' : 'Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateAudioSettings({ voiceEnabled: !audioSettings.voiceEnabled })}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              audioSettings.voiceEnabled
                ? 'bg-[#2D6A4F]/15 text-[#2D6A4F] dark:text-[#95D5B2]'
                : 'bg-black/10 dark:bg-white/10'
            }`}
          >
            <span>{audioSettings.voiceEnabled ? 'Guided Voice: ON' : 'Guided Voice: OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateAudioSettings({ continuousPlay: !audioSettings.continuousPlay })}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              audioSettings.continuousPlay
                ? 'bg-[#C6A15B]/20 text-[#9A7837] dark:text-[#C6A15B]'
                : 'bg-black/10 dark:bg-white/10'
            }`}
          >
            <span>{audioSettings.continuousPlay ? 'Continuous Playback: ON' : 'Continuous Playback: OFF'}</span>
          </button>
        </div>
      </section>
    </motion.div>
  );
};
