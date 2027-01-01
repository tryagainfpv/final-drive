// The garage economy: storage, workshop levels, traders, trust, jobs. Plain data and rules, no drawing. Runs in Node
import {ITEMS, RECIPES, MARKUP, GUNS} from './data.js';
import {grid, make, add, addAny, count, take, remove, lets, remake} from './inv.js';
const pick = l => l[Math.floor(Math.random() * l.length)], roll = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), some = (l, n) => { const q = [...l], o = []; while (q.length && o.length < n) o.push(q.splice(Math.floor(Math.random() * q.length), 1)[0]); return o; };

// ---------- storage ----------
export const STASH = [
  {n: 'Floor and shelves', rows: 18, d: 'What you start with.'},
  {n: 'Pallet racking', rows: 26, cash: 2500, need: {scrap: 20, bolts: 24, pipe: 4}, d: 'Three tall shelves along the back wall.'},
  {n: 'Storage cage', rows: 36, cash: 8000, need: {pipe: 10, bolts: 40, plate: 4}, d: 'Fenced off, with a padlock.'},
  {n: 'Shipping container', rows: 48, cash: 20000, need: {plate: 10, engpart: 2, motor: 1}, d: 'Dragged in beside the garage.'},
  {n: 'Walk-in vault', rows: 62, cash: 45000, need: {plate: 16, circuit: 8, goldbar: 1}, d: 'From a bank that no longer needs it.'}
];
// g: size of its own space, k: how much higher things stack in it, only: what goes in
export const FIT = {
  guns: {n: 'Gun wall', i: 'rifle', cash: 1500, need: {pipe: 6, bolts: 12}, g: [8, 9], only: ['gun'], d: 'Guns hang on the wall where you can see them, out of the stash.', s: '8 x 9, guns'},
  bins: {n: 'Parts bins', i: 'bolts', cash: 1200, need: {scrap: 12, bolts: 16}, g: [8, 6], k: 10, only: ['mat'], d: 'Every material in its own drawer, stacked ten times higher. The stations take straight from here.', s: '8 x 6, materials'},
  ammo: {n: 'Ammo locker', i: 'a556', cash: 1100, need: {plate: 2, bolts: 8}, g: [6, 4], k: 5, only: ['ammo', 'thrown'], d: 'Rounds and bombs stack five times higher in here.', s: '6 x 4, ammo'},
  fridge: {n: 'Fridge', i: 'water', cash: 900, need: {motor: 1, hose: 2}, g: [6, 5], k: 2, only: ['food', 'med'], d: 'Food, water and medicine. You also start every raid fed and watered.', s: '6 x 5, food and meds'},
  safe: {n: 'Safe', i: 'goldbar', cash: 1400, need: {plate: 4, circuit: 1}, g: [5, 4], k: 2, only: ['val', 'sch'], d: 'Valuables only. Pell pays 10% more for what comes out of it.', s: '5 x 4, valuables'},
  wear: {n: 'Outfit stands', i: 'plates', cash: 1800, need: {pipe: 3, cloth: 20}, d: 'Save three full outfits with guns, ammo and meds. Put one on with a single click.', s: '3 outfits'}
};
export const holds = P => Object.values(P.hold || {});
// everything at home, in the order things are put away: the right fitting first, then the stash, then the RV
export const stores = P => [...holds(P), P.stash, P.rv.store];

