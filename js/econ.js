// The garage economy: storage, workshop levels, traders, trust, jobs. Plain data and rules, no drawing. Runs in Node
import {ITEMS, RECIPES, MARKUP, GUNS, CASH, round2, partsOf9} from './data.js';
import {grid, make, add, addAny, count, take, remove, lets, remake, packed, safeOf} from './inv.js';
const pick = l => l[Math.floor(Math.random() * l.length)], roll = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), some = (l, n) => { const q = [...l], o = []; while (q.length && o.length < n) o.push(q.splice(Math.floor(Math.random() * q.length), 1)[0]); return o; };

// ---------- storage ----------
export const STASH = [
  {n: 'Floor and shelves', rows: 18, d: 'What you start with.'},
  {n: 'Pallet racking', rows: 26, cash: 2500, need: {scrap: 20, bolts: 24, pipe: 4}, d: 'Three tall shelves along the back wall.'},
  {n: 'Storage cage', rows: 36, cash: 8000, need: {pipe: 10, bolts: 40, plate: 4}, d: 'Fenced off, with a padlock.'},
  {n: 'Shipping container', rows: 48, cash: 20000, need: {plate: 10, engpart: 2, l_gear: 1}, d: 'Dragged in beside the garage.'},
  {n: 'Walk-in vault', rows: 62, cash: 45000, need: {plate: 16, circuit: 8, goldbar: 1, l_coil: 1}, d: 'From a bank that no longer needs it.'}
];
// g: size of its own space, k: how much higher things stack in it, only: what goes in
export const FIT = {
  guns: {n: 'Gun wall', i: 'rifle', cash: 1500, need: {pipe: 6, bolts: 12}, g: [8, 9], only: ['gun'], d: 'Guns hang on the wall where you can see them, out of the stash.', s: '8 x 9, guns', lv: [
    {n: 'Lit gun wall', cash: 5500, need: {pipe: 12, bolts: 24, plate: 4, l_hide: 2}, g: [8, 14], d: 'Felt on the boards, a lamp over every row.'},
    {n: 'Armory wall', cash: 18000, need: {plate: 10, engpart: 2, l_lens: 1, x_plaque: 1}, g: [8, 20], d: 'Walnut and brass, the way the fort had it before the war.'}]},
  bins: {n: 'Parts bins', i: 'bolts', cash: 1200, need: {scrap: 12, bolts: 16}, g: [8, 6], k: 10, only: ['mat'], d: 'Every material in its own drawer, stacked ten times higher. The stations take straight from here.', s: '8 x 6, materials', lv: [
    {n: 'Drawer cabinet', cash: 4500, need: {scrap: 26, bolts: 30, l_saw: 1}, g: [8, 9], k: 15, d: 'Stacks fifteen times higher.'},
    {n: 'Machinist\'s wall', cash: 15000, need: {plate: 8, bolts: 40, l_gear: 1, x_gauge: 1}, g: [8, 13], k: 20, d: 'Stacks twenty times higher, and nothing is ever in the wrong drawer.'}]},
  ammo: {n: 'Ammo locker', i: 'a556', cash: 1100, need: {plate: 2, bolts: 8}, g: [6, 4], k: 5, only: ['ammo', 'thrown'], d: 'Rounds and bombs stack five times higher in here.', s: '6 x 4, ammo', lv: [
    {n: 'Double ammo locker', cash: 5000, need: {plate: 7, bolts: 20, l_caps: 2}, g: [8, 5], k: 8, d: 'Stacks eight times higher.'},
    {n: 'Powder magazine', cash: 16000, need: {plate: 12, spring: 8, l_fert: 2, x_wheel: 1}, g: [8, 8], k: 12, d: 'Stacks twelve times higher behind a blast door.'}]},
  fridge: {n: 'Fridge', i: 'water', cash: 900, need: {motor: 1, hose: 2}, g: [6, 5], k: 2, only: ['food', 'med'], d: 'Food, water and medicine. You also start every raid fed and watered.', s: '6 x 5, food and meds', lv: [
    {n: 'Fridge and freezer', cash: 4000, need: {motor: 2, hose: 6, l_cold: 1}, g: [7, 7], k: 3, d: 'Stacks three times higher.'},
    {n: 'Cold room', cash: 14000, need: {motor: 4, circuit: 4, l_marine: 1, x_cryo: 1}, g: [8, 9], k: 4, d: 'Stacks four times higher. It hums at night.'}]},
  safe: {n: 'Safe', i: 'goldbar', cash: 1400, need: {plate: 4, circuit: 1}, g: [5, 4], k: 2, only: ['val', 'sch'], d: 'Valuables only. Pell pays 10% more for what comes out of it.', s: '5 x 4, valuables', lv: [
    {n: 'Floor safe', cash: 6000, need: {plate: 9, circuit: 3, silver: 2}, g: [6, 6], k: 3, d: 'Stacks three times higher, and it is bolted down.'},
    {n: 'Bank safe', cash: 22000, need: {plate: 14, circuit: 6, goldbar: 1, x_dial: 1}, g: [8, 8], k: 4, d: 'Stacks four times higher. Four numbers, and only you know them.'}]},
  wear: {n: 'Wardrobe', i: 'plates', cash: 1800, need: {pipe: 3, cloth: 20}, g: [8, 8], only: ['cloth', 'armor', 'pack'], d: 'Helmets, masks, vests, packs and clothes, out of the stash.', s: '8 x 8, clothes, armor and packs', lv: [
    {n: 'Big wardrobe', cash: 5000, need: {pipe: 8, cloth: 40, l_hide: 2}, g: [8, 14], d: 'A third door, and a light inside.'},
    {n: 'Tailor\'s room', cash: 16000, need: {cloth: 60, tape: 10, jewel: 2, x_shears: 1}, g: [8, 22], d: 'Walnut and brass, and a dummy to try things on.'}]}
};
// what a storage is at level l: 1 is how it is first built
export const fitAt = (k, l) => { const f = FIT[k]; return !f ? null : l < 2 ? f : f.lv && f.lv[l - 2] ? {i: f.i, only: f.only, ...f.lv[l - 2]} : null; }, fitLvl = (P, k) => +(P.up[k] || 0), fitKey = (k, l) => l < 2 ? `fit:${k}` : `fit:${k}:${l}`;
// what those take at the end: [where, in what, how likely somebody finds it there in one go through the place]
export const RARE = {x_plaque: ['base', ['armory', 'kitrack', 'guncase', 'gunshelf'], .09], x_gauge: ['depot', ['toolbox', 'stockbox', 'rackload', 'freight'], .09], x_wheel: ['quarry', ['capbox', 'stockbox', 'toolbox'], .1], x_cryo: ['train', ['freight', 'stockbox'], .12], x_dial: ['flats', ['safe'], .1], x_shears: ['resort', ['wardrobe', 'dresser', 'frontdesk', 'packshelf'], .09]};
// ---------- the safe pocket ----------
// what is in it stays yours when you die, and nobody can take it from you. tr: the rank every trader has to give you, all: every job done
export const SAFE = [null, {n: 'Safe pocket', g: [2, 2]}, {n: 'Safe pouch', g: [3, 2], cash: 12000, tr: 3}, {n: 'Safe box', g: [3, 3], cash: 50000, tr: 4, all: 1}];
export const jobsDone = P => { let d = 0, n = 0; for (const t of TK) { n += CHAIN[t].length; d += CHAIN[t].filter(j => ((P.jobs[t] || {}).d || []).includes(j.n)).length; } return [d, n]; };
// what still stands between you and the next one: null when there is none
export const safeNext = P => { const l = (P.safe || 1) + 1, S = SAFE[l]; if (!S) return null; const r = TK.map(t => ({t, l: trust(P, t).l, ok: trust(P, t).l >= S.tr})), j = S.all ? jobsDone(P) : null; return {l, S, r, j, ok: r.every(q => q.ok) && (!j || j[0] >= j[1])}; };
export function growSafe(P) { const q = safeNext(P); if (!q || !q.ok || P.cash < q.S.cash) return false; P.cash -= q.S.cash; P.safe = q.l; const g = P.person.safe; [g.w, g.h] = q.S.g; return true; }
export const holds = P => Object.values(P.hold || {});
// out of the stash and into the storage that is made for it, as far as there is room. Gives how many things went, and where
export function putAway(stash, hold) {
  let n = 0; const k9 = new Set(); for (const i of [...stash.items]) { if (packed(i)) continue; for (const k in hold || {}) { const g = hold[k]; if (!lets(g, i)) continue; const was = {x: i.x, y: i.y, r: i.r}, c = i.n; remove(stash, i); const all = add(g, i); if (!all) { Object.assign(i, was); stash.items.push(i); } if (all || i.n < c) { n++; k9.add(k); } if (all) break; } }
  return {n, k: [...k9]};
}
// everything at home, in the order things are put away: the right fitting first, then the stash, then the RV
export const stores = P => [...holds(P), P.stash, P.rv.store];

