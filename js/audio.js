// The RV engine is made in code, by the pulse-and-pipe model in engineaudio.js. Nearly everything else is a recording from the real thing: what comes from whom stands in SOUNDS.md.
// Until the recordings are here, which takes a moment after the first click, the short computed sounds below stand in for them.
import {EngineAudio} from './engineaudio.js';
import {Ambient} from './ambient.js';
import {GUNS as SHOTS, HAND, shot, tail, handling} from './gunsynth.js';
import {MAP} from './soundmap.js';
import {SOUNDS} from './sfx.js';
let c, out, noise, eng, engOut, amb, dest; // dest: where whatever is being made right now goes. Straight to both ears, or through a place in the world
export const snd = {vol: .8, bg: .7, on: false, head: true}; // head: for headphones, with the shape of a head between the ears. Off: plain left and right, for speakers
export function start() {
  if (c) { c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  c = new A(); out = c.createDynamicsCompressor(); out.threshold.value = -14; const m = snd.m = c.createGain(); m.gain.value = snd.vol; out.connect(m).connect(c.destination); dest = out; { const p = c.createPanner(); p.panningModel = 'HRTF'; const g = c.createGain(); g.gain.value = 0; g.connect(p).connect(out); } // the browser fetches its head measurements on first use. Better now than with the first shot
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  engOut = c.createGain(); engOut.gain.value = .42; const dull = c.createBiquadFilter(), mine = c.createGain(); dull.type = 'lowpass'; dull.frequency.value = 1350; dull.Q.value = .5; mine.gain.value = .74; engOut.connect(dull).connect(out); mine.connect(engOut); eng = new EngineAudio(c, mine); eng.use('truckv8'); snd.on = true;
  walls(); all = fetchAll(); build(); amb = new Ambient(c, out); amb.vol = 0; amb.main.gain.value = 0;
}
// ---------- the recordings: a few long files with everything in a row, and a list of where each thing lies ----------
const REC = {}, WHERE = new Map(), MARK = .05026; for (const f in MAP) for (const n in MAP[f]) WHERE.set(n, [f, MAP[f][n], {}]);
const bytes = {}, get9 = f => bytes[f] = bytes[f] || fetch('assets/snd/' + f + '.mp3' + new URL(import.meta.url).search).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }); setTimeout(() => get9('hand').catch(() => { delete bytes.hand; }), 1500); // the first file already while the menu stands there
let all = null, roomIn = null; export const ready = () => all;
// a decoder puts a little silence in front, each browser as much as it likes. A click at the start of the file says how much
async function fetchAll() { for (const f of ['hand', 'guns', 'steps', 'world', 'dog', 'amb']) for (let k = 0; k < 4 && !REC[f]; k++) try { const q = await get9(f), b = await (f === 'amb' ? new OfflineAudioContext(1, 1, 32000) : c).decodeAudioData(q) /* wind and birds need no more than that, and it saves a third of the memory */, d = b.getChannelData(0); let m = 0, at = 0; for (let i = 0, n = Math.floor(b.sampleRate * .2); i < n; i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); at = i; } REC[f] = {b, off: at / b.sampleRate - MARK}; delete bytes[f]; if (f === 'amb' && amb) amb.real(b, MAP.amb, REC[f].off); } catch (e) { delete bytes[f]; await new Promise(r => setTimeout(r, 1500 * (k + 1))); } }
// indoors the walls give a little of everything back
function walls() { const n = Math.floor(c.sampleRate * .42), b = c.createBuffer(2, n, c.sampleRate), v = c.createConvolver(), l = c.createBiquadFilter(), g = c.createGain(); for (let q = 0; q < 2; q++) { const d = b.getChannelData(q); let y = 0; for (let i = Math.floor(c.sampleRate * .007); i < n; i++) { const t = i / c.sampleRate; y += (Math.random() * 2 - 1 - y) * (.75 - .5 * t / .42); d[i] = y * Math.exp(-t / .085); } } v.buffer = b; l.type = 'highpass'; l.frequency.value = 180; g.gain.value = .5; roomIn = c.createGain(); roomIn.gain.value = 1; roomIn.connect(l).connect(v).connect(g).connect(out); }
// one of the versions of a recording, never the same twice in a row. True if it is there
function rec(n, v, pan = 0, fc = 20000, rate = 1, t0 = 0, D = dest, wet = 0) { const w = WHERE.get(n), R = w && REC[w[0]]; if (!R) return false; const q = pickOf(w[2], w[1]); voice(R.b, v * q[2], pan, fc, rate, t0, D, q[0] + R.off, q[1], wet); return true; }
const has = n => { const w = WHERE.get(n); return !!w && !!REC[w[0]]; };
export const context = () => c;
// with others in a lobby the sound goes on when you look at another window, or you would not hear them
document.addEventListener('visibilitychange', () => c && (document.hidden && !snd.keep ? c.suspend() : c.resume()));
export const setVol = v => { snd.vol = v; if (snd.m) snd.m.gain.value = v; };
export const setBg = v => { snd.bg = v; };
// the world around, or nothing at all when s is left out
// The sirens of places, up to three at once. A recording of a real one with its pitch held still, played faster and slower the way the motor winds up and runs down.
// l: [{key, x, y, z, d}], nearest first. Loud under the post, far down the road no more than a hint of it
const horns = new Map(), TURN = 110045 / 44100; let wailB = null, yard9 = null; export const primeSiren = () => { if (wailB || !c) return; wailB = {}; fetch('assets/siren.mp3' + new URL(import.meta.url).search).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { wailB.b = b; }).catch(() => { wailB = null; }); };
export function sirens(l, cut) {
  if (!c) return; if (snd.away) l = []; l = l.filter(q => q.d < 1300).slice(0, 3); const t = c.currentTime; for (const [k, h] of horns) if (!l.some(q => q.key === k)) { h.s.playbackRate.cancelScheduledValues(t); h.g.gain.cancelScheduledValues(t); if (!cut) h.s.playbackRate.setTargetAtTime(.16, t, 1.7); h.g.gain.setTargetAtTime(0, t, cut ? .12 : 1.5); const x = h; setTimeout(() => { x.s.stop(); x.g.disconnect(); x.at.end(); }, cut ? 900 : 7000); horns.delete(k); }
  if (l.length && !(wailB && wailB.b)) { primeSiren(); return; }
  for (const q of l) {
    let h = horns.get(q.key); if (!h) { if (!yard9) { const d = c.createDelay(1), f = c.createBiquadFilter(), k = c.createGain(), w = c.createGain(); d.delayTime.value = .33; f.type = 'lowpass'; f.frequency.value = 1100; k.gain.value = .42; w.gain.value = .34; d.connect(f).connect(k).connect(d); f.connect(w).connect(out); yard9 = d; } const s = c.createBufferSource(), g = c.createGain(), at = place(); s.buffer = wailB.b; s.loop = true; s.loopStart = .2; s.loopEnd = .2 + TURN; s.playbackRate.value = .2; g.gain.value = 0; s.connect(g).connect(at.in); g.connect(yard9); s.start(0, .2 + Math.random() * 2); h = {s, g, at, t0: t}; horns.set(q.key, h); }
    const u = (t - h.t0) % 10, r = u < 4.4 ? 1.4 : .66; h.s.playbackRate.setTargetAtTime(r, t, u < 4.4 ? 1.15 : 2.1); const hid = q.d > 14 && ear.sees && !ear.sees(q.x, q.y, q.z); h.g.gain.setTargetAtTime(Math.max(.5 / (1 + Math.pow(q.d / 24, 1.75)), .011 * Math.max(0, Math.min(1, (1300 - q.d) / 900))) * (hid ? .8 : 1) * (ear.inside ? .6 : 1), t, .25); h.at.move(q.x, q.y, q.z, (hid ? .5 : 1) * (ear.inside ? .5 : 1) * (620 + 7800 * Math.exp(-q.d / 75)));
  }
}
// Things that hum: the four props of a drone, the motor of a powered suit. l: [{key, kind, x, y, z, r: how fast it turns}]. What comes toward you sounds higher, like anything that moves
const hummers = new Map(), loops = {}, HUM = {rotor: [.62, 11, 150], suit: [.5, 7, 75], fire: [.55, 4.5, 70], dog: [.3, 2.6, 26], dlock: [.62, 7, 75]};
// A fire: the soft roar of the flames that swells and sinks, and wood and metal that crack in it, at no regular time
function burning() {
  const sr = c.sampleRate, T = 11, n = sr * T, b = c.createBuffer(1, n, sr), d = b.getChannelData(0), P2 = Math.PI * 2; let a = 0, e = 0, g = 0; const put = (i, v) => { d[((i % n) + n) % n] += v; };
  for (let k = -sr; k < n; k++) { const t = ((k % n) + n) % n / sr, w = Math.random() * 2 - 1, f = .6 + .22 * Math.sin(P2 * t * 3 / T) + .2 * Math.sin(P2 * t * 8 / T + 1) + .16 * Math.sin(P2 * t * 29 / T + 2) * Math.sin(P2 * t * 5 / T); a += (w - a) * .03; e += (a - e) * .012; g += (w - g) * .22; if (k >= 0) d[k] = (a - e) * 1.35 * f + (w - g) * .012 * f; }
  for (let t = 0; t < T; t += -Math.log(1 - Math.random()) / 17) { const big = Math.random() < .07, v = big ? .3 + Math.random() * .3 : Math.random() ** 2.6 * .3 + .015, L = (big ? .012 + Math.random() * .02 : .0012 + Math.random() * .005) * sr, f = (big ? 500 : 1400) + Math.random() * 3200, i0 = t * sr | 0, q = 2 * Math.cos(P2 * f / sr) * .93; let y1 = 0, y2 = 0; for (let i = 0; i < L * 6; i++) { const x = (Math.random() * 2 - 1) * Math.exp(-i / L), y = x + q * y1 - .865 * y2; y2 = y1; y1 = y; put(i0 + i, y * v * .26); } }
  for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i]); return b;
}
// The robot dog. Standing around it hums like something under power. When its laser is on you it throbs: a bass that bites, with a pip on every beat. Played faster and higher the closer it is to having you
function beast(lock) {
  const sr = c.sampleRate, T = lock ? 1 : 4, n = sr * T, b = c.createBuffer(1, n, sr), d = b.getChannelData(0), P = Math.PI * 2; let lp = 0, l2 = 0; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const t = i / sr; let y;
    if (lock) { const q = t * 4 % 1, e = Math.exp(-q * 3.4) * Math.min(1, q * 40), f = 54, saw = ((f * t) % 1) * 2 - 1, saw2 = ((55 * t + .3) % 1) * 2 - 1, x = Math.tanh((saw + saw2) * 1.8 + Math.sin(P * 108 * t + 3.2 * e * Math.sin(P * 162 * t))), k = .05 + .52 * e; lp += (x - lp) * k; l2 += (lp - l2) * k; y = Math.tanh(l2 * 2.4) * (.22 + .8 * e) * .5 + Math.sin(P * 54 * t) * .14 * (.4 + .6 * e) + (q < .11 ? Math.sign(Math.sin(P * 1720 * t)) * .085 * Math.min(1, q * 200) * Math.min(1, (.11 - q) * 200) : 0); }
    else { const br = .7 + .3 * Math.sin(P * t / 4), h = Math.sin(P * 58 * t) * .5 + Math.sin(P * 58.25 * t) * .5 + .45 * Math.sin(P * 116 * t + 1.2 * Math.sin(P * 58 * t)) + .25 * Math.sin(P * 232 * t + Math.sin(P * 3 * t / 4)), w = Math.random() * 2 - 1; lp += (w - lp) * .05; y = Math.tanh(h * 3.2) * .26 * br + lp * .25 + .018 * Math.sin(P * 1210 * t) * (.6 + .4 * Math.sin(P * t / 2)); }
    d[i] = y; } const f = sr * .004 | 0; if (!lock) for (let i = 0; i < f; i++) d[i] = d[i] * i / f + d[n - 1] * (1 - i / f); return b;
}
function loopOf(kind) {
  if (loops[kind]) return loops[kind]; if (kind === 'fire') return loops.fire = burning(); if (kind === 'dog' || kind === 'dlock') return loops[kind] = beast(kind === 'dlock'); const sr = c.sampleRate, T = 4, n = sr * T, b = c.createBuffer(1, n, sr), d = b.getChannelData(0), N = 4096, tab = new Float32Array(N), P2 = Math.PI * 2, rot = kind === 'rotor';
  // one turn of a blade: a hard edge with everything over it. And the slow wandering of each motor, whole turns in the loop so that it has no seam
  for (let h = 1; h < (rot ? 26 : 14); h++) { const a = rot ? Math.pow(h, -.82) * (h % 2 ? 1 : .72) * (h > 9 ? .8 : 1) : Math.pow(h, -1.15), p = h * h * .7; for (let i = 0; i < N; i++) tab[i] += a * Math.sin(P2 * h * i / N + p); } let lp = 0, bp = 0; const M = rot ? [[168, .9], [173.25, 1], [179.5, .85], [164.5, 1]] : [[27, 1], [27.25, .5]], W = M.map((m, j) => [[3 + j, .9], [7 + j * 2, .55], [19 + j * 3, .3], [31 + j, .16]].map(([k, a]) => [k, a * (rot ? 1 : .2), j * 1.7 + k]));
  for (let i = 0; i < n; i++) { const t = i / sr; let y = 0, e = 0; for (let j = 0; j < M.length; j++) { let ph = M[j][0] * t; for (const [k, a, p] of W[j]) ph += a * Math.sin(P2 * k * t / T + p) * .5; const q = ((ph % 1) + 1) % 1; y += tab[q * N | 0] * M[j][1]; e += Math.exp(-q * 5); if (rot) y += .06 * Math.sin(P2 * ph * 21) * M[j][1]; } const w = Math.random() * 2 - 1; lp += (w - lp) * (rot ? .5 : .12); bp += (lp - bp) * .06; const air = (lp - bp) * (rot ? .55 + e * .5 : .7 + e * 1.1); d[i] = rot ? y * .085 + air * .2 : y * .16 * (.6 + .4 * e) + air * .3 + .05 * Math.sin(P2 * 412 * t) * (.7 + .3 * Math.sin(P2 * 6 * t / T * 4)); }
  const f = sr * .05 | 0; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[i] * (1 - k); } return loops[kind] = b;
}
export const primeHums = () => { if (c) for (const k in HUM) loopOf(k); };
export function hums(l, cut) {
  if (!c || c.state !== 'running') return; const t = c.currentTime; for (const q of l) q.d = Math.hypot(q.x - ear.x, q.y - ear.y, q.z - ear.z); l = l.filter(q => q.d < HUM[q.kind][2]).sort((a, b) => a.d - b.d).slice(0, 5); for (const [k, h] of hummers) if (!l.some(q => q.key === k)) { h.g.gain.setTargetAtTime(0, t, cut ? .02 : .12); setTimeout(() => { h.s.stop(); h.g.disconnect(); h.at.end(); }, cut ? 120 : 700); hummers.delete(k); }
  for (const q of l) {
    const [v, near, far] = HUM[q.kind]; let h = hummers.get(q.key); if (!h) { const s = c.createBufferSource(), g = c.createGain(), at = place(); s.buffer = loopOf(q.kind); s.loop = true; g.gain.value = 0; s.connect(g).connect(at.in); s.start(0, Math.random() * 3); h = {s, g, at, d: q.d, t, dop: 1, lt: 0, hid: 0}; hummers.set(q.key, h); }
    const dt = t - h.t; if (dt > .03) { const w = Math.max(-40, Math.min(40, (q.d - h.d) / dt)); h.dop += (343 / (343 + w) - h.dop) * Math.min(1, dt * 8); h.d = q.d; h.t = t; } if (t > h.lt) { h.lt = t + .2; h.hid = q.d > 6 && ear.sees && !ear.sees(q.x, q.y, q.z) ? 1 : 0; } h.s.playbackRate.setTargetAtTime(Math.max(.4, q.r * h.dop), t, .09); h.g.gain.setTargetAtTime(v * (q.v ?? 1) / (1 + Math.pow(q.d / near, 1.55)) * (h.hid ? .7 : 1) * (ear.inside ? .55 : 1) * Math.max(0, Math.min(1, (far - q.d) / (far * .35))), t, .08); h.at.move(q.x, q.y, q.z, (h.hid ? .42 : 1) * (ear.inside ? .5 : 1) * (900 + 11000 * Math.exp(-q.d / 42)));
  }
}
export function thunder(far) { if (amb && !snd.away) amb.thunder(far); }
export function ambience(dt = 0, s) { listen(); if (!amb) return; amb.vol = s ? snd.bg * 1.4 : 0; amb.step(dt, s || {night: 0, trees: 0, speed: 0}); }
const LOUD = {pistol: 9, smg: 12, magnum: 14, rifle: 16, shotgun: 16, boom: 25, crash: 9, siren: 12};
// the nearest RVs that are not under you, each where it is. l: [{key, x, y, z, kind, s}], nearest first
const pool = []; export function engines(l, dt) {
  if (!c) return; l = l.slice(0, 3); for (const e of pool) if (e.key !== undefined && !l.some(q => q.key === e.key)) e.key = undefined;
  for (const q of l) { let e = pool.find(e => e.key === q.key) || pool.find(e => e.key === undefined); if (!e) { if (pool.length > 2) continue; e = {at: place(engOut)}; e.a = new EngineAudio(c, e.at.in); pool.push(e); } e.key = q.key; if (e.kind !== q.kind) { e.kind = q.kind; e.a.use(q.kind || 'truckv8'); } e.at.move(q.x, q.y, q.z); e.a.set(q.s, dt); } for (const e of pool) if (e.key === undefined) e.a.set({rpm: 700, red: 3800, throttle: 0, level: 0}, dt);
}
export function engine(s, dt, kind) { if (eng) { if (kind) eng.use(kind); eng.set(s, dt); } }
const env = (g, v, a, d, t) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function hiss(v, f, q, d, type = 'lowpass', f2, t0 = 0, pan = 0) { const t = c.currentTime + t0, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, v, .002, d, t); p.pan.value = pan; s.connect(b).connect(g).connect(p).connect(dest); s.start(t, Math.random()); s.stop(t + d + .05); }
function tone(v, f, f2, d, type = 'sine', t0 = 0, pan = 0) { const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); env(g, v, .004, d, t); p.pan.value = pan; o.connect(g).connect(p).connect(dest); o.start(t); o.stop(t + d + .05); }
const S = {
  pistol(v) { hiss(v, 5200, .6, .13, 'lowpass', 500); tone(v * .8, 210, 60, .09); hiss(v * .25, 900, .5, .4, 'lowpass', 200, .03); },
  smg(v) { hiss(v * .8, 6000, .6, .08, 'lowpass', 800); tone(v * .6, 240, 80, .06); },
  magnum(v) { hiss(v * 1.2, 4200, .5, .25, 'lowpass', 250); tone(v, 150, 40, .18); hiss(v * .4, 700, .5, .7, 'lowpass', 120, .04); },
  rifle(v) { hiss(v * 1.1, 7000, .5, .16, 'lowpass', 400); tone(v * .8, 170, 45, .12); hiss(v * .35, 900, .4, .7, 'lowpass', 150, .04); },
  shotgun(v) { hiss(v * 1.3, 3600, .5, .28, 'lowpass', 200); tone(v * 1.1, 120, 35, .2); hiss(v * .4, 600, .5, .7, 'lowpass', 120, .05); },
  flame(v) { hiss(v * .5, 700, .6, .16, 'bandpass', 420); }, thump(v) { tone(v, 130, 45, .22); hiss(v * .4, 900, .6, .12); },
  zap(v) { for (let i = 0; i < 4; i++) { hiss(v * .5, 3000 + Math.random() * 3000, 4, .05, 'bandpass', 0, i * .045); tone(v * .2, 900 + Math.random() * 900, 90, .06, 'sawtooth', i * .045); } },
  boom(v) { hiss(v * 1.6, 1800, .4, 1.1, 'lowpass', 60); tone(v * 1.4, 90, 25, .6); },
  empty(v, p) { play('dry', v, p); }, reload(v, p) { play('magout', v, p); later(900, () => play('magin', v, p)); later(1250, () => play('slide', v, p)); }, rack(v) { hiss(v * .6, 1800, 3, .05, 'bandpass'); hiss(v * .6, 2600, 3, .05, 'bandpass', 0, .1); },
  // a bullet that bounces off steel and goes somewhere else
  ric(v, p) { const f = 1900 + Math.random() * 1700; hiss(v * .3, 5200, 2, .035, 'bandpass', 0, 0, p); tone(v * .16, f * 1.5, f * 1.1, .03, 'square', 0, p); tone(v * .1, f, f * (.3 + Math.random() * .25), .16 + Math.random() * .2, 'sine', .015, p); },
  gulp(v) { tone(v * .5, 190 + Math.random() * 40, 420, .07); tone(v * .35, 330, 150, .08, 'sine', .07); hiss(v * .1, 500, 2, .09, 'bandpass', 900); }, crunch(v) { for (let i = 0; i < 5; i++) hiss(v * (.2 + Math.random() * .3), 1800 + Math.random() * 3200, 2.5, .018 + Math.random() * .03, 'bandpass', 0, i * .028 + Math.random() * .02); }, chew(v) { hiss(v * .22, 700 + Math.random() * 400, 1.6, .06, 'bandpass', 380); hiss(v * .12, 1500, 2, .04, 'bandpass', 0, .05); }, fizz(v) { hiss(v * .5, 6500, .8, .32, 'highpass'); hiss(v * .5, 2600, 3, .04, 'bandpass'); }, rattle(v) { for (let i = 0; i < 6; i++) hiss(v * .3, 3600 + Math.random() * 1800, 7, .022, 'bandpass', 0, i * .035 + Math.random() * .015); }, rip(v) { hiss(v * .4, 1500, .9, .2, 'bandpass', 4200); }, wrap(v) { hiss(v * .18, 1100, 1.1, .16, 'bandpass', 1900); }, breath(v) { hiss(v * .16, 900, 1.2, .4, 'bandpass', 500); },
  ping(v) { tone(v * .16, 1180, 1160, .07); tone(v * .2, 1760, 1740, .16, 'sine', .075); tone(v * .05, 3520, 3500, .12, 'sine', .075); }, pingfoe(v) { for (const t of [0, .11, .22]) { tone(v * .15, 980, 940, .07, 'triangle', t); tone(v * .1, 1470, 1420, .06, 'sine', t); } },
  squelch(v) { hiss(v * .16, 2400, .8, .09, 'bandpass'); tone(v * .06, 1150, 1050, .05, 'square'); },
  talk(v) { tone(v * .22, 620, 880, .05); hiss(v * .12, 2600, 2, .05, 'bandpass'); }, hush0(v) { tone(v * .18, 700, 430, .06); },
  hit(v) { hiss(v * .6, 900, 1, .09, 'lowpass', 300); }, head(v) { hiss(v * .8, 1500, 1, .12, 'lowpass', 300); tone(v * .3, 900, 300, .06, 'square'); }, swing(v) { hiss(v * .35, 800, 1.5, .16, 'bandpass', 1900); }, thud(v) { tone(v, 110, 40, .16); hiss(v * .5, 500, .7, .12); },
  crash(v) { hiss(v, 2400, .5, .35, 'lowpass', 300); tone(v * .8, 95, 40, .22); for (let i = 0; i < 3; i++) hiss(v * .3, 2500 + Math.random() * 3000, 8, .1, 'bandpass', 0, .04 + i * .05); }, wood(v) { hiss(v, 1400, 1.4, .1, 'bandpass', 500); hiss(v * .6, 900, 2, .12, 'bandpass', 0, .06); },
  hurt(v) { S.voice(v, 0, 150, .22, 660, 1180, .75); hiss(v * .5, 600, .7, .1); }, step(v) { hiss(v * .16, 420, .8, .06, 'lowpass', 160); },
  // somebody else's foot: a soft heel and the grit under it. The grit is what tells you where he is
  foot(v) { v *= 1.8; hiss(v * .5, 380, .8, .07, 'lowpass', 150); hiss(v * .5, 2300 + Math.random() * 1200, 1.1, .045, 'bandpass', 1300, .004); hiss(v * .28, 4600, .9, .05, 'bandpass', 2600, .03 + Math.random() * .015); },
  // voices: a buzz through two vowel-shaped filters
  voice(v, p, f, d, a, b, up = 1.2) { const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), q = c.createStereoPanner(), m = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * up, t + d * .3); o.frequency.linearRampToValueAtTime(f * .82, t + d); for (const [fr, Q, k] of [[a, 6, 1], [b, 8, .6], [2500, 6, .15]]) { const h = c.createBiquadFilter(), w = c.createGain(); h.type = 'bandpass'; h.frequency.setValueAtTime(fr, t); h.frequency.linearRampToValueAtTime(fr * (.8 + Math.random() * .5), t + d); h.Q.value = Q; w.gain.value = k; o.connect(h).connect(w).connect(m); } env(g, v * 1.6, .03, d, t); q.pan.value = p; m.connect(g).connect(q).connect(dest); o.start(); o.stop(t + d + .1); hiss(v * .12, 1800, 2, d * .7, 'bandpass', 900, 0, p); },
  shout(v, p) { const f = 120 + Math.random() * 50, V = [[730, 1090], [570, 840], [530, 1840], [660, 1720]], n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const w = V[Math.floor(Math.random() * 4)]; later(i * 190, () => S.voice(v, p, f * (i ? .95 : 1.12), .16 + Math.random() * .12, ...w, 1.35)); } },
  mutter(v, p) { const f = 88 + Math.random() * 26, V = [[490, 1350], [440, 1020], [570, 840]]; for (let i = 0; i < 3 + Math.random() * 3; i++) later(i * 150, () => S.voice(v * .6, p, f * (.94 + Math.random() * .12), .12, ...V[i % 3], 1.05)); }, grunt(v, p) { S.voice(v, p, 130 + Math.random() * 30, .17, 640, 1190, .8); },
  whiz(v, p) { hiss(v * .5, 3800, 5, .12, 'bandpass', 1200, 0, p || (Math.random() - .5)); }, ting(v, p) { tone(v * .25, 1900 + Math.random() * 900, 1500, .12, 'triangle', 0, p); hiss(v * .5, 3000, 2, .05, 'bandpass'); },
    ui(v) { tone(v * .12, 620, 760, .04, 'triangle'); }, pick(v) { hiss(v * .25, 1400, 1.5, .06, 'bandpass'); tone(v * .1, 420, 640, .06, 'triangle'); }, drop(v) { hiss(v * .3, 500, 1, .08); }, bad(v) { tone(v * .2, 200, 140, .12, 'square'); },
  cash(v) { tone(v * .2, 1250, 1260, .1, 'triangle'); tone(v * .2, 1660, 1670, .22, 'triangle', .07); }, craft(v) { for (let i = 0; i < 3; i++) hiss(v * .6, 2600, 9, .08, 'bandpass', 0, i * .13); tone(v * .2, 520, 1040, .2, 'triangle', .4); },
  splash(v, p) { hiss(v * .55, 900, .8, .16, 'lowpass', 350, 0, p); hiss(v * .35, 3200 + Math.random() * 1500, 1.2, .2, 'bandpass', 1200, .03, p); hiss(v * .16, 5200, 1, .14, 'bandpass', 2600, .09, p); },
  // crows: one on its own, and a whole flock going up
  caw(v, p) { for (let i = 0; i < 1 + Math.random() * 3; i++) { const t = i * .34 + Math.random() * .05; hiss(v * .3, 1500, 5, .2, 'bandpass', 1150, t, p); tone(v * .13, 620 + Math.random() * 60, 470, .21, 'sawtooth', t, p); } },
  crows(v, p) { for (let i = 0; i < 16; i++) hiss(v * .22 * (1 - i / 22), 900 + Math.random() * 700, 1.2, .05, 'bandpass', 500, .02 + i * .062 + Math.random() * .03, p); later(260, () => S.caw(v * .9, p)); later(900, () => S.caw(v * .7, p)); },
  win(v) { [392, 494, 587, 784].forEach((f, i) => tone(v * .25, f, f, .35, 'triangle', i * .12)); }, lose(v) { [330, 262, 196].forEach((f, i) => tone(v * .3, f, f * .97, .5, 'triangle', i * .22)); },
  weld(v, p) { hiss(v * .5, 4200, .8, .09, 'bandpass', 2600 + Math.random() * 3000, 0, p); if (Math.random() < .5) tone(v * .1, 90 + Math.random() * 60, 70, .08, 'sawtooth', 0, p); if (Math.random() < .3) hiss(v * .5, 7000, 2, .02, 'highpass', 6000, Math.random() * .05, p); }, pop(v, p) { hiss(v * 1.2, 1600, .7, .09, 'lowpass', 300, 0, p); tone(v * .6, 190, 60, .12, 'sine', 0, p); hiss(v * .35, 3200, 1, .9, 'bandpass', 1500, .05, p); },
  ring(v, p) { for (let i = 0; i < 6; i++) { tone(v * .16, 2350, 2330, .035, 'triangle', i * .05, p); tone(v * .09, 3680, 3650, .03, 'triangle', i * .05 + .02, p); } }, beep(v) { tone(v * .14, 1400, 1400, .07, 'sine'); tone(v * .14, 1900, 1900, .1, 'sine', .11); }, radio(v, p) { hiss(v * .3, 1700, 1.2, .5, 'bandpass', 2400, 0, p); for (let i = 0; i < 5; i++) tone(v * .12, 700 + Math.random() * 900, 700 + Math.random() * 900, .07, 'square', i * .09, p); },
  // the laser of a machine: short pips that come faster, one long tone when it has you, and the drone that tells everybody
  mlock(v, p) { tone(v * .16, 1850, 1840, .035, 'square', 0, p); tone(v * .1, 3700, 3690, .03, 'sine', 0, p); }, mlocked(v, p) { tone(v * .2, 2480, 2470, .3, 'square', 0, p); tone(v * .14, 1240, 1236, .3, 'sawtooth', 0, p); },
  mspot(v, p) { for (let i = 0; i < 4; i++) { tone(v * .2, 940, 950, .09, 'square', i * .2, p); tone(v * .2, 1410, 1420, .09, 'square', i * .2 + .1, p); } },
  // somebody has begun to look at you, and then: he is sure
  notice(v) { tone(v * .13, 392, 396, .16, 'sine'); tone(v * .09, 523, 526, .2, 'sine', .09); }, spotted(v) { tone(v * .2, 740, 730, .09, 'triangle'); tone(v * .2, 988, 975, .2, 'triangle', .08); tone(v * .07, 1976, 1950, .16, 'sine', .08); },
  siren(v) { tone(v * .4, 480, 980, .8, 'sawtooth'); tone(v * .4, 980, 480, .8, 'sawtooth', .8); }, door(v) { hiss(v * .5, 700, 1, .1); tone(v * .5, 140, 70, .1); }, pry(v) { hiss(v * .4, 1800, 12, .18, 'bandpass', 1200); }, horn(v) { tone(v * .3, 262, 260, .4, 'sawtooth'); tone(v * .3, 330, 328, .4, 'sawtooth'); }
};
// ---------- guns and their handling, worked out once and kept. A few versions of each, so no two shots in a row are the same ----------
const bank = {}, buf = (l) => { const b = c.createBuffer(l.length, l[0].length, c.sampleRate); l.forEach((d, i) => b.copyToChannel(d, i)); return b; };
function build() { const jobs = []; for (const n in SHOTS) bank[n] = {dry: [], out: [], room: []}; for (let v = 1; v < 5; v++) for (const n in SHOTS) { jobs.push(() => has('g_' + n) || bank[n].dry.push(buf([shot(n, v, c.sampleRate)]))); if (SHOTS[n].as) { bank[n].out = bank[SHOTS[n].as].out; bank[n].room = bank[SHOTS[n].as].room; continue; } if (v < 3) jobs.push(() => has('g_' + n) || bank[n].out.push(buf(tail(n, 0, v, c.sampleRate)))); if (v < 2) jobs.push(() => bank[n].room.push(buf(tail(n, 1, v, c.sampleRate)))); } for (const n in HAND) { bank[n] = {hand: []}; for (let v = 1; v < 4; v++) jobs.push(() => bank[n].hand.push(buf([handling(n, v, c.sampleRate)]))); } const go = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 7) jobs.shift()(); if (jobs.length) setTimeout(go, 12); }; go(); }
const pickOf = (o, l) => { let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === o.i) i = (i + 1) % l.length; o.i = i; return l[i]; };
function voice(b, g, pan, fc, rate = 1, t0 = 0, D = dest, from = 0, dur = 0, wet = 0) { const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = Math.min(fc, c.sampleRate * .45); f.Q.value = .3; a.gain.value = g; p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(f).connect(a).connect(p).connect(D); if (wet && roomIn) { const w = c.createGain(); w.gain.value = wet; a.connect(w).connect(roomIn); } if (dur) s.start(c.currentTime + t0, Math.max(0, from), dur); else s.start(c.currentTime + t0); }
// Close up it is the crack, far away it is mostly the echo. Sound also takes its time to get here. The crack and the better part of the echo come from where the gun is,
// and only a little of the echo from all around: that is how you know where to look
function gunshot(n, v, pan, d) { const b = bank[n], g = SHOTS[n], t = c.currentTime, fast = b.t && t - b.t < .16, far3 = dest !== out; b.t = t; const wait = Math.min(.9, d / 343), k = rnd(.965, 1.035), far = Math.exp(-d / 95); const V = v * g.lv * (far3 ? 1.05 : .8) / (1 + d * .034), F = 1500 + 16500 * far; if (!rec('g_' + n, V, pan, F, k, wait)) voice(pickOf(b, b.dry), V, pan, F, k, wait); const T = v * g.lv * g.tail[0] * (snd.room ? .22 : 1) * (fast ? .4 : 1) * .85 / (1 + d * .018), fc = 700 + 6300 * Math.exp(-d / 60), e = b.out.length && pickOf(b.out, b.out), q = rnd(.93, 1.07), E9 = 'e_' + (ECHO[n] || g.as || n); if (has(E9)) { if (far3) { rec(E9, T * .85, 0, fc, q, wait + .004); rec(E9, T * .22, 0, fc * .8, q * .97, wait + .03, out); } else for (const s of [-1, 1]) rec(E9, T * .72, s * .7, fc, q * (1 + s * .012), wait + .004 + (s > 0 ? .011 : 0)); } else if (e) { voice(e, T * (far3 ? .85 : 1), pan * .5, fc, q, wait + .004); if (far3) voice(e, T * .22, 0, fc * .8, q * .97, wait + .03, out); } if (snd.room && b.room.length && d < 25) voice(b.room[0], v * g.lv * .5 * (fast ? .5 : 1), pan * .4, 9000, rnd(.95, 1.05), wait); }
const ECHO = {mg: 'carbine', hushs: 'hush', hushr: 'hush', scatter: 'shotgun'}, rnd = (a, b) => a + Math.random() * (b - a);
export const setRoom = on => { snd.room = on; };
const ALIAS = {rack: 'slide'}, DRY = /^(u_|it_|chatter)/;
const last = new Map();
// how loud, left or right, how far away, a name for the place, how high
export function play(n, v = 1, pan = 0, d = 0, key = '', rate = 1) { if (snd.log) snd.log.push([n, v, d]); const what = SOUNDS[n] || (WHERE.has(n) ? n : 0), first = what && (Array.isArray(what) ? what[0][0] : what), real = first && has(first); if (!real) n = ALIAS[n] || n.replace(/^(step|foot|reload)_.*/, '$1').replace(/^it_.*/, 'pick'); const b = bank[n]; if (!c || c.state !== 'running' || !real && !S[n] && !b || v < .01) return; const t = c.currentTime, K = n + key; if (last.has(K) && t - last.get(K) < .03) return; if (last.size > 300) last.clear(); last.set(K, t); if (SHOTS[n] && (has('g_' + n) || b.dry.length)) { if (v > .12 && amb) amb.hush(14); try { gunshot(n, v, pan, d); } catch (e) {} return; } if (b && b.hand && !real) { if (b.hand.length) voice(pickOf(b, b.hand), v * .5, pan, 1500 + 14000 * Math.exp(-d / 20), rnd(.95, 1.05)); return; } if (LOUD[n] && v > .12 && amb) amb.hush(LOUD[n]); if (real) { const fc = dest === out ? 1500 + 16500 * Math.exp(-d / 20) : 20000, k = rate * (DRY.test(first) ? rnd(.985, 1.015) : rnd(.955, 1.045)); pan = Math.max(-1, Math.min(1, pan)); for (const [m, a = 0, w = 1, r = 1] of Array.isArray(what) ? what : [[what]]) rec(m, v * w, pan, fc, k * r, a, dest, snd.room && !DRY.test(m) && d < 18 ? .3 : 0); return; } try { S[n](v * .5, Math.max(-1, Math.min(1, pan))); } catch (e) {} }
// something that comes a moment later, from the same place
const later = (ms, f) => { const D = dest; setTimeout(() => { const o = dest; dest = D; try { f(); } finally { dest = o; } }, ms); };
// ---------- where things are ----------
// Your head in the world: where it is, which way it looks, and sees(x, y, z): is there nothing between you and that place?
export const ear = {x: 0, y: 1.5, z: 0, yaw: 0, inside: 0, sees: null};
const going = [], put3 = (p, x, y, z) => { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); };
// from the side, 1 is right. And from ahead, 1 is straight on
const side = (x, z) => { const dx = x - ear.x, dz = z - ear.z, d = Math.hypot(dx, dz) || 1; return [(dz * Math.sin(ear.yaw) - dx * Math.cos(ear.yaw)) / d, (dx * Math.sin(ear.yaw) + dz * Math.cos(ear.yaw)) / d, d]; };
// A place a sound comes from. What goes in comes out of that place, for both ears. It stays there while you turn your head, and may move.
// The panner knows how a head bends sound. A little plain left and right on top makes it clear on speakers too, and what is behind you is duller
function source(to = out, cut = 20000) {
  const i = c.createGain(), f = c.createBiquadFilter(), p = c.createPanner(), b = c.createStereoPanner(); f.type = 'lowpass'; f.frequency.value = Math.min(cut, c.sampleRate * .45); f.Q.value = .3; p.panningModel = snd.head && going.length < 28 ? 'HRTF' : 'equalpower'; p.rolloffFactor = 0; p.refDistance = 1; i.connect(f).connect(p).connect(b).connect(to);
  const o = {in: i, p, b, x: 0, y: 0, z: 0, cut, first: 1, turn() { const [s, a, d] = side(o.x, o.z), near = Math.min(1, d / 2.5), h = p.panningModel === 'HRTF', w = s * near * (h ? .58 : .25), k = Math.min(c.sampleRate * .45, o.cut * (1 - near * .42 * Math.max(0, -a))); if (o.first) { b.pan.value = w; f.frequency.value = k; o.first = 0; } else { b.pan.setTargetAtTime(w, c.currentTime, .03); f.frequency.setTargetAtTime(k, c.currentTime, .04); } },
    move(x, y, z, cut) { if (cut) o.cut = cut; o.x = x; o.y = y; o.z = z; const d = Math.hypot(x - ear.x, y - ear.y, z - ear.z); if (d < .7) { x = ear.x + Math.sin(ear.yaw) * .7; y = ear.y; z = ear.z + Math.cos(ear.yaw) * .7; } put3(p, x, y, z); o.turn(); return o; },
    fly(x, y, z, t) { for (const [q, v, w] of [[p.positionX, o.x, x], [p.positionY, o.y, y], [p.positionZ, o.z, z]]) if (q) { q.setValueAtTime(v, c.currentTime); q.linearRampToValueAtTime(w, c.currentTime + t); } }, end() { b.disconnect(); i.disconnect(); }}; return o;
}
// for things that go on and on, such as somebody talking
const kept = new Set(); export const place = to => { if (!c) return null; const o = source(to || out), e = o.end; kept.add(o); o.end = () => { kept.delete(o); e(); }; return o; };
// once a frame: your head has moved, and with it the side everything comes from
export function listen() {
  if (!c) return; const l = c.listener, fx = Math.sin(ear.yaw), fz = Math.cos(ear.yaw); if (l.positionX) { l.positionX.value = ear.x; l.positionY.value = ear.y; l.positionZ.value = ear.z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; } else { l.setPosition(ear.x, ear.y, ear.z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
  for (const o of kept) o.turn(); const t = c.currentTime; for (let i = going.length - 1; i >= 0; i--) { const o = going[i]; if (t > o.till) { o.end(); going.splice(i, 1); } else if (!o.fixed) o.turn(); }
}
const LONG = {dscan: 2.4, dseek: 2, dlocked: 2, dlost: 1.6, dtalk: 1.8, dprowl: 1.5, ddie: 2.7, siren: 3, shout: 2, mutter: 2.5, reload: 3.4, ring: 2, radio: 2, pop: 2, boom: 3.6, crows: 2.6, door: 1.8, lid: 1.6};
// make a sound somewhere. Walls and hills in between make it duller and quieter, and so does sitting in the RV
// in the garage nothing of what goes on out there is heard
export const away = on => { snd.away = on ? 1 : 0; if (on) { /* nothing of the county is heard at home: no rain, no wind, no engine, no echo of its rooms */ sirens([], 1); hums([], 1); engines([], .1); ambience(); engine({rpm: 700, red: 3800, throttle: 0, level: 0}, .1); setRoom(false); } };
export function at(n, x, z, v = 1, y = ear.y) {
  if (snd.away) return;
  if (!c || c.state !== 'running') return; const d = Math.hypot(x - ear.x, y - ear.y, z - ear.z), g = SHOTS[n] && bank[n] && (has('g_' + n) || bank[n].dry.length), w = g ? v : v / (1 + d * .09); if (w < .01 || going.length > 60) return; if (d < .5) return play(n, w, 0, d);
  let cut = g ? 20000 : 2200 + 17000 * Math.exp(-d / 38), k = 1; if (d > 2.5 && d < 260 && ear.sees && !ear.sees(x, y, z)) { cut = Math.max(900, Math.min(cut, 7000) * .34); k = .74; } if (ear.inside) { cut = Math.min(cut, 3800); k *= .8; }
  const o = source(out, cut).move(x, y, z); o.till = c.currentTime + d / 343 + (g ? 3.4 : LONG[n] || n.startsWith('reload') && 3.4 || 1.3); going.push(o); dest = o.in; try { play(n, w * k, 0, d, ((x / 3 | 0) * 31 + (z / 3 | 0)) + ''); } finally { dest = out; }
}
// ---------- people talking ----------
export const decode = b => c ? c.decodeAudioData(b) : Promise.resolve(null);
// how much of it reaches you from there, and how dull it gets on the way
// R: how far away nothing of it is left. A shout carries: clear at 20 m, hardly there at 50
function reach(x, y, z, v, R = 24) { const d = Math.hypot(x - ear.x, y - ear.y, z - ear.z); let k = v / (1 + Math.pow(Math.max(0, d - 1.5) / (R * .12 + 1), 1.4)) * Math.max(0, Math.min(1, (R - d) / (R * .4))), f = 2400 + 17000 * Math.exp(-d / (R * .5)); if (d > 2.5 && ear.sees && !ear.sees(x, y, z)) { f = Math.max(950, Math.min(f, 7000) * .36); k *= .72; } if (ear.inside) { f = Math.min(f, 3800); k *= .8; } return [k, f]; }
// plays one recorded line: somewhere in the world, over the radio, or right next to you
export function utter(b, o) {
  if (!c || c.state !== 'running') return null; const s = c.createBufferSource(), g = c.createGain(), v = o.v ?? 1, t = c.currentTime; s.buffer = b; let P = null, alive = 1;
  if (o.at) { const [k, f] = reach(...o.at, v, o.far); P = source(out, f).move(...o.at); if (snd.head) P.p.panningModel = 'HRTF'; kept.add(P); g.gain.value = k; s.connect(g).connect(P.in); }
  else if (o.radio) { const h = c.createBiquadFilter(), l = c.createBiquadFilter(), w = c.createWaveShaper(), q = new Float32Array(257); h.type = 'highpass'; h.frequency.value = 420; l.type = 'lowpass'; l.frequency.value = 3100; for (let i = 0; i < 257; i++) q[i] = Math.tanh((i / 128 - 1) * 2.6) * .8; w.curve = q; g.gain.value = v * .8; s.connect(h).connect(w).connect(l).connect(g).connect(out); play('squelch', 1); }
  else { g.gain.value = v; s.connect(g).connect(out); }
  if (amb && !o.at) amb.hush(3); const done = () => { if (!alive) return; alive = 0; if (P) { kept.delete(P); P.end(); } else g.disconnect(); if (o.radio) play('hush0', .8); if (o.end) o.end(); }; s.onended = done; s.start(t + .01);
  return {stop(f = .06) { if (!alive) return; o.end = null; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, f / 3); try { s.stop(c.currentTime + f * 1.5); } catch (e) {} }, move(x, y, z) { if (!P || !alive) return; const [k, f] = reach(x, y, z, v, o.far); P.move(x, y, z, f); g.gain.setTargetAtTime(k, c.currentTime, .08); }};
}
// a bullet goes past: x, y, z is where it is nearest to your head, dx, dy, dz where it is going
export function whiz(x, y, z, dx, dy, dz, v = 1.7) { if (snd.away || !c || c.state !== 'running') return; const l = Math.hypot(dx, dy, dz) || 1, k = 4.5 / l, o = source(out, 20000).move(x - dx * k, y - dy * k, z - dz * k); o.fixed = 1; o.b.pan.value = side(x, z)[0] * .7; o.till = c.currentTime + .6; going.push(o); o.fly(x + dx * k, y + dy * k, z + dz * k, .12); dest = o.in; try { play('whiz', v, .001); } finally { dest = out; } }