// ---------- workshop ----------
// g: the machine part each level takes, w: where to look for it, box: the kinds of container it can sit in
export const STATION = {
  bench: {n: 'Workbench', d: 'Tools, repairs and the basics', part: [null, 'p_drill', 'p_lathe']},
  gun: {n: 'Gun bench', d: 'Guns and attachments', part: [null, 'p_vise', 'p_mill']},
  press: {n: 'Reloading press', d: 'Every kind of round', part: [null, 'p_dies', 'p_feed'], note: {3: 'Every batch of ammo gives half again as much'}},
  med: {n: 'Med station', d: 'Healing and clean water', part: [null, 'p_ster', 'p_mon']},
  sew: {n: 'Sewing and armor', d: 'Packs and body armor', part: [null, 'p_roll', 'p_jack']},
  elec: {n: 'Electronics', d: 'Gadgets, schematics and night vision', part: [null, 'p_scope', 'p_arm']}
};
export const COST = [{cash: 700, need: {scrap: 8, bolts: 10}}, {cash: 3000, need: {scrap: 14, bolts: 20, plate: 2}}, {cash: 10000, need: {plate: 6, engpart: 1, circuit: 4}}];
export const PARTS = {
  p_drill: ['depot', ['rackload', 'freight', 'toolbox'], 'Freight depot, on the racks and in the containers'], p_lathe: ['base', ['partshelf', 'bulkrack', 'toolbox', 'milcrate'], 'Army base, motor pool and crates'],
  p_vise: ['town', ['gunshelf', 'guncase', 'ammobox'], 'Town, gun shop'], p_mill: ['base', ['armory', 'kitrack', 'gunshelf'], 'Army base, armory'],
  p_dies: ['town', ['gunshelf', 'ammobox', 'toolbox'], 'Town, gun shop and garage'], p_feed: ['base', ['armory', 'milcrate'], 'Army base, armory and crates'],
  p_ster: ['resort', ['bath', 'frontdesk', 'packshelf'], 'Resort, bathrooms and the spa'], p_mon: ['flats', ['medshelf', 'safe', 'wardrobe'], 'Apartments, pharmacy, safes and wardrobes'],
  p_roll: ['flats', ['wardrobe', 'dresser', 'toolbox'], 'Apartments, wardrobes and dressers'], p_jack: ['depot', ['rackload', 'freight', 'stockbox'], 'Freight depot, racks and stock boxes'],
  p_scope: ['base', ['desk', 'files', 'locker'], 'Army base, offices'], p_arm: ['depot', ['safe', 'desk', 'files', 'freight'], 'Freight depot, offices and containers']
};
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
export function gain(P, t, n) { const a = trust(P, t).l; P.tr[t] = (P.tr[t] || 0) + n; const b = trust(P, t).l; return b > a ? b : 0; }
// the more of one thing they have had since your last raid, the less they want another
export const glut = (P, id) => { const d = ITEMS[id], u = (P.sold[id] || 0) / d.st; return Math.max(.4, 1 - .1 * Math.max(0, Math.ceil(u - 2))); };
export function offer(P, t, it, g) { const d = ITEMS[it.id], s = TRADERS[t].pay(d, it.id) || 0; let v = s ? d.v * s * it.n * (d.c === 'cash' ? 1 : glut(P, it.id)) * (t === 't_pell' && g && P.hold && g === P.hold.safe ? 1.1 : 1) : 0; if (it.att) for (const k in it.att) v += ITEMS[k].v * (t === 't_boone' ? .5 : .35); if (it.g) for (const o of it.g.items) v += best(P, o).v; return s ? v : 0; }
export function best(P, it, g) { let b = {t: 't_pell', v: 0}; for (const t of TK) { const v = offer(P, t, it, g); if (v > b.v) b = {t, v}; } return b; }
export const cost = (P, t, id, n = 1) => Math.ceil(ITEMS[id].v * MARKUP * (1 - (trust(P, t).l - 1) * .04) * n);
export const lot = id => ITEMS[id].c === 'ammo' ? ITEMS[id].st >= 60 ? 30 : 12 : ITEMS[id].st >= 10 ? 5 : 1;
// [item, least, most, trust level, chance]
const STOCK = {
  t_dot: [['scrap', 20, 40, 1, 1], ['bolts', 30, 60, 1, 1], ['tape', 6, 12, 1, 1], ['jerry', 2, 4, 1, 1], ['hose', 3, 6, 1, .8], ['wire', 10, 20, 1, .8], ['pipe', 2, 6, 1, .8], ['spring', 2, 5, 1, .7], ['oil', 1, 3, 1, .6], ['crowbar', 1, 1, 1, .7], ['welder', 1, 1, 1, .9], ['repair', 1, 2, 2, 1], ['battery', 1, 2, 2, .8], ['plate', 2, 5, 2, .9], ['lockpick', 2, 5, 2, .7], ['motor', 1, 2, 3, .8], ['engpart', 1, 2, 3, .8], ['propane', 1, 2, 3, .6], ['prybar', 1, 1, 4, .6], ['p_drill', 1, 1, 4, .25], ['p_jack', 1, 1, 4, .15]],
  t_boone: [['a9', 90, 180, 1, 1], ['a12', 24, 48, 1, 1], ['a45', 60, 120, 1, 1], ['pistol', 1, 2, 1, 1], ['p45', 1, 1, 1, .6], ['sawn', 1, 1, 1, .7], ['lever', 1, 1, 1, .6], ['shotgun', 1, 1, 1, .6], ['gripkit', 1, 1, 1, .7], ['light', 1, 1, 1, .6], ['choke', 1, 1, 1, .5], ['padvest', 1, 1, 1, .7], ['hardhat', 1, 1, 1, .5], ['machete', 1, 1, 1, .5], ['a556', 60, 120, 2, 1], ['rifle', 1, 1, 2, .7], ['mac', 1, 1, 2, .7], ['trench', 1, 1, 2, .5], ['revolver', 1, 1, 2, .5], ['saddle', 1, 1, 2, .5], ['swire', 1, 1, 2, .5], ['dot', 1, 1, 2, .6], ['xmag', 1, 1, 2, .6], ['police', 1, 1, 2, .6], ['chestrig', 1, 1, 2, .6], ['grip', 1, 1, 2, .6], ['pipebomb', 1, 3, 2, .6], ['hp9', 30, 60, 2, .6], ['combathelm', 1, 1, 3, .7], ['ak', 1, 1, 3, .6], ['carbine', 1, 1, 3, .5], ['smg', 1, 1, 3, .6], ['tommy', 1, 1, 3, .35], ['dmr', 1, 1, 3, .4], ['ptac', 1, 1, 3, .4], ['plates', 1, 1, 3, .5], ['holo', 1, 1, 3, .6], ['comp', 1, 1, 3, .5], ['magar', 1, 1, 3, .6], ['agrip', 1, 1, 3, .4], ['stac', 1, 1, 3, .5], ['slug12', 12, 24, 3, .6], ['ap556', 20, 60, 4, .8], ['cqb', 1, 1, 4, .45], ['arc', 1, 1, 4, .35], ['bull', 1, 1, 4, .3], ['arctic', 1, 1, 4, .3], ['combat', 1, 1, 4, .3], ['prism', 1, 1, 4, .5], ['scope8', 1, 1, 4, .35], ['bipod', 1, 1, 4, .4], ['supr', 1, 1, 4, .35], ['brace', 1, 1, 4, .35], ['a50', 5, 10, 4, .3], ['assault', 1, 1, 4, .4], ['nvg', 1, 1, 4, .25]],
  t_winnie: [['bandage', 5, 12, 1, 1], ['water', 6, 12, 1, 1], ['beans', 4, 10, 1, 1], ['chips', 2, 5, 1, .7], ['pills', 1, 3, 1, .8], ['chem', 3, 6, 1, .7], ['medkit', 1, 3, 2, 1], ['energy', 2, 5, 2, .8], ['cloth', 6, 15, 2, .7], ['medic', 1, 1, 2, .3], ['stim', 1, 2, 3, .8], ['coffee', 1, 2, 3, .5], ['surgery', 1, 1, 4, .7], ['p_mon', 1, 1, 4, .2]],
  t_pell: [['bandana2', 1, 1, 1, .4], ['balaclava', 1, 1, 1, .5], ['cap', 1, 1, 1, .4], ['hoodie2', 1, 1, 1, .4], ['bag1', 1, 1, 1, .6], ['duffel', 1, 1, 1, .5], ['shades', 1, 1, 1, .4], ['molotov', 1, 2, 1, .5], ['whiskey', 1, 2, 1, .5], ['sawn', 1, 1, 1, .4], ['sup', 1, 1, 3, .5], ['pauto', 1, 1, 3, .3], ['drum', 1, 1, 4, .3], ['pdw', 1, 1, 4, .15], ['vector', 1, 1, 4, .08], ['roll', 1, 1, 2, .5], ['bag2', 1, 1, 2, .5], ['tacpants', 1, 1, 2, .4], ['skull', 1, 1, 2, .3], ['hockey', 1, 1, 2, .3], ['lockpick', 1, 4, 2, .7], ['revolver', 1, 1, 2, .3], ['alice', 1, 1, 3, .5], ['s_saw', 1, 1, 3, .3], ['bag3', 1, 1, 4, .4], ['nomad', 1, 1, 4, .2], ['p_lathe', 1, 1, 4, .12]],
  t_static: [['wire', 8, 20, 1, 1], ['circuit', 1, 3, 1, 1], ['battery', 1, 2, 1, .8], ['racket', 1, 3, 1, .8], ['optic', 1, 2, 2, .8], ['motor', 1, 1, 2, .6], ['scanner', 1, 1, 2, .6], ['light', 1, 1, 1, .6], ['laser', 1, 1, 2, .5], ['holo', 1, 1, 3, .5], ['thermal', 1, 1, 4, .25], ['s_sentry', 1, 1, 3, .5], ['s_comp', 1, 1, 3, .4], ['s_arc', 1, 1, 4, .5], ['nvg', 1, 1, 4, .4], ['p_scope', 1, 1, 4, .2]]
};
// what goes in, what comes out, how many, trust level, a word about it
export const SWAP = {
  t_dot: [[{gpu: 1}, 'engpart', 5, 1, 'She wants to play a game'], [{whiskey: 1, coffee: 1}, 'repair', 2, 1, 'A long night ahead'], [{laptop: 1}, 'plate', 6, 2, 'For the invoices'], [{jewel: 2}, 'motor', 5, 2, 'A birthday present'], [{watch: 1, oil: 2}, 'battery', 6, 1, 'Hers stopped']],
  t_boone: [[{coffee: 2, whiskey: 1}, 'smg', 1, 1, 'He misses real coffee'], [{gpu: 1, optic: 1}, 'carbine', 1, 2, 'His nephew asked for it'], [{plate: 3, police: 1}, 'plates', 1, 2, 'Bring your own steel'], [{pipebomb: 3}, 'a556', 60, 1, 'He wants the bombs gone'], [{watch: 2, circuit: 2}, 'nvg', 1, 3, 'One in stock'], [{silver: 2}, 'shotgun', 1, 1, 'For the officers\' table'], [{watch: 1, silver: 1}, 'sup', 1, 3, 'You never saw it here'], [{goldbar: 1, optic: 2}, 'arctic', 1, 4, 'From the mountain division']],
  t_winnie: [[{coffee: 1}, 'medkit', 1, 1, 'Thirty hours awake'], [{chem: 6}, 'stim', 1, 2, 'She makes them herself'], [{camera: 1}, 'pills', 6, 1, 'For the records'], [{laptop: 1, chem: 2}, 'surgery', 1, 3, 'Patient files'], [{chips: 4}, 'bandage', 8, 1, 'Dinner']],
  t_pell: [[{hockey: 1, skull: 1}, 'watch', 1, 1, 'A collector pays well'], [{goldbar: 1}, 'nomad', 1, 3, 'A whole life on two straps'], [{campshirt: 1, shades: 1}, 'whiskey', 2, 1, 'He knows style'], [{jewel: 2}, 'alice', 1, 2, 'Fell off a truck'], [{cowboy: 1}, 'revolver', 1, 1, 'It completes the look']],
  t_static: [[{phone: 2}, 'scanner', 1, 1, 'He listens to other people\'s calls'], [{console: 1}, 'circuit', 5, 1, 'One was missing'], [{energy: 4}, 'racket', 3, 1, 'Fuel'], [{gpu: 1}, 's_sentry', 1, 2, 'Fair trade'], [{laptop: 2, battery: 1}, 'nvg', 1, 3, 'Slightly used']]
};
// jobs in a row, one after the other: give {item: n}, kill, open, out (get out alive), drive, ram, hold (stay by the mast), visit, crack (another crew's RV)
export const CHAIN = {
  t_dot: [
    {n: 'Shakedown run', d: 'Put 3 kilometers on the RV out there. Listen for rattles.', drive: 3000, w: 'Any raid', cash: 300, tr: 150, it: ['repair', 1]},
    {n: 'Spare parts', d: 'Bring me 3 sets of engine parts. The depot has shelves full.', give: {engpart: 3}, w: 'Freight depot', cash: 700, tr: 250},
    {n: 'Not a scratch', d: 'Get out with the hull above 80%. Prove you can drive.', out: 1, hull: .8, w: 'Any raid', cash: 600, tr: 300, it: ['motor', 2]},
    {n: 'Bumper stickers', d: 'Run down 6 scavs with the RV. I built it for this.', ram: 6, w: 'Any raid', cash: 900, tr: 400, it: ['plate', 4]},
    {n: 'The good chuck', d: 'There is a lathe chuck in the army motor pool. Bring it to me, or keep it for your own bench.', give: {p_lathe: 1}, w: 'Army base', cash: 3500, tr: 900}],
  t_boone: [
    {n: 'Show me', d: 'Drop 5 scavs. I need to know who I am selling to.', kill: 5, w: 'Any raid', cash: 250, tr: 150, it: ['a9', 60]},
    {n: 'Eyes up', d: 'Three head shots. Ammo is not free.', kill: 3, head: 1, w: 'Any raid', cash: 400, tr: 250, it: ['dot', 1]},
    {n: 'My old unit', d: 'Clear 6 scavs out of the army base. That was my office.', kill: 6, at: 'base', w: 'Army base', cash: 900, tr: 350, it: ['a556', 60]},
    {n: 'Long shot', d: 'Drop one scav from more than 100 meters away.', kill: 1, far: 100, w: 'Any raid', cash: 900, tr: 350, it: ['optic', 1]},
    {n: 'The big man', d: 'Every place has one heavy in charge. Take one down.', kill: 1, role: 'heavy', w: 'Any walled place', cash: 1800, tr: 800, it: ['plates', 1]}],
  t_winnie: [
    {n: 'Clean hands', d: 'I am out of bandages. Six will get me through the week.', give: {bandage: 6}, w: 'Anywhere', cash: 200, tr: 150, it: ['medkit', 1]},
    {n: 'Do no harm', d: 'Get out of a raid without firing a shot. At least 5 minutes, no cheating.', out: 1, quiet: 1, mins: 5, w: 'Any raid', cash: 500, tr: 350, it: ['medic', 1]},
    {n: 'House call', d: 'Bring me 3 first aid kits. The town pharmacy and the base both keep some.', give: {medkit: 3}, w: 'Town or army base', cash: 900, tr: 300, it: ['stim', 2]},
    {n: 'The good sterilizer', d: 'The resort spa had a proper sterilizer. Bring it to me, or keep it for your own med station.', give: {p_ster: 1}, w: 'Resort', cash: 2200, tr: 600},
    {n: 'Long shift', d: 'Stay out for 15 minutes and come home alive.', out: 1, mins: 15, w: 'Any raid', cash: 1500, tr: 800, it: ['surgery', 1]}],
  t_pell: [
    {n: 'First impressions', d: 'Bring me a gold watch. Nobody trusts a man without one.', give: {watch: 1}, w: 'Apartments, safes', cash: 450, tr: 150},
    {n: 'Locked up', d: 'Open 2 safes. What is inside is yours. I only like the sound.', open: 2, kinds: ['safe'], w: 'Anywhere', cash: 500, tr: 250, it: ['lockpick', 4]},
    {n: 'Room service', d: 'Go through 5 suitcases or minibars at the resort.', open: 5, kinds: ['luggage', 'minibar'], at: 'resort', w: 'Resort', cash: 700, tr: 300, it: ['whiskey', 2]},
    {n: 'Somebody else\'s RV', d: 'Break into another crew\'s RV. You need a raid with other crews in it.', crack: 1, w: 'Play together', cash: 2000, tr: 600, it: ['prybar', 1]},
    {n: 'Gold fever', d: 'One gold bar. I will know if it is fake.', give: {goldbar: 1}, w: 'Safes', cash: 2600, tr: 900, it: ['bag3', 1]}],
  t_static: [
    {n: 'Testing, testing', d: 'I need 3 circuit boards. Offices, tech shops, old laptops.', give: {circuit: 3}, w: 'Anywhere', cash: 350, tr: 150, it: ['racket', 2]},
    {n: 'Dead air', d: 'Stand by the radio mast at the army base for 60 seconds while I log in. It makes noise. They will come.', hold: 60, at: 'base', w: 'Army base, radio mast', cash: 800, tr: 450, it: ['scanner', 1]},
    {n: 'Night owl', d: 'Get out after dark. Signals carry better at night.', out: 1, night: 1, w: 'Any raid', cash: 800, tr: 350, it: ['optic', 2]},
    {n: 'Strip and ship', d: 'Two laptops. I don\'t care what is on them. That is a lie.', give: {laptop: 2}, w: 'Offices, town', cash: 1000, tr: 350, it: ['s_sentry', 1]},
    {n: 'Full spectrum', d: 'Set foot in all five walled places. As many raids as it takes. I need readings.', visit: ['town', 'base', 'flats', 'resort', 'depot'], w: 'Everywhere', cash: 2000, tr: 900, it: ['nvg', 1]}]
};
// jobs that keep coming
export const POOL = {
  t_dot: [{n: 'Dead batteries', d: 'Two car batteries, any condition.', give: {battery: 2}, cash: 260, tr: 90}, {n: 'Scrap run', d: '30 pieces of scrap metal.', give: {scrap: 30}, cash: 330, tr: 90}, {n: 'Loose screws', d: '40 nuts and bolts.', give: {bolts: 40}, cash: 390, tr: 90}, {n: 'Sticky situation', d: '6 rolls of duct tape.', give: {tape: 6}, cash: 160, tr: 80}, {n: 'Inventory check', d: 'Look through 5 toolboxes, parts shelves or freight racks.', open: 5, kinds: ['toolbox', 'partshelf', 'bulkrack', 'rackload'], cash: 280, tr: 110}, {n: 'Sunday drive', d: 'Drive 4 kilometers in raids.', drive: 4000, cash: 260, tr: 110}],
  t_boone: [{n: 'Pest control', d: 'Drop 8 scavs.', kill: 8, cash: 380, tr: 120}, {n: 'Buckshot', d: 'Drop 4 scavs with any shotgun.', kill: 4, gun: 'shotgun', cash: 320, tr: 120}, {n: 'Sidearm drill', d: 'Drop 4 scavs with any sidearm.', kill: 4, gun: 'sidearm', cash: 320, tr: 120}, {n: 'Up close', d: 'Drop 2 scavs with something heavy or sharp.', kill: 2, gun: 'melee', cash: 340, tr: 130}, {n: 'Dry powder', d: '8 cans of gunpowder.', give: {powder: 8}, cash: 260, tr: 90}, {n: 'Precision', d: '2 head shots.', kill: 2, head: 1, cash: 260, tr: 100}],
  t_winnie: [{n: 'Clean water', d: 'Eight bottles of water.', give: {water: 8}, cash: 190, tr: 90}, {n: 'Soup kitchen', d: 'Six cans of beans.', give: {beans: 6}, cash: 170, tr: 90}, {n: 'Night ward', d: 'Three boxes of painkillers.', give: {pills: 3}, cash: 270, tr: 100}, {n: 'Medicine run', d: 'Look through 4 medicine cabinets or pharmacy shelves.', open: 4, kinds: ['medcase', 'medshelf', 'bath'], cash: 280, tr: 110}, {n: 'Cleaning day', d: 'Six bottles of chemicals.', give: {chem: 6}, cash: 220, tr: 90}, {n: 'Come home', d: 'Get out of a raid alive after at least 8 minutes.', out: 1, mins: 8, cash: 320, tr: 120}],
  t_pell: [{n: 'Shiny things', d: 'Three pieces of jewelry.', give: {jewel: 3}, cash: 900, tr: 110}, {n: 'The good set', d: 'Two sets of silverware.', give: {silver: 2}, cash: 280, tr: 90}, {n: 'A quiet drink', d: 'Two bottles of old whiskey.', give: {whiskey: 2}, cash: 420, tr: 100}, {n: 'Petty cash', d: 'Open 3 cash registers.', open: 3, kinds: ['register'], cash: 300, tr: 110}, {n: 'Say cheese', d: 'Two cameras.', give: {camera: 2}, cash: 540, tr: 100}, {n: 'Combination', d: 'Open a safe.', open: 1, kinds: ['safe'], cash: 320, tr: 120}],
  t_static: [{n: 'Copper', d: '12 lengths of wiring.', give: {wire: 12}, cash: 240, tr: 90}, {n: 'Wrong number', d: 'Two smartphones.', give: {phone: 2}, cash: 310, tr: 100}, {n: 'Paper trail', d: 'Go through 5 desks or file cabinets.', open: 5, kinds: ['desk', 'files'], cash: 300, tr: 110}, {n: 'Field readings', d: 'Set foot in two different walled places.', visits: 2, cash: 340, tr: 120}, {n: 'Glass', d: 'Two sets of optics.', give: {optic: 2}, cash: 260, tr: 100}, {n: 'Power bank', d: 'Two car batteries.', give: {battery: 2}, cash: 240, tr: 90}]
};
const RUM = {
  part: {v: 600, t: o => `I know where the ${ITEMS[o.id].n.toLowerCase()} is.`, d: 'Marks the exact container on your next map'},
  safe: {v: 350, t: () => 'Somebody filled a safe and never came back.', d: 'Marks it on your next map'},
  guns: {v: 450, t: () => 'There is a gun case nobody has opened.', d: 'Marks it on your next map'},
  heavy: {v: 250, t: () => 'I can hear which heavies are awake.', d: 'Marks the heavy in every walled place'},
  crews: {v: 300, t: () => 'The other crews are on the radio.', d: 'Shows where they start and where they leave'}
};
export const rumor = o => ({v: RUM[o.k].v, t: RUM[o.k].t(o), d: RUM[o.k].d});