// ---------- workshop ----------
// g: the machine part each level takes, w: where to look for it, box: the kinds of container it can sit in
export const STATION = {
  bench: {n: 'Workbench', d: 'Tools, repairs and the basics', part: [null, 'p_drill', 'p_lathe'], more: [null, {l_saw: 1}, {l_gear: 1}]},
  gun: {n: 'Gun bench', d: 'Guns and attachments', part: [null, 'p_vise', 'p_mill'], more: [null, {l_hide: 2}, {l_lens: 1}]},
  press: {n: 'Reloading press', d: 'Every kind of round', part: [null, 'p_dies', 'p_feed'], more: [null, {l_fert: 2}, {l_caps: 2}], note: {3: 'Every batch of ammo gives half again as much'}},
  med: {n: 'Med station', d: 'Healing and clean water', part: [null, 'p_ster', 'p_mon'], more: [null, {l_still: 1}, {l_cold: 1}]},
  sew: {n: 'Sewing and armor', d: 'Packs and body armor', part: [null, 'p_roll', 'p_jack'], more: [null, {l_hide: 2}, {l_saw: 1, l_hide: 3}]},
  elec: {n: 'Electronics', d: 'Gadgets, schematics and night vision', part: [null, 'p_scope', 'p_arm'], more: [null, {l_coil: 1}, {l_marine: 1, l_lens: 1}]}
};
export const COST = [{cash: 700, need: {scrap: 8, bolts: 10}}, {cash: 3000, need: {scrap: 14, bolts: 20, plate: 2}}, {cash: 10000, need: {plate: 6, engpart: 1, circuit: 4}}];
// what level l + 1 of a station takes: the same for all of them, and something only one kind of place has
export const costOf = (s, l) => COST[l] && {cash: COST[l].cash, need: {...COST[l].need, ...(STATION[s].more[l] || {})}};
// where things are, in words
export const PLACE = {town: 'Millbrook', base: 'Fort Harlan', flats: 'Lakeview Flats', resort: 'Silver Pines Resort', depot: 'Tolliver Freight', quarry: 'Harlan Quarry', sawmill: 'Pritchard Sawmill', trailers: 'Sunny Acres', pier: 'Lake Harlan', motel: 'Starlite Motel', junk: 'Pete\'s Salvage', chapel: 'St. Mary Chapel', power: 'County Substation', train: 'The train wreck', farm: 'Any farm', lookout: 'The lookout towers', cabin: 'Cabins in the woods', gas: 'Any gas station'};
// Parts for the benches: [the place, where it used to lie, in words]. The words are only for the trader who tells you
export const PARTS = {
  p_drill: ['depot', ['rackload', 'freight', 'toolbox'], 'Tolliver Freight, on the racks and in the containers'], p_lathe: ['quarry', ['toolbox', 'stockbox', 'freight'], 'Harlan Quarry, in the workshop and the containers'],
  p_vise: ['town', ['gunshelf', 'guncase', 'ammobox'], 'Millbrook, in the gun shop'], p_mill: ['base', ['armory', 'kitrack', 'gunshelf'], 'Fort Harlan, in the armory'],
  p_dies: ['town', ['gunshelf', 'ammobox', 'toolbox'], 'Millbrook, in the gun shop and the garage'], p_feed: ['base', ['armory', 'milcrate'], 'Fort Harlan, in the armory and the crates'],
  p_ster: ['resort', ['bath', 'frontdesk', 'packshelf'], 'Silver Pines Resort, in the bathrooms and the spa'], p_mon: ['flats', ['medshelf', 'safe', 'wardrobe'], 'Lakeview Flats, in the pharmacy, safes and wardrobes'],
  p_roll: ['flats', ['wardrobe', 'dresser', 'nightstand'], 'Lakeview Flats, in wardrobes and dressers'], p_jack: ['junk', ['toolbox', 'stockbox', 'trunk'], 'Pete\'s Salvage, in toolboxes and car trunks'],
  p_scope: ['power', ['techcage', 'toolbox', 'stockbox'], 'County Substation, in the control hut'], p_arm: ['depot', ['safe', 'desk', 'files', 'freight'], 'Tolliver Freight, in the offices and containers']
};
// what only one kind of place has: [where, in what, how many, in how many boxes]. Places that come several times have it at each of them
export const LOCAL = {
  l_saw: ['sawmill', ['toolbox', 'stockbox'], 1, 2], l_caps: ['quarry', ['capbox', 'stockbox'], 2, 2], l_coil: ['power', ['toolbox', 'stockbox'], 1, 2], l_gear: ['junk', ['trunk', 'stockbox', 'toolbox'], 1, 2], l_hide: ['cabin', ['barncrate', 'dresser'], 2, 1], l_still: ['trailers', ['cabinet', 'dresser', 'toolbox'], 1, 2],
  l_marine: ['pier', ['toolbox', 'tackle'], 1, 2], l_cup: ['chapel', ['vestry'], 1, 1], l_lens: ['lookout', ['footlocker', 'guncase'], 1, 1], l_cold: ['train', ['freight', 'stockbox'], 1, 2], l_fert: ['farm', ['barncrate', 'toolbox'], 1, 2], l_pump: ['gas', ['fuelrack'], 1, 1], l_book: ['motel', ['register', 'dresser'], 1, 1]
};
// Rare things turn up in any container of their place. How likely in the next one you open, after n that had none
export const luckOf = (id, n) => RARE[id] ? .0125 + n * .001 : .02 + n * .004;
export const hunt = (P, id) => { const q = PARTS[id] || RARE[id], n = (P.luck || {})[id] || 0; return `Any container at ${q[0] === 'train' ? 'the train wreck' : PLACE[q[0]]}. ${n ? `${n} searched so far, the next one has it` : 'Each one has it'} 1 time in ${Math.round(1 / luckOf(id, n))}`; };
export const lvl = (P, s) => P.up.st[s] || 0, knows = (P, r) => lvl(P, r.s[0]) >= r.s[1], batch = (P, r) => ITEMS[r.out].c === 'ammo' && lvl(P, 'press') > 2 ? Math.round(r.n * 1.5) : r.n;
export const makes = (s, l) => RECIPES.filter(r => r.s[0] === s && r.s[1] === l);

