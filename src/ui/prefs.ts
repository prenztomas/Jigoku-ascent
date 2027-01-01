// What the player has set, kept on this device.
export interface Prefs { /** picture: 0 sharpest, 1 balanced, 2 fast. Left out: the game decides by itself */ sharp?: number; reflect?: boolean; paper: boolean; music: number; sfx: number; size: 'small' | 'medium' | 'large'; keys: boolean; /** developer mode is open */ dev: boolean; /** how far the story has been played: the id of a part */ far: string }
const KEY = 'jigoku-prefs-1';
export const prefs: Prefs = { paper: false, music: 1, sfx: 1, size: 'medium', keys: true, dev: false, far: '' };
try { const p = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>; for (const k in p) if (k === 'sharp' || k === 'reflect' || typeof p[k] === typeof prefs[k as keyof Prefs]) (prefs as unknown as Record<string, unknown>)[k] = p[k]; } catch { /* a fresh start */ }
export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* played without saving */ } };
/** button size and key hints are classes the style sheet reads */
export function wear() { const c = document.documentElement.classList; c.toggle('k-small', prefs.size === 'small'); c.toggle('k-large', prefs.size === 'large'); c.toggle('nokeys', !prefs.keys); }
// The developer password is never written down here, only a slow fingerprint of it.
const MARK = '34fec56d104d58f1b2f10dcc6ed6e3ce87f7d1b1322dd59f3deeda65e3a632da', SALT = 'jigoku-ascent/developer';
export async function opens(word: string) { const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(word.trim()), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode(SALT), iterations: 400000 }, k, 256); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('') === MARK; }
