// All sound is made in code. The RV engine is the pulse-and-pipe model in engineaudio.js; the rest are short bursts.
import {EngineAudio} from './engineaudio.js';
import {Ambient} from './ambient.js';
let c, out, noise, eng, engOut, amb;
export const snd = {vol: .8, bg: .7, on: false};
export function start() {
  if (c) { c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  c = new A(); out = c.createDynamicsCompressor(); out.threshold.value = -14; const m = snd.m = c.createGain(); m.gain.value = snd.vol; out.connect(m).connect(c.destination);
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  engOut = c.createGain(); engOut.gain.value = .55; engOut.connect(out); eng = new EngineAudio(c, engOut); eng.use('truckv8'); snd.on = true;
  amb = new Ambient(c, out); amb.vol = 0; amb.main.gain.value = 0;
}
document.addEventListener('visibilitychange', () => c && (document.hidden ? c.suspend() : c.resume()));
export const setVol = v => { snd.vol = v; if (snd.m) snd.m.gain.value = v; };
export const setBg = v => { snd.bg = v; };
// the world around, or nothing at all when s is left out
export function ambience(dt = 0, s) { if (!amb) return; amb.vol = s ? snd.bg * 1.4 : 0; amb.step(dt, s || {night: 0, trees: 0, speed: 0}); }
const LOUD = {pistol: 9, smg: 12, magnum: 14, rifle: 16, shotgun: 16, boom: 25, crash: 9, siren: 12};
export function engine(s, dt, kind) { if (eng) { if (kind) eng.use(kind); eng.set(s, dt); } }
const env = (g, v, a, d, t) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function hiss(v, f, q, d, type = 'lowpass', f2, t0 = 0, pan = 0) { const t = c.currentTime + t0, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, v, .002, d, t); p.pan.value = pan; s.connect(b).connect(g).connect(p).connect(out); s.start(t, Math.random()); s.stop(t + d + .05); }
function tone(v, f, f2, d, type = 'sine', t0 = 0, pan = 0) { const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); env(g, v, .004, d, t); p.pan.value = pan; o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + d + .05); }
const S = {
  pistol(v) { hiss(v, 5200, .6, .13, 'lowpass', 500); tone(v * .8, 210, 60, .09); hiss(v * .25, 900, .5, .4, 'lowpass', 200, .03); },
  smg(v) { hiss(v * .8, 6000, .6, .08, 'lowpass', 800); tone(v * .6, 240, 80, .06); },
  magnum(v) { hiss(v * 1.2, 4200, .5, .25, 'lowpass', 250); tone(v, 150, 40, .18); hiss(v * .4, 700, .5, .7, 'lowpass', 120, .04); },
  rifle(v) { hiss(v * 1.1, 7000, .5, .16, 'lowpass', 400); tone(v * .8, 170, 45, .12); hiss(v * .35, 900, .4, .7, 'lowpass', 150, .04); },
  shotgun(v) { hiss(v * 1.3, 3600, .5, .28, 'lowpass', 200); tone(v * 1.1, 120, 35, .2); hiss(v * .4, 600, .5, .7, 'lowpass', 120, .05); },
  flame(v) { hiss(v * .5, 700, .6, .16, 'bandpass', 420); }, thump(v) { tone(v, 130, 45, .22); hiss(v * .4, 900, .6, .12); },
  zap(v) { for (let i = 0; i < 4; i++) { hiss(v * .5, 3000 + Math.random() * 3000, 4, .05, 'bandpass', 0, i * .045); tone(v * .2, 900 + Math.random() * 900, 90, .06, 'sawtooth', i * .045); } },
  boom(v) { hiss(v * 1.6, 1800, .4, 1.1, 'lowpass', 60); tone(v * 1.4, 90, 25, .6); },
  empty(v) { hiss(v * .4, 3000, 3, .03, 'bandpass'); }, reload(v) { hiss(v * .5, 2200, 3, .04, 'bandpass'); hiss(v * .5, 1500, 3, .05, 'bandpass', 0, .18); }, rack(v) { hiss(v * .6, 1800, 3, .05, 'bandpass'); hiss(v * .6, 2600, 3, .05, 'bandpass', 0, .1); },
  hit(v) { hiss(v * .6, 900, 1, .09, 'lowpass', 300); }, head(v) { hiss(v * .8, 1500, 1, .12, 'lowpass', 300); tone(v * .3, 900, 300, .06, 'square'); }, swing(v) { hiss(v * .35, 800, 1.5, .16, 'bandpass', 1900); }, thud(v) { tone(v, 110, 40, .16); hiss(v * .5, 500, .7, .12); },
  crash(v) { hiss(v, 2400, .5, .35, 'lowpass', 300); tone(v * .8, 95, 40, .22); for (let i = 0; i < 3; i++) hiss(v * .3, 2500 + Math.random() * 3000, 8, .1, 'bandpass', 0, .04 + i * .05); }, wood(v) { hiss(v, 1400, 1.4, .1, 'bandpass', 500); hiss(v * .6, 900, 2, .12, 'bandpass', 0, .06); },
  hurt(v) { S.voice(v, 0, 150, .22, 660, 1180, .75); hiss(v * .5, 600, .7, .1); }, step(v) { hiss(v * .16, 420, .8, .06, 'lowpass', 160); },
  // voices: a buzz through two vowel-shaped filters
  voice(v, p, f, d, a, b, up = 1.2) { const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), q = c.createStereoPanner(), m = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * up, t + d * .3); o.frequency.linearRampToValueAtTime(f * .82, t + d); for (const [fr, Q, k] of [[a, 6, 1], [b, 8, .6], [2500, 6, .15]]) { const h = c.createBiquadFilter(), w = c.createGain(); h.type = 'bandpass'; h.frequency.setValueAtTime(fr, t); h.frequency.linearRampToValueAtTime(fr * (.8 + Math.random() * .5), t + d); h.Q.value = Q; w.gain.value = k; o.connect(h).connect(w).connect(m); } env(g, v * 1.6, .03, d, t); q.pan.value = p; m.connect(g).connect(q).connect(out); o.start(); o.stop(t + d + .1); hiss(v * .12, 1800, 2, d * .7, 'bandpass', 900, 0, p); },
  shout(v, p) { const f = 120 + Math.random() * 50, V = [[730, 1090], [570, 840], [530, 1840], [660, 1720]], n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const w = V[Math.floor(Math.random() * 4)]; setTimeout(() => S.voice(v, p, f * (i ? .95 : 1.12), .16 + Math.random() * .12, ...w, 1.35), i * 190); } },
  mutter(v, p) { const f = 88 + Math.random() * 26, V = [[490, 1350], [440, 1020], [570, 840]]; for (let i = 0; i < 3 + Math.random() * 3; i++) setTimeout(() => S.voice(v * .6, p, f * (.94 + Math.random() * .12), .12, ...V[i % 3], 1.05), i * 150); }, grunt(v, p) { S.voice(v, p, 130 + Math.random() * 30, .17, 640, 1190, .8); },
  whiz(v, p) { hiss(v * .5, 3800, 5, .12, 'bandpass', 1200, 0, p || (Math.random() - .5)); }, ting(v, p) { tone(v * .25, 1900 + Math.random() * 900, 1500, .12, 'triangle', 0, p); hiss(v * .5, 3000, 2, .05, 'bandpass'); },
    ui(v) { tone(v * .12, 620, 760, .04, 'triangle'); }, pick(v) { hiss(v * .25, 1400, 1.5, .06, 'bandpass'); tone(v * .1, 420, 640, .06, 'triangle'); }, drop(v) { hiss(v * .3, 500, 1, .08); }, bad(v) { tone(v * .2, 200, 140, .12, 'square'); },
  cash(v) { tone(v * .2, 1250, 1260, .1, 'triangle'); tone(v * .2, 1660, 1670, .22, 'triangle', .07); }, craft(v) { for (let i = 0; i < 3; i++) hiss(v * .6, 2600, 9, .08, 'bandpass', 0, i * .13); tone(v * .2, 520, 1040, .2, 'triangle', .4); },
  win(v) { [392, 494, 587, 784].forEach((f, i) => tone(v * .25, f, f, .35, 'triangle', i * .12)); }, lose(v) { [330, 262, 196].forEach((f, i) => tone(v * .3, f, f * .97, .5, 'triangle', i * .22)); },
  siren(v) { tone(v * .4, 480, 980, .8, 'sawtooth'); tone(v * .4, 980, 480, .8, 'sawtooth', .8); }, door(v) { hiss(v * .5, 700, 1, .1); tone(v * .5, 140, 70, .1); }, pry(v) { hiss(v * .4, 1800, 12, .18, 'bandpass', 1200); }, horn(v) { tone(v * .3, 262, 260, .4, 'sawtooth'); tone(v * .3, 330, 328, .4, 'sawtooth'); }
};
const last = {};
export function play(n, v = 1, pan = 0) { if (!c || c.state !== 'running' || !S[n] || v < .01) return; const t = c.currentTime; if (last[n] && t - last[n] < .03) return; last[n] = t; if (LOUD[n] && v > .12 && amb) amb.hush(LOUD[n]); try { S[n](v * .5, Math.max(-1, Math.min(1, pan))); } catch (e) {} }
// distance and side from the listener
export const ear = {x: 0, z: 0, yaw: 0};
export function at(n, x, z, v = 1) { const dx = x - ear.x, dz = z - ear.z, d = Math.hypot(dx, dz); play(n, v / (1 + d * .09), d < 1 ? 0 : (dz * Math.sin(ear.yaw) - dx * Math.cos(ear.yaw)) / d * .7); }