// ---------- traders ----------
const ELEC = ['phone', 'camera', 'laptop', 'console', 'gpu'], WIRED = ['circuit', 'optic', 'wire', 'battery', 'motor', 'scanner', 'nvg', 'dot', 'holo', 'thermal', 'laser', 'light', 'p_scope', 'p_arm'];
export const TRADERS = {
  t_dot: {n: 'Dot Harlan', s: 'Dot', j: 'Parts and the RV', q: 'If it leaks, I want it. If it doesn\'t, I want it more.', buys: 'Materials, tools and machine parts', col: '#ffc93c', pay: d => ({mat: .6, tool: .6, part: .6})[d.c]},
  t_boone: {n: 'Sergeant Boone', s: 'Boone', j: 'Guns, ammo and armor', q: 'You break it, you bought it. You lose it, you buy another.', buys: 'Guns, ammo, attachments and armor', col: '#a9b86a', pay: d => ({weapon: .45, ammo: .5, thrown: .5, armor: .45, mod: .5})[d.c]},
  t_winnie: {n: 'Winnie Okafor', s: 'Winnie', j: 'Medicine, food and water', q: 'Sit down. Where does it hurt? Good. That will be forty dollars.', buys: 'Medicine, food and water', col: '#4fd0c8', pay: d => ({med: .6, food: .65})[d.c]},
  t_pell: {n: 'Lucky Pell', s: 'Pell', j: 'Buys anything', q: 'Beautiful watch. I won\'t ask whose arm it was on.', buys: 'Valuables at full price, anything else at a third', col: '#c99bff', pay: (d, id) => d.c === 'val' ? ELEC.includes(id) ? .8 : 1 : d.c === 'cash' ? 1 : .35},
  t_static: {n: 'Static', s: 'Static', j: 'Electronics and rumors', q: 'I hear everything. Some of it is even true.', buys: 'Electronics, optics and schematics', col: '#4dffc4', pay: (d, id) => ELEC.includes(id) ? 1 : WIRED.includes(id) ? .7 : d.c === 'sch' ? .7 : 0}
};
export const TK = Object.keys(TRADERS), RANK = ['Stranger', 'Regular', 'Trusted', 'Family'], STEP = [0, 500, 1800, 4500];
// level 1 to 4, how far to the next one, and points short of it
export function trust(P, t) { const p = P.tr[t] || 0; let l = 1; while (l < 4 && p >= STEP[l]) l++; return {l, p: l > 3 ? 1 : (p - STEP[l - 1]) / (STEP[l] - STEP[l - 1]), left: l > 3 ? 0 : Math.ceil(STEP[l] - p)}; }
// trust for money that changed hands. One big sale does not make you family
export const bond = v => Math.min(260, v / 1300);
export function gain(P, t, n) { const a = trust(P, t).l; P.tr[t] = (P.tr[t] || 0) + n; const b = trust(P, t).l; return b > a ? b : 0; }
// the more of one thing they have had since your last raid, the less they want another
export const glut = (P, id) => { const d = ITEMS[id], u = (P.sold[id] || 0) / d.st; return Math.max(.4, 1 - .1 * Math.max(0, Math.ceil(u - 2))); };
export function offer(P, t, it, g) { const d = ITEMS[it.id], s = TRADERS[t].pay(d, it.id) || 0; const own9 = Math.min(it.hm || 0, it.n), u = d.v * s * (d.c === 'cash' ? 1 : glut(P, it.id)) * (t === 't_pell' && g && P.hold && g === P.hold.safe ? 1.1 : 1); let v = s ? u * (it.n - own9) + Math.min(u, partsOf9(it.id) ?? u) * own9 : 0; if (it.att) for (const k in it.att) v += ITEMS[k].v * (t === 't_boone' ? .5 : .35); if (it.g) for (const o of it.g.items) v += best(P, o).v; return s ? v : 0; }
export function best(P, it, g) { let b = {t: 't_pell', v: 0}; for (const t of TK) { const v = offer(P, t, it, g); if (v > b.v) b = {t, v}; } return b; }
// three digits that count, so that a price tag reads like one
const tag9 = v => { const p = v < 1000 ? 1 : 10 ** (Math.floor(Math.log10(v)) - 2); return Math.ceil(v / p - 1e-6) * p; };
export const cost = (P, t, id, n = 1) => tag9(ITEMS[id].v * MARKUP * (1 - (trust(P, t).l - 1) * .04) * n);
export const lot = id => ITEMS[id].c === 'ammo' ? ITEMS[id].st >= 60 ? 30 : 12 : ITEMS[id].st >= 10 ? 5 : 1;
// [item, least, most, trust level, chance]
const STOCK = {
  t_dot: [['scrap', 20, 40, 1, 1], ['bolts', 30, 60, 1, 1], ['tape', 6, 12, 1, 1], ['jerry', 2, 4, 1, 1], ['hose', 3, 6, 1, .8], ['wire', 10, 20, 1, .8], ['pipe', 2, 6, 1, .8], ['spring', 2, 5, 1, .7], ['oil', 1, 3, 1, .6], ['crowbar', 1, 1, 1, .7], ['welder', 1, 1, 1, .9], ['repair', 1, 2, 2, 1], ['battery', 1, 2, 2, .8], ['plate', 2, 5, 2, .9], ['lockpick', 2, 5, 2, .7], ['motor', 1, 2, 3, .8], ['engpart', 1, 2, 3, .8], ['propane', 1, 2, 3, .6], ['prybar', 1, 1, 4, .6], ['p_drill', 1, 1, 4, .25], ['p_jack', 1, 1, 4, .15]],
  t_boone: [['a9', 90, 180, 1, 1], ['a12', 24, 48, 1, 1], ['a45', 60, 120, 1, 1], ['pistol', 1, 2, 1, 1], ['p45', 1, 1, 1, .6], ['sawn', 1, 1, 1, .7], ['lever', 1, 1, 1, .6], ['shotgun', 1, 1, 1, .6], ['gripkit', 1, 1, 1, .7], ['light', 1, 1, 1, .6], ['choke', 1, 1, 1, .5], ['padvest', 1, 1, 1, .7], ['hardhat', 1, 1, 1, .5], ['machete', 1, 1, 1, .5], ['a556', 60, 120, 2, 1], ['rifle', 1, 1, 2, .7], ['mac', 1, 1, 2, .7], ['trench', 1, 1, 2, .5], ['revolver', 1, 1, 2, .5], ['saddle', 1, 1, 2, .5], ['swire', 1, 1, 2, .5], ['dot', 1, 1, 2, .6], ['xmag', 1, 1, 2, .6], ['police', 1, 1, 2, .6], ['chestrig', 1, 1, 2, .6], ['grip', 1, 1, 2, .6], ['pipebomb', 1, 3, 2, .6], ['hp9', 30, 60, 2, .6], ['combathelm', 1, 1, 3, .7], ['ak', 1, 1, 3, .6], ['carbine', 1, 1, 3, .5], ['smg', 1, 1, 3, .6], ['tommy', 1, 1, 3, .35], ['dmr', 1, 1, 3, .4], ['ptac', 1, 1, 3, .4], ['plates', 1, 1, 3, .5], ['holo', 1, 1, 3, .6], ['comp', 1, 1, 3, .5], ['magar', 1, 1, 3, .6], ['agrip', 1, 1, 3, .4], ['stac', 1, 1, 3, .5], ['slug12', 12, 24, 3, .6], ['ap556', 20, 60, 4, .8], ['cqb', 1, 1, 4, .45], ['arc', 1, 1, 4, .35], ['bull', 1, 1, 4, .3], ['arctic', 1, 1, 4, .3], ['combat', 1, 1, 4, .3], ['prism', 1, 1, 4, .5], ['scope8', 1, 1, 4, .35], ['bipod', 1, 1, 4, .4], ['supr', 1, 1, 4, .35], ['brace', 1, 1, 4, .35], ['a50', 5, 10, 4, .3], ['assault', 1, 1, 4, .4], ['nvg', 1, 1, 4, .25]],
  t_winnie: [['bandage', 5, 12, 1, 1], ['water', 6, 12, 1, 1], ['beans', 4, 10, 1, 1], ['chips', 2, 5, 1, .7], ['pills', 1, 3, 1, .8], ['chem', 3, 6, 1, .7], ['medkit', 1, 3, 2, 1], ['energy', 2, 5, 2, .8], ['cloth', 6, 15, 2, .7], ['medic', 1, 1, 2, .3], ['stim', 1, 2, 3, .8], ['coffee', 1, 2, 3, .5], ['surgery', 1, 1, 4, .7], ['p_mon', 1, 1, 4, .2]],
  t_pell: [['bandana2', 1, 1, 1, .4], ['balaclava', 1, 1, 1, .5], ['cap', 1, 1, 1, .4], ['hoodie2', 1, 1, 1, .4], ['bag1', 1, 1, 1, .6], ['duffel', 1, 1, 1, .5], ['shades', 1, 1, 1, .4], ['molotov', 1, 2, 1, .5], ['whiskey', 1, 2, 1, .5], ['sawn', 1, 1, 1, .4], ['sup', 1, 1, 3, .5], ['pauto', 1, 1, 3, .3], ['drum', 1, 1, 4, .3], ['pdw', 1, 1, 4, .15], ['vector', 1, 1, 4, .08], ['roll', 1, 1, 2, .5], ['bag2', 1, 1, 2, .5], ['tacpants', 1, 1, 2, .4], ['skull', 1, 1, 2, .3], ['hockey', 1, 1, 2, .3], ['lockpick', 1, 4, 2, .7], ['hotwire', 1, 2, 2, .8], ['revolver', 1, 1, 2, .3], ['alice', 1, 1, 3, .5], ['s_saw', 1, 1, 3, .3], ['bag3', 1, 1, 4, .4], ['nomad', 1, 1, 4, .2], ['p_lathe', 1, 1, 4, .12]],
  t_static: [['wire', 8, 20, 1, 1], ['circuit', 1, 3, 1, 1], ['battery', 1, 2, 1, .8], ['racket', 1, 3, 1, .8], ['optic', 1, 2, 2, .8], ['motor', 1, 1, 2, .6], ['scanner', 1, 1, 2, .6], ['hotwire', 1, 1, 1, .7], ['light', 1, 1, 1, .6], ['laser', 1, 1, 2, .5], ['holo', 1, 1, 3, .5], ['thermal', 1, 1, 4, .25], ['s_sentry', 1, 1, 3, .5], ['s_comp', 1, 1, 3, .4], ['s_arc', 1, 1, 4, .5], ['nvg', 1, 1, 4, .4], ['p_scope', 1, 1, 4, .2]]
};
// what goes in, what comes out, how many, trust level, a word about it
export const SWAP = {
  t_dot: [[{gpu: 1}, 'engpart', 12, 1, 'She wants to play a game'], [{whiskey: 1, coffee: 1}, 'repair', 2, 1, 'A long night ahead'], [{laptop: 1}, 'plate', 14, 2, 'For the invoices'], [{jewel: 1}, 'motor', 6, 2, 'A birthday present'], [{watch: 1, oil: 2}, 'battery', 11, 1, 'Hers stopped'], [{l_gear: 1}, 'engpart', 4, 1, 'She rebuilds them'], [{l_pump: 2}, 'repair', 4, 1, 'Every RV needs one'], [{l_saw: 1}, 'plate', 8, 1, 'Steel for steel'], [{l_cup: 1}, 'engpart', 18, 2, 'She would not say why']],
  t_boone: [[{coffee: 2, whiskey: 1}, 'smg', 1, 1, 'He misses real coffee'], [{camera: 2, optic: 1}, 'carbine', 1, 2, 'His nephew asked for it'], [{plate: 4, police: 2}, 'plates', 1, 2, 'Bring your own steel'], [{pipebomb: 3}, 'a556', 60, 1, 'He wants the bombs gone'], [{watch: 3, circuit: 3}, 'nvg', 1, 3, 'One in stock'], [{silver: 2}, 'shotgun', 1, 1, 'For the officers\' table'], [{silver: 2}, 'sup', 1, 3, 'You never saw it here'], [{goldbar: 2, optic: 4}, 'fifty', 1, 4, 'From the mountain division'], [{l_caps: 2}, 'ap556', 60, 1, 'He has a wall to go through'], [{l_hide: 3}, 'harness', 1, 1, 'For the straps'], [{l_lens: 2}, 'scope8', 1, 2, 'Good glass is hard to find'], [{l_cup: 1}, 'recon', 1, 2, 'For the regiment'], [{l_fert: 2}, 'powder', 12, 1, 'Do not smoke in here']],
  t_winnie: [[{coffee: 1}, 'medkit', 1, 1, 'Thirty hours awake'], [{chem: 10, pills: 1}, 'stim', 1, 2, 'She makes them herself'], [{camera: 1}, 'pills', 6, 1, 'For the records'], [{laptop: 1, chem: 2}, 'surgery', 1, 3, 'Patient files'], [{chips: 4}, 'bandage', 8, 1, 'Dinner'], [{l_still: 1}, 'stim', 2, 1, 'Clean alcohol, at last'], [{l_cold: 1}, 'surgery', 1, 1, 'It still keeps cold'], [{l_cup: 1}, 'surgery', 4, 2, 'For the chapel, when it opens again']],
  t_pell: [[{hockey: 1, skull: 1}, 'watch', 1, 1, 'A collector pays well'], [{goldbar: 1}, 'nomad', 1, 3, 'A whole life on two straps'], [{campshirt: 1, shades: 1}, 'whiskey', 2, 1, 'He knows style'], [{jewel: 2}, 'alice', 1, 2, 'Fell off a truck'], [{gpu: 1, laptop: 1, lockpick: 2}, 'hotwire', 1, 3, 'He used to do this for a living'], [{cowboy: 1}, 'revolver', 1, 1, 'It completes the look'], [{l_cup: 1}, 'bag3', 1, 1, 'He knows a collector'], [{l_book: 3, watch: 3}, 'goldbar', 1, 3, 'Some of the names in them pay well'], [{l_hide: 1}, 'leathers', 1, 1, 'He likes the smell']],
  t_static: [[{laptop: 1, phone: 4}, 'scanner', 1, 1, 'He listens to other people\'s calls'], [{console: 1}, 'circuit', 5, 1, 'One was missing'], [{energy: 4}, 'racket', 1, 1, 'Fuel'], [{gpu: 1}, 's_sentry', 1, 2, 'Fair trade'], [{laptop: 3, battery: 2}, 'nvg', 1, 3, 'Slightly used'], [{l_coil: 1}, 's_arc', 1, 1, 'It hums in the right key'], [{l_lens: 1}, 'prism', 1, 1, 'He only wants the glass'], [{l_marine: 2}, 'scanner', 1, 1, 'His lights went out'], [{l_lens: 4, l_coil: 2, gpu: 1}, 'thermal', 1, 3, 'He built two']]
};
// jobs in a row, one after the other: give {item: n}, kill, open, out (get out alive), drive, ram, hold (stay in a place, at the base by the mast), visit, crack (another crew's RV), siren (switch one off). at: where it has to be
export const CHAIN = {
  t_dot: [
    {n: 'Shakedown run', d: 'Put 3 kilometers on the RV out there. Listen for rattles.', drive: 3000, w: 'Any raid', cash: 300, tr: 150, it: ['repair', 1]},
    {n: 'Saw teeth', d: 'The Pritchard sawmill left its blades behind. Bring me one. They go on the front, and then you will see.', give: {l_saw: 1}, w: 'Pritchard Sawmill', cash: 650, tr: 250, it: ['plate', 2]},
    {n: 'Spare parts', d: 'Bring me 3 sets of engine parts. The freight yard has shelves full.', give: {engpart: 3}, w: 'Tolliver Freight', cash: 700, tr: 250},
    {n: 'Pete owes me', d: 'Go through 4 trunks or boxes at Pete\'s Salvage. Pete won\'t mind. Pete is gone.', open: 4, kinds: ['trunk', 'toolbox', 'stockbox', 'cabinet'], at: 'junk', w: 'Pete\'s Salvage', cash: 700, tr: 300, it: ['motor', 1]},
    {n: 'Not a scratch', d: 'Get out with the hull above 80%. Prove you can drive.', out: 1, hull: .8, w: 'Any raid', cash: 600, tr: 300, it: ['motor', 2]},
    {n: 'Full tank', d: 'Two fuel pumps. Every gas station has one that nobody looks at.', give: {l_pump: 2}, w: 'Gas stations', cash: 800, tr: 300, it: ['jerry', 2]},
    {n: 'Bumper stickers', d: 'Run down 6 scavs with the RV. I built it for this.', ram: 6, w: 'Any raid', cash: 900, tr: 400, it: ['plate', 4]},
    {n: 'The good chuck', d: 'There is a lathe chuck in the workshop at Harlan Quarry. Bring it to me, or keep it for your own bench.', give: {p_lathe: 1}, w: 'Harlan Quarry', cash: 3500, tr: 900}],
  t_boone: [
    {n: 'Show me', d: 'Drop 5 scavs. I need to know who I am selling to.', kill: 5, w: 'Any raid', cash: 250, tr: 150, it: ['a9', 60]},
    {n: 'Fire in the hole', d: 'The quarry used to blast every Tuesday. Two boxes of caps should still be there.', give: {l_caps: 2}, w: 'Harlan Quarry', cash: 700, tr: 250, it: ['pipebomb', 2]},
    {n: 'Eyes up', d: 'Three head shots. Ammo is not free.', kill: 3, head: 1, w: 'Any raid', cash: 400, tr: 250, it: ['dot', 1]},
    {n: 'High ground', d: 'Stand watch at one of the lookout towers for 45 seconds. Tell me what you see.', hold: 45, at: 'lookout', w: 'Lookout towers', cash: 800, tr: 300, it: ['optic', 1]},
    {n: 'My old unit', d: 'Clear 6 scavs out of the army base. That was my office.', kill: 6, at: 'base', w: 'Fort Harlan', cash: 900, tr: 350, it: ['a556', 60]},
    {n: 'Peace and quiet', d: 'Switch off the siren at 2 walled places. I could never stand that sound.', siren: 2, w: 'Any walled place', cash: 900, tr: 350, it: ['a12', 24]},
    {n: 'Long shot', d: 'Drop one scav from more than 100 meters away.', kill: 1, far: 100, w: 'Any raid', cash: 900, tr: 350, it: ['optic', 1]},
    {n: 'The big man', d: 'Every place has one heavy in charge. Take one down.', kill: 1, role: 'heavy', w: 'Any walled place', cash: 1800, tr: 800, it: ['plates', 1]}],
  t_winnie: [
    {n: 'Clean hands', d: 'I am out of bandages. Six will get me through the week.', give: {bandage: 6}, w: 'Anywhere', cash: 200, tr: 150, it: ['medkit', 1]},
    {n: 'Shine', d: 'Somebody at Sunny Acres made moonshine. I want the copper coil. For medicine. Mostly.', give: {l_still: 1}, w: 'Sunny Acres', cash: 650, tr: 250, it: ['stim', 1]},
    {n: 'Do no harm', d: 'Get out of a raid without firing a shot. At least 5 minutes, no cheating.', out: 1, quiet: 1, mins: 5, w: 'Any raid', cash: 500, tr: 350, it: ['medic', 1]},
    {n: 'Cold chain', d: 'That train was carrying medicine when it went off the rails. Find me a cold box.', give: {l_cold: 1}, w: 'The train wreck', cash: 900, tr: 300, it: ['medkit', 2]},
    {n: 'House call', d: 'Bring me 3 first aid kits. The town pharmacy and the base both keep some.', give: {medkit: 3}, w: 'Millbrook or Fort Harlan', cash: 900, tr: 300, it: ['stim', 2]},
    {n: 'A minute of silence', d: 'Spend 40 seconds at St. Mary Chapel for me. I promised somebody, and I can\'t get there.', hold: 40, at: 'chapel', w: 'St. Mary Chapel', cash: 600, tr: 350, it: ['pills', 4]},
    {n: 'The good sterilizer', d: 'The resort spa had a proper sterilizer. Bring it to me, or keep it for your own med station.', give: {p_ster: 1}, w: 'Silver Pines Resort', cash: 2200, tr: 600},
    {n: 'Long shift', d: 'Stay out for 15 minutes and come home alive.', out: 1, mins: 15, w: 'Any raid', cash: 1500, tr: 800, it: ['surgery', 1]}],
  t_pell: [
    {n: 'First impressions', d: 'Bring me a gold watch. Nobody trusts a man without one.', give: {watch: 1}, w: 'Nightstands, safes', cash: 450, tr: 150},
    {n: 'Checked out', d: 'The guest book of the Starlite Motel. Some people would pay to have their name out of it.', give: {l_book: 1}, w: 'Starlite Motel', cash: 800, tr: 250},
    {n: 'Locked up', d: 'Open 2 safes. What is inside is yours. I only like the sound.', open: 2, kinds: ['safe'], w: 'Anywhere', cash: 500, tr: 250, it: ['lockpick', 4]},
    {n: 'Room service', d: 'Go through 5 suitcases or minibars at the resort.', open: 5, kinds: ['luggage', 'minibar'], at: 'resort', w: 'Silver Pines Resort', cash: 700, tr: 300, it: ['whiskey', 2]},
    {n: 'Sunday silver', d: 'There is a silver chalice at St. Mary Chapel. Nobody is using it on Sundays anymore.', give: {l_cup: 1}, w: 'St. Mary Chapel', cash: 1500, tr: 400, it: ['alice', 1]},
    {n: 'Somebody else\'s RV', d: 'Break into another crew\'s RV, wherever you find one.', crack: 1, w: 'Any raid', cash: 2000, tr: 600, it: ['prybar', 1]},
    {n: 'Gold fever', d: 'One gold bar. I will know if it is fake.', give: {goldbar: 1}, w: 'Safes', cash: 2600, tr: 900, it: ['bag3', 1]}],
  t_static: [
    {n: 'Testing, testing', d: 'I need 3 circuit boards. Offices, tech shops, old laptops.', give: {circuit: 3}, w: 'Anywhere', cash: 350, tr: 150, it: ['racket', 2]},
    {n: 'Power cut', d: 'The county substation still hums. Bring me one of its coils. Touch nothing else.', give: {l_coil: 1}, w: 'County Substation', cash: 750, tr: 300, it: ['battery', 1]},
    {n: 'Dead air', d: 'Stand by the radio mast at the army base for 60 seconds while I log in. It makes noise. They will come.', hold: 60, at: 'base', w: 'Fort Harlan, radio mast', cash: 800, tr: 450, it: ['scanner', 1]},
    {n: 'Line of sight', d: 'A lens from one of the lookout towers. I want to see who is listening to me.', give: {l_lens: 1}, w: 'Lookout towers', cash: 900, tr: 300, it: ['holo', 1]},
    {n: 'Night owl', d: 'Get out after dark. Signals carry better at night.', out: 1, night: 1, w: 'Any raid', cash: 800, tr: 350, it: ['optic', 2]},
    {n: 'Fish finder', d: 'The boats at Lake Harlan have good batteries. One is enough.', give: {l_marine: 1}, w: 'Lake Harlan', cash: 850, tr: 300, it: ['laser', 1]},
    {n: 'Strip and ship', d: 'Two laptops. I don\'t care what is on them. That is a lie.', give: {laptop: 2}, w: 'Offices, tech shops', cash: 1000, tr: 350, it: ['s_sentry', 1]},
    {n: 'Full spectrum', d: 'Set foot in all five walled places. As many raids as it takes. I need readings.', visit: ['town', 'base', 'flats', 'resort', 'depot'], w: 'Everywhere', cash: 2000, tr: 900, it: ['nvg', 1]}]
};
// the order they had before there were jobs out in the county. Saves from then only know a number
const BEFORE = {t_dot: ['Shakedown run', 'Spare parts', 'Not a scratch', 'Bumper stickers', 'The good chuck'], t_boone: ['Show me', 'Eyes up', 'My old unit', 'Long shot', 'The big man'], t_winnie: ['Clean hands', 'Do no harm', 'House call', 'The good sterilizer', 'Long shift'], t_pell: ['First impressions', 'Locked up', 'Room service', 'Somebody else\'s RV', 'Gold fever'], t_static: ['Testing, testing', 'Dead air', 'Night owl', 'Strip and ship', 'Full spectrum']};
// jobs that keep coming
export const POOL = {
  t_dot: [{n: 'Dead batteries', d: 'Two car batteries, any condition.', give: {battery: 2}, cash: 260, tr: 90}, {n: 'Scrap run', d: '30 pieces of scrap metal.', give: {scrap: 30}, cash: 330, tr: 90}, {n: 'Loose screws', d: '40 nuts and bolts.', give: {bolts: 40}, cash: 390, tr: 90}, {n: 'Sticky situation', d: '6 rolls of duct tape.', give: {tape: 6}, cash: 160, tr: 80}, {n: 'Inventory check', d: 'Look through 5 toolboxes, parts shelves or freight racks.', open: 5, kinds: ['toolbox', 'partshelf', 'bulkrack', 'rackload'], cash: 280, tr: 110}, {n: 'Sunday drive', d: 'Drive 4 kilometers in raids.', drive: 4000, cash: 260, tr: 110}, {n: 'Gearhead', d: 'A truck gearbox from Pete\'s Salvage. Bring a strong back.', give: {l_gear: 1}, w: 'Pete\'s Salvage', cash: 900, tr: 150}, {n: 'County roads', d: 'Set foot in two of these: the quarry, the sawmill, the salvage yard, the substation.', visits: 2, visit: ['quarry', 'sawmill', 'junk', 'power'], w: 'The outskirts', cash: 480, tr: 150}],
  t_boone: [{n: 'Pest control', d: 'Drop 8 scavs.', kill: 8, cash: 380, tr: 120}, {n: 'Buckshot', d: 'Drop 4 scavs with any shotgun.', kill: 4, gun: 'shotgun', cash: 320, tr: 120}, {n: 'Sidearm drill', d: 'Drop 4 scavs with any sidearm.', kill: 4, gun: 'sidearm', cash: 320, tr: 120}, {n: 'Up close', d: 'Drop 2 scavs with something heavy or sharp.', kill: 2, gun: 'melee', cash: 340, tr: 130}, {n: 'Dry powder', d: '8 cans of gunpowder.', give: {powder: 8}, cash: 260, tr: 90}, {n: 'Precision', d: '2 head shots.', kill: 2, head: 1, cash: 260, tr: 100}, {n: 'Harvest time', d: 'Scavs took over the farms. Drop 3 of them there.', kill: 3, at: 'farm', w: 'Any farm', cash: 480, tr: 150}, {n: 'Good leather', d: 'Three tanned hides. Hunters kept them in their cabins.', give: {l_hide: 3}, w: 'Cabins in the woods', cash: 620, tr: 150}, {n: 'Lights out', d: 'Switch off a siren.', siren: 1, w: 'Any walled place', cash: 420, tr: 130}],
  t_winnie: [{n: 'Clean water', d: 'Eight bottles of water.', give: {water: 8}, cash: 190, tr: 90}, {n: 'Soup kitchen', d: 'Six cans of beans.', give: {beans: 6}, cash: 170, tr: 90}, {n: 'Night ward', d: 'Three boxes of painkillers.', give: {pills: 3}, cash: 270, tr: 100}, {n: 'Medicine run', d: 'Look through 4 medicine cabinets or pharmacy shelves.', open: 4, kinds: ['medcase', 'medshelf', 'bath'], cash: 280, tr: 110}, {n: 'Cleaning day', d: 'Six bottles of chemicals.', give: {chem: 6}, cash: 220, tr: 90}, {n: 'Come home', d: 'Get out of a raid alive after at least 8 minutes.', out: 1, mins: 8, cash: 320, tr: 120}, {n: 'Country doctor', d: 'Look in on two of these: the trailer park, the motel, the chapel, a farm.', visits: 2, visit: ['trailers', 'motel', 'chapel', 'farm'], w: 'The outskirts', cash: 460, tr: 150}, {n: 'Something for the garden', d: 'Two sacks of fertilizer. I grow my own.', give: {l_fert: 2}, w: 'Any farm', cash: 420, tr: 130}],
  t_pell: [{n: 'Shiny things', d: 'Three pieces of jewelry.', give: {jewel: 3}, cash: 900, tr: 110}, {n: 'The good set', d: 'Two sets of silverware.', give: {silver: 2}, cash: 280, tr: 90}, {n: 'A quiet drink', d: 'Two bottles of old whiskey.', give: {whiskey: 2}, cash: 420, tr: 100}, {n: 'Petty cash', d: 'Open 3 cash registers.', open: 3, kinds: ['register'], cash: 300, tr: 110}, {n: 'Say cheese', d: 'Two cameras.', give: {camera: 2}, cash: 540, tr: 100}, {n: 'Combination', d: 'Open a safe.', open: 1, kinds: ['safe'], cash: 320, tr: 120}, {n: 'Estate sale', d: 'Go through 4 dressers, nightstands or cabinets at the trailer park.', open: 4, kinds: ['dresser', 'nightstand', 'cabinet', 'fridge'], at: 'trailers', w: 'Sunny Acres', cash: 520, tr: 150}, {n: 'Do not disturb', d: 'Go through 3 rooms\' worth of drawers and bags at the Starlite Motel.', open: 3, kinds: ['dresser', 'nightstand', 'luggage', 'bath'], at: 'motel', w: 'Starlite Motel', cash: 480, tr: 150}],
  t_static: [{n: 'Copper', d: '12 lengths of wiring.', give: {wire: 12}, cash: 240, tr: 90}, {n: 'Wrong number', d: 'Two smartphones.', give: {phone: 2}, cash: 310, tr: 100}, {n: 'Paper trail', d: 'Go through 5 desks or file cabinets.', open: 5, kinds: ['desk', 'files'], cash: 300, tr: 110}, {n: 'Field readings', d: 'Set foot in two different walled places.', visits: 2, cash: 340, tr: 120}, {n: 'Glass', d: 'Two sets of optics.', give: {optic: 2}, cash: 260, tr: 100}, {n: 'Power bank', d: 'Two car batteries.', give: {battery: 2}, cash: 240, tr: 90}, {n: 'Numbers station', d: 'Stand by at a lookout tower for 30 seconds. Count the beeps.', hold: 30, at: 'lookout', w: 'Lookout towers', cash: 520, tr: 150}, {n: 'Derailed', d: 'Open 3 boxes or containers at the train wreck. Tell me what was on board.', open: 3, kinds: ['freight', 'stockbox'], at: 'train', w: 'The train wreck', cash: 520, tr: 150}]
};
const RUM = {
  part: {v: 600, t: o => `I know where the ${ITEMS[o.id].n.toLowerCase()} is.`, d: 'Marks the exact container on your next map'},
  safe: {v: 350, t: () => 'Somebody filled a safe and never came back.', d: 'Marks it on your next map'},
  guns: {v: 450, t: () => 'There is a gun case nobody has opened.', d: 'Marks it on your next map'},
  heavy: {v: 250, t: () => 'I can hear which heavies are awake.', d: 'Marks the heavy in every walled place'},
  crews: {v: 300, t: () => 'The other crews are on the radio.', d: 'Shows where they start and where they leave'}
};
// ---------- filling an upgrade ----------
// what an upgrade already holds, and what it still takes. Parts put into one stay there until it is built
export const inside = (P, key) => (P.put || (P.put = {}))[key] || {}, lacks = (P, key, need) => { const p = inside(P, key), o = {}; for (const k in need) if (need[k] > (p[k] || 0)) o[k] = need[k] - (p[k] || 0); return o; };
export function putIn(P, key, id, n) { const p = P.put[key] = inside(P, key); p[id] = (p[id] || 0) + n; }
const ORDER = 1.25, sellers = id => TK.flatMap(t => STOCK[t].filter(q => q[0] === id).map(q => ({t, l: q[3]})));
// who would sell this to you, though nobody has one on the shelf today
export const soldOut = (P, id) => [...new Set(sellers(id).filter(q => q.l <= trust(P, q.t).l).map(q => q.t))];
// who sells this, but not to you yet
export const notYet = (P, id) => { const s = sellers(id).sort((a, b) => a.l - b.l)[0]; return s && s.l > trust(P, s.t).l ? s : null; };
// what of it money can buy right now: from the shelves first, and what is not on them gets ordered in for a quarter more. Station parts are never ordered
export function shopFor(P, need, cash = 1e12) {
  const L = [], out = []; for (const id in need) { let n = need[id]; for (const q of TK.flatMap(t => (P.shop[t] || []).filter(s => s.id === id && s.n > 0 && s.l <= trust(P, t).l).map(s => ({t, s, u: cost(P, t, id, 100) / 100}))).sort((a, b) => a.u - b.u)) { const k = Math.min(n, q.s.n); if (k > 0) { L.push({...q, id, n: k}); n -= k; } } const o = n > 0 && !PARTS[id] && !LOCAL[id] && !RARE[id] && sellers(id).filter(q => q.l <= trust(P, q.t).l)[0]; if (o) L.push({t: o.t, id, n, u: cost(P, o.t, id, 100) / 100 * ORDER, order: 1}); }
  L.sort((a, b) => a.u - b.u); let v = 0; for (const q of L) { const n = Math.min(q.n, Math.floor((cash - v) / q.u + 1e-6)); if (n < 1) continue; const c = Math.ceil(q.u * n); if (v + c > cash) continue; v += c; out.push({...q, n, v: c}); } return {l: out, v, all: L.every(q => out.some(o => o.id === q.id && o.t === q.t && !!o.order === !!q.order && o.n === q.n)), any: L.length};
}
for (const r of Object.values(RUM)) r.v = round2(r.v * CASH);
export const rumor = o => ({v: RUM[o.k].v, t: RUM[o.k].t(o), d: RUM[o.k].d});

