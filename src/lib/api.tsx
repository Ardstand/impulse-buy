// Prefer explicit VITE_API_URL (set in .env or Vite build),
// but fall back to Android emulator host so the app can hit the local backend.
const DEFAULT_API_BASE = "https://impulsebuy.cc"; //http://10.0.2.2:3000

export const API_URL = import.meta.env.VITE_API_URL || DEFAULT_API_BASE;

export function apiUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${API_URL}${path}`;
}