// ---------- after every raid ----------
export function restock(P) {
  P.shop = {}; P.swap = {}; P.sold = {}; for (const t of TK) { P.shop[t] = STOCK[t].filter(q => Math.random() < q[4]).map(([id, a, b, l]) => ({id, n: roll(a, b), l})).sort((a, b) => a.l - b.l); P.swap[t] = some(SWAP[t].map((_, i) => i), 3).sort((a, b) => SWAP[t][a][3] - SWAP[t][b][3]); const J = P.jobs[t] = P.jobs[t] || {c: 0, p: 0, l: []}; J.l = J.l.filter(q => !q.done); while (J.l.length < 2) { const free = POOL[t].map((_, i) => i).filter(i => !J.l.some(q => q.i === i)); J.l.push({i: pick(free), p: 0}); } }
  const want = Object.entries(STATION).flatMap(([s, S]) => { const l = P.up.st[s] || 0, id = S.part[l]; return id && l && !count(stores(P), id) ? [id] : []; }); P.rum = []; if (want.length) P.rum.push({k: 'part', id: pick(want)}); P.rum.push(...some(['safe', 'guns', 'heavy', 'crews'], 3 - P.rum.length).map(k => ({k})));
  P.back = (P.back || []).filter(b => --b.left > 0);
  for (const g of [...stores(P), P.person.pock, ...Object.values(P.person.slots).filter(i => i && i.g).map(i => i.g)]) for (const i of g.items) if (ITEMS[i.id].gas) delete i.left; // bottles are filled at home
}
// what you died with sometimes turns up at Pell's
export function salvageLost(P, items) { for (const it of some(items.filter(i => ITEMS[i.id].v >= 180 && ['weapon', 'armor', 'pack', 'mod', 'cloth'].includes(ITEMS[i.id].c)), 4)) if (Math.random() < .5) { const c = JSON.parse(JSON.stringify(it)); if (c.g) c.g.items = []; P.back.push({it: c, v: Math.round(ITEMS[it.id].v * .6), left: 3}); } P.back = [...P.back.filter(o => !o.v), ...P.back.filter(o => o.v).slice(-6)]; }

