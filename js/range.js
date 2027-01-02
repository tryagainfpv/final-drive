// A grey room with a few targets, to try out what you carry. Only you are in it, nobody else knows, and nothing that happens in here comes out again:
// you have copies of your things. No shot costs a round.
import {THREE, Air, Kit} from './gfx.js';
import {face} from './boards.js';
import {World} from './world.js';
import {Raid} from './raid.js';
import {FX} from './fx.js';
import {Survivor, Actor} from './actors.js';
import {Lasers} from './laser.js';
import {Optic} from './peek.js';
import {ITEMS} from './data.js';
import {gunOf, stat, add, make, count} from './inv.js';
import * as A from './audio.js';
const X0 = 5000, Z0 = 5000, W2 = 11, LEN = 112, TALL = 5.2, AT = [[-3.4, 5], [3.2, 10], [-5.6, 20, 3.4], [1.2, 25], [6.4, 35], [-2.4, 50], [4, 75, 4.5], [-4.6, 75], [0, 100]], cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, nil = () => {}, copy = o => JSON.parse(JSON.stringify(o));
// the room. It answers the same questions as the county does
function room(scene) {
  const W = Object.assign(Object.create(World.prototype), {scene, solids: [], hash: new Map(), dk: new Map(), boxes: [], wrecks: [], breaks: [], floors: [], keep: [], pois: [], spots: [], pumps: [], ladders: [], posts: [], fires: [], exits: [], ponds: [], shops: [], navs: [], rigs: [], pal: {n: 'the firing range'}, mark: 1, h: () => 0, hard: () => true, track: () => false, road: () => 12, lane: () => 12, way2: () => 12, paved: () => true, tide: () => -99, indoor: () => false, room: () => [X0, Z0 + 50, 12, 62, 0, 5, 1, 0, 64, 0, 'hard'], under: () => 'hard', slope: () => 0, wood: () => 0, gold: () => 0});
  Object.defineProperty(W, 'lim', {value: 1e5}); W.normal = (x, z, o) => o.set(0, 1, 0); const k = new Kit(), wall = (x, z, w, d, h, c) => { k.as('plain').box(x, 0, z, w, h, d, c); W.solid(X0 + x - w / 2, 0, Z0 + z - d / 2, X0 + x + w / 2, h, Z0 + z + d / 2); };
  k.as('plain').box(0, -.2, LEN / 2 - 4, W2 * 2 + 1, .2, LEN + 9, '#8b8d8f'); wall(-W2 - .2, LEN / 2 - 4, .4, LEN + 9, TALL, '#a6a8aa'); wall(W2 + .2, LEN / 2 - 4, .4, LEN + 9, TALL, '#a6a8aa'); wall(0, LEN, W2 * 2 + .8, .4, TALL, '#96989a'); wall(0, -8, W2 * 2 + .8, .4, TALL, '#96989a');
  for (let z = 0; z <= 100; z += 5) k.box(0, 0, z, W2 * 2, .006, z ? .05 : .16, z ? '#77797b' : '#c9541f'); for (let z = 4; z < LEN; z += 8) for (const s of [1, -1]) k.box(s * (W2 - .03), 0, z, .1, TALL, .3, '#8b8d8f'); // a low wall to rest a gun on, and something to lean round
  wall(-6.6, .9, 2.6, .3, 1.02, '#7d8082'); wall(7.4, .9, .5, .5, 2.6, '#7d8082');
  const r = new Kit(); r.as('plain').box(0, TALL, LEN / 2 - 4, W2 * 2 + 1, .2, LEN + 9, '#b4b6b8'); for (let z = 0; z < LEN; z += 10) r.as('gloss').box(0, TALL - .06, z, 5, .06, .5, '#ffffff'); { const N = r.n; for (let i = 0; i < N.length; i += 3) { N[i] = .3; N[i + 1] = .6; N[i + 2] = .4; } } /* lit like the floor, not black from below */ W.ms = [k.mesh(), r.mesh()]; W.ms[1].castShadow = false; W.ms[1].receiveShadow = false; for (const m of W.ms) { m.position.set(X0, 0, Z0); scene.add(m); }
  for (const z of [5, 10, 25, 50, 75, 100]) { const q = face('metres', 1.5, .6, {text: `${z} m`, seed: z}); q.position.set(X0 + W2 - .1, 2.2, Z0 + z); q.rotation.y = -Math.PI / 2; scene.add(q); W.ms.push(q); const p = q.clone(); p.position.x = X0 - W2 + .1; p.rotation.y = Math.PI / 2; scene.add(p); W.ms.push(p); }
  return W;
}
let BODY; const body = () => { if (BODY) return BODY; const k = new Kit(), C = '#d5d2c8', O = '#c9541f'; k.as('metal').box(0, 0, 0, .5, .04, .4, '#55585b').rod(0, .38, 0, .03, .74, '#55585b'); k.as('soft').bev(0, 1.05, 0, .46, .66, .2, C, .05).bev(0, .66, 0, .38, .2, .18, C, .05).add('ball', 0, 1.62, 0, .125, .145, .125, C).rod(0, 1.45, 0, .055, .14, C); k.as('plain'); for (const z of [-.106]) k.rod(0, 1.14, z, .13, .012, O, Math.PI / 2).rod(0, 1.14, z - .004, .085, .012, C, Math.PI / 2).rod(0, 1.14, z - .008, .04, .012, O, Math.PI / 2); return BODY = k.geo(); };
class Targets {
  constructor(R) {
    this.R = R; this.chasing = 0; this.brain = {near: nil}; this.l = this.close = AT.map(([x, z, go], i) => { const m = new THREE.Mesh(body(), R.W.ms[0].material), o = {i, dummy: 1, team: 0, x: X0 + x, y: 0, z: Z0 + z, x0: X0 + x, go, far: z, hp: 100, max: 100, sc: 1, st: 'idle', n: 0, fall: 0, m}; m.castShadow = m.receiveShadow = true; m.position.set(o.x, 0, o.z); R.scene.add(m); return o; });
  }
  ray(o, d, max) { const r = []; for (const t of this.l) { if (t.dead) continue; const X = t.x - o.x, Z = t.z - o.z, h2 = d.x * d.x + d.z * d.z, k = (X * d.x + Z * d.z) / (h2 || 1e-6); if (k < 0 || k > max + .3) continue; const l = Math.hypot(o.x + d.x * k - t.x, o.z + d.z * k - t.z), y = o.y + d.y * k; const head = Math.hypot(l, y - 1.62) < .15, hit = head || l < .24 && y > .55 && y < 1.42; if (hit) r.push({o: t, t: Math.max(0, k - .1), head: head ? 1 : 0}); } return r.sort((a, b) => a.t - b.t); }
  hurt(o, n, dx, dz, by, head) { if (o.dead) return; o.hp -= n; o.n++; o.shake = 1; this.R.note(o, n, head, by); if (o.hp <= 0) { o.dead = 1; o.back = 1.7; } }
  step(dt) { const R = this.R; for (const o of this.l) { if (o.go && !o.dead) o.x = o.x0 + Math.sin(R.time * (o.far > 40 ? .55 : .8)) * o.go; o.fall += ((o.dead ? 1 : 0) - o.fall) * Math.min(1, dt * (o.dead ? 11 : 6)); o.shake = Math.max(0, (o.shake || 0) - dt * 5); if (o.burn > 0 && !o.dead) { o.burn -= dt; if ((o.bt = (o.bt || 0) - dt) < 0) { o.bt = .5; this.hurt(o, 9, 0, 0, 'fire', 0); } } if (o.dead && (o.back -= dt) < 0) { o.dead = 0; o.hp = o.max; o.n = 0; o.burn = 0; } o.m.position.set(o.x, .02, o.z); o.m.rotation.x = o.fall * 1.5 + Math.sin(o.shake * 14) * .05 * o.shake; } }
  spook() {} noise() {} alert() {}
}
export class Range extends Raid {
  static make(gfx, P, ui) {
    const R = Object.create(Range.prototype), s = R.scene = new THREE.Scene(), W = R.W = room(s), me = copy(P.person), rv = {out: true, x: X0, y: 1e4, z: Z0, yaw: 0, f: 0, st: {}, rpm: 700, thr: 0, v: {turrets: [], rear: -3.5, front: 3, fit: {}}, parts: {}, fit: {}, hull: 1, fuel: 1, gap: () => 1e3, outs: []};
    R.range = 1; R.gfx = gfx; R.ui = ui; R.solo = 1; R.team = 1; R.P = Object.create(P, {person: {value: me, writable: true}, stash: {value: copy(P.stash), writable: true}, hold: {value: copy(P.hold || {}), writable: true}}); R.air = new Air(s); R.air.az = .6; R.air.want = 34; R.fx = new FX(s, W); Actor.W = W;
    Object.assign(R, {rv, rvs: [], outs: [], marks: [], drops: [], thrown: [], lying: [], tombs: [], T: {me: 1, team: 1, x: X0, y: 0, z: Z0}, man: new Survivor(s), weather: {step: nil, free: nil}, flares: {step: nil, free: nil}, snip: {step: nil, free: nil}, mech: {l: [], block: nil, ray: () => null, melee: () => null, blast: nil, hurt: nil, hint: nil, bounces: () => false, live: () => false}, sneak: {word: '', was: 0}, pins: {l: [], ping: nil, draw: nil, clear: nil}, barks: {shout: nil, say: nil}, yaw: 0, pit: 0, t: .1, clock: 200, day: {left: 0, dark: 0, name: ''}, sky: {k: 'clear', n: '', rain: 0, wind: 0}, time: 0, kills: 0, shots: 0, shake: 0, hurt: 0, exit: 0, scan: 0, siren: 0, stance: 0, camD: 2.9, over: null, down: null, focus: null, light: false, driving: false, pass: false, hist: {looted: 0, dist: 0}});
    R.H = new Targets(R); R.p = R.body9(R.P, [X0, Z0 - .5]); R.man.wear(me); R.spot = new THREE.SpotLight('#fff0c8', 0, 60, .5, .35, .9); s.add(R.spot, R.spot.target); R.las = new Lasers(R); R.optic = new Optic(s); for (const k of ['primary', 'primary2', 'sidearm']) { const i = me.slots[k]; if (i && ITEMS[i.id].gun) i.mag = gunOf(i).mag; } R.info(); return R;
  }
  get cheat() { return {}; }
  step(dt, k) {
    const p = this.p, P = this.P.person; this.time += dt; this.shake *= Math.exp(-dt * 7); p.cd -= dt; p.spread *= Math.exp(-dt * 6); p.hp = 100; P.food = P.water = 100; this.W.rigs = this.rvs; this.walk(dt, k); this.fx.blz.cam = this.gfx.cam.position; this.things(dt); this.H.step(dt); Object.assign(this.T, {x: p.x, y: p.y, z: p.z}); this.fx.step(dt); this.look(dt, k); this.focus = null; if (this.said && (this.said -= dt) <= 0) { this.said = 0; this.info(); }
  }
  // ---------- nothing runs out, and nothing hurts ----------
  shoot(it, g) { it.mag = Math.max(2, g.mag); const b = it.att && it.att.supb; super.shoot(it, g); it.mag = g.mag; if (b) it.att.supb = b; }
  reload() { const p = this.p, g = this.gun; if (g && !(p.reload > 0)) p.reload = p.reloadT = g.reload / stat(this.P.person, 'rel'); }
  fill(it, g) { it.mag = g.mag; }
  throwIt() { const had = ['pipebomb', 'molotov', 'racket'].map(i => [i, count(this.carry, i)]); super.throwIt(); for (const [i, n] of had) if (count(this.carry, i) < n) for (const g of this.carry) if (add(g, make(i, 1))) break; }
  wound() {} noise() {} gore() {} tell() {} drop() { this.ui.say('Everything stays with you in here', 'bad'); return false; } blowSiren() {}
  // what the last shot did
  note(o, n, head, by) { const d = Math.hypot(o.x - this.p.x, o.z - this.p.z), e = document.getElementById('range9'); this.said = 4; if (e) e.innerHTML = `<b>${Math.round(n)}</b> ${head ? 'to the head' : by === 'boom' ? 'from the blast' : by === 'fire' ? 'from the fire' : 'to the body'}, ${Math.round(d)} m${o.hp <= 0 ? `<i>Down after ${o.n} ${o.n > 1 ? 'hits' : 'hit'}</i>` : `<i>${Math.max(1, Math.round(o.hp))} of ${o.max} left</i>`}`; }
  info() { const e = document.getElementById('range9'); if (e) { e.hidden = false; e.parentNode.classList.add('ranged'); e.innerHTML = 'Firing range<i>No shot costs a round. Esc to leave</i>'; } }
  free() { const e = document.getElementById('range9'); if (e) { e.hidden = true; e.parentNode.classList.remove('ranged'); } this.optic.free(); this.las.free(); for (const t of this.thrown) this.scene.remove(t.m); const c = this.gfx.cam; c.near = .15; c.updateProjectionMatrix(); this.gfx.u.heat.value = 0; this.gfx.u.hurt.value = 0; this.gfx.u.sat.value = 1; for (const m of this.W.ms) { m.geometry.dispose(); if (m.userData.own) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } } for (const L of [this.air.sun, this.air.fine]) L.shadow.dispose(); for (const k in this.man.c.layers) this.man.c.layers[k].g.dispose(); this.man.c.tex.dispose(); A.setRoom(false); A.ambience(); }
}
