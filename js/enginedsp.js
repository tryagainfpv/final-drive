// Engine sound from first principles, no samples. Each cylinder fires its own pressure pulse, a little different every time, into its
// own header pipe. The headers meet in a collector, the collector feeds a long tailpipe, and echoes run up and down all of them.
// Induction, valve gear, turbo, gears and unburnt fuel going off in the hot pipe are separate sources.
//
// This file has no imports. Load it as an AudioWorklet module (it registers the processor 'engine-sounds'), or import it and call
// new EngineCore(sampleRate, key).process(buffer, null, buffer.length) anywhere, including Node for offline renders.

const PI2 = Math.PI * 2;
const cl = (x, a, b) => x < a ? a : x > b ? b : x;   // clamp
const mx = (a, b, t) => a + (b - a) * t;             // mix

// Firing times as a fraction of the 720 degree cycle (two crank turns)
const I3 = [0, 1/3, 2/3], I4 = [0, .25, .5, .75], I5 = [0, .2, .4, .6, .8], I6 = [0, 1/6, 2/6, .5, 4/6, 5/6];
const V8 = [0, .125, .25, .375, .5, .625, .75, .875];
// Which exhaust pipe each firing goes to. A cross-plane crank gives each side an uneven beat, a flat-plane crank alternates
const CROSS = [0, 1, 0, 0, 1, 0, 1, 1], FLAT = [0, 1, 0, 1, 0, 1, 0, 1];

