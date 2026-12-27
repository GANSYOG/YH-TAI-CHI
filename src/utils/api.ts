export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${clean}`;
}