// ---------- the size of the numbers ----------
// written above as they were meant next to each other, and raised here all at once
const up9 = o => { if (o && o.cash) o.cash = round2(o.cash * CASH); }; for (const q of STASH) up9(q); for (const f of Object.values(FIT)) { up9(f); for (const l of f.lv || []) up9(l); } for (const q of COST) up9(q); for (const q of SAFE) up9(q);
// a job pays more than what it takes from you is worth
for (const L of [...Object.values(CHAIN), ...Object.values(POOL)]) for (const j of L) { up9(j); if (j.give) { const need = Object.entries(j.give).reduce((a, [k, n]) => a + ITEMS[k].v * n, 0), back = j.it ? ITEMS[j.it[0]].v * (j.it[1] || 1) : 0; if ((j.cash || 0) + back < need * 1.25) j.cash = round2(Math.max(need * 1.25 - back, need * .4)); } }

// ---------- after every raid ----------
export function restock(P) {
  P.shop = {}; P.swap = {}; P.sold = {}; for (const t of TK) { P.shop[t] = STOCK[t].filter(q => Math.random() < q[4]).map(([id, a, b, l]) => ({id, n: roll(a, b), l})).sort((a, b) => a.l - b.l); P.swap[t] = some(SWAP[t].map((_, i) => i), 3).sort((a, b) => SWAP[t][a][3] - SWAP[t][b][3]); const J = P.jobs[t] = P.jobs[t] || {d: [], p: 0, l: []}; J.l = J.l.filter(q => !q.done); while (J.l.length < 2) { const free = POOL[t].map((_, i) => i).filter(i => !J.l.some(q => q.i === i)); J.l.push({i: pick(free), p: 0}); } }
  const want = Object.entries(STATION).flatMap(([s, S]) => { const l = P.up.st[s] || 0, id = S.part[l]; return id && l && !count(stores(P), id) ? [id] : []; }); P.rum = []; if (want.length) P.rum.push({k: 'part', id: pick(want)}); P.rum.push(...some(['safe', 'guns', 'heavy', 'crews'], 3 - P.rum.length).map(k => ({k})));
  P.back = (P.back || []).filter(b => --b.left > 0);
  for (const g of [...stores(P), P.person.pock, ...Object.values(P.person.slots).filter(i => i && i.g).map(i => i.g)]) for (const i of g.items) if (ITEMS[i.id].gas) delete i.left; // bottles are filled at home
}
// what you died with sometimes turns up at Pell's
export function salvageLost(P, items) { for (const it of some(items.filter(i => ITEMS[i.id].v0 >= 180 && ['weapon', 'armor', 'pack', 'mod', 'cloth'].includes(ITEMS[i.id].c)), 4)) if (Math.random() < .5) { const c = JSON.parse(JSON.stringify(it)); if (c.g) c.g.items = []; P.back.push({it: c, v: Math.round(ITEMS[it.id].v * .6), left: 3}); } P.back = [...P.back.filter(o => !o.v), ...P.back.filter(o => o.v).slice(-6)]; }

