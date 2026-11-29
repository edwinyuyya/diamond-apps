// Pengaturan tampilan toko (server): tema Normal / Natal. Disimpan di Netlify Blobs "settings".
import 'server-only';
import { getJSON, setJSON } from './blobs';
import { DEFAULT_THEME, THEMES } from './config';

const STORE = 'toyzone';
const KEY = 'settings';
const DEFAULTS = { theme: DEFAULT_THEME };

let mem = { at: 0, settings: null };
const TTL = 15000;

export async function getSettings({ fresh = false } = {}) {
  if (!fresh && mem.settings && Date.now() - mem.at < TTL) return mem.settings;
  const data = await getJSON(STORE, KEY);
  if (data === undefined) return mem.settings || DEFAULTS; // gagal baca: jangan di-cache
  const settings = { ...DEFAULTS, ...(data || {}) };
  if (!THEMES.includes(settings.theme)) settings.theme = DEFAULT_THEME;
  mem = { at: Date.now(), settings };
  return settings;
}

export async function saveSettings(patch) {
  const next = { ...(await getSettings({ fresh: true })), ...patch };
  await setJSON(STORE, KEY, next);
  mem = { at: Date.now(), settings: next };
  return next;
}
