// Project Sherlock Configuration
// Paste your free Supabase URL & Anon Key here before pushing to GitHub,
// OR configure them directly inside the game's Lobby -> Cloud Setup screen.

export const CONFIG = {
  SUPABASE_URL: localStorage.getItem('sherlock_sb_url') || '',
  SUPABASE_ANON_KEY: localStorage.getItem('sherlock_sb_key') || '',
  DEFAULT_GRAPHICS: 'medium', // 'low' | 'medium' | 'high'
  AUTOSAVE_INTERVAL_MS: 20000,
  SYNC_RATE_MS: 80
};

export function saveCloudConfig(url, key) {
  localStorage.setItem('sherlock_sb_url', url.trim());
  localStorage.setItem('sherlock_sb_key', key.trim());
  CONFIG.SUPABASE_URL = url.trim();
  CONFIG.SUPABASE_ANON_KEY = key.trim();
}
