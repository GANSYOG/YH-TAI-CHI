import type { AppScreen } from '../types';

export const PAGE_ROUTES: Record<AppScreen, string> = {
  dashboard: '',
  welcome: 'welcome/',
  library: 'library/',
  lesson: 'lesson/',
  studio: 'studio/',
  guided: 'guided/',
  audio: 'audio/',
  challenges: 'challenges/',
  achievements: 'achievements/',
  analytics: 'analytics/',
  coach: 'coach/',
  posture: 'posture/',
  profile: 'profile/',
  admin: 'admin/',
};

export function getPageUrl(screen: AppScreen, params?: Record<string, string>): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const path = PAGE_ROUTES[screen] ?? '';
  const url = `${normalizedBase}${path}`;
  if (!params || Object.keys(params).length === 0) return url;
  const search = new URLSearchParams(params).toString();
  return `${url}?${search}`;
}

export function getMovementIdFromUrl(fallback = 'yang-01'): string {
  if (typeof window === 'undefined') return fallback;
  const id = new URLSearchParams(window.location.search).get('id');
  return id && /^[a-z0-9-]+$/.test(id) ? id : fallback;
}

export function getInitialScreenFromDocument(): AppScreen {
  if (typeof document === 'undefined') return 'dashboard';
  const attr = document.getElementById('root')?.dataset?.page as AppScreen | undefined;
  if (attr && attr in PAGE_ROUTES) return attr;
  return 'dashboard';
}