// ---------- jobs ----------
// every job on offer: {t: trader, j: the job, s: its place in the save, chain}
export function open(P, t) { const J = P.jobs[t]; if (!J) return []; const o = []; if (CHAIN[t][J.c]) o.push({t, j: CHAIN[t][J.c], s: J, chain: 1}); for (const q of J.l) if (!q.done) o.push({t, j: POOL[t][q.i], s: q}); return o; }
export const goal = j => j.kill || j.open || j.out || j.ram || j.hold || j.crack || j.drive || j.visits || (j.visit ? j.visit.length : 0) || 0;
export const have = (P, j) => Math.min(...Object.entries(j.give).map(([k, n]) => count([...stores(P)], k) / n));
export const ready = (P, o) => o.j.give ? have(P, o.j) >= 1 : (o.s.p || 0) >= goal(o.j);
// something happened out there. Calls tell(o, before, after) for every job it moves
export function track(P, what, e, tell) {
  if (!P.jobs) return; for (const t of TK) for (const o of open(P, t)) {
    const j = o.j, G = goal(j), a = o.s.p || 0; if (j.give || a >= G) continue; let n = 0;
    if (what === 'kill' && j.kill) n = (!j.head || e.head) && (!j.at || e.at === j.at) && (!j.far || e.far >= j.far) && (!j.role || e.role === j.role) && (!j.gun || e.gun === j.gun || j.gun === 'shotgun' && GUNS[e.gun] && GUNS[e.gun].ammo === 'a12' || j.gun === 'sidearm' && e.side || j.gun === 'melee' && e.melee) && !e.rv ? 1 : 0;
    else if (what === 'kill' && j.ram) n = e.rv ? 1 : 0; else if (what === 'open' && j.open) n = j.kinds.includes(e.kind) && (!j.at || e.at === j.at) ? 1 : 0; else if (what === 'crack' && j.crack) n = 1; else if (what === 'drive' && j.drive) n = e.m;
    else if (what === 'hold' && j.hold && e.at === j.at) n = e.s; else if (what === 'visit' && (j.visit || j.visits)) { const L = o.s.v = o.s.v || []; if ((!j.visit || j.visit.includes(e.at)) && !L.includes(e.at)) { L.push(e.at); n = 1; } }
    else if (what === 'out' && j.out) n = (!j.quiet || !e.shots) && (!j.mins || e.time >= j.mins * 60) && (!j.night || e.night) && (!j.hull || e.hull >= j.hull) ? 1 : 0;
    if (n) { o.s.p = Math.min(G, a + n); tell && tell(o, a, o.s.p); }
  }
}
// hand over the goods and take the pay. Returns what came of it, or null if there is no room
export function settle(P, o) {
  const j = o.j; if (!ready(P, o)) return null; const it = j.it && make(...j.it); if (it && ITEMS[it.id].gun) it.mag = 0; if (it && !addAny(stores(P), it)) return null; if (j.give) for (const k in j.give) take(stores(P), k, j.give[k]); P.cash += j.cash || 0; const up = gain(P, o.t, j.tr); if (o.chain) { o.s.c++; o.s.p = 0; delete o.s.v; } else o.s.done = 1; return {up, j};
}

