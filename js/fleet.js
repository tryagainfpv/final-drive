// The RVs you own. One is the one you take (P.rv), the rest stand in the yard (P.fleet). A bare one costs nothing and is always there.
import {MODS, RV_BASE} from './data.js';
import {grid, rvStats, addAny} from './inv.js';
import {holds, keep} from './econ.js';
export const BAYS = 5;
const NAMES = ['Dolores', 'The Toaster', 'Big Linda', 'Gus', 'Honest Abe', 'Mudflap', 'The Duchess', 'Rusty Nail', 'Pancake', 'Old Smokey', 'Marge', 'The Breadbox', 'Lucky', 'Tin Lizzy', 'Hank', 'Sunday Best', 'The Brick', 'Peaches'];
const uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
export const baseRV = () => ({u: uid(), n: 'Base RV', fit: {}, hull: RV_BASE.hull, fuel: RV_BASE.tank, parts: {}, store: grid(8, RV_BASE.rows)});
export const bare = r => !Object.values(r.fit).some(Boolean);
export const all = P => [P.rv, ...P.fleet];
const fresh = P => { const l = NAMES.filter(n => !all(P).some(r => r.n === n)); return l[Math.floor(Math.random() * l.length)] || 'RV'; };
// names follow what is built: a bare one is the base RV, anything else has earned a name. And there is always exactly one bare one to fall back on
export function yard(P) {
  P.fleet = (P.fleet || []).filter(Boolean); for (const r of all(P)) { r.u = r.u || uid(); r.parts = r.parts || {}; if (bare(r)) r.n = 'Base RV'; else if (!r.n || r.n === 'Base RV') r.n = fresh(P); }
  for (const r of [...P.fleet]) if (bare(r) && !r.store.items.length && P.fleet.concat(P.rv).filter(bare).length > 1) P.fleet.splice(P.fleet.indexOf(r), 1); if (!all(P).some(bare)) P.fleet.push(baseRV()); return P;
}
export function choose(P, u) { const i = P.fleet.findIndex(r => r.u === u); if (i < 0) return false; const r = P.fleet[i]; P.fleet[i] = P.rv; P.rv = r; yard(P); return true; }
// what it is worth having: the more is bolted on, the better
export const worth = r => Object.values(r.fit).reduce((a, m) => a + (MODS[m] ? MODS[m].cash : 0), 0);
// take one apart: what is bolted on goes to the spares, what lies in it goes to the stash
export function strip(P, u) {
  const r = all(P).find(q => q.u === u); if (!r || bare(r)) return null; const l = Object.values(r.fit).filter(Boolean); P.mods.push(...l); for (const i of r.store.items.splice(0)) keep(P, i); if (r === P.rv) { P.rv = P.fleet.find(bare) || baseRV(); P.fleet = P.fleet.filter(q => q !== P.rv); } else P.fleet = P.fleet.filter(q => q !== r); yard(P); return l;
}
// the one you took did not come back. The best of the others is next in line
export function lose(P) { const r = P.rv, l = [...P.fleet].sort((a, b) => worth(b) - worth(a)); P.rv = l[0] || baseRV(); P.fleet = P.fleet.filter(q => q !== P.rv); yard(P); return r; }
// one comes home: your own, or one that used to be somebody else's. Returns what became of it
export function home(P, f) {
  const old = f.u && all(P).some(r => r.u === f.u), r = {u: f.u && !old ? f.u : uid(), n: f.n, fit: {...f.fit}, hull: Math.max(1, Math.round(f.hull)), fuel: f.fuel, parts: f.parts || {}, store: f.store}; for (const i of r.store.items) delete i.by; r.store.h = Math.max(r.store.h, rvStats(r.fit).rows);
  if (!f.mine && P.fleet.filter(q => !bare(q)).length + (bare(P.rv) ? 0 : 1) >= BAYS) { P.fleet.push(r); r.n = fresh(P); const l = strip(P, r.u); return {n: 'it', full: 1, l}; }
  if (f.mine) { P.fleet.push(P.rv); P.rv = r; } else { r.n = fresh(P); P.fleet.push(r); } yard(P); return {n: r.n};
}
