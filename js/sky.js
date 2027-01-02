// What time it is and what the weather does. Both follow from one number, the seconds since this county began, so everybody in it has the same sun and the same rain
export const LEN = {day: 900, dusk: 300, night: 600, dawn: 240}, ROUND = LEN.day + LEN.dusk + LEN.night + LEN.dawn;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// t: how far the day is gone, 0 noon, 1 full night. az: where the sun stands. left: seconds until it gets dark, or light
export function timeOf(c) {
  const p = ((c % ROUND) + ROUND) % ROUND, A = LEN.day, B = A + LEN.dusk, C = B + LEN.night; if (p < A) { const k = p / A; return {t: .02 + .32 * k * k, az: mix(-1.35, .62, k), left: A + LEN.dusk * .6 - p, dark: 0, name: k < .25 ? 'Morning' : k < .6 ? 'Midday' : 'Afternoon'}; }
  if (p < B) { const k = (p - A) / LEN.dusk; return {t: mix(.34, 1, k), az: mix(.62, .78, k), left: k < .6 ? A + LEN.dusk * .6 - p : C + LEN.dawn * .45 - p, dark: k < .6 ? 0 : 1, name: 'Evening'}; }
  if (p < C) { const k = (p - B) / LEN.night; return {t: 1, az: mix(.78, -1.5, ss(.3, .7, k)), left: C + LEN.dawn * .45 - p, dark: 1, name: 'Night'}; }
  const k = (p - C) / LEN.dawn; return {t: mix(1, .02, ss(0, 1, k)), az: -1.5 + .15 * k, left: k < .45 ? C + LEN.dawn * .45 - p : ROUND + A + LEN.dusk * .6 - p, dark: k < .45 ? 1 : 0, name: 'Dawn'};
}
// ---------- weather ----------
// cloud: 0 blue, 1 gray all over. fog, rain: 0 to 1. wind: how hard the grass bends. storm: thunder
export const KINDS = {clear: {cloud: 0, fog: 0, rain: 0, wind: .25, storm: 0, n: 'Clear'}, cloudy: {cloud: .7, fog: .12, rain: 0, wind: .5, storm: 0, n: 'Cloudy'}, rain: {cloud: .92, fog: .3, rain: .62, wind: .6, storm: 0, n: 'Rain'}, storm: {cloud: 1, fog: .38, rain: 1, wind: 1, storm: 1, n: 'Thunderstorm'}, fog: {cloud: .55, fog: 1, rain: 0, wind: .08, storm: 0, n: 'Fog'}};
export const SPAN = 250; const TURN = [['clear', .4], ['cloudy', .22], ['rain', .17], ['fog', .12], ['storm', .09]];
const hash = (a, b) => { let h = (a ^ Math.imul(b + 1, 0x9e3779b1)) >>> 0; h = Math.imul(h ^ h >>> 15, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function kindOf(i, seed) { if (i < 1) return 'clear'; let r = hash(seed | 0, i), k = 'clear'; for (const [n, w] of TURN) { k = n; if ((r -= w) < 0) break; } return k; }
// the sky clouds over first, then the rain starts. It stops before the clouds are gone
export function skyOf(c, seed, set) {
  const i = Math.floor(c / SPAN), u = c - i * SPAN, now = set || kindOf(i, seed), a = KINDS[set || kindOf(i - 1, seed)], b = KINDS[now], slow = ss(0, 60, u), late = b.rain > a.rain ? ss(28, 75, u) : ss(0, 34, u); return {k: now, n: KINDS[now].n, cloud: mix(a.cloud, b.cloud, slow), fog: mix(a.fog, b.fog, slow), wind: mix(a.wind, b.wind, slow), rain: mix(a.rain, b.rain, late), storm: mix(a.storm, b.storm, late)};
}
// one chance of lightning every five seconds. far: meters, az: where in the sky, t: seconds since it struck
export function boltOf(c, seed) { const i = Math.floor(c / 5), h = k => hash((seed | 0) + 7919 * k, i); if (h(1) > .5) return null; const t = c - i * 5 - h(2) * 3.6; return t < 0 || t > 1.3 ? null : {id: i, t, far: 260 + 3000 * h(3) * h(4), az: h(5) * 6.283 - 3.1416, s: h(6) * 90}; }