// One definition per engine.
//   red, idle  rpm
//   fire       when each cylinder fires, 0..1 of a 720 degree cycle. Its length is the number of cylinders
//   run        header length of each cylinder in metres, same order as fire. Uneven lengths make the burble
//   bank       optional: 0 or 1 for each cylinder, two separate tailpipes
//   tail       tailpipe length in metres
//   body       three silencer resonances, each [Hz, Q, gain]
//   turbo      0 for none, about 1 for normal
//   pops       how readily unburnt fuel bangs, about 1 for normal
//   whine      straight-cut gear whine, about 1 for a race gearbox
//   intake     induction roar, .8 if left out, 1.5 to 2.3 for open throttles
//   feel       optional: replaces any of the FEEL values below for this engine only
//   ev         1 for an electric motor. Only red, idle and name matter then
export const CARS = {
  // fours
  turbo4:      {name:'Turbo four', note:'Even, tight, whistling', red:7400, idle:1000, fire:I4, run:[.55,.62,.58,.66], tail:2.4, body:[[105,2.2,1.0],[330,2.2,1.1],[980,1.8,.9]], turbo:1, pops:1, whine:1},
  smallturbo4: {name:'Small turbo four', note:'Light and buzzy', red:6600, idle:950, fire:I4, run:[.42,.46,.44,.41], tail:1.9, body:[[140,2,1],[420,2.2,1.2],[1300,1.8,.8]], turbo:.8, pops:.9, whine:.6},
  bigturbo4:   {name:'Big turbo four', note:'Deep, lots of whistle', red:7000, idle:850, fire:I4, run:[.6,.7,.64,.75], tail:2.3, body:[[98,2.2,1.3],[290,2.2,1.2],[880,1.8,.9]], turbo:1.3, pops:1.1, whine:.8},
  hardturbo4:  {name:'Hard turbo four', note:'Tense, bangs a lot', red:7600, idle:1050, fire:I4, run:[.50,.60,.54,.66], tail:2.0, body:[[112,2.2,1.1],[345,2.2,1.3],[1060,1.8,1]], turbo:1.35, pops:1.6, whine:.9},
  openturbo4:  {name:'Big-pipe turbo four', note:'Turbo with a big open pipe', red:7400, idle:950, fire:I4, run:[.58,.66,.62,.72], tail:2.7, body:[[92,2.3,1.4],[265,2.2,1.2],[820,1.8,.9]], turbo:1.2, pops:1.3, whine:.6},
  small4:      {name:'Small old four', note:'Eager, no turbo', red:8000, idle:1000, fire:I4, run:[.40,.45,.43,.38], tail:1.7, body:[[165,2,1],[480,2.2,1.3],[1400,1.8,1]], turbo:0, pops:.8, whine:1, intake:1.7},
  big4:        {name:'Big old four', note:'Slow, full, no turbo', red:7600, idle:900, fire:I4, run:[.75,.86,.88,.78], tail:2.9, body:[[92,2.2,1.3],[250,2.2,1.2],[760,1.8,1]], turbo:0, pops:.7, whine:.4, intake:1.8},
  short4:      {name:'Short-pipe four', note:'Hard edge, no turbo', red:7800, idle:950, fire:I4, run:[.55,.68,.60,.72], tail:1.1, body:[[140,2,1.1],[400,2.2,1.3],[1150,1.8,1.1]], turbo:0, pops:.9, whine:.5, intake:1.6},
  throttles4:  {name:'Four-throttle four', note:'Loud intake, no turbo', red:8400, idle:1050, fire:I4, run:[.62,.68,.70,.64], tail:2.4, body:[[120,2.1,1.2],[340,2.2,1.3],[1000,1.8,1.1]], turbo:0, pops:1, whine:.7, intake:2.2},
  screamer4:   {name:'Screaming four', note:'High and thin, no turbo', red:9200, idle:1150, fire:I4, run:[.36,.38,.37,.39], tail:.9, body:[[185,2,1],[540,2.2,1.3],[1700,1.7,1.3]], turbo:0, pops:1.2, whine:.8, intake:2.3},
  // flat fours
  flat4:       {name:'Turbo flat four', note:'Some burble', red:7000, idle:950, fire:I4, run:[.55,.95,1.0,.58], tail:2.5, body:[[95,2.2,1.3],[270,2.2,1.2],[820,1.8,.9]], turbo:1, pops:1, whine:1},
  unevenflat4: {name:'Uneven flat four', note:'The full boxer burble', red:7000, idle:950, fire:I4, run:[.45,1.35,1.42,.50], tail:2.6, body:[[82,2.2,1.4],[230,2.2,1.3],[700,1.8,.9]], turbo:.9, pops:1, whine:.9},
  stubflat4:   {name:'Stub-pipe flat four', note:'Dry and raw, no turbo', red:7600, idle:950, fire:I4, run:[.40,.92,.96,.44], tail:.8, body:[[130,2.2,1.4],[370,2.2,1.3],[1050,1.7,1]], turbo:0, pops:1.4, whine:.8, intake:1.5},
  // three, five, six
  turbo3:      {name:'Turbo three', note:'Off-beat thrum', red:7200, idle:1000, fire:I3, run:[.5,.58,.53], tail:2.1, body:[[110,2,1.2],[300,2.2,1.2],[900,1.8,1]], turbo:1, pops:1.2, whine:1},
  turbo5:      {name:'Turbo five', note:'Warbling, violent', red:8200, idle:1050, fire:I5, run:[.50,.74,.60,.80,.55], tail:1.8, body:[[125,2,1.1],[360,2.2,1.3],[1150,1.7,1.2]], turbo:1.2, pops:1.5, whine:1.1},
  turbo6:      {name:'Turbo straight six', note:'Smooth and rich', red:7200, idle:850, fire:I6, run:[.6,.64,.68,.68,.64,.6], tail:2.8, body:[[110,2.2,1.1],[290,2.4,1.3],[1000,2,1]], turbo:1, pops:.9, whine:.5},
  twinturbo6:  {name:'Twin-turbo straight six', note:'Smooth, then howling', red:8000, idle:950, fire:I6, run:[.52,.56,.60,.60,.56,.52], tail:2.6, body:[[104,2.3,1.2],[300,2.4,1.4],[1100,1.9,1.1]], turbo:1.4, pops:1.3, whine:.7},
  uneventurbo6:{name:'Uneven turbo six', note:'Ragged race engine', red:7800, idle:950, fire:I6, run:[.42,.60,.48,.66,.44,.58], tail:1.5, body:[[118,2,1.2],[340,2.2,1.3],[1250,1.7,1.2]], turbo:1.6, pops:1.7, whine:1.2},
  // V8s
  crossv8:     {name:'Cross-plane V8', note:'Big lazy burble, no turbo', red:5600, idle:700, fire:V8, bank:CROSS, run:[.5,.95,.55,1.0,.98,.52,1.02,.54], tail:3.2, body:[[62,2,1.7],[160,2.2,1.4],[480,1.8,.9]], turbo:0, pops:.7, whine:.25, intake:1.2},
  turbov8:     {name:'Turbo V8', note:'Even headers, muffled beat', red:6800, idle:750, fire:V8, bank:CROSS, run:[.55,.62,.58,.66,.64,.56,.6,.63], tail:2.9, body:[[72,2,1.5],[190,2.2,1.3],[620,1.8,.9]], turbo:.6, pops:1, whine:.4},
  blownv8:     {name:'Big blown V8', note:'Deepest of the lot', red:6400, idle:620, fire:V8, bank:CROSS, run:[.55,1.02,.60,1.05,1.0,.56,1.08,.58], tail:3.0, body:[[56,2.1,1.9],[142,2.2,1.5],[430,1.8,1]], turbo:.8, pops:1.1, whine:.2, intake:1.4},
  racev8:      {name:'Race V8', note:'Short side pipes, no turbo', red:8000, idle:900, fire:V8, bank:CROSS, run:[.46,.50,.48,.52,.50,.47,.49,.51], tail:1.1, body:[[96,2.1,1.5],[255,2.2,1.4],[860,1.8,1.2]], turbo:0, pops:1.5, whine:.9, intake:1.6},
  truckv8:     {name:'Raid truck V8', note:'Slow, heavy, one stack', red:3800, idle:520, fire:V8, run:[.30,.42,.34,.47,.32,.45,.37,.49], tail:3.6, body:[[58,2.2,1.9],[150,2.2,1.5],[430,1.7,1]], turbo:0, pops:1.5, whine:.9, intake:1.9},
  // starting points made for this kit, checked by measurement but not yet tuned by ear
  vtwin:       {name:'V-twin', note:'Starting point: loping, uneven', red:6200, idle:850, fire:[0,.4375], run:[.55,.80], tail:1.3, body:[[78,2,1.6],[215,2.2,1.3],[720,1.8,1]], turbo:0, pops:1, whine:0, intake:1.3},
  bike4:       {name:'High-revving bike four', note:'Starting point: a howl', red:13500, idle:1300, fire:I4, run:[.34,.35,.35,.34], tail:.7, body:[[230,2,.9],[680,2.2,1.2],[2100,1.7,1.3]], turbo:0, pops:1, whine:.5, intake:2.2},
  flatv8:      {name:'Flat-plane V8', note:'Starting point: even, tearing', red:8800, idle:950, fire:V8, bank:FLAT, run:[.44,.45,.44,.46,.45,.44,.46,.45], tail:1.3, body:[[125,2,1.1],[380,2.2,1.4],[1300,1.7,1.3]], turbo:0, pops:1.2, whine:.6, intake:1.9},
  diesel4:     {name:'Turbo diesel four', note:'Starting point: clatter, no pops', red:4400, idle:780, fire:I4, run:[.40,.48,.44,.50], tail:3.2, body:[[74,2.2,1.6],[185,2.2,1.2],[520,1.8,.7]], turbo:1.1, pops:0, whine:.2, intake:.9, feel:{rasp:.6,bark:1.1,mech:3.5,rough:1.9}},
  electric:    {name:'Electric motor', note:'Starting point: no pistons', red:16000, idle:0, ev:1}
};

