import React from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Camera,
  Compass,
  Flame,
  Home,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Music,
  Play,
  Settings,
  Shield,
  Sun,
  User as UserIcon,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { useTaiChi } from '../context/TaiChiContext';
import type { AppScreen } from '../types';

const NAV_ITEMS: { id: AppScreen; label: string; icon: React.ComponentType<{ className?: string }>; mobilePrimary?: boolean }[] = [
  { id: 'dashboard', label: 'Home', icon: Home, mobilePrimary: true },
  { id: 'library', label: 'Yang 24 Library', icon: BookOpen, mobilePrimary: true },
  { id: 'studio', label: '3D Studio', icon: Compass, mobilePrimary: true },
  { id: 'guided', label: 'Guided Practice', icon: Play, mobilePrimary: true },
  { id: 'coach', label: 'AI Coach', icon: MessageCircle, mobilePrimary: true },
  { id: 'posture', label: 'Posture Camera', icon: Camera },
  { id: 'audio', label: 'Music & Focus', icon: Music },
  { id: 'challenges', label: 'Challenges', icon: Flame },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'analytics', label: 'Analytics', icon: Activity },
  { id: 'profile', label: 'Profile & Offline', icon: UserIcon },
];

export const NavigationShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    user,
    isAdmin,
    signIn,
    signOut,
    screen,
    setScreen,
    themeMode,
    setThemeMode,
    audioPlaying,
    toggleAudioPlayback,
    isOnline,
    pendingOfflineSessions,
  } = useTaiChi();

  const isDark = themeMode === 'charcoal';

  return (
    <div className={`min-h-screen tactile-bg transition-colors duration-300 ${isDark ? 'dark-mode' : ''}`}>
      {/* Desktop Left Sanctuary Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r px-4 py-6 lg:flex ${
          isDark ? 'border-[#C6A15B]/15 bg-[#131D19]/95' : 'border-[#1B4332]/10 bg-[#FCFBF7]/92'
        } backdrop-blur-md`}
      >
        <button
          type="button"
          onClick={() => setScreen('welcome')}
          className="mb-6 flex items-center gap-3 rounded-xl p-1.5 text-left transition hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-[#C6A15B] shadow-md">
            <span className="font-chinese text-lg font-semibold">太</span>
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-wide text-[#2D6A4F] dark:text-[#E9E4D8]">
              TAICHI FLOW
            </div>
            <div className="text-[11px] tracking-wider uppercase opacity-65">Personal Tai Chi Coach</div>
          </div>
        </button>

        <nav className="flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id || (item.id === 'library' && screen === 'lesson');
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#2D6A4F] text-[#F7F4EC] shadow-sm'
                    : isDark
                      ? 'text-[#D6DDD8] hover:bg-[#1E2E27]'
                      : 'text-[#2B3B34] hover:bg-[#EFEAE0]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#C6A15B]' : 'opacity-75'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          {isAdmin && (
            <button
              id="nav-admin"
              type="button"
              onClick={() => setScreen('admin')}
              className={`mt-2 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                screen === 'admin'
                  ? 'bg-[#C6A15B] text-[#111916]'
                  : isDark
                    ? 'text-[#C6A15B] hover:bg-[#1E2E27]'
                    : 'text-[#8C6A29] hover:bg-[#EFEAE0]'
              }`}
            >
              <Shield className="h-4 w-4" />
              <span>Admin CMS</span>
            </button>
          )}
        </nav>

        {/* Bottom Audio + Theme + Auth Controls */}
        <div className="mt-4 space-y-2 border-t border-current/10 pt-4">
          <div className="flex items-center gap-2">
            <button
              id="sidebar-audio-toggle"
              type="button"
              onClick={toggleAudioPlayback}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                audioPlaying
                  ? 'bg-[#2D6A4F]/15 text-[#2D6A4F] ring-1 ring-[#2D6A4F]/30'
                  : isDark
                    ? 'bg-[#1D2B25] text-[#D6DDD8]'
                    : 'bg-[#EFEAE0] text-[#2B3B34]'
              }`}
            >
              {audioPlaying ? <Volume2 className="h-3.5 w-3.5 text-[#C6A15B]" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{audioPlaying ? 'Soundscape On' : 'Play Music'}</span>
            </button>
            <button
              id="sidebar-theme-toggle"
              type="button"
              onClick={() => setThemeMode(isDark ? 'ivory' : 'charcoal')}
              aria-label="Toggle Forest Charcoal Dark Practice Mode"
              title={isDark ? 'Switch to Warm Ivory Mode' : 'Switch to Forest Charcoal Dark Practice Mode'}
              className={`rounded-xl p-2 transition ${
                isDark ? 'bg-[#1D2B25] text-[#C6A15B]' : 'bg-[#EFEAE0] text-[#1B4332]'
              }`}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-black/5 px-3 py-2 dark:bg-white/5">
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold">{user.displayName || 'Practitioner'}</div>
                <div className="truncate text-[10px] opacity-65">{user.email}</div>
              </div>
              <button
                id="btn-sign-out"
                type="button"
                onClick={signOut}
                title="Sign out"
                className="rounded-lg p-1.5 opacity-75 transition hover:bg-black/10 hover:opacity-100"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              id="btn-sign-in-sidebar"
              type="button"
              onClick={() => signIn()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-3 py-2.5 text-xs font-semibold text-[#F7F4EC] shadow-sm transition hover:bg-[#2D6A4F]"
            >
              <LogIn className="h-3.5 w-3.5 text-[#C6A15B]" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header
        className={`sticky top-0 z-20 flex items-center justify-between border-b px-4 py-3 backdrop-blur-md lg:hidden ${
          isDark ? 'border-[#C6A15B]/15 bg-[#111916]/90' : 'border-[#1B4332]/10 bg-[#F7F4EC]/90'
        }`}
      >
        <button type="button" onClick={() => setScreen('dashboard')} className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B4332] text-[#C6A15B]">
            <span className="font-chinese text-base">太</span>
          </div>
          <span className="font-display text-lg font-bold tracking-wide text-[#2D6A4F] dark:text-[#F4F1E8]">
            TAICHI FLOW
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAudioPlayback}
            aria-label="Toggle music"
            className={`rounded-lg p-2 ${audioPlaying ? 'bg-[#2D6A4F] text-[#F7F4EC]' : 'bg-black/5 dark:bg-white/10'}`}
          >
            {audioPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setThemeMode(isDark ? 'ivory' : 'charcoal')}
            aria-label="Toggle theme"
            className="rounded-lg bg-black/5 p-2 dark:bg-white/10"
          >
            {isDark ? <Sun className="h-4 w-4 text-[#C6A15B]" /> : <Moon className="h-4 w-4 text-[#1B4332]" />}
          </button>
          <button
            type="button"
            onClick={() => setScreen('profile')}
            aria-label="Profile and settings"
            className="rounded-lg bg-black/5 p-2 dark:bg-white/10"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Offline Status Strip */}
      {(!isOnline || pendingOfflineSessions.length > 0) && (
        <div className="bg-[#C6A15B] px-4 py-1.5 text-center text-xs font-semibold text-[#111916] lg:pl-68">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" />
            {!isOnline
              ? 'Offline Practice Mode active — downloaded lessons are ready; completed sessions will sync automatically.'
              : `${pendingOfflineSessions.length} offline session(s) queued for account sync.`}
          </span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 lg:ml-64 lg:px-8 lg:py-8">
        {/* Quick Mobile Secondary Strip */}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {(
            [
              ['posture', 'Posture Camera'],
              ['audio', 'Music & Sound'],
              ['challenges', 'Challenges'],
              ['achievements', 'Badges'],
              ['analytics', 'Analytics'],
              ...(isAdmin ? [['admin', 'Admin CMS']] : []),
            ] as [AppScreen, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                screen === id
                  ? 'bg-[#2D6A4F] text-[#F7F4EC]'
                  : isDark
                    ? 'bg-[#18231E] text-[#D6DDD8]'
                    : 'bg-[#EFEAE0] text-[#1B4332]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className={`fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t px-2 py-2 backdrop-blur-md lg:hidden ${
          isDark ? 'border-[#C6A15B]/15 bg-[#111916]/95' : 'border-[#1B4332]/12 bg-[#FCFBF7]/95'
        }`}
      >
        {NAV_ITEMS.filter((i) => i.mobilePrimary).map((item) => {
          const Icon = item.icon;
          const active = screen === item.id || (item.id === 'library' && screen === 'lesson');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setScreen(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[11px] font-medium transition ${
                active ? 'text-[#2D6A4F] dark:text-[#C6A15B]' : 'opacity-65'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
