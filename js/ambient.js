// The county when nobody is shooting: mostly quiet. A breeze that comes and goes, leaves near trees, a bird now and then, crickets after dark. Nothing here plays all the time.
const rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
// soft noise, heavier at the bottom, long enough that nobody hears it come round, with the ends blended together
export function softNoise(c, sec, brown) {
  const n = Math.floor(sec * c.sampleRate), f = Math.floor(c.sampleRate * 1.5), B = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = new Float32Array(n + f), o = B.getChannelData(ch); let a = 0, b = 0, e = 0, l = 0; for (let i = 0; i < n + f; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.2; } else { a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; e = .57 * e + w * 1.0526913; d[i] = (a + b + e + w * .1848) * .16; } } for (let i = 0; i < n; i++) o[i] = d[i]; for (let i = 0; i < f; i++) { const u = i / f; o[i] = d[i] * Math.sqrt(u) + d[n + i] * Math.sqrt(1 - u); } } return B;
}
export class Ambient {
  constructor(c, out) {
    this.c = c; this.vol = 1; const G = v => { const g = c.createGain(); g.gain.value = v; return g; }, F = (t, f, q = .4) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, loop = (b, r) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = r; s.start(0, Math.random() * 6); return s; };
    this.main = G(1); this.wall = F('lowpass', 16000); this.wall.connect(this.main).connect(out); const low = softNoise(c, 17, 1), air = softNoise(c, 13, 0);
    this.windF = F('lowpass', 240); this.windG = G(0); loop(low, .8).connect(this.windF).connect(this.windG).connect(this.wall); this.leafG = G(0); loop(air, 1).connect(F('highpass', 1700)).connect(F('lowpass', 5200)).connect(this.leafG).connect(this.wall); this.roadF = F('lowpass', 150); this.roadG = G(0); loop(low, 1.25).connect(this.roadF).connect(this.roadG).connect(this.main);
    this.gust = 0; this.want = .2; this.gt = 0; this.bird = rnd(3, 8); this.crick = 1; this.owl = rnd(20, 50); this.still = 0; this.s = {};
  }
  // something loud happened: the birds stop for a while
  hush(t = 14) { this.still = Math.max(this.still, t); }
  // s: night 0..1, inside, speed m/s when driving, trees 0..1, rough 0..1
  step(dt, s) {
    const t = this.c.currentTime, set = (p, v, k = .6) => { if (isFinite(v)) p.setTargetAtTime(v, t, k); }; if ((this.gt -= dt) < 0) { this.gt = rnd(4, 11); this.want = Math.random() < .45 ? rnd(0, .12) : rnd(.25, 1); } this.gust += (this.want - this.gust) * Math.min(1, dt * .45); this.still = Math.max(0, this.still - dt);
    const g = this.gust * this.gust, in1 = s.inside ? 1 : 0, sp = s.speed || 0, cab = sp > .1 ? .45 : 1; set(this.main.gain, this.vol, .2); set(this.wall.frequency, in1 ? 620 : sp > .1 ? 2600 : 16000, .35); set(this.windG.gain, (.009 + g * .05) * (in1 ? .5 : 1) * cab); set(this.windF.frequency, 170 + g * 260); set(this.leafG.gain, g * .0065 * (.15 + s.trees * .85) * (in1 ? .2 : 1) * cab); set(this.roadG.gain, Math.min(.13, sp * .0044) * (1 + (s.rough || 0) * .7), .15); set(this.roadF.frequency, 90 + sp * 5 + (s.rough || 0) * 60, .15);
    const near = in1 ? .35 : 1, quiet = this.still > 0 || sp > 4; if (!quiet && s.night < .55 && (this.bird -= dt) < 0) { this.bird = rnd(4, 13) * (1.5 - s.trees * .7); this.sing(near * rnd(.4, 1)); } if (!quiet && s.night > .6 && (this.crick -= dt) < 0) { this.crick = rnd(.9, 2.6); this.cricket(near * cl((s.night - .6) * 4)); } if (!quiet && s.night > .75 && (this.owl -= dt) < 0) { this.owl = rnd(28, 70); this.hoot(near); }
  }
  note(f0, f1, at, d, v, pan, cut = 7000) { const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), b = c.createBiquadFilter(), p = c.createStereoPanner(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); b.type = 'lowpass'; b.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .25); g.gain.exponentialRampToValueAtTime(.00005, t + d); p.pan.value = pan; o.connect(b).connect(g).connect(p).connect(this.wall); o.start(t); o.stop(t + d + .02); }
  sing(v) {
    const p = rnd(-.8, .8), k = Math.random(), V = v * .02; if (k < .4) { const f = rnd(2900, 4300), n = 2 + Math.floor(rnd(0, 4)); for (let i = 0; i < n; i++) this.note(f * rnd(.95, 1.05), f * rnd(1.08, 1.3), i * rnd(.12, .16), .085, V, p); } else if (k < .7) { const f = rnd(2300, 3200); this.note(f * 1.25, f * 1.22, 0, .26, V, p); this.note(f, f * .97, .32, .34, V * .9, p); } else if (k < .85) { const f = rnd(3300, 4600), n = 5 + Math.floor(rnd(0, 5)); for (let i = 0; i < n; i++) this.note(f * 1.1, f * .86, i * .062, .045, V * (.5 + i / n * .5), p); } else { const f = rnd(430, 520); this.note(f, f * 1.12, 0, .26, V * 1.7, p, 900); this.note(f * 1.02, f, .34, .5, V * 1.5, p, 900); this.note(f, f * .97, .98, .5, V * 1.3, p, 900); }
  }
  cricket(v) { const p = rnd(-.9, .9), f = rnd(3900, 4500), n = 3 + Math.floor(rnd(0, 3)); for (let r = 0; r < 1 + rnd(0, 2); r++) for (let i = 0; i < n; i++) this.note(f, f * 1.01, r * .42 + i * .055, .04, v * .0055, p); }
  hoot(v) { const p = rnd(-.7, .7), f = rnd(330, 390); [[0, .18], [.34, .16], [.62, .45]].forEach(([a, d]) => this.note(f, f * .93, a, d, v * .03, p, 700)); }
}