// ---------- outfits ----------
export function snap(p) { const k = {s: {}, l: []}; for (const s in p.slots) if (p.slots[s]) { const i = p.slots[s]; k.s[s] = i.id; } const c = {}; for (const g of [p.pock, ...['pants', 'top', 'vest', 'bag'].map(s => p.slots[s] && p.slots[s].g)]) if (g) for (const i of g.items) c[i.id] = (c[i.id] || 0) + i.n; k.l = Object.entries(c).filter(([id]) => ['ammo', 'med', 'food', 'thrown', 'tool'].includes(ITEMS[id].c)); return k; }
// put a saved outfit on. All or nothing for what you take off; what is missing for the new one is reported
export function dressUp(P, k) {
  const c = JSON.parse(JSON.stringify({person: P.person, stash: P.stash, hold: P.hold, store: P.rv.store})), q = {hold: c.hold, stash: c.stash, rv: {store: c.store}}, S = stores(q), p = c.person, off = [], miss = []; for (const s in p.slots) { const i = p.slots[s]; if (!i) continue; if (i.g) { off.push(...i.g.items); i.g.items = []; } off.push(i); p.slots[s] = null; } off.push(...p.pock.items); p.pock.items = []; for (const i of off) if (!addAny(S, i)) return {full: 1};
  for (const s in k.s) { let b = null, g = null; for (const h of S) for (const i of h.items) if (i.id === k.s[s] && !(i.g && i.g.items.length)) { const v = Object.keys(i.att || {}).length + (i.mag ? .5 : 0); if (!b || v > b.v) { b = {i, v}; g = h; } } if (!b) { miss.push(k.s[s]); continue; } remove(g, b.i); b.i.x = b.i.y = b.i.r = 0; p.slots[s] = b.i; }
  const B = [p.slots.bag && p.slots.bag.g, p.slots.vest && p.slots.vest.g, p.pock, p.slots.pants && p.slots.pants.g, p.slots.top && p.slots.top.g].filter(Boolean); for (const [id, n] of k.l) { const h = Math.min(n, count(S, id)); if (h < n) miss.push(id); if (h) { const i = make(id, h); take(S, id, h); if (!addAny(B, i)) addAny(S, i); } }
  P.person = p; P.stash = c.stash; P.hold = c.hold; P.rv.store.items = c.store.items; return {miss};
}

