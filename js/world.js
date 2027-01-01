// A new county every raid: hills, roads, five places worth raiding and what lies between them. Everything comes from one seed, so two players with the same seed stand in the same county.
import {THREE, Kit, toon, paint, paint2, glow, sign} from './gfx.js';
import {rollBox, make, add} from './inv.js';
import {BOXES} from './data.js';
import * as PR from './props.js';
import {stockGeo} from './items3d.js';
import {Site} from './site.js';
import * as POI from './pois.js';

export const SIZE = 2048, HALF = SIZE / 2, CELL = 4, GN = SIZE / CELL + 1, TEX = SIZE * 2;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PM = new THREE.Matrix4(), PV = new THREE.Vector3(), PQ = new THREE.Quaternion(), PE = new THREE.Euler(), PS = new THREE.Vector3();
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const PALS = [
  {n: 'Goldfield County', a: '#c9b45c', b: '#b39c46', dirt: '#a5805a', tuft: '#d4c26c', leaf: ['#5f8a45', '#7a9a48', '#4c7a45'], trunk: '#6a4a38', pine: .3, trees: 2500, rock: '#a79a90'},
  {n: 'Pine Hollow', a: '#79a554', b: '#66924a', dirt: '#8c6b4c', tuft: '#8dba60', leaf: ['#2f6b4f', '#3b7d58', '#28594a'], trunk: '#5c4032', pine: .85, trees: 4300, rock: '#8f979c'},
  {n: 'Copper Ridge', dry: 1, a: '#c0936a', b: '#ac7d53', dirt: '#966545', tuft: '#cfae7c', leaf: ['#7f8a5c', '#8d9060', '#6f7d58'], trunk: '#7a4d3a', pine: .15, trees: 1500, rock: '#b5684a'},
  {n: 'Harvest Valley', a: '#a9a24d', b: '#968a42', dirt: '#8d6547', tuft: '#bcae58', leaf: ['#d9772f', '#c9512f', '#e0a236'], trunk: '#553c33', pine: .2, trees: 3300, rock: '#98918c'}
];
const WALLS = ['#e8dfc8', '#c96f4e', '#7fa8a0', '#d9b15a', '#8d9fb8', '#b9685a', '#a3b57e', '#e3c6a0'], ROOFS = ['#5b4a55', '#7c4038', '#3f5560', '#6b5b4a', '#4a5a48'];
const NAMES = ['Marge', 'Dale', 'Otis', 'Ruthie', 'Hank', 'Lorna', 'Earl', 'Bettie', 'Walt', 'Doreen', 'Clyde', 'Peg'], TOWNS = ['Millbrook', 'Dunmore', 'Cedar Flats', 'Wickett', 'Harlan Creek', 'Bixby', 'Tolliver', 'Nettle Springs', 'Orrville', 'Pike Junction'];
// the four big places round the town: half width, half depth, names
const BIG = {base: [116, 94, ['Fort Harlan', 'Camp Radley', 'Fort Denning', 'Camp Sutter']], flats: [104, 88, ['Meridian Court', 'Lakeview Flats', 'Orchard Heights', 'Eastgate Estates']], resort: [112, 96, ['Silver Pines Resort', 'Blue Heron Resort', 'Palmetto Springs', 'Red Mesa Resort']], depot: [106, 84, ['Tolliver Freight', 'Consolidated Depot', 'Rail Yard 9', 'Ganton Freight']]};

