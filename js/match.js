// What the computer's crews bring. Each man of theirs is measured on one of yours, and their RV on one of yours: now and then a little better, never in another league
import {ITEMS, GUNS, MODS, SLOTS, slotKind} from './data.js';
const R = Math.random, id = e => Array.isArray(e) ? e[0] : e, arm = k => k && ITEMS[k] ? ITEMS[k].arm || 0 : 0, one = l => l[Math.floor(R() * l.length)];
const roll = l => { let s = 0; for (const e of l) s += e[1]; let k = R() * s; for (const e of l) if ((k -= e[1]) <= 0) return e[0]; return l[0][0]; };
// kit: what kitOf() tells about somebody. g: what his best gun is worth, a: how much is screwed onto it, v, h: how much his armor and his helmet stop
export function measure(kit = {}) {
  let g = 0, a = 0; for (const s of ['primary', 'primary2', 'sidearm']) { const e = kit[s], k = id(e); if (!k || !GUNS[k]) continue; const v = ITEMS[k].v0; if (v > g) { g = v; a = Array.isArray(e) && e[2] ? e[2].length : 0; } }
  return {g, a, v: arm(id(kit.vest)), h: Math.max(arm(id(kit.head)), arm(id(kit.face)) * .8)};
}
// guns people carry, with how common they are
const CARRY = {pistol: 4, p45: 3, sawn: 2.5, mac: 2, lever: 3, revolver: 1, ptac: .6, shotgun: 3, rifle: 2, smg: 3.5, trench: 2, ak: 3.5, cqb: 3, tommy: 1, carbine: 3, dmr: 2, arc: 2.5, bull: 2, arctic: 1, pdw: 1.6, combat: 1.6, aug: 1.6, battle: 1.4, recon: .7, vector: .5, autosg: .3, proto: .2, fifty: .2}, VEST = {'': 3, chestrig: 2, padvest: 2, books: 1.5, tirevest: 2, pads: 1.5, scraparmor: 2, police: 2.5, riot: 1.5, harness: 2, plates: 2.5, assault: 1.5, eod: .6}, HEAD = {'': 4, beanie: 2, beanie2: 2, cap: 2, boonie: 2, dorag: 1, pot: 1, hardhat: 1.5, football: 1, moto: 1, riothelm: 1.5, combathelm: 3, nvg: 1};
const near = (L, t, up, wide, of) => roll(Object.entries(L).filter(([k]) => of(k) <= t + up + 1e-6).map(([k, w]) => [k, w * Math.exp(-(((of(k) - t) / wide) ** 2)) + 1e-4]));
// what somebody like that turns up with. lv picks his clothes and his pack
export function outfit(m) {
  const t = Math.max(210, m.g), luck = R() < .22 ? 2.1 : 1.3, ln = k => Math.log(ITEMS[k].v0), gun = near(CARRY, Math.log(t), Math.log(luck), .55, ln), lv = m.g < 700 ? 0 : m.g < 1650 ? 1 : m.g < 2650 ? 2 : 3;
  return {arm: gun, lv, mods: m.a > 3 ? 3 : m.a > 1 ? 2 : m.a ? 1 : 0, vest: near(VEST, m.v, .11, .13, arm), head: near(HEAD, m.h, .1, .14, arm)};
}
const cost = k => { const m = MODS[k]; if (!m) return 0; let v = m.cash0 || 0; for (const n in m.need || {}) v += (ITEMS[n] ? ITEMS[n].v0 : 0) * m.need[n]; return v; };
export const worth = fit => Object.values(fit || {}).reduce((a, k) => a + cost(k), 0);
// these want a player at the switch
const HARD = ['flamer', 'mortar', 'arc', 'zapper', 'sawram', 'siren', 'nitro'];
// an RV somebody has put about as much work into as you have into yours
export function rigLike(fit = {}) {
  const o = {}; for (const s in SLOTS) {
    if (s === 'sec2' && !o.sec1 || s === 'roof2' && !o.roof1) continue; const L = Object.keys(MODS).filter(k => MODS[k].s === slotKind(s) && !HARD.includes(k)), t = cost(fit[s]); if (t) { if (R() < .84) o[s] = near(Object.fromEntries(L.map(k => [k, 1])), t, t * .3 + 100, t * .4 + 120, cost); } else if (R() < .13) { const c = L.filter(k => cost(k) < 500); if (c.length) o[s] = one(c); }
  } return o;
}
