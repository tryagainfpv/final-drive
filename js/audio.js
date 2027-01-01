// All sound is made in code. The RV engine is the pulse-and-pipe model in engineaudio.js; the rest are short bursts.
import {EngineAudio} from './engineaudio.js';
import {Ambient} from './ambient.js';
import {GUNS as SHOTS, HAND, shot, tail, handling} from './gunsynth.js';
let c, out, noise, eng, engOut, amb, eng2;
export const snd = {vol: .8, bg: .7, on: false};
export function start() {
  if (c) { c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  c = new A(); out = c.createDynamicsCompressor(); out.threshold.value = -14; const m = snd.m = c.createGain(); m.gain.value = snd.vol; out.connect(m).connect(c.destination);
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  engOut = c.createGain(); engOut.gain.value = .55; engOut.connect(out); eng = new EngineAudio(c, engOut); eng.use('truckv8'); snd.on = true;
  build(); amb = new Ambient(c, out); amb.vol = 0; amb.main.gain.value = 0;
}
export const context = () => c;
// with others in a lobby the sound goes on when you look at another window, or you would not hear them
document.addEventListener('visibilitychange', () => c && (document.hidden && !snd.keep ? c.suspend() : c.resume()));
export const setVol = v => { snd.vol = v; if (snd.m) snd.m.gain.value = v; };
export const setBg = v => { snd.bg = v; };
// the world around, or nothing at all when s is left out
export function ambience(dt = 0, s) { if (!amb) return; amb.vol = s ? snd.bg * 1.4 : 0; amb.step(dt, s || {night: 0, trees: 0, speed: 0}); }
const LOUD = {pistol: 9, smg: 12, magnum: 14, rifle: 16, shotgun: 16, boom: 25, crash: 9, siren: 12};
// the nearest RV that is not yours
export function engine2(s, dt, kind) { if (!c) return; if (!eng2) { if (!s.level) return; eng2 = new EngineAudio(c, engOut); eng2.use(kind || 'truckv8'); } if (kind) eng2.use(kind); eng2.set(s, dt); }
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
  empty(v, p) { play('dry', v, p); }, reload(v, p) { play('magout', v, p); setTimeout(() => play('magin', v, p), 900); setTimeout(() => play('slide', v, p), 1250); }, rack(v) { hiss(v * .6, 1800, 3, .05, 'bandpass'); hiss(v * .6, 2600, 3, .05, 'bandpass', 0, .1); },
  gulp(v) { tone(v * .5, 190 + Math.random() * 40, 420, .07); tone(v * .35, 330, 150, .08, 'sine', .07); hiss(v * .1, 500, 2, .09, 'bandpass', 900); }, crunch(v) { for (let i = 0; i < 5; i++) hiss(v * (.2 + Math.random() * .3), 1800 + Math.random() * 3200, 2.5, .018 + Math.random() * .03, 'bandpass', 0, i * .028 + Math.random() * .02); }, chew(v) { hiss(v * .22, 700 + Math.random() * 400, 1.6, .06, 'bandpass', 380); hiss(v * .12, 1500, 2, .04, 'bandpass', 0, .05); }, fizz(v) { hiss(v * .5, 6500, .8, .32, 'highpass'); hiss(v * .5, 2600, 3, .04, 'bandpass'); }, rattle(v) { for (let i = 0; i < 6; i++) hiss(v * .3, 3600 + Math.random() * 1800, 7, .022, 'bandpass', 0, i * .035 + Math.random() * .015); }, rip(v) { hiss(v * .4, 1500, .9, .2, 'bandpass', 4200); }, wrap(v) { hiss(v * .18, 1100, 1.1, .16, 'bandpass', 1900); }, breath(v) { hiss(v * .16, 900, 1.2, .4, 'bandpass', 500); },
  talk(v) { tone(v * .22, 620, 880, .05); hiss(v * .12, 2600, 2, .05, 'bandpass'); }, hush0(v) { tone(v * .18, 700, 430, .06); },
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
  weld(v, p) { hiss(v * .5, 4200, .8, .09, 'bandpass', 2600 + Math.random() * 3000, 0, p); if (Math.random() < .5) tone(v * .1, 90 + Math.random() * 60, 70, .08, 'sawtooth', 0, p); if (Math.random() < .3) hiss(v * .5, 7000, 2, .02, 'highpass', 6000, Math.random() * .05, p); }, pop(v, p) { hiss(v * 1.2, 1600, .7, .09, 'lowpass', 300, 0, p); tone(v * .6, 190, 60, .12, 'sine', 0, p); hiss(v * .35, 3200, 1, .9, 'bandpass', 1500, .05, p); },
  ring(v, p) { for (let i = 0; i < 6; i++) { tone(v * .16, 2350, 2330, .035, 'triangle', i * .05, p); tone(v * .09, 3680, 3650, .03, 'triangle', i * .05 + .02, p); } }, beep(v) { tone(v * .14, 1400, 1400, .07, 'sine'); tone(v * .14, 1900, 1900, .1, 'sine', .11); }, radio(v, p) { hiss(v * .3, 1700, 1.2, .5, 'bandpass', 2400, 0, p); for (let i = 0; i < 5; i++) tone(v * .12, 700 + Math.random() * 900, 700 + Math.random() * 900, .07, 'square', i * .09, p); },
  siren(v) { tone(v * .4, 480, 980, .8, 'sawtooth'); tone(v * .4, 980, 480, .8, 'sawtooth', .8); }, door(v) { hiss(v * .5, 700, 1, .1); tone(v * .5, 140, 70, .1); }, pry(v) { hiss(v * .4, 1800, 12, .18, 'bandpass', 1200); }, horn(v) { tone(v * .3, 262, 260, .4, 'sawtooth'); tone(v * .3, 330, 328, .4, 'sawtooth'); }
};
// ---------- guns and their handling, worked out once and kept. A few versions of each, so no two shots in a row are the same ----------
const bank = {}, buf = (l) => { const b = c.createBuffer(l.length, l[0].length, c.sampleRate); l.forEach((d, i) => b.copyToChannel(d, i)); return b; };
function build() { const jobs = []; for (const n in SHOTS) { bank[n] = {dry: [], out: [], room: []}; } for (let v = 1; v < 5; v++) for (const n in SHOTS) { jobs.push(() => bank[n].dry.push(buf([shot(n, v, c.sampleRate)]))); if (v < 3) jobs.push(() => bank[n].out.push(buf(tail(n, 0, v, c.sampleRate)))); if (v < 2) jobs.push(() => bank[n].room.push(buf(tail(n, 1, v, c.sampleRate)))); } for (const n in HAND) { bank[n] = {hand: []}; for (let v = 1; v < 4; v++) jobs.push(() => bank[n].hand.push(buf([handling(n, v, c.sampleRate)]))); } const go = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 7) jobs.shift()(); if (jobs.length) setTimeout(go, 12); }; go(); }
const pickOf = (o, l) => { let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === o.i) i = (i + 1) % l.length; o.i = i; return l[i]; };
function voice(b, g, pan, fc, rate = 1, t0 = 0) { const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = Math.min(fc, c.sampleRate * .45); f.Q.value = .3; a.gain.value = g; p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(f).connect(a).connect(p).connect(out); s.start(c.currentTime + t0); }
// close up it is the crack, far away it is the echo. Sound also takes its time to get here
function gunshot(n, v, pan, d) { const b = bank[n], g = SHOTS[n], t = c.currentTime, fast = b.t && t - b.t < .16; b.t = t; const wait = Math.min(.9, d / 343), k = rnd(.965, 1.035), far = Math.exp(-d / 60); voice(pickOf(b, b.dry), v * g.lv * .8 / (1 + d * .06), pan, 700 + 17000 * far * far, k, wait); if (b.out.length) voice(pickOf(b.out, b.out), v * g.lv * g.tail[0] * (snd.room ? .22 : 1) * (fast ? .4 : 1) * .85 / (1 + d * .016), pan * .5, 500 + 6500 * far, rnd(.93, 1.07), wait + .004); if (snd.room && b.room.length && d < 25) voice(b.room[0], v * g.lv * .5 * (fast ? .5 : 1), pan * .4, 9000, rnd(.95, 1.05), wait); }
const rnd = (a, b) => a + Math.random() * (b - a);
export const setRoom = on => { snd.room = on; };
const ALIAS = {rack: 'slide'};
const last = {};
export function play(n, v = 1, pan = 0, d = 0) { n = ALIAS[n] || n; const b = bank[n]; if (!c || c.state !== 'running' || !S[n] && !b || v < .01) return; const t = c.currentTime; if (last[n] && t - last[n] < .03) return; last[n] = t; if (b && b.dry && b.dry.length) { if (v > .12 && amb) amb.hush(14); try { gunshot(n, v, pan, d); } catch (e) {} return; } if (b && b.hand) { if (b.hand.length) voice(pickOf(b, b.hand), v * .5, pan, 1500 + 14000 * Math.exp(-d / 20), rnd(.95, 1.05)); return; } if (LOUD[n] && v > .12 && amb) amb.hush(LOUD[n]); try { S[n](v * .5, Math.max(-1, Math.min(1, pan))); } catch (e) {} }
// distance and side from the listener
export const ear = {x: 0, z: 0, yaw: 0};
export function at(n, x, z, v = 1) { const dx = x - ear.x, dz = z - ear.z, d = Math.hypot(dx, dz); play(n, SHOTS[n] && bank[n] && bank[n].dry.length ? v : v / (1 + d * .09), d < 1 ? 0 : (dz * Math.sin(ear.yaw) - dx * Math.cos(ear.yaw)) / d * .7, d); }