// The balance of the layers, 1 is neutral. growl: low uneven throb. bark: how hard the pipe tears. rasp: bright edge. rough: how
// different each firing is. The rest speak for themselves
export const FEEL = {growl:1.1, bark:1.9, rasp:1.7, rough:1.5, intake:1.3, turbo:1.2, whine:1.2, pops:1.8, mech:1.4};

// Band-pass filter with 0 dB at its peak
class BP {
  constructor(sr, f, q) { this.sr = sr; this.a = this.b = 0; this.set(f, q); }
  set(f, q) {
    const w = PI2 * Math.min(f, this.sr * .45) / this.sr, s = Math.sin(w) / (2 * q), n = 1 + s;
    this.b0 = s / n; this.a1 = -2 * Math.cos(w) / n; this.a2 = (1 - s) / n;
  }
  run(x) {
    const y = this.b0 * x + this.a;
    this.a = -this.a1 * y + this.b; this.b = -this.b0 * x - this.a2 * y;
    return y;
  }
}

// A pipe open at the far end. The pressure wave travels there and back at 520 m/s (hot gas), returns upside down and duller, and
// meets the next pulse. That makes the pipe ring at 520/(4 x length) Hz and its odd multiples.
class Pipe {
  constructor(sr, len, refl, damp) {
    this.n = Pipe.size(sr, len); this.b = new Float32Array(this.n);
    this.i = 0; this.r = refl; this.d = damp; this.l = 0;
  }
  static size(sr, len) { return Math.max(4, Math.round(2 * len / 520 * sr)); }
  run(x) {
    const e = this.b[this.i];
    this.l += (e - this.l) * this.d;
    const v = x - this.l * this.r;
    this.b[this.i] = v; if (++this.i >= this.n) this.i = 0;
    return v;
  }
}

