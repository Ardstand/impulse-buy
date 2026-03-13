// Prefer explicit VITE_API_URL (set in .env or Vite build).
// When running locally, it should point at your local backend (e.g. http://localhost:3000).
const DEFAULT_API_BASE = "http://localhost:3000";

export const API_URL = import.meta.env.VITE_API_URL || DEFAULT_API_BASE;

export function apiUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${API_URL}${path}`;
}
