// Inventory rules: grids, stacking, rotating, equipment, loot rolls. Plain data, runs in Node.
import {ITEMS, TABLES, weigh, plain, GEMS, HIDES, BOXES, MODS, RV_BASE, GUNS, SPECIAL, ATTS} from './data.js';

let uid = 1;
export const seedUid = n => { uid = Math.max(uid, n); };
export const grid = (w, h) => ({w, h, items: []});
// Who brought a thing along: it.by is his number in the lobby plus one. Things of two people never share a stack, except that what you find tops up your own.
// In a shared hold (g.sh) not even that, because what was found there is divided
let me_ = 0; export const iAm = n => { me_ = n; };
export const mix = (g, o, it) => { const a = o.by || 0, b = it.by || 0; return a === b || !g.sh && (!a || a === me_) && (!b || b === me_); };
export const blend = (o, it) => { if ((o.by || 0) !== (it.by || 0)) o.by = me_; };
// what somebody else has put in the same hold. You see it, and it is in your way, but it is not yours to touch. Never saved
export const ghosts = (g, l) => { Object.defineProperty(g, 'ghosts', {value: l, writable: true, enumerable: false, configurable: true}); return g; };
// everything somebody has on him, what is inside other things included: f(item, the grid it is in or null, the slot it is worn in or null)
export const each = (per, f) => { const go = (g) => { for (const i of [...g.items]) { if (i.g) go(i.g); f(i, g, null); } }; go(per.pock); for (const s in per.slots) { const i = per.slots[s]; if (i) { if (i.g) go(i.g); f(i, null, s); } } };
export const mark = (l, by) => { for (const i of l) { if (i.g) mark(i.g.items, by); if (by) i.by = by; else delete i.by; } return l; };
export function make(id, n = 1) {
  const d = ITEMS[id], it = {u: Date.now().toString(36) + (uid++).toString(36), id, n, r: 0, x: 0, y: 0};
  if (d.g) it.g = grid(...d.g);
  if (d.gun) it.mag = 0;
  return it;
}
export const size = (it, r = it.r) => { const d = ITEMS[it.id]; return r ? [d.h, d.w] : [d.w, d.h]; };
// a fitting at home only takes its own kind of thing, and may stack it higher
export const lets = (g, it) => !g.only || g.only.includes(ITEMS[it.id].gun ? 'gun' : ITEMS[it.id].c), cap = (g, id) => ITEMS[id].st * (g.k || 1);
export function fits(g, it, x, y, r = it.r) {
  const [w, h] = size(it, r);
  if (x < 0 || y < 0 || x + w > g.w || y + h > g.h || !lets(g, it)) return false;
  if (it.g && it.g.items.length) return false;                        // a packed bag can only be worn
  for (const o of g.ghosts && g.ghosts.length ? [...g.items, ...g.ghosts] : g.items) { if (o === it) continue; const [ow, oh] = size(o); if (x < o.x + ow && o.x < x + w && y < o.y + oh && o.y < y + h) return false; }
  return true;
}
export function spot(g, it) {
  const d = ITEMS[it.id];
  for (const r of d.w === d.h ? [0] : [it.r, 1 - it.r]) for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (fits(g, it, x, y, r)) return {x, y, r};
  return null;
}
export const remove = (g, it) => { const i = g.items.indexOf(it); if (i >= 0) g.items.splice(i, 1); };
// Put an item in a grid, topping up stacks first. Returns true if all of it went in; otherwise it.n is what is left over
export function add(g, it) {
  if (!lets(g, it)) return false; const st = cap(g, it.id);
  if (st > 1) for (const o of g.items) if (o !== it && o.id === it.id && o.n < st && mix(g, o, it)) { const k = Math.min(st - o.n, it.n); blend(o, it); o.n += k; it.n -= k; if (!it.n) return true; }
  while (it.n > st) { const part = make(it.id, st), s = spot(g, part); if (!s) return false; if (it.by) part.by = it.by; Object.assign(part, s); g.items.push(part); it.n -= st; }
  const s = spot(g, it); if (!s) return false;
  Object.assign(it, s); g.items.push(it); return true;
}
export const addAny = (gs, it) => { for (const g of gs) if (g && add(g, it)) return true; return false; };
export const count = (gs, id) => { let n = 0; for (const g of gs) if (g) for (const o of g.items) if (o.id === id) n += o.n; return n; };
export function take(gs, id, n) {
  for (const g of gs) if (g) for (const o of [...g.items].sort((a, b) => a.n - b.n)) if (o.id === id && n > 0 && !(o.g && o.g.items.length)) { const k = Math.min(n, o.n); o.n -= k; n -= k; if (!o.n) remove(g, o); }
  return n <= 0;
}
const ORDER = ['weapon', 'mod', 'part', 'gear', 'ammo', 'thrown', 'med', 'tool', 'food', 'val', 'sch', 'cash', 'mat'];
export function sort(g) {
  const old = g.items.map(o => ({o, x: o.x, y: o.y, r: o.r, n: o.n})), list = [];
  for (const o of g.items) {                                           // merge stacks
    const st = cap(g, o.id);
    if (st > 1) for (const p of list) if (p.id === o.id && p.n < st && o.n && mix(g, p, o)) { const k = Math.min(st - p.n, o.n); blend(p, o); p.n += k; o.n -= k; }
    if (o.n) list.push(o);
  }
  list.sort((a, b) => { const A = ITEMS[a.id], B = ITEMS[b.id]; return B.w * B.h - A.w * A.h || ORDER.indexOf(A.c) - ORDER.indexOf(B.c) || a.id.localeCompare(b.id) || b.n - a.n; });
  g.items = [];
  for (const o of list) { o.r = 0; const s = spot(g, o); if (!s) { g.items = old.map(q => Object.assign(q.o, {x: q.x, y: q.y, r: q.r, n: q.n})); return false; } Object.assign(o, s); g.items.push(o); }
  return true;
}
// ---------- the person ----------
export const WORN = ['pants', 'top', 'vest', 'bag', 'head', 'face', 'hands'];
export const newPerson = () => ({food: 100, water: 100, slots: {primary: null, primary2: null, sidearm: null, melee: null, head: null, face: null, top: null, vest: null, pants: null, hands: null, bag: null}, pock: grid(4, 1)});
// everything with space in it, small pockets first
export const bags = p => [p.pock, ...['pants', 'top', 'vest', 'bag'].map(s => p.slots[s] && p.slots[s].g)].filter(Boolean);
export const stat = (p, k, d = 1) => WORN.reduce((a, s) => { const i = p.slots[s], v = i && ITEMS[i.id][k]; return v ? a * v : a; }, d);
export const has = (p, k) => WORN.some(s => p.slots[s] && ITEMS[p.slots[s].id][k]);
// a gun with whatever is screwed onto it and loaded into it
const GC = {}; export function gunOf(it) {
  const b = GUNS[ITEMS[it.id].gun], a = it.att, sp = it.sp; if (!a && !sp) return b; const k = it.id + Object.keys(a || {}).sort() + (sp || ''); if (GC[k]) return GC[k]; const g = {...b}; for (const m in a || {}) { const A = ATTS[m]; if (!A) continue; for (const q in A.fx) g[q] = (g[q] ?? 1) * A.fx[q]; if (A.scope) { g.scope = A.scope; g.zoom = 1.5; } else if (A.slot === 'opt') { delete g.scope; delete g.zoom; } for (const q of ['dot', 'heat', 'laser', 'lamp', 'bip']) if (A[q]) g[q] = A[q]; if (A.still) g.still = A.still; if (A.hush) { g.hush = 1; g.snd = A.hush > 1 ? 'hushr' : 'hush'; } } g.mag = Math.round(g.mag);
  if (sp === 'hp9') { g.dmg *= 1.33; g.soft = 1.6; } if (sp === 'ap556') { g.soft = .3; g.pierce = (g.pierce || 1) + 1; } if (sp === 'slug12') { delete g.pellets; g.dmg = 150; g.range = 75; g.spread = .012; g.pierce = 2; g.head = 2; g.slug = 1; } return GC[k] = g;
}
// what fits on a gun besides what is on it. One thing in each place: same place, they trade
export const suits = (it, m) => !!ATTS[m] && ATTS[m].fits.includes(it.id) && !(it.att && it.att[m]);
export const inPlace = (it, m) => Object.keys(it.att || {}).find(k => ATTS[k] && ATTS[k].slot === ATTS[m].slot);
// a few attachments of random people. lv 0: what hunters and neighbours have, 1 and up: what the army has, more of it the better he is equipped
const CIV = ['dot', 'grip', 'gripkit', 'gripkit', 'light', 'choke', 'swire', 'xmag', 'saddle'], MIL = ['holo', 'holo', 'prism', 'comp', 'grip', 'agrip', 'magar', 'magar', 'laser', 'light', 'stac', 'bipod', 'dot', 'xmag', 'sup', 'supr', 'scope8'];
export function trim(id, lv) { const l = [], R = Math.random, n = lv > 2 ? 1 + (R() < .55 ? 1 : 0) : lv > 1 ? (R() < .62 ? 1 : 0) + (R() < .2 ? 1 : 0) : lv ? (R() < .3 ? 1 : 0) : R() < .1 ? 1 : 0; for (let t = 0; t < 12 && l.length < n; t++) { const P = lv ? MIL : CIV, m = P[Math.floor(R() * P.length)]; if (ATTS[m].fits.includes(id) && !l.some(k => ATTS[k].slot === ATTS[m].slot)) l.push(m); } return l; }
// things from older saves: attachments had other names, and a rifle was shorter. f gets whatever no longer finds room
export function remake(grids, worn, f) {
  const old = i => { if (i.scope) { i.att = {...(i.att || {}), prism: 1}; } delete i.scope; const a = i.att; if (a) { const to = (x, y) => { if (a[x] && !ATTS[x].fits.includes(i.id)) { delete a[x]; if (ATTS[y].fits.includes(i.id)) a[y] = 1; } }; to('sup', 'supr'); to('xmag', 'magar'); for (const k of Object.keys(a)) if (!ATTS[k] || !ATTS[k].fits.includes(i.id)) delete a[k]; if (!Object.keys(a).length) delete i.att; } };
  worn.forEach(i => i && ITEMS[i.id].gun && old(i)); for (const g of grids) if (g) { const out = []; for (const i of g.items) { if (ITEMS[i.id].gun) old(i); const k = i.g; if (k && k.items.length) { i.g = null; if (!fits(g, i, i.x, i.y)) out.push(i); i.g = k; } else if (!fits(g, i, i.x, i.y)) out.push(i); if (out[out.length - 1] === i) { i.x = -99; i.y = -99; } } for (const i of out) remove(g, i); for (const i of out) if (!add(g, i)) f(i); }
}
// the round to load next: the special one if you carry it
export const roundOf = (it, gs) => { const b = GUNS[ITEMS[it.id].gun].ammo, s = SPECIAL[b]; return s && count(gs, s) ? s : b; };
export const itemKg = it => ITEMS[it.id].kg * it.n + (it.g ? it.g.items.reduce((a, o) => a + itemKg(o), 0) : 0) + (it.mag ? ITEMS[GUNS[ITEMS[it.id].gun].ammo].kg * it.mag : 0) + (it.att ? Object.keys(it.att).reduce((a, m) => a + (ITEMS[m] ? ITEMS[m].kg : 0), 0) : 0);
export const kg = p => Object.values(p.slots).reduce((a, i) => a + (i ? itemKg(i) : 0), 0) + p.pock.items.reduce((a, i) => a + itemKg(i), 0);
export const value = it => ITEMS[it.id].v * it.n + (it.g ? it.g.items.reduce((a, o) => a + value(o), 0) : 0);
const arm = (p, s) => p.slots[s] && ITEMS[p.slots[s].id].arm || 0;
// share of a hit that is stopped, by where it lands
export const armor = (p, zone = 'body') => zone === 'head' ? Math.min(.75, 1 - (1 - arm(p, 'head')) * (1 - arm(p, 'face'))) : zone === 'legs' ? Math.min(.6, arm(p, 'pants') * 1.6) : Math.min(.8, 1 - (1 - arm(p, 'vest')) * (1 - arm(p, 'top')) * (1 - arm(p, 'pants') * .3));
// Wear an item taken from a grid. The old one goes back where there is room. A new bag takes over what the old one held
export const goes = (it, slot) => { const s = ITEMS[it.id].slot; return !!s && (s === slot || s === 'primary' && slot === 'primary2'); };
// where an item would go: a second long gun hangs on the back
export const place = (p, it) => { const s = ITEMS[it.id].slot; return s === 'primary' && p.slots.primary && !p.slots.primary2 ? 'primary2' : s; };
export const GRIDS = ['pock', 'pants', 'top', 'vest', 'bag'], cell = (p, k) => k === 'pock' ? p.pock : p.slots[k] && p.slots[k].g;
export function equip(p, it, from, slot = place(p, it), spill = []) {
  if (!goes(it, slot)) return false;
  const old = p.slots[slot], at = {x: it.x, y: it.y, r: it.r};
  if (from) remove(from, it);
  if (old && old.g && (it.g || old.g.items.length)) {
    if (!it.g) it.g = grid(0, 0);
    const from2 = old.g === from, move = [...old.g.items]; old.g.items = []; const left = [];
    for (const o of move.sort((a, b) => ITEMS[b.id].w * ITEMS[b.id].h - ITEMS[a.id].w * ITEMS[a.id].h)) if (!add(it.g, o)) left.push(o);
    for (const o of [...left]) if (addAny([p.pock, ...spill], o)) left.splice(left.indexOf(o), 1);
    p.slots[slot] = it;
    if (left.length || !addAny([from2 ? null : from, it.g, p.pock, ...spill].filter(Boolean), old)) {   // no room: undo
      for (const o of [...it.g.items]) { remove(it.g, o); left.push(o); }
      p.slots[slot] = old; for (const o of left) add(old.g, o); Object.assign(it, at); if (from) addAny([from, ...bags(p), ...spill], it); return false;
    }
    if (!it.g.w) delete it.g; return true;
  }
  p.slots[slot] = it;
  if (old && !addAny([from, ...bags(p), ...spill].filter(Boolean), old)) { p.slots[slot] = old; Object.assign(it, at); if (from) from.items.push(it); return false; }
  return true;
}
// ---------- loot ----------
const pick = (t, R, h) => { const w = h === undefined ? e => e[1] : e => e[1] * weigh(ITEMS[e[0]].r, h); let s = 0; for (const e of t) s += w(e); let k = R() * s; for (const e of t) if ((k -= w(e)) <= 0) return e; return t[0]; };
// h: how close to the middle of the county this is, 0 to 1
export function rollBox(kind, R = Math.random, h = .35) {
  const b = BOXES[kind], g = grid(...b.g), n = b.rolls[0] + Math.floor(R() * (b.rolls[1] - b.rolls[0] + 1));
  for (let i = 0; i < n; i++) {
    const t = b.t[Math.floor(R() * b.t.length)], gem = HIDES.has(kind) && R() < .002 + .004 * h, [id, , a, z] = gem ? pick(GEMS, R) : pick(TABLES[t], R, plain(t) ? undefined : h), it = make(id, a + Math.floor(R() * (z - a + 1)));
    if (ITEMS[id].gun) it.mag = Math.floor(R() * GUNS[ITEMS[id].gun].mag * .7);
    if (!add(g, it) && gem) i--;
  }
  return g;
}
export { pick };
// what a dead man has on him: everything he wore, the weapon in his hands, and things in his pockets and pack
export function bodyOf(o, kind) {
  const per = {slots: {primary: null, primary2: null, sidearm: null, melee: null, head: null, face: null, top: null, vest: null, pants: null, hands: null, bag: null}, pock: grid(4, 1)}, gun = make(o.arm), R = Math.random, things = []; if (o.att && o.att.length) gun.att = Object.fromEntries(o.att.map(a => [a, 1]));
  for (const k in o.wear) if (k in per.slots) per.slots[k] = make(o.wear[k]); per.slots[ITEMS[o.arm].slot] = gun;
  if (o.gun) { gun.mag = Math.floor(R() * o.gun.mag * .6); things.push(make(o.gun.ammo, Math.ceil(o.gun.mag * (.5 + R() * 1.1)))); } things.push(...rollBox(kind, R, o.heat).items); if (per.slots.bag) things.push(...rollBox('pack', R, o.heat).items); if (R() < .35) things.push(make(pick([['water', 5], ['chips', 4], ['beans', 3], ['bandage', 5], ['energy', 2]], R)[0]));
  const at = ['vest', 'pock', 'pants', 'top', 'bag'].map(k => cell(per, k)).filter(Boolean); for (const it of things) { const l = ITEMS[it.id].w * ITEMS[it.id].h > 1 || R() < .4 ? [...at].reverse() : at; while (!addAny(l, it)) per.pock.h++; } return per;
}
export const bare = p => !Object.values(p.slots).some(Boolean) && !p.pock.items.length;
// ---------- RV ----------
export function rvStats(fit) {
  const s = {...RV_BASE, thorns: 0, scythe: 0, heal: 0, mend: 0, guns: []};
  for (const slot in fit) {
    const m = MODS[fit[slot]]; if (!m) continue;
    for (const k in m.fx || {}) { if (k === 'offroad' || k === 'self' || k === 'hordeSlow') s[k] = m.fx[k]; else if (k === 'ram' && m.s === 'ram') s.ram += m.fx.ram - 1; else s[k] += m.fx[k]; }
    for (const k of ['thorns', 'scythe', 'heal', 'mend']) if (m[k]) s[k] += m[k];
    for (const k of ['smash', 'saw', 'stun', 'bench', 'sentry', 'siren', 'floods', 'nitro']) if (m[k]) s[k] = 1;
    if (m.gun) s.guns.push({slot, id: fit[slot], ...m.gun});
  }
  s.top = Math.max(12, s.top); return s;
}
