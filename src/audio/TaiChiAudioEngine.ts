import type { AudioSettings, CoachLanguage, MusicCategoryId } from '../types';

/**
 * Studio-grade real-time Web Audio API synthesizer & voice coach engine.
 * Synthesizes Peaceful Chinese Instrumental (Guzheng), Bamboo Flute (Dizi),
 * Flowing Water & Nature Ambience, Meditation Bowls, and Uplifting Focus soundscapes
 * with independent volume buses, smooth fade-in/out, and automatic voice ducking.
 */
class TaiChiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private natureGain: GainNode | null = null;
  private duckGain: GainNode | null = null;

  private schedulerTimer: number | null = null;
  private natureSource: AudioBufferSourceNode | null = null;
  private natureLfo: OscillatorNode | null = null;

  private isPlaying = false;
  private stepIndex = 0;

  private settings: AudioSettings = {
    category: 'chinese_instrumental',
    musicVolume: 0.45,
    voiceVolume: 0.85,
    natureVolume: 0.35,
    musicEnabled: true,
    voiceEnabled: true,
    continuousPlay: true,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.duckGain = this.ctx.createGain();
      this.natureGain = this.ctx.createGain();

      this.musicGain.connect(this.duckGain);
      this.duckGain.connect(this.masterGain);
      this.natureGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.duckGain.gain.value = 1.0;
      this.applyVolumesImmediate();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyVolumesImmediate() {
    if (!this.ctx || !this.musicGain || !this.natureGain) return;
    const now = this.ctx.currentTime;
    const silent = this.settings.category === 'silent' || !this.settings.musicEnabled;
    const targetMusic = silent ? 0 : this.settings.musicVolume * 0.42;
    const targetNature =
      !this.settings.musicEnabled || this.settings.category === 'silent'
        ? 0
        : this.settings.category === 'nature_water'
          ? Math.max(0.2, this.settings.natureVolume) * 0.55
          : this.settings.natureVolume * 0.25;

    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.25);

    this.natureGain.gain.cancelScheduledValues(now);
    this.natureGain.gain.setTargetAtTime(targetNature, now, 0.3);
  }

  public updateSettings(next: Partial<AudioSettings>) {
    const prevCategory = this.settings.category;
    this.settings = { ...this.settings, ...next };
    this.applyVolumesImmediate();

    if (this.isPlaying && prevCategory !== this.settings.category) {
      this.stopSchedulerOnly();
      if (this.settings.musicEnabled && this.settings.category !== 'silent') {
        this.startSchedulerOnly();
      }
    }
    if (this.isPlaying && !this.settings.musicEnabled) {
      this.fadeOutAndStop();
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public getPlayingState(): boolean {
    return this.isPlaying;
  }

  public start() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (this.isPlaying) {
      this.applyVolumesImmediate();
      return;
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.001, now);
    this.masterGain.gain.linearRampToValueAtTime(1.0, now + 1.4); // Smooth fade-in

    this.isPlaying = true;
    this.startNatureBed(ctx);
    this.applyVolumesImmediate();

    if (this.settings.musicEnabled && this.settings.category !== 'silent') {
      this.startSchedulerOnly();
    }
  }

  public fadeOutAndStop() {
    if (!this.ctx || !this.masterGain || !this.isPlaying) {
      this.isPlaying = false;
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.9);
    this.stopSchedulerOnly();
    window.setTimeout(() => {
      this.stopNatureBed();
      this.isPlaying = false;
    }, 950);
  }

  private startNatureBed(ctx: AudioContext) {
    this.stopNatureBed();
    if (!this.natureGain) return;

    // Create looping pink-tinted flowing stream buffer
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 620;
    filter.Q.value = 1.1;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    src.connect(filter);
    filter.connect(this.natureGain);

    src.start();
    lfo.start();
    this.natureSource = src;
    this.natureLfo = lfo;
  }

  private stopNatureBed() {
    try {
      this.natureSource?.stop();
      this.natureLfo?.stop();
    } catch {
      // Ignore already stopped nodes
    }
    this.natureSource = null;
    this.natureLfo = null;
  }

  private startSchedulerOnly() {
    this.stopSchedulerOnly();
    const tick = () => {
      if (!this.isPlaying || !this.ctx || !this.musicGain) return;
      this.playCategoryPhrase(this.settings.category);
    };
    tick();
    const intervalMs = this.settings.category === 'uplifting_focus' ? 900 : 1850;
    this.schedulerTimer = window.setInterval(tick, intervalMs);
  }

  private stopSchedulerOnly() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private playCategoryPhrase(category: MusicCategoryId) {
    if (!this.ctx || !this.musicGain || category === 'silent') return;
    const now = this.ctx.currentTime;
    // D Major Pentatonic frequencies (warm, serene Eastern tonal center)
    const pentatonic = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
    const idx = this.stepIndex++;

    if (category === 'chinese_instrumental') {
      // Plucked Guzheng motif
      const pattern = [0, 2, 3, 5, 4, 3, 2, 1, 0, 3, 5, 6];
      const freq = pentatonic[pattern[idx % pattern.length]];
      this.playGuzhengPluck(now, freq, 0.28);
      if (idx % 4 === 0) {
        this.playGuzhengPluck(now + 0.08, freq * 0.5, 0.22);
      }
      if (idx % 3 === 1) {
        this.playGuzhengPluck(now + 0.55, pentatonic[(pattern[idx % pattern.length] + 2) % pentatonic.length], 0.16);
      }
    } else if (category === 'bamboo_flute') {
      // Soft Xiao / Dizi breath flute phrase
      const melody = [3, 5, 4, 3, 2, 0, 2, 3];
      const freq = pentatonic[melody[idx % melody.length]];
      this.playBambooFlute(now, freq, 2.2, 0.24);
      if (idx % 4 === 0) {
        this.playWarmPad(now, 146.83, 3.8, 0.12);
      }
    } else if (category === 'nature_water') {
      // Gentle occasional wind chime over flowing stream
      if (idx % 3 === 0) {
        const chime = pentatonic[(idx * 2) % pentatonic.length] * 2;
        this.playSingingBowl(now, chime, 2.8, 0.07);
      }
    } else if (category === 'meditation') {
      // Harmonic Tibetan singing bowls & warm drone
      const bowls = [174.0, 220.0, 293.66, 329.63];
      const freq = bowls[idx % bowls.length];
      this.playSingingBowl(now, freq, 4.2, 0.22);
      if (idx % 2 === 0) {
        this.playWarmPad(now, 146.83, 4.5, 0.15);
      }
    } else if (category === 'uplifting_focus') {
      // Gentle uplifting pentatonic kalimba pulse
      const groove = [0, 3, 4, 5, 3, 2, 4, 6];
      const freq = pentatonic[groove[idx % groove.length]];
      this.playGuzhengPluck(now, freq, 0.22);
      if (idx % 4 === 0) {
        this.playWarmPad(now, 293.66, 3.2, 0.13);
      }
    }
  }

  private playGuzhengPluck(time: number, freq: number, amp: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + 1.8);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 2.3);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + 2.4);
    osc2.stop(time + 2.4);
  }

  private playBambooFlute(time: number, freq: number, duration: number, amp: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const vibrato = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    vibrato.frequency.value = 4.6;
    vibratoGain.gain.value = 3.2;
    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.45);
    gain.gain.setValueAtTime(amp * 0.85, time + duration - 0.6);
    gain.gain.linearRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    vibrato.start(time);
    osc.stop(time + duration + 0.05);
    vibrato.stop(time + duration + 0.05);
  }

  private playSingingBowl(time: number, freq: number, duration: number, amp: number) {
    if (!this.ctx || !this.musicGain) return;
    const partials = [1, 2.756];
    partials.forEach((ratio, i) => {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, time);
      const level = i === 0 ? amp : amp * 0.25;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(level, time + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0005, time + duration);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    });
  }

  private playWarmPad(time: number, freq: number, duration: number, amp: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 1.1);
    gain.gain.linearRampToValueAtTime(0.0001, time + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + duration + 0.1);
  }

  private duckMusic(duck: boolean) {
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(duck ? 0.32 : 1.0, now, 0.2);
  }

  /**
   * Speaks guided coaching cues via Web Speech API while automatically ducking background music.
   * Never overlaps previous cues.
   */
  public speak(text: string, lang: CoachLanguage = 'en') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!this.settings.voiceEnabled || this.settings.voiceVolume <= 0.01) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.volume = Math.min(1, Math.max(0.1, this.settings.voiceVolume));
    utterance.rate = 0.9;
    utterance.pitch = 0.98;
    utterance.lang = lang === 'hi' ? 'hi-IN' : lang === 'hinglish' ? 'en-IN' : 'en-US';

    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(utterance.lang.toLowerCase().slice(0, 2)));
    if (match) utterance.voice = match;

    utterance.onstart = () => this.duckMusic(true);
    utterance.onend = () => this.duckMusic(false);
    utterance.onerror = () => this.duckMusic(false);

    window.speechSynthesis.speak(utterance);
  }

  public stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.duckMusic(false);
  }
}

export const audioEngine = new TaiChiAudioEngine();