// ---------- jobs ----------
// every job on offer: {t: trader, j: the job, s: its place in the save, chain}
export function open(P, t) { const J = P.jobs[t]; if (!J) return []; const o = [], j = CHAIN[t].find(j => !(J.d || []).includes(j.n)); if (j) o.push({t, j, s: J, chain: 1}); for (const q of J.l) if (!q.done) o.push({t, j: POOL[t][q.i], s: q}); return o; }
export const goal = j => j.visits || j.siren || j.kill || j.open || j.out || j.ram || j.hold || j.crack || j.drive || (j.visit ? j.visit.length : 0) || 0;
export const have = (P, j) => Math.min(...Object.entries(j.give).map(([k, n]) => count([...stores(P)], k) / n));
export const ready = (P, o) => o.j.give ? have(P, o.j) >= 1 : (o.s.p || 0) >= goal(o.j);
// something happened out there. Calls tell(o, before, after) for every job it moves
export function track(P, what, e, tell) {
  if (!P.jobs) return; for (const t of TK) for (const o of open(P, t)) {
    const j = o.j, G = goal(j), a = o.s.p || 0; if (j.give || a >= G) continue; let n = 0;
    if (what === 'kill' && j.kill) n = (!j.head || e.head) && (!j.at || e.at === j.at) && (!j.far || e.far >= j.far) && (!j.role || e.role === j.role) && (!j.gun || e.gun === j.gun || j.gun === 'shotgun' && GUNS[e.gun] && GUNS[e.gun].ammo === 'a12' || j.gun === 'sidearm' && e.side || j.gun === 'melee' && e.melee) && !e.rv ? 1 : 0;
    else if (what === 'kill' && j.ram) n = e.rv ? 1 : 0; else if (what === 'open' && j.open) n = j.kinds.includes(e.kind) && (!j.at || e.at === j.at) ? 1 : 0; else if (what === 'crack' && j.crack) n = 1; else if (what === 'drive' && j.drive) n = e.m; else if (what === 'siren' && j.siren) n = 1;
    else if (what === 'hold' && j.hold && e.at === j.at) n = e.s; else if (what === 'visit' && (j.visit || j.visits)) { const L = o.s.v = o.s.v || []; if ((!j.visit || j.visit.includes(e.at)) && !L.includes(e.at)) { L.push(e.at); n = 1; } }
    else if (what === 'out' && j.out) n = (!j.quiet || !e.shots) && (!j.mins || e.time >= j.mins * 60) && (!j.night || e.night) && (!j.hull || e.hull >= j.hull) ? 1 : 0;
    if (n) { o.s.p = Math.min(G, a + n); tell && tell(o, a, o.s.p); }
  }
}
// hand over the goods and take the pay. Returns what came of it, or null if there is no room
export function settle(P, o) {
  const j = o.j; if (!ready(P, o)) return null; const it = j.it && make(...j.it); if (it && ITEMS[it.id].gun) it.mag = 0; if (it && !addAny(stores(P), it)) return null; if (j.give) for (const k in j.give) take(stores(P), k, j.give[k]); P.cash += j.cash || 0; const up = gain(P, o.t, j.tr); if (o.chain) { o.s.d = [...(o.s.d || []), j.n]; o.s.p = 0; delete o.s.v; } else o.s.done = 1; return {up, j};
}