export class World {
  constructor(seed, scene) {
    this.seed = seed; const R = this.R = rng(seed); this.scene = scene; this.pal = PALS[Math.floor(R() * PALS.length)];
    this.town = {x: Math.round(-60 + R() * 120), z: Math.round(-70 + R() * 140), n: TOWNS[Math.floor(R() * TOWNS.length)]};
    this.solids = []; this.hash = new Map(); this.dk = new Map(); this.boxes = []; this.wrecks = []; this.lamps = []; this.breaks = []; this.halo = []; this.contact = []; this.rects = []; this.segs = []; this.bare = []; this.stock = []; this.bushes = []; this.floors = []; this.shops = []; this.pumps = []; this.shown = []; this.canopies = []; this.scat = {}; this.keep = []; this.posts = []; this.fires = [];
    this.perm = new Float32Array(65536); const Q = rng(seed ^ 0x51ab); for (let i = 0; i < 65536; i++) this.perm[i] = Q();
    this.navSetup(); this.layout(); this.heights(); this.buildTown(); const inn = this.inside; for (const q of this.pois) if (q.k !== 'town') { this.inside = []; POI[q.k](this, q, rng(seed ^ q.x * 7919 ^ q.z)); q.list.push(...this.inside); } for (const q of this.spots) q.k === 'gas' ? this.gas(new Site(this, q.x, q.y, q.z, q.r), NAMES[Math.floor(R() * NAMES.length)], q) : POI[q.k](this, q, rng(seed ^ q.x * 31 ^ q.z * 977)); this.inside = inn; this.surface(); for (const q of this.pois) POI.perimeter(this, q, rng(seed ^ 0x77 ^ q.x));
    this.nature(); this.roadside(); this.grass();
  }
  // a mesh that is only drawn while the camera is within reach of it
  show(m, far) { m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); m.updateMatrixWorld(); const c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); this.shown.push({m, x: c.x, z: c.z, r: far + m.geometry.boundingSphere.radius}); this.scene.add(m); return m; }
  // ---------- noise ----------
  noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), p = this.perm, a = (i & 255) + (j & 255) * 256, b = (i + 1 & 255) + (j & 255) * 256, c = (i & 255) + (j + 1 & 255) * 256, d = (i + 1 & 255) + (j + 1 & 255) * 256; return (p[a] + (p[b] - p[a]) * u) * (1 - v) + (p[c] + (p[d] - p[c]) * u) * v; }
  fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * this.noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; a *= .5; } return s; }
  raw(x, z) { const e = Math.max(Math.abs(x), Math.abs(z)), h = this.fbm(x / 170, z / 170) * 46 - 20 + Math.pow(this.noise(x / 330 + 9, z / 330 + 5), 2) * 34; return h + sm(HALF - 110, HALF - 8, e) * (38 + this.noise(x / 50, z / 50) * 34); }
  // ---------- roads and places ----------
  layout() {
    const R = this.R, t = this.town; this.TW = 122; this.TD = 104; const RW = this.TW + 36, RD = this.TD + 36, road = (pts, o) => { const q = {p: pts, ...o}; this.roads.push(q); for (let i = 0; i < pts.length - 1; i++) this.segs.push([...pts[i], ...pts[i + 1], 4.5]); return q; };
    const curve = pts => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], m = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 6)); for (let j = 0; j < m; j++) { const u = j / m, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u); out.push([f(0), f(1)]); } } out.push(pts[pts.length - 1]); return out; };
    this.roads = []; this.pads = [{x: t.x, z: t.z, w: RW + 16, d: RD + 16}]; const swap = l => l.map(v => [R(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    this.pois = [Object.assign(t, {k: 'town', w: 117, d: 99, gates: [{side: 'w', o: 0}, {side: 'e', o: 0}]})];
    swap(['base', 'flats', 'resort', 'depot']).forEach((k, i) => { const [sx, sz] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i], [w, d, names] = BIG[k], x = Math.round(sx * (565 + R() * 70)), z = Math.round(sz * (565 + R() * 70)), q = {k, x, z, w, d, gx: -sx, gz: -sz, n: names[Math.floor(R() * names.length)]}; q.ox = Math.round((R() - .5) * 40); q.oz = Math.round((R() - .5) * 30); q.gates = [{side: q.gz > 0 ? 's' : 'n', o: q.ox, main: 1}, {side: q.gx > 0 ? 'e' : 'w', o: q.oz}]; this.pois.push(q); this.pads.push({x, z, w: w + 16, d: d + 16}); });
    // a loop round the town, since nobody drives through it any more
    { const c = 42, l = []; for (const [cx, cz, a0] of [[RW - c, RD - c, 0], [-RW + c, RD - c, 1], [-RW + c, -RD + c, 2], [RW - c, -RD + c, 3]]) for (let i = 0; i <= 8; i++) { const a = (a0 + i / 8) * Math.PI / 2; l.push([t.x + cx + Math.cos(a) * c, t.z + cz + Math.sin(a) * c]); } l.push(l[0]); const o = []; for (let i = 0; i < l.length - 1; i++) { const [a, b] = l[i], [c2, d] = l[i + 1], m = Math.ceil(Math.hypot(c2 - a, d - b) / 6.5); for (let j = 0; j < m; j++) o.push([a + (c2 - a) * j / m, b + (d - b) * j / m]); } o.push(l[0]); this.ring = road(o, {ring: 1}); }
    // four highways out to the county line
    const E = HALF - 4; this.spokes = [[-1, 0, 'West'], [1, 0, 'East'], [0, -1, 'North'], [0, 1, 'South']].map(([dx, dz, n]) => { const e = (R() - .5) * 420, sx = t.x + dx * RW, sz = t.z + dz * RD, pts = [[sx, sz], [sx + dx * 34, sz + dz * 34]], N = 5; for (let i = 1; i <= N; i++) { const k = i / N, a = 34 + (E - (dx ? RW + dx * t.x : RD + dz * t.z) - 34) * k, b = (dx ? t.z : t.x) + (e - (dx ? t.z : t.x)) * sm(0, 1, k) + (i < N ? (R() - .5) * 80 : 0); pts.push(dx ? [sx + dx * a, b] : [b, sz + dz * a]); } return road(curve(pts), {spoke: 1, n, dx, dz}); });
    // two back roads, so that six crews can come in from six different sides
    this.backs = [0, 1].map(j => { const sp = this.spokes[j], dx = sp.dx, end = sp.p[sp.p.length - 1], s = end[1] > t.z ? -1 : 1, z1 = end[1] + s * (290 + R() * 50); let at = 0, b = 1e9; sp.p.forEach((p, i) => { const d = Math.abs(Math.abs(p[0]) - 640); if (d < b) { b = d; at = i; } }); const p = sp.p[at], q = (u, z) => [p[0] + (E * dx - p[0]) * u, z]; return road(curve([p, [p[0] + dx * 16, p[1] + s * 34], q(.3, p[1] + (z1 - p[1]) * .55), q(.55, z1 - s * 14), q(.72, z1), q(.86, z1), [E * dx, z1]]), {from: sp, at, back: 1, dx, dz: 0, n: sp.n + ' back'}); });
    // each big place hangs between two of them
    for (const q of this.pois) if (q.k !== 'town') for (const g of q.gates) { const ns = g.side === 'n' || g.side === 's', nx = ns ? 0 : q.gx, nz = ns ? q.gz : 0, gx = ns ? q.x + g.o : q.x + q.gx * q.w, gz = ns ? q.z + q.gz * q.d : q.z + g.o, sp = this.spokes[ns ? (q.x < 0 ? 0 : 1) : (q.z < 0 ? 2 : 3)]; let b = 1e9, at = 0; sp.p.forEach((p, i) => { const d = Math.abs(ns ? p[0] - gx : p[1] - gz); if (d < b) { b = d; at = i; } }); const p = sp.p[at], L = ns ? Math.abs(p[1] - gz) : Math.abs(p[0] - gx), w = (R() - .5) * 60, P = u => [p[0] - nx * 0 + (gx - p[0]) * u, p[1] + (gz - p[1]) * u];
      const far = L * .55, m = ns ? [p[0] * .5 + gx * .5 + w, gz + nz * far] : [gx + nx * far, p[1] * .5 + gz * .5 + w]; g.x = gx; g.z = gz; g.nx = nx; g.nz = nz; road(curve([p, ns ? [p[0] + (gx - p[0]) * .1, p[1] - nz * 24] : [p[0] - nx * 24, p[1] + (gz - p[1]) * .1], m, [gx + nx * 60, gz + nz * 60], [gx + nx * 16, gz + nz * 16], [gx, gz], [gx - nx * 16, gz - nz * 16]]), {from: sp, at, poi: q}); }
    for (const g of t.gates) { g.nx = g.side === 'w' ? -1 : 1; g.nz = 0; g.x = t.x + g.nx * t.w; g.z = t.z; }
    const s = (a, b, c, d, w = 4.5) => this.segs.push([t.x + a, t.z + b, t.x + c, t.z + d, w]); this.townSegs = this.segs.length;
    s(-29, -25, 29, -25); s(29, -25, 29, 25); s(29, 25, -29, 25); s(-29, 25, -29, -25); s(-33, 0, -RW, 0); s(33, 0, RW, 0);     // ring around the square
    this.resX = (R() < .5 ? -1 : 1) * 84; this.gasX = -Math.sign(this.resX) * 62; s(this.resX, -90, this.resX, 90, 3.8);
    this.ways = [this.spokes[0], this.spokes[2], this.backs[1], this.spokes[1], this.spokes[3], this.backs[0]]; // in and out. Whoever comes in on one leaves by the one across the map: number + 3
    this.exits = this.ways.map(r => { const p = r.p[r.p.length - 9]; return {x: p[0], z: p[1], dx: r.dx, dz: r.dz, n: r.n + ' road'}; });
    this.starts = this.ways.map(r => { const i = r.p.length - 22, a = r.p[i], b = r.p[i - 2]; return {x: a[0], z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), road: r, i}; });
    // small stops along the way: a flat patch beside a fairly straight piece of road
    this.spots = []; const need = [['gas', 4, 18, 18, 23.4], ['crash', 2, 17, 17, 26], ['farm', 4, 27, 25, 32], ['camp', 3, 13, 13, 19], ['convoy', 2, 0, 0, 0]];
    for (const [k, n, w, d, off] of need) for (let c = 0, g = 0; c < n && g++ < 900;) {
      const r = this.roads[1 + Math.floor(R() * (this.roads.length - 1))]; if ((k === 'gas' || k === 'convoy') && !r.spoke) continue; const i = 16 + Math.floor(R() * (r.p.length - 34)), a = r.p[i - 2], b = r.p[i + 2]; if (!a || !b || i > r.p.length - 18) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; if (Math.max(Math.abs(ux), Math.abs(uz)) < .955) continue; const s = R() < .5 ? 1 : -1, nx = Math.abs(ux) > .7 ? 0 : s, nz = nx ? 0 : s, x = Math.round(r.p[i][0] + nx * off), z = Math.round(r.p[i][1] + nz * off), W2 = nx ? d : w, D2 = nx ? w : d;
      if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 190 || this.pads.some(q => Math.abs(q.x - x) < q.w + W2 + 40 && Math.abs(q.z - z) < q.d + D2 + 40) || this.spots.some(q => Math.hypot(q.x - x, q.z - z) < (q.k === k ? 380 : 130)) || k !== 'convoy' && this.roads.some(q => q.p.some(p => Math.max(Math.abs(p[0] - x) - W2, Math.abs(p[1] - z) - D2) < 4.6))) continue;
      const o = {k, x, z, road: r, i, nx: -nx, nz: -nz, r: nx ? (nx > 0 ? 3 : 1) : (nz > 0 ? 2 : 0), yaw: Math.atan2(ux, uz)}; this.spots.push(o); if (w) this.pads.push({x, z, w: W2, d: D2, s: o}); c++; }
  }
  heights() {
    const H = this.H = new Float32Array(GN * GN), pd = p => (x, z) => Math.hypot(Math.max(Math.abs(x - p.x) - p.w, 0), Math.max(Math.abs(z - p.z) - p.d, 0)), big = this.pads.filter(p => !p.s); for (const p of big) p.h = Math.max(3, Math.min(24, this.raw(p.x, p.z))); this.town.h = big[0].h; for (const q of this.pois) q.h = this.pads.find(p => p.x === q.x && p.z === q.z).h;
    const base = (x, z) => { let h = Math.min(28, this.raw(x, z)); for (const p of big) h = p.h + (h - p.h) * sm(0, 90, pd(p)(x, z)); return h; };
    for (const r of this.roads) { let h = r.p.map(p => base(...p)); const n = h.length, lock = r.p.map(p => big.some(q => pd(q)(...p) < 2)), from = r.from ? r.from.h[r.at] : 0; for (let k = 0; k < 26; k++) { if (r.from) h[0] = h[1] = from; h = h.map((v, i) => lock[i] || r.from && i < 2 ? v : (h[Math.max(0, i - 2)] + v * 2 + h[Math.min(n - 1, i + 2)]) / 4); } if (r.from) for (let i = 0; i < 9; i++) h[i] = from + (h[i] - from) * sm(0, 8, i);
      for (const s of this.spots) if (s.road === r) { const v = h[s.i]; for (let i = 0; i < n; i++) h[i] = v + (h[i] - v) * sm(5, 15, Math.abs(i - s.i)); s.y = v; } r.h = h; }
    for (const p of this.pads) if (p.s) p.h = p.s.y;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) H[j * GN + i] = this.raw(i * CELL - HALF, j * CELL - HALF);
    const box = (x0, z0, x1, z1, f) => { for (let j = Math.max(0, Math.floor((z0 + HALF) / CELL)); j <= Math.min(GN - 1, Math.ceil((z1 + HALF) / CELL)); j++) for (let i = Math.max(0, Math.floor((x0 + HALF) / CELL)); i <= Math.min(GN - 1, Math.ceil((x1 + HALF) / CELL)); i++) f(j * GN + i, i * CELL - HALF, j * CELL - HALF); };
    const pads = m => { for (const p of this.pads) { const e = p.s ? 26 : 70, D = pd(p); box(p.x - p.w - e, p.z - p.d - e, p.x + p.w + e, p.z + p.d + e, (k, x, z) => { const d = D(x, z); if (m && d > 0) return; H[k] = p.h + (H[k] - p.h) * sm(0, e, d); }); } }; pads(0);
    const bd = new Float32Array(GN * GN).fill(1e9), bh = new Float32Array(GN * GN); for (const r of this.roads) for (let q = 0; q < r.p.length - 1; q++) { const [ax, az] = r.p[q], [cx, cz] = r.p[q + 1], vx = cx - ax, vz = cz - az, L = vx * vx + vz * vz || 1; box(Math.min(ax, cx) - 58, Math.min(az, cz) - 58, Math.max(ax, cx) + 58, Math.max(az, cz) + 58, (k, x, z) => { const u = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / L)), d = Math.hypot(x - ax - vx * u, z - az - vz * u); if (d < bd[k]) { bd[k] = d; bh[k] = r.h[q] + (r.h[q + 1] - r.h[q]) * u; } }); }
    for (let k = 0; k < H.length; k++) if (bd[k] < 58) H[k] = bh[k] + (H[k] - bh[k]) * sm(9, 56, bd[k]); pads(1);
  }
  h(x, z) { // same two triangles per cell as the mesh
    const fx = Math.min(GN - 1.001, Math.max(0, (x + HALF) / CELL)), fz = Math.min(GN - 1.001, Math.max(0, (z + HALF) / CELL)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, H = this.H, a = H[j * GN + i], b = H[j * GN + i + 1], c = H[(j + 1) * GN + i], d = H[(j + 1) * GN + i + 1];
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  normal(x, z, out, e = .6) { const a = this.h(x - e, z) - this.h(x + e, z), b = this.h(x, z - e) - this.h(x, z + e), l = Math.hypot(a, 2 * e, b); return out.set(a / l, 2 * e / l, b / l); }
  hard(x, z) { const i = Math.floor((x + HALF) * 2), j = Math.floor((z + HALF) * 2); if (i < 0 || j < 0 || i >= TEX || j >= TEX) return false; const k = (j * TEX + i) * 2; return this.sdf[k] < 88 || this.sdf[k + 1] > 127; }
  track(x, z) { const i = Math.floor((x + HALF) * 2), j = Math.floor((z + HALF) * 2); return i >= 0 && j >= 0 && i < TEX && j < TEX && this.sdf[(j * TEX + i) * 2 + 1] > 60; }
  get lim() { return HALF - 15; }
  // ---------- floors above the ground ----------
  // a deck is a flat floor, or with ax a ramp rising from y0 at the low end to y1. l: which storey it belongs to
  deck(x0, z0, x1, z1, y0, l = 0, y1 = y0, ax = 0, dir = 1) { const d = {x0, z0, x1, z1, y0, y1, ax, dir, l}; for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let j = Math.floor(z0 / 8); j <= Math.floor(z1 / 8); j++) { const k = i * 4096 + j; let a = this.dk.get(k); if (!a) this.dk.set(k, a = []); a.push(d); } return d; }
  deckY(d, x, z) { if (!d.ax) return d.y0; let u = d.ax === 'x' ? (x - d.x0) / (d.x1 - d.x0) : (z - d.z0) / (d.z1 - d.z0); if (d.dir < 0) u = 1 - u; return d.y0 + (d.y1 - d.y0) * Math.max(0, Math.min(1, u)); }
  // the ground under somebody standing at height y
  floor(x, z, y, step = .55) { let g = this.h(x, z); const a = this.dk.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); if (a) for (const d of a) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) { const v = this.deckY(d, x, z); if (v > g && v <= y + step) g = v; } return g; }
  level(x, z, y) { const a = this.dk.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); if (a) for (const d of a) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1 && Math.abs(this.deckY(d, x, z) - y) < .7) return d.l; return 0; }
  // signed distance to asphalt edge (negative on the road), up to 12 m out
  road(x, z) { const i = Math.floor((x + HALF) * 2), j = Math.floor((z + HALF) * 2); return i < 0 || j < 0 || i >= TEX || j >= TEX ? 12 : this.sdf[(j * TEX + i) * 2] / 14 - 6; }
  paved(x, z) { const i = Math.floor((x + HALF) * 2), j = Math.floor((z + HALF) * 2); return i >= 0 && j >= 0 && i < TEX && j < TEX && (this.sdf[(j * TEX + i) * 2 + 1] > 127 || this.sdf[(j * TEX + i) * 2] < 84); }
  // ---------- ground ----------
  surface() {
    const D = this.sdf = new Uint8Array(TEX * TEX * 2).fill(0); for (let i = 0; i < D.length; i += 2) D[i] = 255;
    const stamp = (x0, z0, x1, z1, f) => { const a = Math.max(0, Math.floor((x0 + HALF) * 2)), b = Math.min(TEX - 1, Math.ceil((x1 + HALF) * 2)), c = Math.max(0, Math.floor((z0 + HALF) * 2)), d = Math.min(TEX - 1, Math.ceil((z1 + HALF) * 2)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f((j * TEX + i) * 2, (i + .5) / 2 - HALF, (j + .5) / 2 - HALF); };
    for (const [ax, az, bx, bz, w] of this.segs) { const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz, m = w + 12; stamp(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, (k, x, z) => { const u = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / L)), q = Math.hypot(x - ax - vx * u, z - az - vz * u) - w, v = Math.max(0, Math.min(255, Math.round((q + 6) * 14))); if (v < D[k]) D[k] = v; }); }
    for (const [x, z, w, d] of this.rects) stamp(x - w / 2 - 1, z - d / 2 - 1, x + w / 2 + 1, z + d / 2 + 1, (k, X, Z) => { const q = Math.max(Math.abs(X - x) - w / 2, Math.abs(Z - z) - d / 2), v = Math.max(0, Math.min(255, 128 - q * 120)); if (v > D[k + 1]) D[k + 1] = v; });
    // trodden ground: [x0, z0, x1, z1, half width], with a ragged edge
    for (const [ax, az, bx, bz, w] of this.bare) { const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1, m = w + 3; stamp(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, (k, x, z) => { if (D[k + 1] > 90) return; const u = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / L)), q = Math.hypot(x - ax - vx * u, z - az - vz * u) - w + (this.noise(x * .3, z * .3) - .5) * 2.6 + (this.noise(x * 1.1, z * 1.1) - .5) * 1.2; if (q < 0) D[k + 1] = 92; }); }
    const tex = new THREE.DataTexture(D, TEX, TEX, THREE.RGFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; this.tex = tex;
        const c = n => new THREE.Color(n), pal = this.pal, U = {sdf: {value: tex}, ga: {value: c(pal.a)}, gb: {value: c(pal.b)}, dirt: {value: c(pal.dirt)}, twn: {value: new THREE.Vector4(this.town.x, this.town.z, this.resX, 0)}};
    const patch = s => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;varying vec3 wn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;wn=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 wp;varying vec3 wn;uniform sampler2D sdf;uniform vec3 ga,gb,dirt;uniform vec4 twn;
        float h1(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <color_fragment>', `vec2 q=wp.xz;vec2 s2=texture2D(sdf,(q+1024.)/2048.).rg;float r=s2.r*255./14.-6.,pv=s2.g,n1=vn(q*.09)*.6+vn(q*.35)*.4,n2=vn(q*1.6);
        vec3 g=mix(ga,gb,step(.52,n1));g=mix(g,ga*1.09,step(.7,vn(q*.21+40.))*step(.45,n2));g=mix(g,dirt,step(.74,n1+n2*.12));g=mix(g,dirt*.92,step(wn.y+n2*.05,.86));
        g=mix(g,dirt,step(r,1.1+n2*1.1));
        vec3 pc=mix(vec3(.60,.57,.55),vec3(.54,.51,.50),step(.55,n1));vec2 f=abs(fract(q/2.)-.5);pc*=1.-.22*step(.485,max(f.x,f.y));g=mix(g,mix(dirt*1.05,dirt*.93,step(.5,n1+n2*.1)),step(.19,pv));g=mix(g,pc,step(.5,pv));
        vec3 as=mix(vec3(.155,.15,.185),vec3(.185,.178,.21),step(.5,n1));{vec2 cq=q/8.,ci=floor(cq),cf=(cq-ci-.5)*8.;float ch=h1(ci+3.);vec2 hs=vec2(1.1+ch*1.6,.7+h1(ci+9.)*1.1);vec2 o=(vec2(h1(ci+21.),h1(ci+33.))-.5)*2.4;vec2 b=abs(cf-o)-hs;float e=max(b.x,b.y);as=mix(as,vec3(.125,.12,.15),step(.62,ch)*step(e,0.));as=mix(as,vec3(.085,.08,.105),step(.62,ch)*step(abs(e),.045));vec2 kq=q/5.5,ki=floor(kq),kf=(kq-ki-.5)*5.5;float kh=h1(ki+51.);vec2 lnn=step(.5,h1(ki+5.))>.5?vec2(1.,0.):vec2(0.,1.);float an=(h1(ki+8.)-.5)*.6;vec2 dirn=vec2(lnn.x*cos(an)-lnn.y*sin(an),lnn.x*sin(an)+lnn.y*cos(an));vec2 kp=kf-(vec2(h1(ki+2.),h1(ki+4.))-.5)*1.6;float al=dot(kp,dirn),ac=dot(kp,vec2(-dirn.y,dirn.x))+(vn(vec2(al*1.7,kh*90.))-.5)*.34;as=mix(as,vec3(.09,.085,.11),step(.58,kh)*step(abs(ac),.032)*step(abs(al),.7+h1(ki+7.)*1.1));}
        vec2 lq=q-twn.xy,a=abs(lq);float inT=step(a.x,124.)*step(a.y,95.),sg=sign(lq.x);
        as=mix(as,vec3(.72,.70,.62),step(abs(r+.42),.06)*step(.25,n2)*(1.-inT*step(a.x,34.)*step(a.y,31.)));as=mix(as,vec3(.80,.55,.10),step(r,-4.32)*step(.5,fract((q.x+q.y)/7.))*(1.-inT));
        if(inT>.5){float dl=9.;if(a.y<19.)dl=abs(a.x-29.);if(a.x<23.)dl=min(dl,abs(a.y-25.));if(a.x>35.8&&abs(lq.x-twn.z)>6.)dl=min(dl,a.y);if(a.y>6.&&a.y<90.)dl=min(dl,abs(lq.x-twn.z));
          as=mix(as,vec3(.80,.55,.10),step(.06,dl)*step(dl,.16)*step(.22,n2)*(a.x<2.1&&a.y>19.&&a.y<31.?0.:1.));
          if(a.x<24.45&&a.y<20.45)g=mix(g,vec3(.70,.68,.64),step(r,.2)*step(0.,r));vec3 wt=vec3(.74,.72,.65);float m=0.;
          if(a.x<24.&&a.x>2.4&&a.y>27.2&&a.y<29.6){m=max(m,step(abs(fract((a.x-2.6)/5.9)-.02),.009));m=max(m,step(abs(a.y-27.25),.05));}
          if(a.x<1.6&&a.y>20.7&&a.y<29.3)m=max(m,step(fract(a.y/.96),.5));
          if(a.x>35.1&&a.x<35.5&&lq.y*sg<-.35&&a.y<4.1)m=1.;
          if(a.x>29.5-4.4&&a.x<33.4&&a.y<1.5&&a.x>24.7)m=max(m,step(fract(a.x/.96),.5));
          if(abs(lq.x-twn.z)<3.5&&a.y>5.4&&a.y<5.8&&(lq.x-twn.z)*sign(lq.y)>.35)m=1.;
          as=mix(as,wt,m*step(.24,n2));}
        {float kb=step(.5,pv);g=mix(g,vec3(.70,.68,.64),kb*step(r,.2)*step(0.,r));as=mix(as,vec3(.10,.095,.12),step(.5,pv)*step(-.16,r));}
        g=mix(g,as,step(r,0.));diffuseColor.rgb=g;`);
    };
    patch.key = 'ground'; const mat = toon({}, 1, patch); mat.color.set('#fff'); this.tiles(mat);
  }
  // the ground in tiles, each in three levels of detail, with a skirt to hide the joins
  tiles(mat) {
    const T = 64, H = this.H, S = T + 1, ix = [1, 2, 4].map(st => { const o = [], at = (i, j) => j * S + i, quad = (a, b, c, d) => o.push(a, b, c, c, b, d); for (let j = 0; j < T; j += st) for (let i = 0; i < T; i += st) quad(at(i, j), at(i, j + st), at(i + st, j), at(i + st, j + st)); const B = S * S; for (let i = 0; i < T; i += st) { quad(at(i, 0), at(i + st, 0), B + i, B + i + st); quad(at(i + st, T), at(i, T), B + S + i + st, B + S + i); quad(at(0, i + st), at(0, i), B + S * 2 + i + st, B + S * 2 + i); quad(at(T, i), at(T, i + st), B + S * 3 + i, B + S * 3 + i + st); } return new THREE.BufferAttribute(new Uint16Array(o), 1); }); this.gix = ix; this.gt = [];
    for (let b = 0; b < (GN - 1) / T; b++) for (let a = 0; a < (GN - 1) / T; a++) { const n = S * S + S * 4, P = new Float32Array(n * 3), N = new Int8Array(n * 4), put = (v, i, j, dn) => { const I = a * T + i, J = b * T + j, dx = H[J * GN + Math.min(GN - 1, I + 1)] - H[J * GN + Math.max(0, I - 1)], dz = H[Math.min(GN - 1, J + 1) * GN + I] - H[Math.max(0, J - 1) * GN + I], l = Math.hypot(dx, 8, dz) / 127; P[v * 3] = I * CELL - HALF; P[v * 3 + 1] = H[J * GN + I] - dn; P[v * 3 + 2] = J * CELL - HALF; N[v * 4] = -dx / l; N[v * 4 + 1] = 8 / l; N[v * 4 + 2] = -dz / l; }; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) put(j * S + i, i, j, 0); for (let i = 0; i < S; i++) { put(S * S + i, i, 0, 5); put(S * S + S + i, i, T, 5); put(S * S + S * 2 + i, 0, i, 5); put(S * S + S * 3 + i, T, i, 5); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setIndex(ix[0]); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.scene.add(m); this.gt.push({m, x: (a + .5) * T * CELL - HALF, z: (b + .5) * T * CELL - HALF, l: 0}); }
  }
  // ---------- solids ----------
  solid(x0, y0, z0, x1, y1, z1, extra) { const s = {x0, y0, z0, x1, y1, z1, ...extra}; this.solids.push(s); for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let j = Math.floor(z0 / 8); j <= Math.floor(z1 / 8); j++) { const k = i * 4096 + j; let a = this.hash.get(k); if (!a) this.hash.set(k, a = []); a.push(s); } return s; }
  unsolid(s) { s.off = 1; for (let i = Math.floor(s.x0 / 8); i <= Math.floor(s.x1 / 8); i++) for (let j = Math.floor(s.z0 / 8); j <= Math.floor(s.z1 / 8); j++) { const a = this.hash.get(i * 4096 + j), k = a ? a.indexOf(s) : -1; if (k >= 0) a.splice(k, 1); } }
  near(x, z, r, out = []) { const m = ++this.mark || (this.mark = 1); for (let i = Math.floor((x - r) / 8); i <= Math.floor((x + r) / 8); i++) for (let j = Math.floor((z - r) / 8); j <= Math.floor((z + r) / 8); j++) { const a = this.hash.get(i * 4096 + j); if (a) for (const s of a) if (s.m !== m && !s.off) { s.m = m; out.push(s); } } return out; }
  // push a circle standing between y0 and y1 out of everything. Returns true when it touched
  collide(p, r, y0, y1, hit) {
    let t = false;
    for (const s of this.near(p.x, p.z, r + .1)) {
      if (s.y1 < y0 || s.y0 > y1 || s.pass) continue;
      if (s.r) { const dx = p.x - s.cx, dz = p.z - s.cz, d = Math.hypot(dx, dz), m = r + s.r; if (d < m) { if (hit && hit(s)) continue; const k = (m - d) / (d || 1); p.x += dx * k; p.z += dz * k; t = true; } continue; }
      const cx = Math.max(s.x0, Math.min(p.x, s.x1)), cz = Math.max(s.z0, Math.min(p.z, s.z1)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d >= r) continue; if (hit && hit(s)) continue; t = true;
      if (d > 1e-5) { const k = (r - d) / d; p.x += dx * k; p.z += dz * k; } else { const a = p.x - s.x0, b = s.x1 - p.x, c = p.z - s.z0, e = s.z1 - p.z, m = Math.min(a, b, c, e); if (m === a) p.x = s.x0 - r; else if (m === b) p.x = s.x1 + r; else if (m === c) p.z = s.z0 - r; else p.z = s.z1 + r; }
    }
    return t;
  }
  // distance along a ray to the first solid or ground
  ray(o, d, max, ground = true) {
    let best = max; const m = ++this.mark || (this.mark = 1), L = Math.hypot(d.x, d.z), step = 6 / Math.max(L, .05);
    for (let t = 0; t <= best + step; t += Math.min(step, max / 2 + .5)) {
      const i = Math.floor((o.x + d.x * t) / 8), j = Math.floor((o.z + d.z * t) / 8);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = this.hash.get((i + a) * 4096 + j + b); if (!c) continue; for (const s of c) { if (s.m === m || s.off) continue; s.m = m; const q = slab(o, d, s); if (q >= 0 && q < best) best = q; } }
      if (L < .05) break;
    }
    if (ground) { const st = 1.5; for (let t = st; t < best + st; t += st) { const u = Math.min(t, best); if (o.y + d.y * u < this.h(o.x + d.x * u, o.z + d.z * u)) { let a = Math.max(0, u - st), b = u; for (let k = 0; k < 6; k++) { const c = (a + b) / 2; if (o.y + d.y * c < this.h(o.x + d.x * c, o.z + d.z * c)) b = c; else a = c; } best = Math.min(best, b); break; } if (u >= best) break; } }
    return best;
  }
  // nobody sees through a hill either
  sees(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1; if (l > 7) for (let t = 3; t < l - 2; t += 3) { const k = t / l; if (ay + dy * k < this.h(ax + dx * k, az + dz * k) - .05) return false; } return this.ray({x: ax, y: ay, z: az}, {x: dx / l, y: dy / l, z: dz / l}, l, false) >= l - .05; }
  // ---------- town ----------
  buildTown() {
    const R = this.R, t = this.town, y = t.h; this.inside = []; const lot = (x, z, w, d) => this.rects.push([t.x + x, t.z + z, w, d]);
    lot(0, -39, 80, 20); lot(0, 39, 80, 20); lot(-41, 0, 15, 66); lot(41, 0, 15, 66); lot(0, 0, 14, 41); lot(0, 0, 49, 7);
    // square: paths, trees, fountain, benches
    const k = new Kit(), X = t.x, Z = t.z, P = (f, x, z, a = 0, ...q) => { k.push(x, y, z, 0, a, 0); PR[f](k, ...q); k.pop().as('plain'); }; P('fountain', X, Z); this.round(X, Z, 3.5, y, y + .8);
    for (const [a, b, q] of [[-8, 0, Math.PI / 2], [8, 0, -Math.PI / 2], [0, -9.5, 0], [0, 9.5, Math.PI]]) { P('bench', X + a, Z + b, q); const w = a ? .7 : 2.2, d = a ? 2.2 : .7; this.solid(X + a - w / 2, y, Z + b - d / 2, X + a + w / 2, y + .5, Z + b + d / 2); }
    for (const a of [-20.5, 20.5]) for (const b of [-17, 17]) this.lamp(k, X + a, y, Z + b, a < 0 ? 0 : Math.PI);
    for (const a of [-7.5, 7.5]) P('bin', X + a, Z - 9.4); for (const [a, b] of [[-22.6, -20.5], [22.6, 20.5]]) { P('hydrant', X + a, Z + b); this.round(X + a, Z + b, .2, y, y + .7); }
    { const box = (x, z, w, d, h) => this.solid(X + x - w / 2, y, Z + z - d / 2, X + x + w / 2, y + h, Z + z + d / 2), PI = Math.PI;
      P('noticeBoard', X + 8.4, Z - 15.4, -PI / 2); box(8.4, -15.4, .4, 1.9, 2.2); P('phoneBooth', X - 8.7, Z + 17.4, PI / 2); box(-8.7, 17.4, .95, .95, 2.3);
      [['#c8433a', 0], ['#3f6f9a', .62], ['#e0a92e', 1.3]].forEach(([c, o]) => P('newsBox', X - 8.3, Z - 18.6 + o, PI / 2 + (R() - .5) * .2, c)); box(-8.3, -17.95, .5, 1.9, .95);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { P('planter', X + a * 9.0, Z + b * 5.0, PI / 2); box(a * 9.0, b * 5.0, .68, 1.7, .55); }
      P('picnic', X - 17, Z - 5.2, .35); box(-17, -5.2, 1.9, 1.7, .75); P('picnic', X + 16.6, Z + 5.4, -.2); box(16.6, 5.4, 1.9, 1.7, .75);
      P('sandbags', X - 36.6, Z + 7.6, PI / 2 + .1); box(-36.6, 7.6, .7, 3, .6); P('barricade', X - 36.4, Z - 7.2, PI / 2 - .25); box(-36.4, -7.2, .7, 2.1, 1); P('barricade', X + 36.4, Z + 7.2, -PI / 2 + .2); box(36.4, 7.2, .7, 2.1, 1); P('sandbags', X + 36.6, Z - 7.8, -PI / 2); box(36.6, -7.8, .7, 3, .6);
      k.push(X + 11.4, y + .23, Z + 18.2, 0, .7, PI / 2 - .06); PR.trolley(k); k.pop().as('plain'); P('trolley', X + 12.8, Z + 17.4, 2.2); box(12.2, 17.8, 1.4, 1.2, .9);
      for (const q of [-1, 1]) { P('stopPost', X + q * 35.4, Z - q * 5.6, q * PI / 2); this.round(X + q * 35.4, Z - q * 5.6, .1, y, y + 2.4); const g = sign('STOP', .56, .2, '#b8322a', '#f3ead6'); g.position.set(X + q * 35.46, y + 2.2, Z - q * 5.6); g.rotation.y = q * PI / 2; this.scene.add(g); } }
    this.show(k.mesh(), 420); this.parkTrees = [[-15, -12], [15, -12], [-15, 12], [15, 12]].map(p => [X + p[0], Z + p[1]]);
    // shops around the square: five real ones and one shut for good, shuffled
    const nm = () => NAMES[Math.floor(R() * NAMES.length)], kinds = ['auto', 'guns', 'food', 'tech', 'wear', 'shut'].map(v => [R(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    this.shops = [];
    kinds.forEach((kind, i) => { const s = new Site(this, X - 24 + (i % 3) * 24, y, Z + (i < 3 ? -41.5 : 41.5), i < 3 ? 0 : 2); this.shop(s, kind, nm()); });
    this.shop(new Site(this, X + this.gasX + Math.sign(this.gasX) * 4, y, Z - 22, 0), 'med', nm());
    // houses along the side street
    for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -82 + i * 23 + (i > 3 ? 3 : 0); if (Math.abs(z) < 14) continue; const x = this.resX + sx * 16.5; this.house(new Site(this, X + x, y, Z + z, sx > 0 ? 3 : 1)); }
    // street clutter
    const j = new Kit(); for (const dz of [-1, 1]) for (const dx of [-60, -46, 46, 60]) this.lamp(j, X + dx, y, Z + dz * 6.6, dz > 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const dz of [-70, -35, 35, 70]) this.lamp(j, X + this.resX + 5.3, y, Z + dz, Math.PI);
    this.show(j.mesh(), 420);
    for (let i = 0; i < 9; i++) { const s = this.segs.slice(-7)[Math.floor(R() * 7)], u = .15 + R() * .7, vx = s[2] - s[0], vz = s[3] - s[1], l = Math.hypot(vx, vz), o = R() < .5 ? 3 : -3; this.wreck(s[0] + vx * u - vz / l * o, s[1] + vz * u + vx / l * o, Math.atan2(vx, vz) + (R() - .5) * .5); }
  }
  round(x, z, r, y0, y1, extra) { return this.solid(x - r, y0, z - r, x + r, y1, z + r, {r, cx: x, cz: z, ...extra}); }
  lamp(k, x, y, z, a = 0) { k.push(x, y, z, 0, a, 0); PR.lampPost(k); k.pop().as('plain'); this.round(x, z, .16, y, y + 5); this.lamps.push([x + Math.cos(a) * .95, y + 5.68, z - Math.sin(a) * .95]); }
  // ---------- buildings, drawn facing +z ----------
  shop(s, kind, who) {
    const R = this.R, W = 20, D = 15, H = 4.4, col = {auto: '#c0674a', guns: '#8a7a62', food: '#d8b27a', tech: '#7f98a8', wear: '#b8806a', med: '#cfd8d4', shut: WALLS[Math.floor(R() * WALLS.length)]}[kind], trim = '#f3ead6', PI = Math.PI;
    s.sf = 'brick'; s.in = {auto: '#c9c6ba', guns: '#b9a680', food: '#e9e2cc', tech: '#c6d2d2', wear: '#e0c9b4', med: '#dfe8e4', shut: '#d9cfb8'}[kind]; s.garage = kind === 'auto'; s.floor(W, D, {auto: '#8d8a88', guns: '#a07a55', food: '#ddd4be', tech: '#b9b3a8', wear: '#a07a55', med: '#d3dcd8', shut: '#a79a88'}[kind], kind === 'food' || kind === 'tech' || kind === 'med' ? 'tile' : kind === 'auto' ? 'soft' : 'planks'); s.walls(W, D, H, col, {door: kind === 'shut' ? 0 : 3.4, win: kind === 'shut' ? 2 : 1, dx: kind === 'auto' ? 5.5 : 0, bay: kind === 'auto' ? 6 : 0});
    s.box(0, H, 0, W + .1, .35, D + .1, '#6b6470', 1); s.box(0, H + .3, D / 2 + .1, W + .3, 1.5, .35, col, 0, 'brick'); for (const [x, z, w, d, h] of [[0, D / 2 + .1, W + .5, .5, 1.8], [0, -D / 2, W + .5, .4, .85], [-W / 2, 0, .4, D + .3, .85], [W / 2, 0, .4, D + .3, .85]]) { if (h < 1) s.box(x, H + .3, z, w - .12, .55, d - .1, col, 0, 'brick'); s.box(x, H + h, z, w, .12, d, trim, 0, 'soft'); } s.box(0, H - .1, D / 2 + .08, W + .3, .3, .3, trim, 0, 'soft');
    s.prop('backDress', 0, -D / 2 - .14, PI, 0, R); s.solidBox(3.2, -D / 2 - .6, 1.3, .9, .18); s.prop('rooftop', R() * 10 - 5, -3, 0, H + .35); s.prop('dumpster', W / 2 - 3.5, -D / 2 - 1.5, PI, 0, ['#3f6b4f', '#4f6378', '#7a5a3f'][Math.floor(R() * 3)]); s.solidBox(W / 2 - 3.5, -D / 2 - 1.5, 2.1, 1.3, 1.2); if (R() < .6) s.prop('bin', -W / 2 + 2, -D / 2 - 1);
    const title = {auto: `${who}'s Auto`, guns: `${who}'s Guns`, food: `${who}'s Market`, tech: `${who}'s Electronics`, wear: `${who}'s Outfitters`, med: `${this.town.n} Clinic`, shut: ['Diner', 'Barber', 'Laundry', 'Books'][Math.floor(R() * 4)]}[kind], sub = {auto: 'Parts and repair', guns: 'Ammo, tackle, hunting', food: 'Fresh, mostly', tech: 'TV, radio, computers', wear: 'Clothes, boots and packs', med: 'Walk in, no appointment', shut: 'Closed until further notice'}[kind];
    s.sign(title, 9, 1.3, 0, H + 1.05, D / 2 + .36, {auto: '#8d2f2a', guns: '#33402f', food: '#2f6b4f', tech: '#26415f', wear: '#6a3a5a', med: '#a8323a', shut: '#4a4650'}[kind], '#f6ecd2', sub); s.box(0, H + .34, D / 2 + .3, 9.2, 1.42, .08, '#33363f', 0, 'metal');
    if (kind !== 'shut') s.awning(kind === 'auto' ? 5.5 : 0, D / 2 + .15, kind === 'auto' ? 7.4 : 18.4, {auto: '#c8433a', guns: '#4f6a4a', food: '#c8433a', tech: '#3f6f9a', wear: '#8a4a74', med: '#c8433a'}[kind], trim);
    this.shops.push({kind, n: title, x: s.w(0, 0)[0], z: s.w(0, 0)[1]});
    if (kind === 'auto') {
      s.shelf(-9.2, -4, 1, 'partshelf'); s.shelf(-9.2, 0, 1, 'partshelf'); s.shelf(-5, -6.7, 0, 'bulkrack'); s.shelf(-.5, -6.7, 0, 'bulkrack'); s.chest(4, -6.6, 'toolbox', 'toolChest'); s.chest(9.0, 1.5, 'toolbox', 'toolChest', -1); s.counter(6.5, -3.2, 4, 'register'); s.shelf(9.2, -4.6, 1, 'partshelf');
      s.prop('stain', -3.2, 1.0, .4, .062, 1.1); s.prop('stain', 1.6, 4.4, 2, .062, .6); s.prop('hoseReel', 9.72, 3.4, -PI / 2, 1.7); s.prop('drum', 8.9, 5.6, 0); s.prop('drum', 9.2, 6.5, 1); s.solidBox(9.1, 6.1, .8, 1.6, .95); s.prop('lift', -3.2, .6); for (const x of [-4.75, -1.65]) s.solidBox(x, .6, .5, .6, 2.6); s.wreckProp(-3.2, 1.62, .6); for (let i = 0; i < 3; i++) s.prop('tyrePile', -8.6 + i * .1, 4.6 + i * .85, i, 0, 2 + (i * 2 + 1) % 3); s.solidBox(-8.5, 5.4, .8, 2.6, 1);
    } else if (kind === 'guns') {
      s.counter(-3, -3, 9, 'register', 1); s.case(-7, -6.95, 'guncase'); s.case(-2.5, -6.95, 'guncase'); s.shelf(2.5, -6.7, 0, 'gunshelf'); s.chest(6, -6.6, 'ammobox', 'crateBox'); s.chest(9.1, -4.5, 'ammobox', 'crateBox', -1); s.shelf(9.2, .5, 1, 'gunshelf'); s.shelf(-9.2, 1.5, 1, 'gunshelf'); s.chest(8.9, 5.5, 'safe', 'safe', -1); s.shelf(5.2, 1.4, 1, 'gunshelf', 3.2, 1); s.shelf(-5.4, 2.2, 1, 'gunshelf', 3.2, 1); s.dummy(-8.2, 5.9, 'fatigues', 'chestrig', 'combathelm', .3); s.dummy(7.0, 6.0, 'flannel', 0, 'boonie', -.3); s.prop('crateBox', 3.1, 5.6, .5); s.solidBox(3.1, 5.6, 1.1, 1, .6);
    } else if (kind === 'food') {
      for (const x of [-6, -2, 2]) s.shelf(x, -1.6, 1, 'foodshelf', 4.5, 1); s.shelf(-9.2, -2, 1, 'foodshelf'); for (const x of [-6, -3.6, -1.2]) s.fridge(x, -6.8, 'fridge'); s.shelf(4.5, -6.7, 0, 'medshelf'); s.shelf(8, -6.7, 0, 'medshelf'); s.counter(7, 2.5, 3.6, 'register'); s.shelf(-9.2, 3, 1, 'snackrack'); s.prop('produceBin', -5.6, 4.0); s.solidBox(-5.6, 4.0, 1.5, 1.1, .9); s.prop('produceBin', -3.6, 4.0); s.solidBox(-3.6, 4.0, 1.5, 1.1, .9); s.prop('trolley', 3.2, 4.9, -.5); s.solidBox(3.2, 4.9, .7, .9, 1); s.prop('trolley', 3.9, -2.4, 2.6); s.solidBox(3.9, -2.4, .7, .9, 1); for (let i = 0; i < 3; i++) s.prop('trolley', -8.9 + i * .06, 5.6 + i * .32, PI); s.solidBox(-8.9, 5.9, .7, 1.7, 1);
    } else if (kind === 'tech') {
      s.counter(-5, 0, 5, 'display'); s.counter(4.5, 0, 5, 'display'); s.counter(0, -3, 4, 'register'); s.shelf(-9.2, -4, 1, 'display'); s.shelf(9.2, 0, 1, 'display'); s.case(-4, -6.95, 'techcage'); s.chest(1, -6.6, 'stockbox', 'carton');  s.chest(8.6, -6.4, 'stockbox', 'carton'); for (const [x, z, a] of [[-9, 3.5, 1.57], [9, 4.5, -1.57]]) { s.prop('tv', x, z, a); s.solidBox(x, z, .6, 1.3, 1.1); } s.prop('tvStack', -5.6, 5.5, PI - .3); s.solidBox(-5.6, 5.5, 1.9, .7, 1.2); s.prop('tvStack', 5.8, 5.8, PI + .3); s.solidBox(5.8, 5.8, 1.9, .7, 1.2); s.shelf(4.6, -6.7, 0, 'display', 3.0) ;
    } else if (kind === 'wear') {
      for (const [x, z] of [[-6, -3.4], [-6, .8], [-1.6, -3.4], [-1.6, .8]]) s.rail(x, z, 3.2, 'rack'); s.shelf(-7, -6.7, 0, 'folded'); s.shelf(-3, -6.7, 0, 'packshelf'); s.shelf(1, -6.7, 0, 'packshelf'); s.shelf(9.2, -4, 1, 'packshelf'); s.counter(6.4, 1.6, 3.4, 'register'); s.prop('mirror', 5.2, -7.1); s.prop('trybench', 5.2, -4.4, PI); s.solidBox(5.2, -4.4, 1.2, .45, .5); s.prop('booth', 8.4, -6.8); s.solidBox(7.78, -6.8, .1, 1.1, 2.1); s.solidBox(9.02, -6.8, .1, 1.1, 2.1); s.round(3.0, 3.9); s.round(-4.4, 4.6); s.dummy(-7.6, 6.2, 'denimjacket', 'bag1', 'cowboy', .25); s.dummy(-6.0, 6.3, 'puffer', 0, 'beanie', -.1); s.dummy(6.2, 6.3, 'coat', 0, 'fedora', .1); s.dummy(7.8, 6.2, 'hoodie', 'sling', 'cap', -.3);
    }
    else if (kind === 'med') {
      const PI2 = PI / 2, wall = (x0, z0, x1, z1) => s.box((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.abs(x1 - x0) || .14, 3.0, Math.abs(z1 - z0) || .14, '#dfe8e4', 1, 'soft'); s.counter(-5, 2.4, 4, 'register'); s.shelf(-9.2, -1, 1, 'medshelf'); s.shelf(-5.5, -6.7, 0, 'medshelf'); s.chest(-1.6, -6.7, 'medcase', 'medCabinet'); wall(0, -7.2, 0, -2.2); wall(0, -.6, 0, 2.6); wall(3.6, -2.4, 9.7, -2.4); wall(0, 2.6, 5.6, 2.6);
      for (const x of [2.6, 5.4, 8.2]) { s.prop('bed', x, -5.8, 0, 0, '#9fc4c8'); s.solidBox(x, -5.8, 1.6, 2.1, .55); } s.chest(1.0, -4.3, 'medcase', 'medCabinet', 1); s.chest(9.2, -.4, 'medcase', 'medCabinet', -1); s.chest(9.2, 1.4, 'medcase', 'medCabinet', -1); s.shelf(4.4, 2.2 - .35, 0, 'medshelf', 2.6); for (let i = 0; i < 4; i++) { s.prop('chair', 3.6 + i * .9, 6.4, PI); s.solidBox(3.6 + i * .9, 6.4, .5, .5, .8); }
    }
    if (kind !== 'shut') { s.mess(W - 2, D - 2, 26, kind); for (let i = 0; i < 7; i++) { const e = i % 3, sl = [[-6.4, 0.4, 5.6], [-4, 1.6], [-3.4, 2.8]][e], u = sl[Math.floor(i / 3) % sl.length] + (R() - .5) * 1.2; if (R() < .15) continue; e ? s.prop('poster', (e > 1 ? 1 : -1) * (W / 2 - .29), u, e > 1 ? -PI / 2 : PI / 2, 2.35 + R() * .5, i, kind) : s.prop('poster', u, -D / 2 + .3, 0, 2.6 + R() * .4, i, kind); } }
    if (kind !== 'shut' && kind !== 'auto') for (let i = 0; i < 5; i++) { const x = -8.1 + Math.floor(R() * 27) * .6, z = -5.4 + Math.floor(R() * 18) * .6; s.box(x, H - .165, z, .59, .03, .59, '#2a2830'); if (i < 2) { s.prop('tileFall', x, z, R() * 6, .04); s.prop('cable', x, z, R() * 6, H - .16, i); } }
    if (kind !== 'shut') { this.inside.push(s.w(0, 2), s.w(kind === 'food' ? 0 : kind === 'med' ? -3 : -6, -4.2)); if (kind === 'wear') this.inside.push(s.w(3, -1)); if (kind === 'guns') this.inside.push(s.w(5, -2), s.w(-6, 3)); if (R() < .6) this.inside.push(s.w(5, 4)); }
    s.done();
  }
  gas(s, who, spot) {
    const W = 14, D = 10, H = 3.6, off = -4, t = this.town, R = this.R; this.rects.push([...s.w(0, 6), s.r % 2 ? 30 : 34, s.r % 2 ? 34 : 30]); { const [a, b] = s.w(-13, 12), [c, d] = s.w(-13, 23), [e, f] = s.w(13, 12), [g, h] = s.w(13, 23); this.segs.push([a, b, c, d, 3.2], [e, f, g, h, 3.2]); }
    for (const [x, z, a] of [[-11.5, 1, .1], [11.6, -3, 1.5]]) if (R() < .75) { const p = s.w(x, z); this.wreck(p[0], p[1], s.r * Math.PI / 2 + a); } this.keep.push({k: 'gas', x: s.x, z: s.z, r: 26, n: 2 + Math.floor(R() * 2), posts: [], list: [s.w(3, 6), s.w(-6, 5), s.w(-3, -2)]});
    const S = new Site(this, ...s.w3(0, off), s.r); S.sf = 'siding'; S.floor(W, D, '#ddd4be', 'tile'); S.walls(W, D, H, '#f0e6cf', {door: 2.6, win: 1}); S.box(0, H, 0, W + .6, .4, D + .6, '#c8433a', 1, 'gloss'); S.sign(`${who}'s Gas`, 6.5, 1.15, 0, H + .95, D / 2 + .4, '#c8433a', '#fff3d6', 'Snacks and bait'); S.box(0, H + .32, D / 2 + .22, 6.8, 1.3, .3, '#8d2f2a', 0, 'gloss'); S.prop('rooftop', -3, -2, 0, H + .4);
    S.shelf(-6.3, -1, 1, 'snackrack'); S.fridge(-3.4, -4.4, 'fridge'); S.fridge(-1.2, -4.4, 'fridge'); S.shelf(3.6, -4.3, 0, 'fuelrack'); S.counter(4, 1.2, 3, 'register'); S.shelf(0, -.4, 0, 'snackrack', 3); S.done(); this.inside.push(S.w(-3, 2)); S.prop('dumpster', -W / 2 - 1.6, -2, -Math.PI / 2); S.solidBox(-W / 2 - 1.6, -2, 1.3, 2.1, 1.2); S.done();
    s.box(0, 5, 12, 14, .7, 8, '#f3ead6', 1, 'gloss'); s.box(0, 5.12, 12, 14.12, .3, 8.12, '#c8433a', 0, 'gloss'); s.box(0, 4.98, 12, 13.6, .04, 7.6, '#d9d4c6'); for (const x of [-4, 0, 4]) for (const z of [10.4, 13.6]) s.box(x, 4.94, z, 1.6, .05, .5, '#fff3d6'); { const p = s.w(0, 12); this.canopies.push([p[0], s.y, p[1], s.r % 2]); } S.prop('iceChest', 4.6, D / 2 + .7); S.solidBox(4.6, D / 2 + .7, 1.6, .8, 1.15); for (const x of [-2.6, 2.6]) for (const z of [9.9, 14.1]) { s.prop('bollard', x, z); s.solidBox(x, z, .2, .2, 1); } S.done(); for (const x of [-5.5, 5.5]) { s.box(x, 0, 12, .42, 5, .42, '#f3ead6', 1, 'gloss'); s.box(x, 0, 12, .62, .9, .62, '#c8433a', 0, 'gloss'); }
    for (const x of [-2.6, 2.6]) { s.box(x, 0, 12, 1.4, .2, 3, '#a9a39c', 0, 'soft'); s.prop('pump', x, 12, Math.PI / 2 * Math.sign(x), .18); s.solidBox(x, 12, .7, .85, 2.1); const p = s.w(x, 12); this.pumps.push({x: p[0], z: p[1], y: s.y, fuel: 18 + Math.round(this.R() * 20)}); }
    s.box(9.5, 0, 14, .3, 6, .3, '#7b838a', 1, 'metal'); s.sign('GAS', 2.6, 1.6, 9.5, 6.2, 14.27, '#c8433a', '#fff3d6'); s.box(9.5, 5.3, 14, 2.8, 1.8, .4, '#8d2f2a', 0, 'gloss'); s.sign('REG 1.19', 2.2, .7, 9.5, 4.85, 14.2, '#f3ead6', '#26303a'); s.box(9.5, 4.45, 14, 2.4, .8, .3, '#33363f', 0, 'metal'); s.done(); this.shops.push({kind: 'gas', n: `${who}'s Gas`, x: s.w(0, 0)[0], z: s.w(0, 0)[1]});
  }
  house(s) {
    const PI2 = Math.PI / 2, R = this.R, W = 11, D = 9.5, H = 3.2, col = WALLS[Math.floor(R() * WALLS.length)], roof = ROOFS[Math.floor(R() * ROOFS.length)], open = R() < .72, m = R() < .5 ? 1 : -1;
    s.sf = 'siding'; s.in = ['#e2d3b4', '#c9d3c0', '#d9c0a8', '#c6d0d6'][Math.floor(R() * 4)]; s.floor(W, D, '#a9805a', 'planks'); s.walls(W, D, H, col, {door: open ? 1.2 : 0, win: open ? 1 : 2, dx: m * 1.5, sideWin: 1, backWin: -m * 2.9, lit: !open && R() < .75, home: ['#3f5a56', '#6a3f38', '#3f4f6a', '#efe6d2'][Math.floor(R() * 4)]}); s.box(0, H, 0, W, .15, D, '#e8dfc8', 1);
    s.roof(W, D, H, roof, col); s.box(m * -3, H + .8, -1.5, .8, 2.75, .8, '#a5604c', 0, 'brick'); s.box(m * -3, H + 3.5, -1.5, .95, .14, .95, '#8d8a86', 0, 'soft'); s.prop('pipeStub', m * 2.6, -2.6, 0, H + 1.2);
    s.box(m * 1.5, 0, D / 2 + 1, 3.4, .18, 2, '#a9815a', 0, 'wood'); s.box(m * 1.5, 0, D / 2 + 2.2, 1.7, .1, .45, '#a9815a', 0, 'wood'); for (const x of [-1.5, 1.5]) { s.box(m * 1.5 + x, .18, D / 2 + 1.8, .15, 2.6, .15, '#f3ead6', .6, 'soft'); s.box(m * 1.5 + x, .18, D / 2 + 1.8, .24, .22, .24, '#f3ead6', 0, 'soft'); s.box(m * 1.5 + x, 2.6, D / 2 + 1.8, .24, .16, .24, '#f3ead6', 0, 'soft'); for (const h of [.35, .95]) s.box(m * 1.5 + x, h, D / 2 + 1, .06, .07, 1.6, '#f3ead6', 0, 'soft'); for (let i = 0; i < 6; i++) s.box(m * 1.5 + x, .36, D / 2 + .35 + i * .25, .035, .6, .035, '#f3ead6', 0, 'soft'); } s.prop('porchRoof', m * 1.5, D / 2 + 1.1, 0, 2.78, roof);
    if (R() < .7) { s.prop('chair', m * 2.7, D / 2 + .75, -m * .4, .18); } for (const x of [-W / 2 + 1, -m * 1.2, W / 2 - .9]) if (R() < .8) { const q = s.w(x, D / 2 + .85); this.bushes.push([q[0], q[1], .7 + R() * .35]); }
    const drv = s.w(m * -3.4, D / 2 + 4); this.rects.push([drv[0], drv[1], s.r % 2 ? 9 : 3.4, s.r % 2 ? 3.4 : 9]); const pth = s.w(m * 1.5, D / 2 + 5); this.rects.push([pth[0], pth[1], s.r % 2 ? 6 : 1.4, s.r % 2 ? 1.4 : 6]);
    if (R() < .55) { const c = s.w(m * -3.4, D / 2 + 4.5); this.wreck(c[0], c[1], s.r * Math.PI / 2 + (R() < .5 ? 0 : Math.PI)); }
    for (let i = 0; i < 10; i++) if (R() < .85) { const p = s.w(-8.1 + i * 1.8, -D / 2 - 4); this.fence(p[0], p[1], s.r % 2); }
    for (const q of [-9, 9]) { for (let i = 0; i < 4; i++) if (R() < .85) { const p = s.w(q, -D / 2 - 3.1 + i * 1.8); this.fence(p[0], p[1], !(s.r % 2)); } for (const o of [.9, 2.7]) if (R() < .9) { const p = s.w(q - Math.sign(q) * o, -D / 2 + 3.2); this.fence(p[0], p[1], s.r % 2); } }
    s.prop('wallLamp', m * 1.5 + .95, D / 2 + .16, 0, 1.95); s.sign(String(100 + Math.floor(R() * 899)), .34, .2, m * 1.5 - .95, 1.75, D / 2 + .19, '#f3ead6', '#26303a');
    const mb = s.w(m * 3.4, D / 2 + 7.6); this.breaks.push({k: 'mail', x: mb[0], z: mb[1], ry: s.r * Math.PI / 2});
    const bn = s.w(m * -5.8, D / 2 - 2); this.breaks.push({k: 'bin', x: bn[0], z: bn[1], ry: 0});
    if (open) {
      // rooms: living and dining in front, bedroom and bath behind, kitchen in the corner
      const c = s.in, B = -D / 2 + .25, w = (x0, z0, x1, z1, y0 = 0, y1 = H - .1) => { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, a = Math.abs(x1 - x0), b = Math.abs(z1 - z0), al = a > b; s.box(X, y0, Z, al ? a : .14, y1 - y0, al ? .14 : b, c, 1, 'soft'); if (!y0) s.box(X, .05, Z, al ? a : .17, .12, al ? .17 : b, '#f3ead6', 0, 'soft'); }, zp = -1.1;
      w(-m * 5.25, zp, -m * 1.1, zp); w(m * .1, zp, m * .9, zp); w(m * 2.1, zp, m * 2.42, zp); w(m * .4, B, m * .4, zp - .07); w(m * 2.35, B, m * 2.35, zp - .07); for (const x of [-m * .5, m * 1.5]) { w(x - .6, zp, x + .6, zp, 2.05); s.prop('doorFrame', x, zp, 0, .05, 1.2, 2.0, .14); s.prop('doorLeaf', x - .56, zp - .08, x === m * 1.5 ? 1.7 : 1.85, .06, 1.1, 1.98, '#cdc4ae'); }
      s.chest(m * 3.55, -4.27, 'cabinet', 'kitchen'); s.fridge(m * 4.92, -2.7, 'fridge', 0, -m);
      s.prop('bed', -m * 2.9, -3.5, 0, 0, ['#b8493c', '#4a7a9a', '#5f8a5a', '#8a6a9a'][Math.floor(R() * 4)]); s.solidBox(-m * 2.9, -3.5, 1.6, 2.1, .55); if (R() < .6) s.chest(-m * 5.0, -3.5, 'dresser', 'dresser', m); if (R() < .75) s.chest(-m * .02, -3.6, 'wardrobe', 'wardrobe', -m); s.prop('rug', -m * 2.9, -1.9, 0, .06, '#6a7a86');
      s.prop('tub', m * 1.37, -4.2); s.solidBox(m * 1.37, -4.2, 1.6, .72, .55); s.prop('toilet', m * 1.86, -3.2, -m * PI2); s.solidBox(m * 1.88, -3.2, .6, .45, .5); if (R() < .6) s.chest(m * .74, -2.1, 'bath', 'medCabinet', m); s.box(m * 1.37, .055, -2.86, 1.8, .012, 3.4, '#dfe5e2', 0, 'tile');
      const sx = -m * 3.1; s.prop('sofa', sx, 3.72, Math.PI, 0, ['#6f7f9a', '#9a6a4a', '#6a8a72'][Math.floor(R() * 3)]); s.solidBox(sx, 3.72, 2.2, .9, .8); s.prop('rug', sx, 1.7, 0, .06, ['#8a4438', '#3f5a6a', '#6a6a44'][Math.floor(R() * 3)]); s.prop('tv', sx, -.72); s.solidBox(sx, -.72, 1.3, .5, 1);
      s.prop('table', m * 3.7, 2.2); s.solidBox(m * 3.7, 2.2, 1.5, .9, .78); s.prop('chair', m * 3.7, 1.35, 0); s.prop('chair', m * 3.3, 3.1, Math.PI + .3); s.goods(m * 3.7, .79, 2.2, 1.1, .5, ['beans', 'coffee', 'water', 'whiskey'], .4);
      if (R() < .4) s.chest(-m * 4.95, 1.75, 'toolbox', 'toolChest', m); if (R() < .16) s.chest(-m * 4.95, -1.7, 'safe', 'safe', m);
      s.mess(W - 2, D - 2, 10, 'home'); for (const [x, z, a] of [[-m * 4.6, zp + .08, 0], [m * (W / 2 - .29), 3.0, -m * PI2], [-m * (W / 2 - .29), -2.4, m * PI2]]) if (R() < .7) s.prop('picture', x, z, a, 1.75, Math.floor(R() * 4)); if (R() < .75) this.inside.push(s.w(-m * 3, 1.5)); if (R() < .4) this.inside.push(s.w(m * 3.5, -1.6)); if (R() < .3) this.inside.push(s.w(-m * 1.2, -1.9));
    }
    s.done();
  }
  fence(x, z, r) { this.breaks.push({k: 'fence', x, z, ry: r ? Math.PI / 2 : 0}); }
  // ---------- cars left behind ----------
  wreck(x, z, yaw) {
    for (const q of this.wrecks) if (Math.hypot(q.x - x, q.z - z) < 5.6) return;
    const m = this.carMesh(), y = this.h(x, z); m.position.set(x, y, z); m.rotation.y = yaw; m.visible = false; this.scene.add(m);
    const w = {x, z, yaw, m, vx: 0, vz: 0, s: [this.round(x, z, 1.25, y, y + 1.5, {wreck: 1})]}; w.s[0].w = w; this.wrecks.push(w); this.placeWreck(w);
    if (this.R() < .75) { w.box = this.addBox('trunk', x - Math.sin(yaw) * 2.6, y, z - Math.cos(yaw) * 2.6, .8); }
  }
  carMesh() { const C = this.cars = this.cars || []; if (C.length < 14) { const k = new Kit(); PR.car(k, this.R); C.push(k.geo(1)); } const m = new THREE.Mesh(C.length < 14 ? C[C.length - 1] : C[Math.floor(this.R() * 14)], paint); m.castShadow = m.receiveShadow = true; return m; }
  placeWreck(w) { // two circles, front and back
    for (const s of w.s) this.unsolid(s); const y = this.h(w.x, w.z); w.s = [1, -1].map(q => { const s = this.round(w.x + Math.sin(w.yaw) * q * 1.15, w.z + Math.cos(w.yaw) * q * 1.15, 1.02, y - .5, y + 1.4, {wreck: 1}); s.w = w; return s; });
    w.m.position.set(w.x, y, w.z); w.m.rotation.y = w.yaw; if (w.box) { w.box.x = w.x - Math.sin(w.yaw) * 2.6; w.box.z = w.z - Math.cos(w.yaw) * 2.6; w.box.y = y; }
  }
  addBox(kind, x, y, z, h = 1) { const b = {kind, n: BOXES[kind].n, x, y: y + h, z, g: null, seen: 0, lock: BOXES[kind].lock}; this.boxes.push(b); return b; }
  open(b) { if (!b.g) { b.g = b.fill ? b.fill() : rollBox(b.kind, Math.random); if (b.part) { const it = make(b.part); if (!add(b.g, it)) { b.g.h += 2; b.g.w = Math.max(b.g.w, 2); add(b.g, it); } } for (const i of b.g.items) i.hid = 1; } return b.g; }
  // ---------- trees, rocks, poles ----------
  nature() {
    const R = this.R, p = this.pal, col = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
    const kit = f => { const k = new Kit(); f(k); return k.geo(); }, Ls = [PR.leafy(R), PR.leafy(R, 3)], oakHi = Ls.map(f => kit(k => f(k, p.trunk))), pineHi = kit(k => PR.pineTree(k, p.trunk)), oakLo = Ls.map(f => kit(k => { k.as('wood').add('cyl6', 0, 1.3, 0, .4, 2.8, .4, p.trunk).as('leaf'); for (const [x, y, z, q] of f.P) k.add('ball', x, y, z, q * 2, q * 1.72, q * 2, '#ffffff', x, y, z); })), pineLo = kit(k => { k.as('wood').add('cyl6', 0, .9, 0, .4, 2, .4, p.trunk).as('leaf'); for (let t = 0; t < 6; t++) k.add('cone', 0, 1.95 + t * .98, 0, 3.5 - t * .52, 1.5 - t * .08, 3.5 - t * .52, '#ffffff', 0, t); });
    const spots = [[], [], []]; let guard = 0;
    this.parkTrees.concat(this.garden || []).forEach((q, i) => spots[1 + i % 2].push(q));
    while (spots[0].length + spots[1].length + spots[2].length < p.trees && guard++ < 60000) { const x = (R() - .5) * (SIZE - 14), z = (R() - .5) * (SIZE - 14); if (this.fbm(x / 90 + 50, z / 90) < .4 + R() * .16 || this.road(x, z) < 5.9 || this.built(x, z, 7)) continue; spots[R() < p.pine ? 0 : R() < .5 ? 1 : 2].push([x, z]); }
    this.trees = []; this.treeIM = [[pineLo, pineHi], [oakLo[0], oakHi[0]], [oakLo[1], oakHi[1]]].map((g, t) => g.map((q, h) => { const im = new THREE.InstancedMesh(q, paint, Math.max(1, h ? Math.min(120, spots[t].length) : Math.min(1500, spots[t].length))); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(im.count * 3), 3); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.scene.add(im); return im; }));
    spots.forEach((l, t) => l.forEach(([x, z]) => { const s = (.8 + R() * .7) * (p.dry && t ? .62 : 1), y = this.h(x, z), c = col.set(p.leaf[Math.floor(R() * 3)]).getHex(), o = {t, x, z, s, c, rgb: [col.r, col.g, col.b], m: M.compose(V.set(x, y - .15, z), Q.setFromEuler(E.set(0, R() * 6.3, 0)), S.set(s, s * (.9 + R() * .3), s)).toArray()}; this.round(x, z, .22 * s, y - 1, y + 6, {tree: o}); this.trees.push(o); }));
    const inst = (g, n) => { const im = new THREE.InstancedMesh(g, paint, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.scene.add(im); return im; };
    { const nb = 1500, im = inst(kit(k => { k.as('leaf'); for (const [x, y, z, q] of [[0, .4, 0, 1.08], [.42, .3, .12, .8], [-.4, .28, -.1, .84], [.05, .3, .4, .72]]) k.add('ball', x, y, z, q, q * .86, q, '#ffffff', x, y, z); }), nb), hi = inst(kit(k => PR.bush(k)), 40); hi.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(120), 3); hi.count = 0; this.bushIM = [im, hi]; let n = 0, g2 = 0; const put = (x, z, s) => { M.compose(V.set(x, this.h(x, z) - .06, z), Q.setFromEuler(E.set(0, R() * 6.3, 0)), S.set(s, s * (.8 + R() * .4), s)); im.setMatrixAt(n, M); im.setColorAt(n++, col.set(p.leaf[Math.floor(R() * 3)])); }; for (const b of this.bushes) if (n < nb) put(...b); while (n < Math.min(nb, this.bushes.length + 900) && g2++ < 26000) { const x = (R() - .5) * (SIZE - 24), z = (R() - .5) * (SIZE - 24); if (this.road(x, z) < 3 || this.built(x, z, 5) || this.fbm(x / 60 + 9, z / 60) < .46) continue; put(x, z, .8 + R() * 1.1); } im.count = n; this.bushAll = Array.from({length: n}, (_, i) => ({m: im.instanceMatrix.array.slice(i * 16, i * 16 + 16), c: im.instanceColor.array.slice(i * 3, i * 3 + 3)})); }
    { const list = []; let g3 = 0; while (list.length < 950 && g3++ < 16000) { const x = (R() - .5) * (SIZE - 24), z = (R() - .5) * (SIZE - 24); if (this.road(x, z) < 5.9 || this.built(x, z, 6)) continue; const s = .5 + R() * R() * 3, y = this.h(x, z); if (s > 1) this.round(x, z, s * .5, y - 1, y + s * .7); list.push({x, z, m: M.compose(V.set(x, y - .1, z), Q.setFromEuler(E.set(R() * .3, R() * 6, 0)), S.set(s, s * (.8 + R() * .4), s)).toArray(), c: col.set(p.rock).toArray()}); } this.lot('rock', kit(k => PR.boulder(k)), 430, list); }
  }
  // ---------- many copies of one thing ----------
  // near geometry within r, an optional simpler one beyond that out to far
  lot(name, geo, r, list = [], lo, far = 0) { const mk = g => { const im = new THREE.InstancedMesh(g, paint, 16); im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.scene.add(im); return im; }; return this.scat[name] = {hi: mk(geo), lo: lo && mk(lo), r, far, list}; }
  // put one down. o may carry: off (gone), c (tint)
  put(name, x, y, z, ry = 0, sc = 1, rx = 0, rz = 0) { const o = {x, z, y, m: PM.compose(PV.set(x, y, z), PQ.setFromEuler(PE.set(rx, ry, rz, 'YXZ')), PS.set(sc, sc, sc)).toArray()}; this.scat[name].list.push(o); return o; }
  fill(x, z) {
    for (const n in this.scat) { const q = this.scat[n], near = [], fr = [], R = Math.max(q.r, q.far); for (const o of q.list) { if (o.off) continue; const dx = o.x - x, dz = o.z - z; if (Math.abs(dx) > R || Math.abs(dz) > R) continue; const d = Math.hypot(dx, dz); if (d < q.r) near.push(o); else if (q.lo && d < q.far) fr.push(o); }
      for (const [k, l] of [['hi', near], ['lo', fr]]) { let im = q[k]; if (!im) continue; if (l.length > im.instanceMatrix.count) { const m = new THREE.InstancedMesh(im.geometry, im.material, Math.ceil(l.length * 1.35) + 8); m.castShadow = im.castShadow; m.receiveShadow = true; m.frustumCulled = false; this.scene.remove(im); im.dispose(); this.scene.add(m); im = q[k] = m; } const A = im.instanceMatrix.array; let tint = 0; l.forEach((o, i) => { A.set(o.m, i * 16); tint = tint || o.c; }); if (tint) { if (!im.instanceColor) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3), 3); l.forEach((o, i) => im.instanceColor.array.set(o.c || [1, 1, 1], i * 3)); im.instanceColor.needsUpdate = true; } im.count = l.length; im.visible = l.length > 0; im.instanceMatrix.needsUpdate = true; } }
  }
  built(x, z, m = 0) { return this.spots.some(q => q.k === 'convoy' && Math.hypot(q.x - x, q.z - z) < 17 + m) || this.pois.some(q => Math.abs(x - q.x) < q.w + m && Math.abs(z - q.z) < q.d + m) || this.pads.some(q => q.s && Math.abs(x - q.x) < q.w + m - 3 && Math.abs(z - q.z) < q.d + m - 3); }
  // full trees close by, light ones further off. Shelf stock is only drawn when you are near enough to see it
  detail(x, z) {
    if (Math.hypot(x - (this.dx ?? 1e9), z - (this.dz ?? 1e9)) < 5 && !this.stale) return; this.dx = x; this.dz = z; this.stale = 0; this.fill(x, z); for (const q of this.shown) q.m.visible = Math.abs(q.x - x) < q.r && Math.abs(q.z - z) < q.r && Math.hypot(q.x - x, q.z - z) < q.r; for (const w of this.wrecks) w.m.visible = Math.hypot(w.x - x, w.z - z) < 230; for (const g of this.gt) { const d = Math.hypot(Math.max(0, Math.abs(g.x - x) - 128), Math.max(0, Math.abs(g.z - z) - 128)), l = d < 110 ? 0 : d < 280 ? 1 : 2; g.m.visible = d < 560; if (l !== g.l) { g.l = l; g.m.geometry.setIndex(this.gix[l]); } } const n = [[0, 0], [0, 0], [0, 0]], I = this.treeIM;
    for (const o of this.trees) { if (o.dead) continue; const d = Math.hypot(o.x - x, o.z - z); if (d > 500) continue; let h = d < 62 ? 1 : 0; if (h && n[o.t][1] >= I[o.t][1].instanceMatrix.count) h = 0; if (!h && n[o.t][0] >= I[o.t][0].instanceMatrix.count) continue; const im = I[o.t][h], i = n[o.t][h]++; im.instanceMatrix.array.set(o.m, i * 16); im.instanceColor.array.set(o.rgb, i * 3); }
    I.forEach((a, t) => a.forEach((im, h) => { im.count = n[t][h]; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; }));
    { const [lo, hi] = this.bushIM; let a = 0, b = 0; for (const q of this.bushAll) { const bd = Math.hypot(q.m[12] - x, q.m[14] - z); if (bd > 260) continue; const near = b < 40 && bd < 34, im = near ? hi : lo, i = near ? b++ : a++; im.instanceMatrix.array.set(q.m, i * 16); im.instanceColor.array.set(q.c, i * 3); } lo.count = a; hi.count = b; for (const im of [lo, hi]) im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; }
    if (!this.shelfIM) { const by = {}; for (const q of this.stock) (by[q[0]] = by[q[0]] || []).push(q[1]); this.shelfIM = Object.entries(by).filter(([id]) => stockGeo(id)).map(([id, l]) => { const im = new THREE.InstancedMesh(stockGeo(id), paint, Math.min(l.length, 700)); im.receiveShadow = true; im.frustumCulled = false; im.l = l; this.scene.add(im); return im; }); }
    for (const im of this.shelfIM) { let k = 0; for (const m of im.l) if (k < im.instanceMatrix.count && Math.abs(m[12] - x) < 27 && Math.abs(m[14] - z) < 27) im.instanceMatrix.array.set(m, 16 * k++); im.count = k; im.visible = k > 0; im.instanceMatrix.needsUpdate = true; }
  }
  inTown(x, z, m = 0) { return Math.abs(x - this.town.x) < this.TW + m && Math.abs(z - this.town.z) < this.TD + m; }
  roadside() {
    const R = this.R, k = new Kit();
    for (const [n, q] of this.roads.entries()) { const r = q.p; if (q.ring) continue;
      for (let i = 4; i < r.length - 4; i++) {
        const [x, z] = r[i], [a, b] = r[i + 1], l = Math.hypot(a - x, b - z) || 1, nx = -(b - z) / l, nz = (a - x) / l, clear = !this.built(x, z, 26) && !this.pads.some(p => p.s && Math.abs(p.x - x) < p.w + 9 && Math.abs(p.z - z) < p.d + 9);
        if (i % 7 === 0) { const px = x + nx * 8.5, pz = z + nz * 8.5; if (clear && this.road(px, pz) > 1.5) { const o = {k: 'pole', x: px, z: pz, ry: Math.atan2(a - x, b - z)}; this.breaks.push(o); const W = this.wires = this.wires || []; if (this.lastPole) W.push([this.lastPole, o]); this.lastPole = o; } else this.lastPole = null; }
        if (i % 14 === 6 && R() < (q.spoke ? .6 : .45) && i > 8 && i < r.length - 16) { const o = (R() < .5 ? 1 : -1) * (2.4 + R() * 4.5); this.wreck(x + nx * o, z + nz * o, Math.atan2(a - x, b - z) + (R() - .5) * 1.6); }
      } this.lastPole = null;
      if (q.poi) { const p = r[6], d = r[9], l = Math.hypot(d[0] - p[0], d[1] - p[1]) || 1, nx = -(d[1] - p[1]) / l, nz = (d[0] - p[0]) / l, X = p[0] + nx * 8.4, Z = p[1] + nz * 8.4, y = this.h(X, Z), f = Math.atan2(p[0] - d[0], p[1] - d[1]), s = sign(q.poi.n, 5, 1.5, {base: '#4a5638', flats: '#3f5a7a', resort: '#7a4a2f', depot: '#5a5a66'}[q.poi.k], '#f6f3e4', {base: 'Restricted area', flats: 'Apartments', resort: 'Rooms, pool, golf', depot: 'Freight and storage'}[q.poi.k]); s.position.set(X, y + 2.9, Z); s.rotation.y = f; this.show(s, 200); for (const o of [-1.8, 1.8]) k.box(X + Math.cos(f) * o - Math.sin(f) * .1, y - .3, Z - Math.sin(f) * o - Math.cos(f) * .1, .14, 4, .14, '#8d99a0'); }
    }
    for (const g of this.town.gates) { const X = g.x + g.nx * 24, Z = g.z + 8, y = this.h(X, Z), s = sign(this.town.n, 5, 1.8, '#0f5c46', '#f6f3e4', 'Pop. ' + (300 + Math.floor(R() * 900))); s.position.set(X, y + 3, Z); s.rotation.y = g.nx * Math.PI / 2; this.show(s, 220); for (const o of [-1.8, 1.8]) k.box(X - g.nx * .1, y, Z + o, .14, 3.9, .14, '#8d99a0'); }
    for (const e of this.exits) { const y = this.h(e.x, e.z), P = (o, f = 0) => [e.x + (e.dx ? f * -e.dx : o), e.z + (e.dx ? o : f * -e.dz)], B = (o, a, w, h, d, f = 0) => { const p = P(o, f); k.as('gloss').box(p[0], y + a, p[1], e.dx ? d : w, h, e.dx ? w : d, '#ffc93c'); }; e.y = y; for (const o of [-7, 7]) { B(o, -.5, .3, 4.5, .3); const p = P(o); this.lamps.push([p[0], y + 4, p[1]]); this.round(p[0], p[1], .2, y, y + 4); } B(0, 3.8, 14.3, .8, .3); const s = sign('COUNTY LINE', 6, 1.4, '#ffc93c', '#1b1a22', e.n), p = P(0, .3); s.position.set(p[0], y + 4.2, p[1]); s.rotation.y = Math.atan2(-e.dx, -e.dz); this.show(s, 300); }
    this.show(k.mesh(), 5000);
    // things that break when you drive through them
    for (const [n, f, r] of [['fence', 'fencePanel', 170], ['mail', 'mailbox', 110], ['bin', 'bin', 110], ['pole', 'pole', 420]]) { const k = new Kit(); PR[f](k); this.lot(n, k.geo(1), r); } const M = new THREE.Matrix4();
    for (const b of this.breaks) { const n = b.k, y = b.y = this.h(b.x, b.z) + (b.up || 0); b.o = this.put(n, b.x, y, b.z, b.ry); if (b.span5) { const [[x0, z0], [x1, z1]] = b.span5; this.solid(Math.min(x0, x1) - .08, y - .5, Math.min(z0, z1) - .08, Math.max(x0, x1) + .08, y + .12, Math.max(z0, z1) + .08, {brk: b}); continue; } if (n === 'fence') { const w = Math.abs(Math.cos(b.ry)) > .5; this.solid(b.x - (w ? .9 : .05), y, b.z - (w ? .05 : .9), b.x + (w ? .9 : .05), y + 1.1, b.z + (w ? .05 : .9), {brk: b}); } else this.round(b.x, b.z, n === 'pole' ? .18 : .35, y, y + (n === 'pole' ? 7 : 1.1), {brk: b}); }
    { // three sagging lines between poles; a span goes when either pole goes
      { const g2 = new Kit().as('plain'); const pt = (x, u) => [x, 7.38 - 4 * u * (1 - u), u]; const P2 = [], N2 = [], q = .016; for (const x of [-1.2, .4, 1.2]) for (let i = 0; i < 12; i++) { const A = pt(x, i / 12), B = pt(x, (i + 1) / 12), C = [[-q, -q], [q, -q], [0, q]]; for (let e = 0; e < 3; e++) { const [a, b] = C[e], [c, d] = C[(e + 1) % 3]; for (const [p, x1, y1] of [[A, a, b], [B, a, b], [B, c, d], [A, a, b], [B, c, d], [A, c, d]]) { P2.push(p[0] + x1, p[1] + y1, p[2]); N2.push(x1 / q, y1 / q, 0); } } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); g2.geom(o, 0, 0, 0, '#2a2b30'); this.wireGeo = g2.geo(); }
      const L = this.wires || [], sc = this.lot('wire', this.wireGeo, 330); sc.hi.material = paint2; sc.hi.castShadow = false; L.forEach(([a, b], i) => { const ya = this.h(a.x, a.z), yb = this.h(b.x, b.z), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, rx = dz / l, rz = -dx / l; M.set(rx, 0, dx, a.x, 0, 1, yb - ya, ya, rz, 0, dz, a.z, 0, 0, 0, 1); const o = {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, m: M.toArray()}; sc.list.push(o); for (const p of [a, b]) (p.span = p.span || []).push(o); }); }
    { // a soft dark edge where furniture meets the floor, in two steps
      const P = []; for (const [x, z, a, b, y] of this.contact) for (const [m, up] of [[.2, 0], [.09, .003]]) { const c = Math.min(.12, m), X0 = x - a - m, X1 = x + a + m, Z0 = z - b - m, Z1 = z + b + m, Q = [[X0 + c, Z0], [X1 - c, Z0], [X1, Z0 + c], [X1, Z1 - c], [X1 - c, Z1], [X0 + c, Z1], [X0, Z1 - c], [X0, Z0 + c]]; for (let i = 1; i < 7; i++) for (const q of [Q[0], Q[i + 1], Q[i]]) P.push(q[0], y + up, q[1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#2a1c2c', transparent: true, opacity: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor})); this.scene.add(m); }
    { const P = [], A3 = []; for (const [s, x, w, d] of this.day || []) for (const [m, q] of [[0, 1], [.35, .78]]) { const z0 = d / 2 - .4, L = 4.6 * q, c = [[x - w / 2 + m * .4, z0], [x + w / 2 - m * .4, z0], [x + w / 2 + 1.5 * q - m, z0 - L], [x - w / 2 + 1.5 * q + m * .2, z0 - L]].map(p => s.w(...p)); for (const i of [0, 1, 2, 0, 2, 3]) P.push(c[i][0], s.y + .066 + m * .004, c[i][1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.sunIn = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffe2b0', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor})); this.scene.add(this.sunIn); }
    // lamp heads glow after dark
    for (const [x, y, z, q] of this.canopies) for (const a of [-4, 0, 4]) for (const b of [-1.6, 1.6]) this.halo.push([x + (q ? b : a), y + 4.9, z + (q ? a : b), .9]); const nc = this.canopies.length * 6;
    const g = new Kit(); for (const [x, y, z] of this.lamps) g.box(x, y - .02, z, .5, .1, .22, '#ffe9a8'); this.lampMesh = g.mesh(glow, false); this.scene.add(this.lampMesh); for (const [x, y, z] of this.lamps) this.halo.push([x, y - .05, z, 1.5]); for (const [x, y, z, w, h, d] of this.lit || []) g.box(x, y, z, w, h, d, '#d9963c'); for (const [i, q] of this.halo.slice(0, nc).entries()) { const t = this.canopies[Math.floor(i / 6)][3]; g.box(q[0], q[1] + .02, q[2], t ? .45 : 1.5, .04, t ? 1.5 : .45, '#fff3d6'); } this.scene.remove(this.lampMesh); this.lampMesh = g.mesh(glow, false); this.scene.add(this.lampMesh);
    // round pools of light in three steps, laid on the ground
    const PP = [], PC = [], pc = new THREE.Color('#ffd98a'), disc = (x, z, r, up) => { const c = [x, this.h(x, z) + up, z]; for (let i = 0; i < 48; i++) { const v = [i + 1, i].map(q => { const a = q / 48 * 6.28319, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; return [X, Math.max(this.h(X, Z), c[1] - up - .6) + up, Z]; }); PP.push(...c, ...v[0], ...v[1]); for (let k = 0; k < 3; k++) PC.push(pc.r, pc.g, pc.b); } }; for (const [x, , z] of this.lamps) [[4.2, .07], [2.9, .075], [1.6, .08]].forEach(q => disc(x, z, ...q)); for (const c of this.canopies) [[7, .07], [4.6, .075]].forEach(q => disc(c[0], c[2], ...q)); const po = new THREE.BufferGeometry(); po.setAttribute('position', new THREE.Float32BufferAttribute(PP, 3)); po.setAttribute('color', new THREE.Float32BufferAttribute(PC, 3));
    { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); for (const [r, a] of [[31, .10], [20, .18], [10, .45]]) { c.fillStyle = `rgba(255,226,160,${a})`; c.beginPath(); c.arc(32, 32, r, 0, 7); c.fill(); } const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute(this.halo.flatMap(h => h.slice(0, 3)), 3)); this.halos = new THREE.Points(g3, new THREE.PointsMaterial({map: new THREE.CanvasTexture(cv), size: 1.7, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor})); this.halos.frustumCulled = false; this.halos.visible = false; this.scene.add(this.halos); }
    this.pools = new THREE.Mesh(po, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .0, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, fog: false})); this.scene.add(this.pools);
  }
  // something breakable has been hit
  // up with the barrier
  raise(b) { if (b.raised || b.o.off) return; b.raised = .001; this.moving = this.moving || []; this.moving.push(b); for (const s of this.near(b.x, b.z, 7)) if (s.brk === b) s.off = 1; }
  lift(dt) { const L = this.moving; if (!L) return; for (const b of L) { b.raised = Math.min(1, b.raised + dt / 1.5); const u = b.raised, e = u * u * (3 - 2 * u); b.o.m = PM.compose(PV.set(b.x, b.y, b.z), PQ.setFromEuler(PE.set(0, b.ry, e * 1.3, 'YXZ')), PS.set(1, 1, 1)).toArray(); this.stale = 1; } this.moving = L.filter(b => b.raised < 1 && !b.o.off); if (!this.moving.length) this.moving = null; }
  smash(b) { b.o.off = 1; if (b.span) for (const o of b.span) o.off = 1; this.stale = 1; }
  // ---------- way finding ----------
  navSetup() { this.mark = 1; this.nav = new Nav(this); this.navs = [this.nav]; }
  navTo(x, z) { this.nav.navTo(x, z); }
  flow(x, z, y) { this.nav.flow(x, z, y); }
  way(x, z, y, out) { return this.nav.way(x, z, y, out); }
  // is somebody at this height able to stand here?
  free(x, z, y) { for (const n of this.navs) { const f = n.free(x, z, y); if (f !== null) return f; } return !this.near(x, z, .4).some(s => !s.pass && !s.brk && s.y0 < y + 1.4 && s.y1 > y + .35 && x > s.x0 - .35 && x < s.x1 + .35 && z > s.z0 - .35 && z < s.z1 + .35); }
  // ---------- grass that follows the camera ----------
  grass() {
    const p = [], n = [], bl = (x, z, a, h, w, lean) => { const c = Math.cos(a), s = Math.sin(a), P = (o, y, f) => [x + c * o - s * f, y, z + s * o + c * f], A = P(-w, 0, 0), B = P(w, 0, 0), C = P(-w * .72, h * .58, lean * .22), D = P(w * .72, h * .58, lean * .22), T = P(0, h, lean); for (const q of [A, B, C, B, D, C, C, D, T]) { p.push(...q); n.push(0, 1, 0); } };
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .05 + (i % 3) * .055; bl(Math.cos(a) * q, Math.sin(a) * q, a + 1.57 + (i % 2) * .5, .17 + (i * 5 % 7) * .03, .011, .05 + (i * 3 % 4) * .035); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); const c = v => new THREE.Color(v);
    this.gu = {time: {value: 0}, ga: {value: c(this.pal.a)}, gb: {value: c(this.pal.b)}, gt: {value: c(this.pal.tuft)}}; const patch = s => { Object.assign(s.uniforms, this.gu); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform float time;uniform vec3 ga,gb,gt;float h1(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_vertex>', `#include <color_vertex>
{vec2 q=instanceMatrix[3].xz;float n1=vn(q*.09)*.6+vn(q*.35)*.4,n2=vn(q*1.6);vec3 k=mix(ga,gb,step(.52,n1));k=mix(k,ga*1.09,step(.7,vn(q*.21+40.))*step(.45,n2));vColor.rgb=mix(k,mix(k,gt,.6)*1.1,smoothstep(.06,.3,position.y));}`).replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 ip=instanceMatrix[3].xyz;transformed.xz+=vec2(sin(time*1.6+ip.x*.3+ip.z*.2),cos(time*1.3+ip.z*.3))*position.y*position.y*.5;{vec2 q=ip.xz;if(vn(q*.09)*.6+vn(q*.35)*.4+vn(q*1.6)*.12>.73)transformed*=0.;}`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal);'); }; patch.key = 'grass2';
    this.tufts = new THREE.InstancedMesh(g, toon({side: THREE.DoubleSide}, 0, patch), 11000); this.tufts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(33000).fill(1), 3); this.tufts.receiveShadow = true; this.tufts.frustumCulled = false; this.scene.add(this.tufts); this.gx = 1e9; this.gz = 1e9;
  }
  moveGrass(x, z) { // thick near the camera, thinning out
    if (Math.hypot(x - this.gx, z - this.gz) < 5) return; this.gx = x; this.gz = z; const im = this.tufts, A = im.instanceMatrix.array, S = .62, rad = 40, pr = this.perm, N = 10990; let n = 0;
    for (let j = Math.floor((z - rad) / S); j <= (z + rad) / S && n < N; j++) for (let i = Math.floor((x - rad) / S); i <= (x + rad) / S && n < N; i++) {
      const r = pr[(i & 255) + (j & 255) * 256], q = pr[(i * 7 + 13 & 255) + (j * 3 + 91 & 255) * 256], X = (i + r) * S, Z = (j + q) * S, dd = Math.hypot(X - x, Z - z); if (dd > rad || r > 1.12 - dd / rad) continue; const m = this.noise(X * .13, Z * .13); if (m < .22 + q * .3) continue;
      if (this.road(X, Z) < 1.5 + q || this.track(X, Z) || this.indoor(X, Z)) continue;
      const s = (.75 + q * .75) * (.8 + m * .5) * Math.min(1, (rad - dd) / 7), k = n * 16, an = r * 6.28 * 9, co = Math.cos(an) * s, si = Math.sin(an) * s;
      A[k] = co; A[k + 1] = 0; A[k + 2] = -si; A[k + 3] = 0; A[k + 4] = 0; A[k + 5] = s; A[k + 6] = 0; A[k + 7] = 0; A[k + 8] = si; A[k + 9] = 0; A[k + 10] = co; A[k + 11] = 0; A[k + 12] = X; A[k + 13] = this.h(X, Z) - .02; A[k + 14] = Z; A[k + 15] = 1; n++;
    }
    im.count = n; im.instanceMatrix.needsUpdate = true;
  }
  // a roof overhead: eyes get used to the dark
  room(x, z, y) { for (const f of this.floors) if (Math.abs(x - f[0]) < f[2] && Math.abs(z - f[1]) < f[3] && (y === undefined || y > f[4] && y < f[5])) return f; return null; }
  indoor(x, z, y) { return !!this.room(x, z, y); }
}
function slab(o, d, s) {
  let a = 0, b = 1e9;
  for (const [k, l, h] of [['x', s.x0, s.x1], ['y', s.y0, s.y1], ['z', s.z0, s.z1]]) { const v = d[k]; if (Math.abs(v) < 1e-9) { if (o[k] < l || o[k] > h) return -1; continue; } let t = (l - o[k]) / v, u = (h - o[k]) / v; if (t > u) [t, u] = [u, t]; a = Math.max(a, t); b = Math.min(b, u); if (a > b) return -1; }
  return a;
}
// distance from a target over a 1 m grid, one sheet for each storey. The grid is a window that moves along with whoever it belongs to
// 0 free, 1 blocked, 2 and 3 a stair running along x or z
export class Nav {
  constructor(W) { this.W = W; this.nw = this.nd = 280; this.nl = 5; const n = this.nw * this.nd; this.block = new Uint8Array(n * this.nl); this.field = new Uint16Array(n * this.nl); this.queue = new Int32Array(n * this.nl); this.link = new Map(); this.edge = new Map(); this.nx = this.nz = 1e9; this.flowOn = false; }
  navTo(x, z) {
    const w = this.nw, d = this.nd, A = w * d; if (Math.abs(x - this.nx - w / 2) < 45 && Math.abs(z - this.nz - d / 2) < 45) return; const x0 = this.nx = Math.round(x) - w / 2, z0 = this.nz = Math.round(z) - d / 2, B = this.block, ramps = [], all = [], p = .3; B.fill(0, 0, A); B.fill(1, A); this.link.clear(); this.edge.clear();
    const cells = (a, c, b, e, f) => { for (let j = Math.max(0, Math.ceil(c - z0 - .5)); j <= Math.min(d - 1, Math.floor(e - z0 - .5)); j++) for (let i = Math.max(0, Math.ceil(a - x0 - .5)); i <= Math.min(w - 1, Math.floor(b - x0 - .5)); i++) f(j * w + i); }, seen = new Set(), i0 = Math.floor(x0 / 8), i1 = Math.floor((x0 + w) / 8), j0 = Math.floor(z0 / 8), j1 = Math.floor((z0 + d) / 8);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const q of this.W.dk.get(i * 4096 + j) || []) if (!seen.has(q)) { seen.add(q); if (q.ax) ramps.push(q); else if (q.l > 0 && q.l < this.nl) { all.push(q); cells(q.x0, q.z0, q.x1, q.z1, c => B[q.l * A + c] = 0); } }
    const m = ++this.W.mark; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const s of this.W.hash.get(i * 4096 + j) || []) {
      if (s.m === m || s.off || s.brk || s.pass) continue; s.m = m; const g = this.W.h((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2), pp = s.x1 - s.x0 < .3 && s.z1 - s.z0 < .3 ? .2 : p; if (s.y0 < g + 1.4 && s.y1 > g + .35) cells(s.x0 - pp, s.z0 - pp, s.x1 + pp, s.z1 + pp, c => B[c] = 1);
      if (s.y1 > g + 2.2) for (const q of all) if (q.y0 + .35 < s.y1 && q.y0 + 1.4 > s.y0 && q.x0 < s.x1 && q.x1 > s.x0 && q.z0 < s.z1 && q.z1 > s.z0) { cells(Math.max(q.x0, s.x0 - pp), Math.max(q.z0, s.z0 - pp), Math.min(q.x1, s.x1 + pp), Math.min(q.z1, s.z1 + pp), c => B[q.l * A + c] = 1); }
    }
    for (const q of ramps) { const X = q.ax === 'x', st = (X ? 1 : w) * q.dir, L = []; cells(q.x0, q.z0, q.x1, q.z1, c => { B[q.l * A + c] = X ? 2 : 3; L.push(c); }); for (const c of L) if (!L.includes(c + st)) this.edge.set(q.l * A + c, q.l * A + c + st); for (const c of L) if (!L.includes(c + st)) for (const n of [c + st, c + st * 2]) if (!B[(q.l + 1) * A + n]) { this.link.set(q.l * A + c, (q.l + 1) * A + n); this.link.set((q.l + 1) * A + n, q.l * A + c); break; } }
  }
  // may somebody step from grid cell a to its neighbour b? Stairs are entered at the foot, and left at the head only for the next storey
  step(a, b, ax) { const p = this.block[a], q = this.block[b]; if (q === 1) return false; if (p < 2 && q < 2) return true; if (p > 1 && q > 1) return true; if ((p > 1 ? p : q) !== ax) return false; return p > 1 ? this.edge.get(a) !== b : this.edge.get(b) !== a; }
  cell(x, z, y) { const i = Math.floor(x - this.nx), j = Math.floor(z - this.nz); return i < 1 || j < 1 || i >= this.nw - 1 || j >= this.nd - 1 ? -1 : this.W.level(x, z, y) * this.nw * this.nd + j * this.nw + i; }
  // nobody can say outside the window: null
  free(x, z, y) { const c = this.cell(x, z, y); return c < 0 ? null : this.block[c] !== 1; }
  // c: [x, z, steps] keeps the window on a place instead of on the one they are after. He may be a little outside of it
  flow(x, z, y, c) {
    if (c) { this.navTo(c[0], c[1]); const m = 4; x = Math.max(this.nx + m, Math.min(this.nx + this.nw - m, x)); z = Math.max(this.nz + m, Math.min(this.nz + this.nd - m, z)); } else this.navTo(x, z); const max = c ? c[2] : 150, w = this.nw, A = w * this.nd, F = this.field, Q = this.queue, B = this.block, K = this.link, c0 = this.cell(x, z, y ?? this.W.h(x, z)); F.fill(65535); this.flowOn = c0 >= 0; if (!this.flowOn) return; let a = 0, b = 0; for (const n of [c0, c0 + 1, c0 - 1, c0 + w, c0 - w]) if (n === c0 || B[n] !== 1) { F[n] = n === c0 ? 0 : 1; Q[b++] = n; }
    while (a < b) { const k = Q[a++], v = F[k] + 1; if (v > max) break; const u = k % w, r = Math.floor(k % A / w), go = (n, ax) => { if (F[n] > v && this.step(k, n, ax)) { F[n] = v; Q[b++] = n; } }; if (u > 0) go(k - 1, 2); if (u < w - 1) go(k + 1, 2); if (r > 0) go(k - w, 3); if (r < this.nd - 1) go(k + w, 3); const l = K.get(k); if (l !== undefined && F[l] > v) { F[l] = v; Q[b++] = l; } }
  }
  // unit direction toward the target, or null
  way(x, z, y, out) {
    if (!this.flowOn) return null; const w = this.nw, c = this.cell(x, z, y), F = this.field, B = this.block; if (c < 0) return null; let b = F[c], bn = -1; if (b === 65535) b = 65534; const rk = B[c];
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { if (!p && !q) continue; const n = c + q * w + p; if (B[n] === 1 || F[n] >= b) continue; if (p && q && (rk > 1 || B[n] > 1 || B[c + p] === 1 || B[c + q * w] === 1)) continue; if (!(p && q) && !this.step(c, n, p ? 2 : 3)) continue; b = F[n]; bn = n; }
    const l = this.link.get(c); if (l !== undefined && F[l] < b) bn = l; if (bn < 0) return null; const A = w * this.nd, tx = this.nx + bn % w + .5 - x, tz = this.nz + Math.floor(bn % A / w) + .5 - z, L = Math.hypot(tx, tz) || 1; out.x = tx / L; out.z = tz / L; return out;
  }
}
