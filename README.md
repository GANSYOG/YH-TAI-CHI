# TAICHI FLOW — Your Personal Tai Chi Coach

**Move with balance. Breathe with purpose. Progress every day.**

Live App: https://taichi-flow-745106831643.asia-south1.run.app

## What’s Included (Release 1)

- **Complete Yang Style 24 Form (1–24)** properly sequenced from *Commencing Form* (`起势`) through *Closing Form* (`收势`), plus **Beginner Foundations** (Wuji Posture, Bow Stance Weight Shifting, Dantian Breathing, Rooting Balance), **Advanced Continuity**, and clearly labeled **Chen, Wu & Sun Style Introductions**.
- **Rigged 3D Skeletal Tai Chi Instructor** (Three.js / React Three Fiber) with:
  - Front, Left Side, Right Side, Rear, and interactive 360° Orbit camera views
  - Slow motion playback (`0.25x`, `0.5x`, `0.75x`, `1x`), Play/Pause/Replay, Loop, and Mirror Mode
  - Step-by-step phase scrubbing and looping
  - Real-time 3D weight transfer ground rings, Dantian breathing halo, and movement direction vector
  - Unlockable studio themes (*Jade Courtyard*, *Golden Lotus Dusk*, *Midnight Bamboo Sanctuary*)
- **Multi-Channel Web Audio Soundscapes & Voice Guidance**:
  - Peaceful Chinese Instrumental (Guzheng), Soft Bamboo Flute, Nature & Flowing Water, Meditation Singing Bowls, Uplifting Focus, and Silent Voice-Only modes
  - Independent Music, Voice, and Nature volume controls with automatic voice ducking and smooth fade-in/out
- **Intelligent Guided Practice**:
  - 10, 15, 30, 45, and 60-minute sessions across 6 structured phases tailored to 6 practice goals
- **Verified Gamification & Personal Dashboard**:
  - Server-verified XP, consecutive daily streaks, levels, badges, 7/21/30-day challenges, per-movement mastery heatmap, weekly analytics, and optional opt-in leaderboard backed by Firebase Auth + Firestore Enterprise (`taichi-flow-db`)
- **Multilingual AI Tai Chi Coach** (`English`, `हिन्दी`, `Hinglish`), **On-Device Camera Posture Alignment Guide** (with honest confidence scoring and non-medical scope notice), **Offline PWA Support** (Service Worker + IndexedDB lesson downloads + auto-sync queue), and **Admin Curriculum CMS**.

## Local Development

```bash
npm install
npm run build
npm run test
npm start
```