// ---------- saves ----------
export function upgrade(P) {
  P.up = P.up || {stash: 1, st: {bench: 1}}; P.hold = P.hold || {}; P.tr = P.tr || {}; P.jobs = P.jobs || {}; P.back = P.back || []; P.sold = P.sold || {}; P.rumor = P.rumor || []; P.fits = P.fits || [null, null, null]; P.stash.h = Math.max(P.stash.h, STASH[P.up.stash - 1].rows); P.track = P.track || {j: [], u: null}; P.lent = P.lent || grid(8, 8); for (const i of P.lent.items.splice(0)) keep(P, i); if (!P.shop) restock(P); delete P.stock; if (!P.v || P.v < 3) { P.v = 3; const W = Object.values(P.person.slots); remake([P.stash, ...Object.values(P.hold), P.rv.store, P.person.pock, ...W.filter(i => i && i.g).map(i => i.g)], W, i => keep(P, i)); } return P;
}
// put away at home. What finds no room waits in the lost and found, for nothing
export function keep(P, i) { delete i.by; if (addAny([...holds(P), P.stash], i)) return true; P.back.push({it: i, v: 0, left: 6}); return false; }
export function build(P, k) { const f = FIT[k]; P.up[k] = 1; if (f.g) { const g = P.hold[k] = {...grid(...f.g), only: f.only}; if (f.k) g.k = f.k; for (const i of [...P.stash.items]) if (lets(g, i) && !(i.g && i.g.items.length)) { remove(P.stash, i); if (!add(g, i)) add(P.stash, i); } } }
