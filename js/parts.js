// The pieces of an RV that can be shot off it: how much they take, what they are called, and what is lost with them. Plain rules, no drawing
import {MODS, PART9} from './data.js';
import {rvStats} from './inv.js';
const TUR = {mg: 170, scatter: 200, flamer: 170, mortar: 220, arc: 210}, RAM = {bullbar: 240, plow: 420, spikes: 340, sawram: 340}, ARM = {sheet: 260, steel: 480, comp: 760}, SIDE = {barbs: 140, scythes: 200, zapper: 170}, TIRE = {mud: 85, monster: 130};
const secs = f => ['sec1', 'sec2'].filter(s => f[s]).length;
// every part of this RV, front to back: {id: {n: name, max, hp, off}}
export function partsOf(fit, was = {}) {
  const o = {}, put = (id, n, max) => { const f = was[id] ?? 1; o[id] = {id, n, max: Math.round(max), hp: Math.round(max * f), off: f <= 0}; }, T = TIRE[fit.tires] || 60, back = secs(fit);
  if (fit.ram) put('ram', MODS[fit.ram].n, RAM[fit.ram] || 300); put('engine', 'Engine', fit.engine ? 280 : 230); put('w0', 'Front right tire', T); put('w1', 'Front left tire', T); if (fit.armor) put('armor', 'Armor', (ARM[fit.armor] || 300) * (1 + back * .3));
  for (const s of ['roof1', 'roof2']) if (fit[s]) put(s, `${MODS[fit[s]].n}${fit.roof1 && fit.roof2 && fit.roof1 === fit.roof2 ? s === 'roof1' ? ' (front)' : ' (back)' : ''}`, TUR[fit[s]] || 180); if (fit.sides) put('sides', MODS[fit.sides].n, SIDE[fit.sides] || 160);
  put('w2', back ? 'Middle right tire' : 'Back right tire', T); put('w3', back ? 'Middle left tire' : 'Back left tire', T); for (let i = 0; i < back; i++) { put('w' + (4 + i * 2), i === back - 1 ? 'Back right tire' : 'Trailer right tire', T); put('w' + (5 + i * 2), i === back - 1 ? 'Back left tire' : 'Trailer left tire', T); } return o;
}
// how whole each part is, to keep between raids. Only what is damaged
export const wear = P => { const o = {}; for (const id in P) if (P[id].hp < P[id].max) o[id] = Math.round(P[id].hp / P[id].max * 100) / 100; return o; };
// take some off, or put some on. A dead part works again once a quarter of it is back. Returns 'gone', 'back' or nothing
export function chip(p, n) { const was = p.off; p.hp = Math.max(0, Math.min(p.max, p.hp + n)); if (p.hp <= 0) p.off = true; else if (p.hp >= p.max * .25 - .5) p.off = false; return p.off === was ? null : p.off ? 'gone' : 'back'; }
// the numbers the RV runs on with what is left of it
export function statsOf(fit, P) {
  const a = rvStats(fit), out = s => P[s] && P[s].off, f = {...fit}; for (const s of ['ram', 'sides', 'roof1', 'roof2']) if (out(s)) delete f[s]; const s = {...rvStats(f), hull: a.hull, tank: a.tank, rows: a.rows, hold: a.hold}; if (out('armor')) { s.armor = 0; s.top += MODS[fit.armor].fx.top ? -MODS[fit.armor].fx.top : 0; }
  if (out('engine')) { s.top *= .42; s.acc *= .5; s.nitro = 0; } const flat = Object.keys(P).filter(k => k[0] === 'w' && P[k].off).length; if (flat) { s.top *= Math.max(.35, 1 - flat * .16); s.acc *= Math.max(.5, 1 - flat * .1); } return s;
}
// what a hit of n does: how much the part takes, how much gets through to the hull
export function split(st, P, id, n) { const p = id && id !== 'armor' ? P[id] : null, A = P.armor && !P.armor.off ? P.armor : null; if (p && !p.off) return {id, part: n * (id[0] === 'w' ? 1.2 : 1), hull: n * .22 * (1 - st.armor)}; return {id: A ? 'armor' : null, part: A ? n : 0, hull: n * (1 - st.armor) * (A ? .5 : 1)}; }
// repair bill for everything that is damaged
export const bill = (fit, was) => { const P = partsOf(fit, was); let n = 0; for (const id in P) n += (P[id].max - P[id].hp) * PART9; return Math.ceil(n); };