// ---------- saves ----------
export function upgrade(P) {
  for (const t of TK) { const J = (P.jobs || {})[t]; if (J && !J.d) J.d = BEFORE[t].slice(0, J.c || 0); }
  P.up = P.up || {stash: 1, st: {bench: 1}}; P.hold = P.hold || {}; P.tr = P.tr || {}; P.jobs = P.jobs || {}; P.back = P.back || []; P.sold = P.sold || {}; P.rumor = P.rumor || []; delete P.fits; P.put = P.put || {}; P.stash.h = Math.max(P.stash.h, STASH[P.up.stash - 1].rows); P.track = P.track || {j: [], u: null}; P.luck = P.luck || {}; P.safe = P.safe || 1; P.person.safe = safeOf(P.person, SAFE[P.safe].g); for (const k in FIT) if (P.up[k] === true) P.up[k] = 1; for (const k in FIT) { const f = fitLvl(P, k) && fitAt(k, fitLvl(P, k)); if (f && f.g && !P.hold[k]) P.hold[k] = {...grid(...f.g), only: f.only, ...(f.k ? {k: f.k} : {})}; } /* stands became a wardrobe */ P.lent = P.lent || grid(8, 8); for (const i of P.lent.items.splice(0)) keep(P, i); if (!P.shop) restock(P); delete P.stock; if (!P.ec9) { P.ec9 = 1; P.cash = Math.round(P.cash * CASH); for (const o of P.back || []) if (o.v) o.v = Math.round(ITEMS[o.it.id].v * .6); } /* accounts from before the prices went up */ if (!P.v || P.v < 3) { P.v = 3; const W = Object.values(P.person.slots); remake([P.stash, ...Object.values(P.hold), P.rv.store, P.person.pock, P.person.safe, ...W.filter(i => i && i.g).map(i => i.g)], W, i => keep(P, i)); } return P;
}
// put away at home. What finds no room waits in the lost and found, for nothing
export function keep(P, i) { delete i.by; if (addAny([...holds(P), P.stash], i)) return true; P.back.push({it: i, v: 0, left: 6}); return false; }
export function build(P, k) { const l = fitLvl(P, k) + 1, f = fitAt(k, l); if (!f) return; P.up[k] = l; if (f.g) { const g = P.hold[k] = P.hold[k] || {...grid(...f.g), only: f.only}; [g.w, g.h] = f.g; if (f.k) g.k = f.k; for (const i of [...P.stash.items]) if (lets(g, i) && !(i.g && i.g.items.length)) { remove(P.stash, i); if (!add(g, i)) add(P.stash, i); } } }
