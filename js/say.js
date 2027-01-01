// Recorded voices. Each file in assets/voice holds all lines of one block of lines.js, one small MP3 after the other. A line is only unpacked when somebody says it
import {CLIPS} from './clips.js';
import * as A from './audio.js';
const ver = new URL(import.meta.url).search, files = new Map(), bufs = new Map();
export const has = (f, n) => !!(CLIPS[f] && CLIPS[f][n]), length = (f, n) => has(f, n) ? CLIPS[f][n][2] : 0;
export const prime = f => { if (!CLIPS[f]) return Promise.resolve(null); if (!files.has(f)) files.set(f, fetch(`assets/voice/${f}.mp3${ver}`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)); return files.get(f); };
export function clip(f, n) {
  const k = f + n; if (!has(f, n)) return Promise.resolve(null); if (bufs.has(k)) { const b = bufs.get(k); bufs.delete(k); bufs.set(k, b); return b; }
  const [a, l] = CLIPS[f][n], b = prime(f).then(d => d && A.decode(d.slice(a, a + l))).catch(() => null); bufs.set(k, b); if (bufs.size > 70) bufs.delete(bufs.keys().next().value); return b;
}
// Say a line. o: {at: [x, y, z]} somewhere in the world, {radio: 1} in your ear, or nothing. What comes back can be moved and cut off, also before the line has arrived
export function speak(f, n, o = {}) {
  const h = {off: 0, v: null, at: o.at, done: 0, stop(t = .06) { h.off = 1; if (h.v) h.v.stop(t); }, move(x, y, z) { h.at = [x, y, z]; if (h.v) h.v.move(x, y, z); }}; clip(f, n).then(b => { if (!b || h.off) { h.done = 1; return; } h.v = A.utter(b, {...o, at: h.at, end: () => { h.done = 1; if (o.end) o.end(); }}); if (!h.v) h.done = 1; }); return h;
}
