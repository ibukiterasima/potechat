const PREFIX = "potechat_";
export const storage = {
  get(key, fallback) { try { const value = localStorage.getItem(PREFIX + key); return value === null ? fallback : JSON.parse(value); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch { return false; } },
  remove(key) { localStorage.removeItem(PREFIX + key); }
};
export function createId() { return globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random().toString(16).slice(2); }
export function formatTime(date = new Date()) { return date.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" }); }
