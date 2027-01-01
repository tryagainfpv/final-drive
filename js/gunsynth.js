// Gunshots from the same idea as the engine: a pressure pulse sent down a pipe. The pulse is the powder, the pipe is the barrel, and what comes after is the place you are standing in.
// No browser needed: every shot is worked out sample by sample, so it can be rendered and measured outside the game.
const TAU = Math.PI * 2, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// blast ms: how long the push lasts. low: weight of the slow push behind it. sub [Hz from, Hz to, ms, level]. barrel m. crack: the bullet breaking the sound barrier. gas [level, ms, ms slow]. act: the moving parts [ms open, ms shut, level, pitch]. drive: how hard it overloads. tail [level, s]
export const GUNS = {
  pistol:   {blast: .42, low: .5, sub: [185, 72, 46, .55], barrel: .115, ring: .62, gas: [.95, 13, 62], bright: 8200, crack: 0, act: [17, 46, .17, 1.1], drive: 2.5, tail: [.34, 1.15], lv: .8},
  magnum:   {blast: .7, low: .95, sub: [150, 48, 105, 1.0], barrel: .165, ring: .66, gas: [1.15, 21, 115], bright: 7200, crack: .35, act: null, drive: 3.6, tail: [.5, 1.9], lv: 1.05},
  smg:      {blast: .36, low: .34, sub: [205, 95, 32, .4], barrel: .21, ring: .5, gas: [.85, 9, 38], bright: 7600, crack: 0, act: [14, 38, .24, .86], drive: 2.3, tail: [.22, .85], lv: .66},
  shotgun:  {blast: 1.05, low: 1.35, sub: [118, 38, 150, 1.35], barrel: .64, ring: .6, gas: [1.2, 30, 165], bright: 5000, crack: 0, act: null, drive: 3.7, tail: [.58, 2.1], lv: 1.12},
  rifle:    {blast: .62, low: 1.0, sub: [142, 44, 120, 1.05], barrel: .58, ring: .62, gas: [1.15, 17, 130], bright: 9500, crack: 1.0, act: null, drive: 3.9, tail: [.68, 2.6], lv: 1.15},
  carbine:  {blast: .48, low: .62, sub: [172, 66, 62, .66], barrel: .37, ring: .56, gas: [1.1, 12, 70], bright: 9200, crack: .8, act: [21, 58, .2, 1.0], drive: 3.1, tail: [.42, 1.5], lv: .9},
  mg:       {blast: .6, low: .95, sub: [128, 50, 78, .95], barrel: .52, ring: .62, gas: [1.05, 15, 80], bright: 7400, crack: .6, act: [24, 66, .34, .62], drive: 3.5, tail: [.36, 1.4], lv: .95},
  hush:     {blast: .26, low: .22, sub: [150, 62, 28, .3], barrel: .24, ring: .22, gas: [1.0, 15, 46], bright: 1900, crack: 0, act: [15, 41, .55, 1.05], drive: 1.5, tail: [.07, .4], lv: .34},
  // as: whose echo it borrows, so the long part is only worked out once
  p45:      {blast: .56, low: .74, sub: [165, 58, 70, .8], barrel: .127, ring: .64, gas: [1.0, 16, 80], bright: 7000, crack: 0, act: [19, 52, .19, .95], drive: 2.9, as: 'pistol', lv: .88},
  mac:      {blast: .32, low: .36, sub: [190, 88, 34, .45], barrel: .13, ring: .55, gas: [.95, 9, 40], bright: 8600, crack: 0, act: [12, 30, .34, .72], drive: 2.6, as: 'smg', lv: .68},
  tommy:    {blast: .5, low: .66, sub: [158, 62, 56, .72], barrel: .27, ring: .58, gas: [.95, 13, 62], bright: 6400, crack: 0, act: [20, 52, .34, .66], drive: 2.8, as: 'pistol', lv: .8},
  pdw:      {blast: .3, low: .3, sub: [220, 110, 28, .34], barrel: .26, ring: .46, gas: [.85, 8, 34], bright: 9000, crack: .35, act: [13, 34, .26, 1.15], drive: 2.2, as: 'smg', lv: .62},
  vector:   {blast: .46, low: .6, sub: [170, 72, 44, .62], barrel: .14, ring: .5, gas: [.9, 10, 44], bright: 7000, crack: 0, act: [14, 30, .3, .8], drive: 2.7, as: 'smg', lv: .74},
  sawn:     {blast: 1.3, low: 1.6, sub: [112, 34, 175, 1.5], barrel: .33, ring: .7, gas: [1.35, 36, 190], bright: 5600, crack: 0, act: null, drive: 4.1, as: 'shotgun', lv: 1.2},
  combat:   {blast: 1.0, low: 1.25, sub: [122, 40, 135, 1.25], barrel: .56, ring: .58, gas: [1.15, 27, 140], bright: 5400, crack: 0, act: [34, 92, .3, .62], drive: 3.6, as: 'shotgun', lv: 1.08},
  lever:    {blast: .66, low: 1.05, sub: [148, 46, 112, 1.0], barrel: .5, ring: .68, gas: [1.1, 18, 125], bright: 7600, crack: .7, act: null, drive: 3.7, as: 'rifle', lv: 1.08},
  dmr:      {blast: .6, low: .95, sub: [146, 46, 105, .98], barrel: .55, ring: .6, gas: [1.12, 16, 110], bright: 9300, crack: 1, act: [26, 70, .24, .8], drive: 3.7, as: 'rifle', lv: 1.1},
  arctic:   {blast: .72, low: 1.2, sub: [132, 40, 140, 1.2], barrel: .68, ring: .62, gas: [1.2, 20, 150], bright: 9600, crack: 1.15, act: null, drive: 4.1, as: 'rifle', lv: 1.2},
  fifty:    {blast: 1.15, low: 1.9, sub: [104, 28, 240, 1.9], barrel: .74, ring: .7, gas: [1.5, 34, 260], bright: 7600, crack: 1.3, act: [44, 120, .36, .46], drive: 4.8, tail: [.85, 3.4], lv: 1.4},
  ak:       {blast: .58, low: .82, sub: [156, 56, 82, .88], barrel: .415, ring: .62, gas: [1.12, 15, 92], bright: 7800, crack: .75, act: [22, 62, .34, .74], drive: 3.4, as: 'carbine', lv: .98},
  cqb:      {blast: .5, low: .6, sub: [180, 72, 56, .68], barrel: .25, ring: .6, gas: [1.3, 14, 84], bright: 9800, crack: .7, act: [18, 50, .22, 1.08], drive: 3.4, as: 'carbine', lv: .96},
  battle:   {blast: .64, low: 1.0, sub: [142, 48, 98, 1.02], barrel: .4, ring: .62, gas: [1.2, 17, 110], bright: 8600, crack: .95, act: [26, 70, .28, .78], drive: 3.8, as: 'rifle', lv: 1.08},
  proto:    {blast: .34, low: .9, sub: [320, 60, 120, 1.1], barrel: .3, ring: .74, gas: [.6, 8, 60], bright: 11000, crack: 1.3, act: [10, 26, .3, 1.9], drive: 3, as: 'carbine', lv: .88},
  hushs:     {blast: .26, low: .22, sub: [150, 62, 28, .3], barrel: .24, ring: .22, gas: [1.0, 15, 46], bright: 1900, crack: 0, act: [15, 41, .55, 1.05], drive: 1.5, tail: [.07, .4], lv: .34},
  hushr:    {blast: .34, low: .34, sub: [140, 54, 40, .42], barrel: .34, ring: .24, gas: [1.05, 18, 60], bright: 2300, crack: .5, act: [20, 56, .4, .9], drive: 1.7, tail: [.12, .6], lv: .42},
  scatter:  {blast: 1.2, low: 1.55, sub: [102, 34, 175, 1.5], barrel: .5, ring: .66, gas: [1.2, 34, 180], bright: 4400, crack: 0, act: [40, 120, .3, .5], drive: 4, tail: [.6, 2.2], lv: 1.15}
};
for (const n in GUNS) if (GUNS[n].as) GUNS[n].tail = GUNS[GUNS[n].as].tail;
// ---------- one shot, close and dry ----------
export function shot(name, seed = 1, sr = 44100) {
  const g = GUNS[name], R = rng(seed * 7919 + name.length * 131), v = (a, k = .08) => a * (1 + (R() - .5) * 2 * k), N = Math.floor(sr * (.12 + Math.max(g.gas[2], g.sub[2]) * .0042 + (g.act ? .12 : 0))), x = new Float32Array(N), t0 = Math.floor(sr * .0012), T = v(g.blast) / 1000, T2 = T * 11, gl = v(g.gas[0], .12), g1 = v(g.gas[1]) / 1000, g2 = v(g.gas[2]) / 1000, sf = v(g.sub[0], .05), se = g.sub[1], sd = v(g.sub[2]) / 1000;
  let lp = 0, lp2 = 0, ph = 0; for (let i = t0; i < N; i++) { const t = (i - t0) / sr; let s = (1 - t / T) * Math.exp(-1.1 * t / T) * 3.4; s += g.low * 1.25 * (1 - t / T2) * Math.exp(-1.6 * t / T2); // sharp edge, then the slow heave of the gas behind it
    if (g.crack) { const c = .00034, u = t - .0004; if (u >= 0 && u < c) s += g.crack * 1.3 * (1 - 2 * u / c); const q = u - .0023; if (q >= 0 && q < c * 1.6) s -= g.crack * .5 * (1 - 2 * q / (c * 1.6)); }
    const w = R() * 2 - 1, fc = 700 + (g.bright - 700) * Math.exp(-t / (g1 * 1.7)), a = 1 - Math.exp(-TAU * fc / sr); lp += (w - lp) * a; const mid = lp - lp2; lp2 += (w - lp2) * (1 - Math.exp(-TAU * 620 / sr)); s += gl * ((lp + mid * .5) * 1.3 * Math.exp(-t / g1) + lp2 * 2.5 * Math.exp(-t / (g2 * .52)) * Math.min(1, t / .004)); // torn gas: bright at first, a dull roar after
    ph += TAU * (se + (sf - se) * Math.exp(-t / (sd * .35))) / sr; s += g.sub[3] * .34 * Math.sin(ph) * Math.exp(-t / (sd * .5)) * Math.min(1, t / .0015); x[i] = s; }
  // the barrel: the wave runs to the muzzle and back, turned over and a little duller each time. Hot gas carries it at about 620 m/s
  { const D = Math.max(2, Math.round(g.barrel * 2 / 620 * sr)), d = new Float32Array(D); let p = 0, l = 0, dc = 0; for (let i = 0; i < N; i++) { const o = d[p]; l += (o - l) * .62; const y = x[i] * .62 - l * g.ring; d[p] = y; p = (p + 1) % D; x[i] = x[i] * .6 + y * .75; dc += (x[i] - dc) * .0045; x[i] -= dc; } }
  // the ground in front throws some of it back
  { const D = Math.round(sr * (.0026 + R() * .0012)), o = x.slice(); let l = 0; for (let i = D; i < N; i++) { l += (o[i - D] - l) * .4; x[i] += l * .42; } }
  // overload, the way an ear or a microphone does it
  let pk = 0; { const a = 1 - Math.exp(-TAU * g.bright * .55 / sr); let q = 0, q2 = 0; for (let i = 0; i < N; i++) { const t = Math.max(0, i - t0) / sr; q += (Math.tanh(x[i] * g.drive * .55 + .06) - .06 - q) * a; q2 += (q - q2) * Math.min(1, a * 1.7); x[i] = q2 * (1 + 1.3 * Math.exp(-t / .0028)); } } // the first three milliseconds are what hits you
  if (g.act) clank(x, t0 + v(g.act[0], .06) * sr / 1000, g.act[2] * .8, g.act[3] * 1.12, R, sr), clank(x, t0 + v(g.act[1], .06) * sr / 1000, g.act[2], g.act[3], R, sr);
  const f = Math.floor(sr * .02); for (let i = 0; i < f; i++) x[N - 1 - i] *= i / f; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(x[i])); for (let i = 0; i < N; i++) x[i] *= .96 / pk; return x;
}
// ---------- metal on metal: a handful of partials that die at their own speed ----------
export function clank(x, at, level, pitch, R, sr, dull = 1) { const F = [1180, 1910, 2740, 3890, 5230, 7100], i0 = Math.floor(at); for (const f0 of F) { const f = f0 * pitch * (1 + (R() - .5) * .14), a = level * (.35 + R() * .65) / (1 + f / 5200), d = (.004 + R() * .016) * dull / (.6 + f / 4000), p = R() * TAU; for (let i = 0; i0 + i < x.length && i < d * 7 * sr; i++) x[i0 + i] += a * Math.exp(-i / sr / d) * Math.sin(p + TAU * f * i / sr); } let l = 0; for (let i = 0; i0 + i < x.length && i < .012 * sr; i++) { const w = R() * 2 - 1; l += (w - l) * .5; x[i0 + i] += l * level * 1.1 * Math.exp(-i / sr / .0022); } }
// ---------- what the place adds. out: hills and buildings answer one after another. in: walls answer all at once ----------
export function tail(name, room, seed = 1, sr = 44100) {
  const g = GUNS[name], R = rng(seed * 104729 + name.length * 17 + (room ? 5 : 0)), len = room ? .55 : g.tail[1], N = Math.floor(sr * len), out = [new Float32Array(N), new Float32Array(N)], big = Math.min(1.4, .5 + g.low * .5), echo = []; if (!room) for (let i = 0, t = .055 + R() * .03; i < 9; i++) { echo.push([t, Math.exp(-t * 2.6) * (.55 + R() * .6), R() * 2 - 1, .02 + R() * .045 + t * .05, 2600 * Math.exp(-t * 1.9) + 260]); t += .05 + R() * .16 + i * .012; }
  for (let c = 0; c < 2; c++) { const o = out[c], m = c ? 1 : -1; let l = 0, l2 = 0, h = 0; for (let i = 0; i < N; i++) { const t = i / sr, w = R() * 2 - 1; if (room) { const a = 1 - Math.exp(-TAU * (900 + 5200 * Math.exp(-t / .07)) / sr); l += (w - l) * a; o[i] = l * 1.3 * (Math.exp(-t / .055) + .3 * Math.exp(-t / .15)) * Math.min(1, t / .002); } else { const fc = 330 + 2300 * Math.exp(-t / .22), a = 1 - Math.exp(-TAU * fc / sr); l += (w - l) * a; l2 += (l - l2) * a; o[i] = l2 * 2.4 * big * (.75 * Math.exp(-t / .085) + .22 * Math.exp(-t / (len * .24))) * Math.min(1, t / .006); } }
    if (room) for (let k = 1; k < 9; k++) { const D = Math.floor(sr * (.0062 + R() * .004) * k); for (let i = N - 1; i >= D; i--) o[i] += o[i - D] * .16 / k; }
    for (const [t, a, p, d, fc] of echo) { const g2 = a * (1 + p * m * .75) * big, i0 = Math.floor(t * sr), k = 1 - Math.exp(-TAU * fc / sr); let q = 0, q2 = 0; for (let i = i0; i < N && i < i0 + d * 6 * sr; i++) { const u = (i - i0) / sr; q += (R() * 2 - 1 - q) * k; q2 += (q - q2) * k; o[i] += q2 * 1.9 * g2 * Math.min(1, u / .004) * Math.exp(-u / d); } }
    const f = Math.floor(sr * .06); for (let i = 0; i < f; i++) o[N - 1 - i] *= i / f; } let pk = 0; for (const o of out) for (const v of o) pk = Math.max(pk, Math.abs(v)); for (const o of out) for (let i = 0; i < N; i++) o[i] *= .9 / pk; return out;
}
// ---------- handling: magazines, slides, bolts, shells ----------
// Real guns do not ring, they clack: something heavy stops dead against something else. So a hit is a burst of noise pushed through a few dull, very short resonances,
// with a scrape before it while the part is still travelling. Only an empty case, thin brass with nothing in it, really sings
function knock(x, at, lv, modes, R, sr, edge = .5) {
  const i0 = Math.floor(at * sr), n = Math.floor(.0016 * sr); for (const [f0, ms, a] of modes) { const f = f0 * (1 + (R() - .5) * .07), w = TAU * f / sr, r = Math.exp(-1 / (ms / 1000 * sr)), c = 2 * r * Math.cos(w), g = (1 - r) * 2.2 * Math.pow(f / 700, f < 2600 ? .95 : .5); let y1 = 0, y2 = 0; for (let i = 0; i < ms / 1000 * 8 * sr && i0 + i < x.length; i++) { const e = i < n ? (R() * 2 - 1) * (1 - i / n) + (i === 0 ? 1.5 : 0) : 0, y = e + c * y1 - r * r * y2; y2 = y1; y1 = y; if (i0 + i >= 0) x[i0 + i] += y * a * lv * g * 3; } }
  let l = 0; for (let i = 0; i < .006 * sr && i0 + i < x.length; i++) { const w = R() * 2 - 1; l += (w - l) * .55; if (i0 + i >= 0) x[i0 + i] += (w * .6 + l * .9) * lv * edge * 1.5 * Math.exp(-i / sr / .0013); }
}
// a part sliding along another: rough noise in a band that moves with its speed
function scrape(x, t0, len, f0, f1, lv, R, sr) { const a = Math.floor(t0 * sr), N = Math.floor(len * sr); let b1 = 0, l1 = 0, grain = 1, gt = 0; for (let i = 0; i < N && a + i < x.length; i++) { const u = i / N, f = f0 + (f1 - f0) * u, k = 2 * Math.sin(Math.PI * Math.min(.22, f / sr)); if (--gt < 0) { gt = sr * (.0015 + R() * .004); grain = .35 + R() * .9; } const w = (R() * 2 - 1) * grain, h = w - l1 - b1 * .9; b1 += k * h; l1 += k * b1; x[a + i] += b1 * lv * Math.sin(Math.PI * Math.min(1, u * 1.15 + .04)) * .8; } }
const STEEL = [[310, 5, .8], [760, 5.5, 1], [1480, 4, .9], [2650, 3, .6], [4100, 2, .3]], HEAVY = [[170, 9, 1.1], [390, 8, 1], [820, 6, .8], [1650, 4, .5], [2900, 2.4, .3]], POLY = [[240, 6, 1], [620, 5, .8], [1250, 3.4, .5], [2300, 2, .25]], TICK = [[1900, 2.4, .8], [3300, 1.8, .7], [5200, 1.2, .35]], BRASS = [[3150, 17, .55], [4720, 22, .8], [6900, 14, .5], [9300, 8, .25]], HULL = [[620, 7, 1], [1130, 6, .8], [1900, 4, .4]];
// how something light comes to rest: every bounce lower, sooner and weaker than the last
const bounces = (R, n, t = .15 + R() * .05, k = .62) => { const o = [[0, 1]]; let at = 0, a = 1; for (let i = 1; i < n; i++) { at += t; t *= k * (.85 + R() * .3); a *= .5 + R() * .18; o.push([at, a]); } return o; };
export const HAND = {
  magout: {t: .34, f: (x, R, s) => { knock(x, .004, .42, TICK, R, s, .4); knock(x, .012, .4, POLY, R, s, .2); scrape(x, .03, .13, 900, 2100, .55, R, s); knock(x, .165, .35, POLY, R, s, .25); }},
  magin: {t: .34, f: (x, R, s) => { knock(x, .004, .3, POLY, R, s, .3); scrape(x, .02, .1, 1900, 1000, .55, R, s); knock(x, .125, 1, HEAVY, R, s, .55); knock(x, .138, .55, STEEL, R, s, .4); knock(x, .19, .16, POLY, R, s, .1); }},
  slide: {t: .4, f: (x, R, s) => { knock(x, .003, .22, STEEL, R, s, .2); scrape(x, .012, .1, 1100, 2600, .7, R, s); knock(x, .115, .62, STEEL, R, s, .5); scrape(x, .185, .03, 2600, 1500, .6, R, s); knock(x, .215, 1, HEAVY, R, s, .6); knock(x, .222, .8, STEEL, R, s, .6); }},
  bolt: {t: .74, f: (x, R, s) => { knock(x, .004, .5, STEEL, R, s, .5); scrape(x, .08, .13, 900, 2300, .6, R, s); knock(x, .215, .7, HEAVY, R, s, .5); scrape(x, .32, .13, 2300, 1100, .6, R, s); knock(x, .455, .7, STEEL, R, s, .45); knock(x, .54, .9, HEAVY, R, s, .55); }},
  pump: {t: .42, f: (x, R, s) => { scrape(x, .004, .07, 700, 1700, .8, R, s); knock(x, .075, 1, HEAVY, R, s, .6); knock(x, .083, .5, STEEL, R, s, .4); scrape(x, .165, .06, 1700, 800, .8, R, s); knock(x, .23, 1, HEAVY, R, s, .7); knock(x, .237, .7, STEEL, R, s, .5); }},
  shell: {t: .24, f: (x, R, s) => { knock(x, .003, .35, HULL, R, s, .2); scrape(x, .015, .07, 800, 1500, .6, R, s); knock(x, .095, .75, POLY, R, s, .35); knock(x, .102, .5, STEEL, R, s, .35); }},
  dry: {t: .1, f: (x, R, s) => { knock(x, .003, .7, STEEL, R, s, .5); knock(x, .006, .35, TICK, R, s, .4); }},
  can: {t: .22, f: (x, R, s) => { knock(x, .003, .7, [[950, 5, .8], [2300, 6, .9], [3900, 4, .6]], R, s, .5); knock(x, .07, .3, TICK, R, s, .3); }},
  casing: {t: .75, f: (x, R, s) => { for (const [t, a] of bounces(R, 5 + Math.floor(R() * 2))) knock(x, t + .003, a, BRASS.map(m => [m[0], m[1] * (.7 + R() * .6), m[2] * (.5 + R())]), R, s, .16); }},
  soft: {t: .2, f: (x, R, s) => { knock(x, .004, .5, [[210, 6, 1], [520, 4, .5]], R, s, .22); scrape(x, .01, .05, 700, 400, .3, R, s); }},
  hull: {t: .6, f: (x, R, s) => { for (const [t, a] of bounces(R, 4, .13 + R() * .04)) { knock(x, t + .003, a, HULL.map(m => [m[0] * (.92 + R() * .16), m[1], m[2]]), R, s, .2); knock(x, t + .004, a * .22, BRASS, R, s, .05); } }}
};
export function handling(name, seed = 1, sr = 44100) { const R = rng(seed * 6151 + name.length * 7 + name.charCodeAt(1)), H = HAND[name], N = Math.floor(sr * H.t), x = new Float32Array(N); H.f(x, R, sr); let pk = 0, dc = 0, p = 0; for (let i = 0; i < N; i++) { const v = x[i]; dc += (v - dc) * .012; x[i] = Math.tanh((v - dc) * 1.1); pk = Math.max(pk, Math.abs(x[i])); } const f = Math.floor(sr * .02); for (let i = 0; i < f; i++) x[N - 1 - i] *= i / f; for (let i = 0; i < N; i++) x[i] *= .85 / (pk || 1); return x; }