export class EngineCore {
  // key: a name in CARS, or a definition object. feel: overrides for FEEL
  constructor(sr, key = 'turbo4', feel = {}) {
    this.sr = sr; this.seed = 12345; this.mine = {...feel};
    // Inputs, set from outside at any time. rpm; load 0..1 (smoothed throttle); boost 0..1; gear: whine pitch in Hz, 0 for none;
    // push: whine strength; cut: 1 during a gear change; limit: 1 on the rev limiter; off: 1 to stop working
    this.p = {rpm:900, load:0, boost:0, gear:0, push:0, cut:0, limit:0, off:0};
    this.banged = 0; this.rpm = 900; this.load = 0; this.boost = 0; this.car(key);
  }
  // Small fast random number, 0..1. The same seed gives the same sound, which makes tests possible
  R() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return (s >>> 0) / 4294967296; }

  // Put in an engine, from cold
  car(key) {
    const c = this.c = this.define(key), sr = this.sr, n = c.fire.length;
    this.N = n; this.ph = 0;
    this.old = new Float32Array(n).fill(9); this.amp = new Float32Array(n).fill(.2); this.dec = new Float32Array(n).fill(.002);
    this.at = new Float32Array(n).fill(1); this.jit = new Float32Array(n);
    this.bias = c.fire.map((_, i) => [.10,-.13,.05,-.07,.12,-.04,.08,-.11][i % 8]);   // no two cylinders are equally strong
    this.runs = c.run.map(l => new Pipe(sr, l, .52, .62));
    const banks = c.bank ? 2 : 1; this.tails = [];
    for (let b = 0; b < banks; b++) this.tails.push(new Pipe(sr, c.tail * (b ? 1.09 : 1), .46, .34));
    this.body = c.body.map(([f, q, g]) => ({f: new BP(sr, f, q), g}));
    this.pres = new BP(sr, 2300, .9); this.low = new BP(sr, c.body[0][0] * .75, .8);
    this.in1 = new BP(sr, 250, 2.2); this.in2 = new BP(sr, 640, 1.8);
    this.m1 = new BP(sr, 1500, 2); this.m2 = new BP(sr, 3300, 1.6);
    this.tb = new BP(sr, 3000, 6); this.fb = new BP(sr, 1900, 1.4); this.pb = new BP(sr, 1300, .8);
    this.dc = 0; this.ns = 0; this.n2 = 0; this.lp1 = 0; this.lp2 = 0; this.clk = 0; this.tq = 0; this.wob = 0; this.wt = 0;
    this.gp = 0; this.lg = 0; this.pop = []; this.fl = null; this.hot = 0; this.was = 0; this.wcut = 0;
  }
  // Fills in what a definition leaves out, and settles the layer balance
  define(key) {
    const d = typeof key === 'object' && key ? key : CARS[key] || CARS.turbo4, c = {turbo:0, pops:1, whine:0, tail:2, ...d};
    if (!c.fire) c.fire = I4;
    if (!c.run) c.run = c.fire.map(() => .5);
    if (!c.body) c.body = [[105,2.2,1],[330,2.2,1],[980,1.8,1]];
    this.F = {...FEEL, ...c.feel, ...this.mine};
    return c;
  }
  // Change the numbers of the running engine without restarting it, for sliders
  tune(def) {
    const o = this.c, c = this.define(def);
    if (c.fire.length !== this.N || !!c.bank !== !!o.bank || !!c.ev !== !!o.ev) return this.car(def);
    this.c = c;
    const fit = (p, len) => { const n = Pipe.size(this.sr, len); if (n === p.n) return; const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = p.b[(p.i + (i * p.n / n | 0)) % p.n]; p.b = b; p.n = n; p.i = 0; };
    this.runs.forEach((p, i) => fit(p, c.run[i])); this.tails.forEach((p, b) => fit(p, c.tail * (b ? 1.09 : 1)));
    this.body.forEach((b, i) => { b.f.set(c.body[i][0], c.body[i][1]); b.g = c.body[i][2]; }); this.low.set(c.body[0][0] * .75, .8);
  }
  feel(f) { Object.assign(this.mine, f); Object.assign(this.F, f); }

  // A bang in the pipe, k is its strength, at is a delay in seconds
  bang(k, at = 0) {
    if (this.F.pops * this.c.pops > 0) this.banged++;                              // counted so that a game can light the exhaust
    if (this.pop.length < 10) this.pop.push({t: -at, k, d: .0035 + this.R() * .009, f: 70 + this.R() * 90, n: .5 + this.R() * .7});
  }
  // Turbo surge: the air has nowhere to go when the throttle shuts, and stutters back through the wheel
  flutter(k) { this.fl = {t: 0, k, f: 24 + this.R() * 4, ph: 0}; }

  // Once per block: what the driver is doing
  events(dt) {
    const p = this.p, F = this.F, c = this.c, rr = this.rpm / c.red;
    if (p.load > .55) this.hot = 1; else this.hot *= Math.exp(-dt / 1.3);         // the pipe stays hot for a second or so
    const lift = this.was > .5 && p.load < .2;
    if (lift) {
      if (this.boost > .42 && c.turbo) this.flutter(this.boost);
      if (this.rpm > 3600) for (let i = 0, t = .03, n = 1 + this.R() * 4; i < n; i++) { this.bang(.55 + this.R() * .7, t); t += .03 + this.R() * .09; }
    }
    this.was = p.load > this.was ? p.load : this.was + (p.load - this.was) * Math.min(1, dt / .12); if (lift) this.was = 0;
    if (p.load < .15 && this.rpm > 3200 && this.hot > .12 && this.R() < dt * 11 * c.pops * F.pops * this.hot * rr) this.bang(.25 + this.R() ** 2 * .95);
    if (this.wcut && !p.cut && this.rpm > 3500) this.bang(.7 + this.R() * .6);     // one bang as a gear goes in
    this.wcut = p.cut;
  }

  // No pistons: the motor sings at its pole frequency and overtones, the inverter hisses above it, and the reduction gear sits underneath
  hum(L, Rr, n) {
    const sr = this.sr, p = this.p, k = 1 - Math.exp(-1 / (sr * .012)), kl = 1 - Math.exp(-1 / (sr * .03)), s = x => Math.sin(PI2 * x);
    for (let i = 0; i < n; i++) {
      this.rpm += (p.rpm - this.rpm) * k; this.load += (p.load - this.load) * kl;
      const w = this.R() * 2 - 1, rr = cl(this.rpm / this.c.red, 0, 1.1), f = Math.max(18, this.rpm / 60 * 3), L0 = this.load, q = .18 + .82 * Math.max(L0, rr * .35);
      this.ns += (w - this.ns) * .45; this.n2 += (w - this.n2) * .06;
      this.ph = (this.ph + f / sr) % 4; this.tq = (this.tq + f * 2.667 / sr) % 4; this.gp = (this.gp + (1900 + f * 2.2 + this.n2 * 160) / sr) % 4;
      const a = Math.min(1, rr * 9);
      let y = (s(this.ph) * .34 + s(this.ph * 2 + .13 * s(this.ph)) * .26 * (.4 + rr) + s(this.ph * 3) * .10 + s(this.ph * .5) * .22 * L0) * q * a;
      y += (s(this.tq) * .13 + s(this.tq * 2) * .05) * q * a * (.5 + rr);
      y += s(this.gp + .25 * s(this.ph)) * .030 * L0 * a;
      y += (this.ns - this.n2) * (.02 + .10 * L0 * rr) * a + this.n2 * .05 * rr;
      y += s(this.ph * .25) * .02 * (1 - a);
      const o = Math.tanh(y * 1.15); L[i] = o; if (Rr) Rr[i] = o;
    }
  }

  // Fill L (and Rr, the same signal, if given) with n samples. Blocks of 128 to 1024 are fine
  process(L, Rr, n) {
    if (this.c.ev) return this.hum(L, Rr, n);
    const sr = this.sr, p = this.p, F = this.F, c = this.c, N = this.N, R = () => this.R(), dt = 1 / sr;
    this.events(n / sr);
    const kr = 1 - Math.exp(-1 / (sr * .012)), kl = 1 - Math.exp(-1 / (sr * .018)), two = this.tails.length > 1;
    for (let i = 0; i < n; i++) {
      this.rpm += (p.rpm - this.rpm) * kr; this.load += (p.load - this.load) * kl;
      const tgt = c.turbo ? p.boost : 0; this.boost += (tgt - this.boost) * (tgt < this.boost ? dt / .07 : dt / .05);
      const L0 = this.load, rr = cl(this.rpm / c.red, 0, 1.1), w = R() * 2 - 1;
      this.ns += (w - this.ns) * .45; this.n2 += (w - this.n2) * .06;             // ns - n2 is a bright hiss, n2 a dull one

      // Slow, never-repeating drift in speed
      if ((this.wt -= dt) < 0) { this.wt = .02 + R() * .05; this.tw2 = (R() * 2 - 1); }
      this.wob += ((this.tw2 || 0) - this.wob) * .0009;
      const rough = F.rough, rate = this.rpm / 120 * (1 + this.wob * (.030 * (1 - Math.min(1, rr * 1.8)) + .005) * rough);
      this.ph += rate * dt; if (this.ph >= 1) this.ph -= 1;

      // The rev limiter chops the spark, not the volume
      this.lg += 16 * dt; if (this.lg >= 1) this.lg -= 1;
      const spark = p.cut || p.limit && this.lg < .5 ? 0 : 1;

      let s0 = 0, s1 = 0, gulp = 0, tick = 0;
      for (let k = 0; k < N; k++) {
        let u = this.ph - c.fire[k] - this.jit[k]; if (u < 0) u += 1; if (u >= 1) u -= 1;   // where this cylinder is in its own cycle
        if (u < this.old[k] - .5) {                                                       // it has just fired: throw the dice once
          const spread = (.045 + .13 * (1 - L0) * (1 - rr * .6)) * rough, over = L0 < .12 && this.rpm > 2200;
          let a = (.36 + .64 * L0) * (1.9 - .9 * Math.min(1, rr * 1.6)) * (1 + this.bias[k] * F.growl) * (1 + (R() + R() - 1) * spread * 1.6);
          if (over) a = .32 * (.4 + R() * 1.2);                                             // coasting: weak and ragged
          if (!spark) { a = .05 * R(); if (R() < .30 * F.pops * c.pops / Math.sqrt(N / 4) && p.limit) this.bang(.45 + R() * .6); }
          this.amp[k] = a; this.dec[k] = (.0017 + .0011 * R() * rough) * (1.25 - .35 * rr);
          this.at[k] = .00010 + .00022 * (1 - L0) + .00006 * R(); this.jit[k] = (R() - .5) * .006 * rough * (1.2 - rr * .8); tick = 1;
        }
        this.old[k] = u;
        // The pulse: a sharp blow-down, then the piston pushing out the rest, some torn gas on top, and the suction that follows
        const ts = u / rate; let q = 0;
        if (u < .36) {
          const b = (1 - Math.exp(-ts / this.at[k])) * Math.exp(-ts / this.dec[k]), d = Math.sin(u / .36 * Math.PI);
          q = this.amp[k] * (b * 1.25 + d * .34) * (1 + (this.ns - this.n2) * (.30 + .30 * L0) * F.rasp) - this.amp[k] * .55 * Math.exp(-(((ts - this.dec[k] * 2.7) / (this.dec[k] * 1.15)) ** 2));
        }
        const v = this.runs[k].run(q); two && c.bank[k] ? s1 += v : s0 += v;
        let g = u - .52; if (g < 0) g += 1;                                                 // intake stroke
        if (g < .27) gulp += Math.sin(g / .27 * Math.PI) * (1 + .12 * this.bias[k] * 8);
      }

      // Fuel going off in the pipe: a crack (pp) and a thump (pt)
      let pp = 0, pt = 0;
      for (let k = this.pop.length - 1; k >= 0; k--) {
        const o = this.pop[k]; o.t += dt; if (o.t < 0) continue;
        const e = Math.exp(-o.t / o.d); if (e < .002) { this.pop.splice(k, 1); continue; }
        pp += o.k * e * (w * 1.5 * o.n + (o.t < .0006 ? 2.6 : 0)); pt += o.k * Math.exp(-o.t / .022) * Math.sin(PI2 * o.f * o.t * (1 - o.t * 4));
      }
      pp *= F.pops * c.pops; pt *= F.pops * c.pops;

      // Collector, tailpipe, silencer
      const nn = Math.sqrt(4 / N);
      s0 = this.tails[0].run((s0 * nn + pp * 1.1) * .8); if (two) s1 = this.tails[1].run((s1 * nn) * .8);
      let x = two ? (s0 + s1) * .95 : s0;
      this.dc += (x - this.dc) * .0045; x -= this.dc;
      let y = x * .62; for (const b of this.body) y += b.f.run(x) * b.g * 1.15;
      y += this.low.run(x) * 1.3 * F.growl;

      // The harder it works, the more the pipe tears the sound up, and the brighter it gets
      y *= .30; const g = (.80 + 1.5 * L0 * (.6 + .4 * rr)) * (.5 + .6 * F.bark);
      y = Math.tanh(y * g + .22 * L0) - Math.tanh(.22 * L0);
      const hard = y * y * y * .55; y += (hard - y * .12) * L0 * F.bark * .7; y *= (.78 + .10 * L0) / (.72 + .28 * F.bark);
      const cut = mx(1500, mx(3800, 8200, cl(F.rasp * .5, 0, 1)), cl(L0 * .8 + rr * .2, 0, 1)), kc = 1 - Math.exp(-PI2 * cut / sr);
      this.lp1 += (y - this.lp1) * kc; this.lp2 += (this.lp1 - this.lp2) * Math.min(1, kc * 1.4); y = this.lp2;
      y += this.pres.run(y) * (.2 + .9 * L0) * F.rasp; y += pt * .55 + this.pb.run(pp) * .30;

      // Induction
      const ig = (gulp - .8) * L0 * (.30 + .45 * rr) + (this.ns - this.n2) * gulp * L0 * (.22 + .30 * rr);
      let z = (this.in1.run(ig) * 1.5 + this.in2.run(ig) * 1.1) * .42 * F.intake * (c.intake || .8);

      // Valve gear and block: a tick for every firing, a rattle that thickens with revs
      if (tick) this.clk = .6 + .6 * R(); this.clk *= .9955;
      const mc = w * this.clk * (.25 + .75 * rr); z += (this.m1.run(mc) * .30 + this.m2.run(mc) * .22) * F.mech * (.4 + .6 * rr);

      // Turbo: air through the wheel, a wavering whistle, and surge when the throttle shuts
      if (c.turbo) {
        const B = this.boost; if (!(i & 31)) this.tb.set(1900 + 4200 * B + this.wob * 160, 7);
        this.tq += (2600 + 5200 * B + this.wob * 260) * dt; if (this.tq >= 1) this.tq -= Math.floor(this.tq);
        z += (this.tb.run(w) * .42 + Math.sin(PI2 * this.tq) * .016) * B * B * c.turbo * F.turbo;
        if (this.fl) {
          const f = this.fl; f.t += dt; f.f = Math.max(11, f.f - 28 * dt); f.ph += f.f * dt;
          const u = f.ph % 1, e = Math.exp(-u * 5.5) * Math.min(1, u * 22) * Math.exp(-f.t / .20);
          if (!(i & 31)) this.fb.set(2700 * Math.exp(-f.t * 2.2) + 500, 1.6);
          z += this.fb.run(w * e) * f.k * 1.55 * c.turbo * F.turbo; if (f.t > .75) this.fl = null;
        }
      }

      // Straight-cut gears
      this.gp += p.gear * dt; if (this.gp >= 1e3) this.gp -= 1e3;
      const gm = p.gear > 40 ? p.push * c.whine * F.whine * .030 * cl(p.gear / 900, 0, 1) : 0;
      z += (Math.sin(PI2 * this.gp) + .45 * Math.sin(PI2 * this.gp * 2.01) + .25 * Math.sin(PI2 * this.gp * .5)) * gm * (1 + this.n2 * 2);

      const o = Math.tanh((y * .80 + z * .62) * .92); L[i] = o; if (Rr) Rr[i] = o;
    }
  }

  // One message format for the worklet and for direct use: any of {key, def, feel, p, bang, flutter}
  take(d) {
    if (d.key) this.car(d.key);
    if (d.def) this.tune(d.def);
    if (d.feel) this.feel(d.feel);
    if (d.p) Object.assign(this.p, d.p);
    if (d.bang) this.bang(d.bang);
    if (d.flutter) this.flutter(d.flutter);
  }
}

if (typeof registerProcessor === 'function') {
  registerProcessor('engine-sounds', class extends AudioWorkletProcessor {
    constructor(o) {
      super(); const q = o.processorOptions || {};
      this.e = new EngineCore(sampleRate, q.key, q.feel);
      this.port.onmessage = m => { if (m.data.end) this.end = 1; else this.e.take(m.data); };
    }
    process(i, o) {
      const e = this.e; if (this.end) return false; if (e.p.off) return true;
      e.process(o[0][0], null, o[0][0].length);
      if (e.banged) { e.banged = 0; this.port.postMessage(1); }
      return true;
    }
  });
}
