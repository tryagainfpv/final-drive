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
// hm: how many in this stack you made yourself. They travel with it
const made9 = (o, it, k) => { if (!it.hm) return; const q = Math.min(it.hm, k); o.hm = (o.hm || 0) + q; it.hm -= q; if (!it.hm) delete it.hm; };
// what somebody else has put in the same hold. You see it, and it is in your way, but it is not yours to touch. Never saved
export const ghosts = (g, l) => { Object.defineProperty(g, 'ghosts', {value: l, writable: true, enumerable: false, configurable: true}); return g; };
// everything somebody has on him, what is inside other things included: f(item, the grid it is in or null, the slot it is worn in or null)
export const each = (per, f) => { const go = (g) => { for (const i of [...g.items]) { if (i.g) go(i.g); f(i, g, null); } }; go(per.pock); if (per.safe) go(per.safe); for (const s in per.slots) { const i = per.slots[s]; if (i) { if (i.g) go(i.g); f(i, null, s); } } };
export const mark = (l, by) => { for (const i of l) { if (i.g) mark(i.g.items, by); if (by) i.by = by; else delete i.by; } return l; };
export function make(id, n = 1) {
  const d = ITEMS[id], it = {u: Date.now().toString(36) + (uid++).toString(36), id, n, r: 0, x: 0, y: 0};
  if (d.g) it.g = grid(...d.g);
  if (d.gun) it.mag = 0;
  return it;
}
export const size = (it, r = it.r) => { const d = ITEMS[it.id], [w, h] = it.f && d.fold || [d.w, d.h]; return r ? [h, w] : [w, h]; };
// ---------- packs inside packs ----------
export const isBag = it => !!it && ITEMS[it.id].slot === 'bag', packed = it => !!(it.g && it.g.items.length);
// whose space this is: the thing it belongs to, and the grid that thing lies in. Never saved
export const tie = (g, i, p = null) => { if (!g.of || g.of.i !== i || g.of.p !== p) Object.defineProperty(g, 'of', {value: {i, p}, writable: true, enumerable: false, configurable: true}); return g; };
// the one pack that is open inside the pack he wears
export const inner = p => { const b = p.slots.bag; return b && b.g ? b.g.items.find(o => isBag(o) && !o.f && o.g) || null : null; };
// why a thing may not go in there, whatever room there is. One pack inside yours can be open and have things in it, and that is as deep as it goes. Folded ones are luggage and go anywhere, also into that one
export function refuse(g, it) {
  if (packed(it) && !isBag(it)) return 'Press F while you drag it, that empties and folds it'; if (!isBag(it)) return ''; if (g.own) return 'No packs in the safe pocket'; if (it.g === g) return 'It does not fit into itself';
  const o = g.of && isBag(g.of.i) ? g.of : null; if (!o || it.f) return ''; if (o.p && o.p.items.includes(o.i)) return packed(it) ? 'In there it has to be empty. F while you drag it empties and folds it' : 'In there it has to be folded'; if (it.g && it.g.items.some(q => isBag(q) && !q.f)) return 'There is an open pack in it. Fold that one up first';
  return g.items.some(q => q !== it && isBag(q) && !q.f) ? packed(it) ? 'There is an open pack in there already. F while you drag this one empties and folds it' : 'There is an open pack in there already' : '';
}
// an empty pack that may only go in folded folds by itself
export const folds = (g, it) => { if (!isBag(it) || it.f || packed(it) || !refuse(g, it)) return false; it.f = 1; const ok = !refuse(g, it); delete it.f; return ok; };
export const spotIn = (g, it) => { const k = folds(g, it); if (k) it.f = 1; const s = spot(g, it); if (k) delete it.f; return s; };
// folded up small, or opened out again. Only when empty. False: no room to open it
export function fold(g, it) { const d = ITEMS[it.id]; if (!d.fold || packed(it)) return false; if (!it.f) { it.f = 1; return true; } const was = {x: it.x, y: it.y, r: it.r}; delete it.f; if (!g || fits(g, it, it.x, it.y)) return true; const s = spot(g, it); if (s) { Object.assign(it, s); return true; } it.f = 1; Object.assign(it, was); return false; }
// a fitting at home only takes its own kind of thing, and may stack it higher
export const lets = (g, it) => !g.only || g.only.includes(ITEMS[it.id].gun ? 'gun' : ITEMS[it.id].c), cap = (g, id) => ITEMS[id].st * (g.k || 1);
export function fits(g, it, x, y, r = it.r) {
  const [w, h] = size(it, r);
  if (x < 0 || y < 0 || x + w > g.w || y + h > g.h || !lets(g, it)) return false;
  if ((it.g || isBag(it)) && refuse(g, it)) return false;
  for (const o of g.ghosts && g.ghosts.length ? [...g.items, ...g.ghosts] : g.items) { if (o === it) continue; const [ow, oh] = size(o); if (x < o.x + ow && o.x < x + w && y < o.y + oh && o.y < y + h) return false; }
  return true;
}
export function spot(g, it) {
  const d = size(it, 0); if ((it.g || isBag(it)) && refuse(g, it)) return null;
  for (const r of d[0] === d[1] ? [0] : [it.r, 1 - it.r]) for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (fits(g, it, x, y, r)) return {x, y, r};
  return null;
}
export const remove = (g, it) => { const i = g.items.indexOf(it); if (i >= 0) g.items.splice(i, 1); };
// Put an item in a grid, topping up stacks first. Returns true if all of it went in; otherwise it.n is what is left over
export function add(g, it) {
  if (!lets(g, it)) return false; const st = cap(g, it.id);
  if (st > 1) for (const o of g.items) if (o !== it && o.id === it.id && o.n < st && mix(g, o, it)) { const k = Math.min(st - o.n, it.n); blend(o, it); made9(o, it, k); o.n += k; it.n -= k; if (!it.n) return true; }
  while (it.n > st) { const part = make(it.id, st), s = spot(g, part); if (!s) return false; if (it.by) part.by = it.by; made9(part, it, st); Object.assign(part, s); g.items.push(part); it.n -= st; }
  const k = folds(g, it); if (k) it.f = 1; const s = spot(g, it); if (!s) { if (k) delete it.f; return false; }
  Object.assign(it, s); g.items.push(it); return true;
}
export const addAny = (gs, it) => { for (const g of gs) if (g && add(g, it)) return true; return false; };
export const count = (gs, id) => { let n = 0; for (const g of gs) if (g) for (const o of g.items) if (o.id === id) n += o.n; return n; };
export function take(gs, id, n) {
  for (const g of gs) if (g) for (const o of [...g.items].sort((a, b) => a.n - b.n)) if (o.id === id && n > 0 && !(o.g && o.g.items.length)) { const k = Math.min(n, o.n); o.n -= k; n -= k; if (o.hm && (o.hm -= k) <= 0) delete o.hm; if (!o.n) remove(g, o); }
  return n <= 0;
}
const ORDER = ['weapon', 'mod', 'part', 'gear', 'ammo', 'thrown', 'med', 'tool', 'food', 'val', 'sch', 'cash', 'mat'];
export function sort(g) {
  const old = g.items.map(o => ({o, x: o.x, y: o.y, r: o.r, n: o.n})), list = [];
  for (const o of g.items) {                                           // merge stacks
    const st = cap(g, o.id);
    if (st > 1) for (const p of list) if (p.id === o.id && p.n < st && o.n && mix(g, p, o)) { const k = Math.min(st - p.n, o.n); blend(p, o); made9(p, o, k); p.n += k; o.n -= k; }
    if (o.n) list.push(o);
  }
  const sq = i => { const [w, h] = size(i, 0); return w * h; }; list.sort((a, b) => { const A = ITEMS[a.id], B = ITEMS[b.id]; return sq(b) - sq(a) || ORDER.indexOf(A.c) - ORDER.indexOf(B.c) || a.id.localeCompare(b.id) || b.n - a.n; });
  g.items = [];
  for (const o of list) { o.r = 0; const s = spot(g, o); if (!s) { g.items = old.map(q => Object.assign(q.o, {x: q.x, y: q.y, r: q.r, n: q.n})); return false; } Object.assign(o, s); g.items.push(o); }
  return true;
}
// everything one person carries, put in order: what you need in a hurry into the pockets at the top, the rest into the packs.
// quick(i): 0 and up for things that belong at the top, in that order, below 0 for the rest. top, low: the spaces from top to bottom. Nothing is lost: if it does not work out, all of it stays where it was
export function order(top, low, quick) {
  const gs = [...top, ...low], was = gs.map(g => ({g, l: g.items.map(o => [o, o.x, o.y, o.r, o.n])})), home = new Map(), sq = i => { const [w, h] = size(i, 0); return w * h; }, all = []; for (const g of gs) for (const o of g.items) { home.set(o, g); all.push(o); }
  const by = (a, b) => ORDER.indexOf(ITEMS[a.id].c) - ORDER.indexOf(ITEMS[b.id].c) || a.id.localeCompare(b.id) || b.n - a.n, fast = all.filter(o => !isBag(o) && !packed(o) && quick(o) >= 0).sort((a, b) => quick(a) - quick(b) || a.id.localeCompare(b.id) || b.n - a.n), stay = all.filter(o => isBag(o) || packed(o)), rest = all.filter(o => !fast.includes(o) && !stay.includes(o)).sort((a, b) => sq(b) - sq(a) || by(a, b)), back = () => { for (const q of was) q.g.items = q.l.map(([o, x, y, r, n]) => Object.assign(o, {x, y, r, n})); }, put = (o, G) => { for (const g of G) if (add(g, o)) return true; return false; };
  for (const way of [0, 1, 2]) {
    back(); for (const g of gs) g.items = []; for (const o of all) if (o.r) o.r = 0; let ok = true; const F = () => { for (const o of fast) if (ok && !put(o, [...top, ...low])) ok = false; }, S = () => { /* a pack in the pack stays in that one */ for (const o of stay) if (ok && !put(o, [home.get(o)])) ok = false; }, L = () => { for (const o of rest) if (ok && !put(o, [...low, ...[...top].reverse()])) ok = false; };
    if (way === 0) { F(); S(); L(); } else if (way === 1) { S(); L(); F(); } else { S(); const M = [...fast, ...rest].sort((a, b) => sq(b) - sq(a)); for (const o of M) if (ok && !put(o, fast.includes(o) ? gs : [...low, ...top])) ok = false; } if (ok) return true;
  }
  back(); return false;
}
// ---------- the person ----------
export const WORN = ['pants', 'top', 'vest', 'bag', 'head', 'face', 'hands'];
export const newPerson = () => ({food: 100, water: 100, slots: {primary: null, primary2: null, sidearm: null, melee: null, head: null, face: null, top: null, vest: null, pants: null, hands: null, bag: null}, pock: grid(4, 1), safe: safeOf({}, [2, 2])});
// the one pocket nobody gets into, not even when he is dead. Its size grows with what he bought
export const safeOf = (p, g) => { const s = p.safe || grid(...g); s.w = Math.max(s.w, g[0]); s.h = Math.max(s.h, g[1]); s.own = 1; return s; };
// everything with space in it, small pockets first, the pack inside your pack last
export const bags = p => GRIDS.map(k => cell(p, k)).filter(Boolean);
export const stat = (p, k, d = 1) => WORN.reduce((a, s) => { const i = p.slots[s], v = i && ITEMS[i.id][k]; return v ? a * v : a; }, d);
export const has = (p, k) => WORN.some(s => p.slots[s] && ITEMS[p.slots[s].id][k]);
// a gun with whatever is screwed onto it and loaded into it
const GC = {}; export function gunOf(it) {
  const b = GUNS[ITEMS[it.id].gun], a = it.att, sp = it.sp; if (!a && !sp) return b; const k = it.id + Object.keys(a || {}).sort() + (sp || ''); if (GC[k]) return GC[k]; const g = {...b}; for (const m in a || {}) { const A = ATTS[m]; if (!A) continue; for (const q in A.fx) g[q] = (g[q] ?? 1) * A.fx[q]; if (A.scope) { g.scope = A.scope; g.zoom = 1.5; } else if (A.slot === 'opt') { delete g.scope; delete g.zoom; } for (const q of ['dot', 'heat', 'laser', 'lamp', 'bip']) if (A[q]) g[q] = A[q]; if (A.still) g.still = A.still; if (A.hush) { g.hush = 1; g.snd = A.hush === 2 || A.hush > 2 && g.ammo !== 'a9' && g.ammo !== 'a45' ? 'hushr' : g.auto ? 'hushs' : 'hush'; } } g.mag = Math.round(g.mag);
  if (sp === 'hp9') { g.dmg *= 1.33; g.soft = 1.6; } if (sp === 'ap556') { g.soft = .3; g.pierce = (g.pierce || 1) + 1; } if (sp === 'slug12') { delete g.pellets; g.dmg = 150; g.range = 130; g.eff = 75; g.spread = .012; g.pierce = 2; g.head = 2; g.slug = 1; } return GC[k] = g;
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
export const kg = p => Object.values(p.slots).reduce((a, i) => a + (i ? itemKg(i) : 0), 0) + [...p.pock.items, ...(p.safe ? p.safe.items : [])].reduce((a, i) => a + itemKg(i), 0);
export const value = it => ITEMS[it.id].v * it.n + (it.g ? it.g.items.reduce((a, o) => a + value(o), 0) : 0);
const arm = (p, s) => p.slots[s] && ITEMS[p.slots[s].id].arm || 0;
// share of a hit that is stopped, by where it lands
export const armor = (p, zone = 'body') => zone === 'head' ? Math.min(.75, 1 - (1 - arm(p, 'head')) * (1 - arm(p, 'face'))) : zone === 'legs' ? Math.min(.6, arm(p, 'pants') * 1.6) : Math.min(.8, 1 - (1 - arm(p, 'vest')) * (1 - arm(p, 'top')) * (1 - arm(p, 'pants') * .3));
// Wear an item taken from a grid. The old one goes back where there is room. A new bag takes over what the old one held
export const goes = (it, slot) => { const s = ITEMS[it.id].slot; return !!s && (s === slot || s === 'primary' && slot === 'primary2'); };
// where an item would go: a second long gun hangs on the back
export const place = (p, it) => { const s = ITEMS[it.id].slot; return s === 'primary' && p.slots.primary && !p.slots.primary2 ? 'primary2' : s; };
export const GRIDS = ['pock', 'pants', 'top', 'vest', 'bag', 'in'], cell = (p, k) => { if (k === 'pock') return p.pock; if (k === 'in') { const i = inner(p); return i && tie(i.g, i, p.slots.bag.g); } const i = p.slots[k]; return i && i.g ? tie(i.g, i) : i && i.g; };
// how some grids are right now, to put them back that way
export const photo = gs => { const l = [...new Set(gs.filter(Boolean))].map(g => [g, g.items.map(i => [i, i.x, i.y, i.r, i.n, i.by, i.f])]); return () => { for (const [g, q] of l) { g.items = q.map(([i, x, y, r, n, by, f]) => { Object.assign(i, {x, y, r, n}); by === undefined ? delete i.by : i.by = by; f ? i.f = f : delete i.f; return i; }); } }; };
// Everything out of a thing, for when it is folded: stacks are topped up first, then the big pieces find a place. Only if all of it does, otherwise nothing has moved
export function turnOut(it, to) {
  if (!packed(it)) return true; const own = new Set(), dig = g => { own.add(g); for (const o of g.items) if (o.g) dig(o.g); }; dig(it.g); to = [...new Set(to)].filter(g => g && !own.has(g)); const area = o => { const [w, h] = size(o); return w * h; };
  for (const T of [to, [...to].reverse()]) {
    const back = photo([it.g, ...to]), l = it.g.items.splice(0).sort((a, b) => area(b) - area(a)); let ok = true;
    for (const o of l) { for (const g of T) { const st = cap(g, o.id); if (st > 1 && lets(g, o)) for (const q of g.items) if (o.n && q.id === o.id && q.n < st && !q.hid && mix(g, q, o)) { const k = Math.min(st - q.n, o.n); blend(q, o); q.n += k; o.n -= k; } } if (o.n && !addAny(T, o)) { ok = false; break; } }
    if (ok) { const see = o => { delete o.hid; if (o.g) o.g.items.forEach(see); }; l.forEach(see); return true; } back();
  }
  return false;
}
// off with it: what was in it goes in there as well, and then it lies there folded. All or nothing
export function takeOff(p, slot, to) {
  const it = p.slots[slot], own = it.g, at = {x: it.x, y: it.y, r: it.r}; to = [...new Set(to)].filter(g => g && g !== own && !(own && own.items.some(o => o.g === g))); const back = photo([own, ...to]), full = () => { back(); p.slots[slot] = it; delete it.f; Object.assign(it, at); return false; };
  p.slots[slot] = null; it.f = 1; it.r = 0; if (!addAny(to, it)) return full(); return turnOut(it, to) || full();
}
export function equip(p, it, from, slot = place(p, it), spill = []) {
  if (!goes(it, slot)) return false;
  const old = p.slots[slot], at = {x: it.x, y: it.y, r: it.r}, f0 = it.f; if (from) remove(from, it); delete it.f;
  if (old && old.g && (it.g || old.g.items.length)) {
    if (!it.g) it.g = grid(0, 0);
    const in2 = old.g === from, back = photo([from, it.g, old.g, p.pock, ...spill]), done = () => { if (!it.g.w) delete it.g; return true; };
    // a pack goes off as it is, with everything in it: where the new one was, or into the new one
    const whole = () => { if (!isBag(old) || !packed(old)) return false; p.slots[slot] = it; if (addAny([in2 ? null : from, tie(it.g, it), ...spill].filter(Boolean), old)) return true; back(); return false; };
    // or the new one takes over what the old one held
    const over = () => { const left = [], move = [...old.g.items]; old.g.items = []; for (const o of move.sort((a, b) => ITEMS[b.id].w * ITEMS[b.id].h - ITEMS[a.id].w * ITEMS[a.id].h)) if (!add(it.g, o)) left.push(o); for (const o of [...left]) if (addAny([p.pock, ...spill], o)) left.splice(left.indexOf(o), 1); p.slots[slot] = it; if (!left.length && addAny([in2 ? null : from, it.g, p.pock, ...spill].filter(Boolean), old)) return true; back(); return false; };
    if (packed(it) ? whole() || over() : over() || whole()) return done();
    if (!it.g.w) delete it.g; p.slots[slot] = old; Object.assign(it, at); if (f0) it.f = f0; if (from) from.items.push(it); return false;
  }
  p.slots[slot] = it;
  if (old && !addAny([from, ...bags(p), ...spill].filter(Boolean), old)) { p.slots[slot] = old; Object.assign(it, at); if (f0) it.f = f0; if (from) from.items.push(it); return false; }
  return true;
}
// what lies in packs and does not belong to whoever owns the pack comes out of it
export function unpack(l) { const o = [], go = i => { if (!i.g) return; for (const c of i.g.items.splice(0)) { (c.by && c.by === i.by ? i.g.items : o).push(c); go(c); } }; for (const i of l) { o.push(i); go(i); } return o; }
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

// how a stack is written in its slot, and behind its name. Cash is the only one that runs into thousands
export const nOf9 = i => i.id !== 'cash' || i.n < 1000 ? String(i.n) : i.n < 1e4 ? Math.floor(i.n / 100) / 10 + 'K' : i.n < 1e6 ? Math.floor(i.n / 1000) + 'K' : Math.floor(i.n / 1e5) / 10 + 'M', xOf9 = i => i.id === 'cash' ? ', $' + i.n.toLocaleString('en-US') : i.n > 1 ? ' x' + i.n : '';
