// The ways out of the county. Each was a checkpoint once: a barrier, a hut, sandbags, a fence on both sides. Nobody has manned them for a long time, but now and then somebody camps there.
// Nothing hangs lower over the road than six metres, so every RV fits through, whatever is on its roof.
import {Kit} from './gfx.js';
import {face} from './boards.js';
import {set, piece, PIECES} from './forts.js';
import {Site} from './site.js';
import {PI, H, near} from './geo.js';
const CLEAR = 6.3, CAP = ['#ef7a2a', '#e06a20'];
// traffic cones, standing and run over
PIECES.cone = {len: .4, dep: .4, h: .7, far: 130, f: k => { k.as('soft').bev(0, .025, 0, .4, .05, .4, '#26262c', .01).lathe([[.15, .05], [.05, .68], [.02, .7], [0, .7]], CAP[0], 0, 0, 0, 0, 0, 0, 16).lathe([[.118, .25], [.088, .42]], '#f1ead8', 0, 0, 0, 0, 0, 0, 16); }};
PIECES.cone2 = {len: .7, dep: .4, h: .3, far: 130, f: k => { k.push(0, .19, 0, 0, 0, H - .12).as('soft').bev(0, -.3, 0, .4, .05, .4, '#26262c', .01).lathe([[.15, -.28], [.05, .35], [.02, .37], [0, .37]], CAP[1], 0, 0, 0, 0, 0, 0, 16).lathe([[.118, -.08], [.088, .09]], '#d8d0bc', 0, 0, 0, 0, 0, 0, 16).pop(); }};
// floodlights on a tripod, one head hanging
PIECES.flood = {len: .8, dep: .8, h: 2.4, far: 190, f: k => { k.as('metal'); for (let i = 0; i < 3; i++) k.push(0, 1.05, 0, 0, i * 2.094 + .4, 0).push(0, 0, .3, -.3, 0, 0).rod(0, 0, 0, .022, 2.15, '#d9a62e', 0, 0, 0, .022, 8).pop().pop(); k.rod(0, 1.9, 0, .026, 1.1, '#8b9299', 0, 0, 0, .026, 8).bev(0, 2.42, 0, 1.0, .05, .05, '#33363f', .01); for (const [x, a] of [[-.36, -.25], [.36, .9]]) k.push(x, 2.34, .06, a, x * .5, 0).as('plain').bev(0, 0, 0, .34, .26, .12, '#26282f', .02).as('glass').bev(0, 0, .065, .28, .2, .01, '#9fb6bd', .004).as('metal').bev(0, 0, .075, .3, .012, .012, '#5a6067', .002).bev(0, 0, .075, .012, .22, .012, '#5a6067', .002).pop(); k.as('plain').rod(.1, .03, .3, .018, .5, '#1d1f24', H, .5, 0, .018, 6); }};
// the barrier on the other side: its arm lies in the grass, snapped off
PIECES.armdown = {len: 3.6, dep: .2, h: .2, far: 200, f: k => { k.as('gloss'); for (let i = 0; i < 5; i++) k.push(-1.4 + i * .68, .08 + (i > 2 ? (i - 2) * .05 : 0), 0, 0, 0, i > 2 ? .07 : 0).bev(0, 0, 0, .68, .13, .08, i % 2 ? '#e6dfcc' : '#b83a31', .012).pop(); k.as('plain').bev(-1.78, .08, .01, .1, .05, .03, '#26262c', .004); }};

// a steel portal over the road: two lattice legs on concrete feet and a truss between them
function portal(k, hw) {
  const X = hw + .45, T = CLEAR + .1, G = '#7d868d', G2 = '#68717a', gx = '#8a949b'; for (const s of [1, -1]) {
    k.as('soft').bev(s * X, .1, 0, 1, 1.5, 1.2, '#aaa69c', .05); k.as('metal'); for (const a of [-.2, .2]) for (const b of [-.32, .32]) k.bev(s * X + a, T / 2 + .7, b, .085, T - .2, .085, G, .012); for (let i = 0; i < 9; i++) { const y = .95 + i * .68, l = Math.hypot(.64, .68), a = Math.atan2(.64, .68) * (i % 2 ? 1 : -1); for (const q of [-.2, .2]) k.push(s * X + q, y + .34, 0, a, 0, 0).bev(0, 0, 0, .03, l, .045, G2, .004).pop(); for (const q of [-.32, .32]) k.bev(s * X, y, q, .4, .045, .03, G2, .004); }
    k.as('gloss'); for (let i = 0; i < 4; i++) for (const q of [1, -1]) k.push(s * X, 1.0 + i * .3, q * .385, 0, 0, .6).bev(0, 0, 0, .6, .12, .015, i % 2 ? '#26262c' : '#f0bd2c', .002).pop(); /* warning stripes at bumper height */
    // a signal that went dark years ago
    k.as('plain').push(s * (X - .1), 3.5, -.5, 0, s * -.12, s > 0 ? .07 : 0).bev(0, 0, 0, .36, .95, .24, '#24262c', .04); ['#5a2622', '#5a4a1e', '#1f4a34'].forEach((c, i) => { k.as('glass').rod(0, .29 - i * .29, -.125, .105, .02, c, H, 0, 0, .105, 16); k.as('plain').bev(0, .4 - i * .29, -.19, .26, .02, .14, '#24262c', .006); }); k.pop();
  }
  const L = X * 2 + .5; k.as('metal'); for (const y of [T + .3, T + 1.35]) for (const b of [-.32, .32]) k.bev(0, y, b, L, .1, .1, G, .014); const n = Math.round(L / 1.05); for (let i = 0; i < n; i++) { const u = L / n, x = -L / 2 + u * (i + .5), l = Math.hypot(u, 1.05), a = Math.atan2(u, 1.05) * (i % 2 ? 1 : -1); for (const b of [-.32, .32]) k.push(x, T + .825, b, 0, 0, a).bev(0, 0, 0, .05, l, .04, G2, .005).pop(); k.bev(-L / 2 + u * i, T + .3, 0, .05, .05, .62, gx, .005).bev(-L / 2 + u * i, T + 1.35, 0, .05, .05, .62, gx, .005); }
  k.as('worn').bev(0, T + 1.43, 0, L, .03, .74, '#6a5a4c', .006); // a walkway of rusty grating on top
}
// two posts and a board at the side of a track
const posts = (k, x, z, w, h) => { k.as('wood'); for (const s of [1, -1]) k.push(x + s * w * .42, 0, z, 0, 0, s * .025).rod(0, h / 2 - .35, 0, .075, h + .7, '#6d4526', 0, 0, 0, .065, 9).pop(); k.bev(x, h - .2, z + .07, w * .98, .09, .05, '#8a5f33', .01); };

export function check(W, q, R, {small, prop, block4, fire}) {
  const e = q.e, y = q.y = W.h(q.x, q.z), yaw = q.yaw, c = Math.cos(yaw), n = Math.sin(yaw), at = (o, f) => [q.x + o * c + f * n, q.z - o * n + f * c], qt = yaw / H, hw = e.road.hw, k = new Kit(), side = R() < .5 ? 1 : -1, put = (id, o, f, t = 0, x = {}) => set(W, id, ...at(o, f), qt + t, x), free = (o, f, m = .6) => { const p = at(o, f); return W.roads.every(r => near(r.p, ...p)[0] > r.hw + m) && W.shore(...p) > .8; }, flat = (o, f, r) => { const p = at(o, f), h = W.h(...p); return Math.abs(h - y) < 1.5 && [0, 1, 2, 3, 4, 5].every(i => Math.abs(W.h(p[0] + Math.sin(i * 1.047) * r, p[1] + Math.cos(i * 1.047) * r) - h) < .55); };
  k.push(q.x, y, q.z, 0, yaw, 0); const S = -side, hut = hw + 2.9; // the hut stands on one side, the lorry on the other
  if (!e.quiet) {
    portal(k, hw + .9); for (const s of [1, -1]) { const p = at(s * (hw + 1.35), 0); W.block(p[0], p[1], .5, .6, yaw, y - 1, y + 7); } const b = face('line', 6.2, 1.5, {sub: e.n.toUpperCase(), v: e.n.length % 3 ? 0 : e.n.length, seed: e.n.length * 3 + e.n.charCodeAt(0)}), p = at(0, -.44); b.position.set(p[0], y + CLEAR + .95, p[1]); b.rotation.y = yaw + PI; W.show(b, 520); const b2 = face('county', 6.2, 1.5, {seed: e.n.charCodeAt(1)}), p2 = at(0, .44); b2.position.set(p2[0], y + CLEAR + .95, p2[1]); b2.rotation.y = yaw; W.show(b2, 420);
  } else { posts(k, side * (hw + 2.2), -5.5, 3.4, 2.9); const b = face('track', 3.5, .95, {text: e.n, sub: 'County line. Keep going', seed: e.n.length}), p = at(side * (hw + 2.2), -5.6); b.position.set(p[0], y + 2.35, p[1]); b.rotation.y = yaw + PI - side * .18; W.show(b, 260); for (const s of [1, -1]) W.round(...at(side * (hw + 2.2) + s * 1.43, -5.5), .1, y - .5, y + 2.9); }
  k.pop(); W.show(k.mesh(), 620);
  // the barrier. One arm points at the sky, the other lies in the grass
  { const a = at(S * (hw + .75), -3.2), ay = W.h(...a); set(W, 'boompost', ...a, qt, {y: ay}); piece(W, 'boomarm'); W.put('boomarm', a[0], ay + 1.12, a[1], yaw + (S > 0 ? PI : 0), 1, 0, 1.43); }
  { const a = at(side * (hw + .75), -3.2); set(W, 'boompost', ...a, qt, {a: .2, rz: side * .16}); put('armdown', side * (hw + 2.9), -4.3, side * .32, {solid: 0}); }
  put('hut', S * hut, -1.2, -S); { const p = at(S * hut, -1.2), h = W.h(...p); W.lamps.push([p[0], h + 2.25, p[1], 1]); }
  for (const [o, f, t] of [[S * (hw + 2.9), -4.1, 0], [S * (hw + 5), -2.9, 1]]) if (flat(o, f, 1.3)) put('bags', o, f, t); if (R() < .6 && flat(side * (hw + 2.4), -8.4, 1.3)) put('bags', side * (hw + 2.4), -8.4, 0, {a: .1});
  for (const [o, f, a] of [[S * (hw + .55), -7, .03], [S * (hw + .6), -10.2, -.05], [side * (hw + .6), -7.2, .02], [side * (hw + 1.1), -10.6, .34 * side]]) put(e.quiet ? (R() < .5 ? 'hog0' : 'spikes') : R() < .5 ? 'jersey1' : 'jersey0', o + (e.quiet ? Math.sign(o) * .9 : 0), f, 1, {a});
  for (const [o, f] of [[side * (hw + 1.9), -1.8], [S * (hw + 1.4), 4]]) if (R() < .7) put(R() < .5 ? 'hog0' : 'hog1', o + Math.sign(o) * .6, f, 0, {a: R() * 3});
  // a fence away from the road on both sides, with wire in front of it. It follows the ground and stops where water begins
  for (const s of [1, -1]) for (let i = 0; i < (e.quiet ? 3 : 5); i++) { const o = s * (hw + (s === S ? 4.9 : 2.7) + i * 3); if (!free(o, .2, 1.2) || Math.abs(W.h(...at(o, .2)) - y) > 4 || Math.abs(W.h(...at(o + s * 1.5, .2)) - W.h(...at(o - s * 1.5, .2))) > 1.4) continue; const d = W.h(...at(o + 1.5, .2)) - W.h(...at(o - 1.5, .2)), rz = Math.atan2(d, 3); if (!(R() < .16)) put('mesh', o, .2, 0, {rz, rx: R() < .14 ? .42 : 0}); put('coil', o, -.75, 0, {rz}); }
  // who was here last left in a hurry
  const truck = at(side * (hw + 5.6), -9.5); if (free(side * (hw + 5.6), -9.5, 2.5) && flat(side * (hw + 5.6), -9.5, 3)) { const a = yaw + side * .22; prop(W, R() < .5 || e.quiet ? 'jeep' : 'truck', ...truck, a, 230); block4(W, ...truck, a, 1.15, 2.6, 1.9); }
  if (R() < .7) { const w = at(S * (hw + 4.4), -12.5); if (free(S * (hw + 4.4), -12.5, 2.4) && flat(S * (hw + 4.4), -12.5, 2.2)) W.wreck(w[0], w[1], yaw + .5 + R()); }
  { const o = [4.1, 2.6, 1.6].find(o => flat(S * (hw + o), -6.4, .7)); if (o) fire(W, ...at(S * (hw + o), -6.4)); } if (flat(side * (hw + 3.6), -6.3, .8)) put('flood', side * (hw + 3.6), -6.3, .4); for (const [o, g] of [[hw - .3, -12], [-(hw - .4), -12.6], [hw - .1, 3.4], [-(hw + .2), 5.2], [hw + 1, 7]]) put(R() < .45 ? 'cone2' : 'cone', o, g, 0, {a: R() * 6, solid: 0});
  { const u = at(S * hut, -1.2), s = new Site(W, u[0], W.h(...u), u[1], qt - S); s.many = 1; s.prop('litter', .1, .9, R() * 3, .01, 2, 0); const b = at(S * (hw + (flat(S * (hw + 5.1), -5.1, 1) ? 5.1 : 1.7)), flat(S * (hw + 5.1), -5.1, 1) ? -5.1 : .9), t = new Site(W, b[0], W.h(...b), b[1], qt); t.many = 1; t.prop('milcrate', 0, 0, .2); t.solidBox(0, 0, 1.5, .7, .65); t.loot(0, 0, 'milcrate', .7); if (R() < .6) { const d = at(S * (hut + .2), -2), v = new Site(W, d[0], W.h(...d), d[1], qt); v.many = 1; v.prop('footlocker', 0, 0, .1); v.solidBox(0, 0, .95, .5, .5); v.loot(0, 0, 'footlocker', .6); } }
  W.blobs.push({x: q.x, z: q.z, m: 20, bare: 1, r: a => (hw + 5.5) * (.9 + .12 * Math.sin(a * 3 + q.x) + .08 * Math.sin(a * 5 + q.z))});
  // where the flare stands if this is one of yours: on a drum at the edge of the road
  { const p = at(side * (hw + .75), -1.1), h = W.h(...p); set(W, 'drum9', ...p, 0, {a: R() * 3}); e.flare = [p[0], h + .9, p[1]]; }
  small(W, q, [at(S * (hw + 2.2), -5.3), at(S * (hw + 3.6), -2.4), at(side * (hw + 2.6), -3), at(S * (hw + 4.2), -7.6)], 2, {r: 26});
}
PIECES.drum9 = {len: .6, dep: .6, h: .88, far: 200, f: k => k.as('worn').lathe([[0, 0], [.3, 0], [.31, .02], [.3, .05], [.295, .28], [.315, .3], [.295, .32], [.295, .58], [.315, .6], [.295, .62], [.3, .86], [.31, .88], [.28, .88], [.27, .84], [0, .84]], '#3f7a52', 0, 0, 0, 0, 0, 0, 20).as('gloss').lathe([[.299, .4], [.299, .5]], '#e6dfcc', 0, 0, 0, 0, 0, 0, 20)};
