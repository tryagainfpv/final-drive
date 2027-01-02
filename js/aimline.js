// Is there something between your gun and what the crosshair is on? You look past a wall with your eyes, but the bullet starts at your shoulder.
// The four lines of the crosshair turn red one by one, each for the side where a shot would catch on the edge of a window or a corner. When the middle is blocked too, all of it is red, and a cross lies where the bullet would really land.
import {THREE} from './gfx.js';
const V = new THREE.Vector3(), cl = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
export class AimLine {
  constructor() { this.cross = document.getElementById('cross'); this.ticks = [...this.cross.querySelectorAll('i')]; this.x = document.createElement('div'); this.x.id = 'stop9'; this.x.hidden = true; this.cross.after(this.x); this.side = [0, 0, 0, 0]; this.n = 0; this.was = ''; }
  // how far a bullet gets from o along d, at most max
  free(R, o, d, max, own) { let t = R.W.ray(o, d, max, true, false, 1); for (const q of R.rvs) if (q !== own && !q.out && q.gap(o.x, o.z) < Math.min(max, 30)) t = Math.min(t, q.ray(o, d, t)); return t; }
  clear() { this.at = null; this.side.fill(0); this.show(false); }
  // on: is the crosshair on the screen at all? spread: how wide the gun shoots right now, in radians
  step(R, g, on, spread) {
    if (!on || !g || R.fp > .2 || R.p.roll || R.p.mant || R.p.lad) return this.clear(); if (this.half = !this.half) return this.show(true, R.gfx.cam); /* looked at every other frame, and drawn in each */ const {wd, sh, T} = R.gunAt(g, Math.min(g.range, 220)), own = wd ? R.rv : null; if (!wd && !R.p.prone) R.over9(sh, T);
    const X = T.x - sh.x, Y = T.y - sh.y, Z = T.z - sh.z, L = hyp(X, Y, Z); if (L < .7) return this.clear(); const d = {x: X / L, y: Y / L, z: Z / L}, t = this.free(R, sh, d, L, own), stop = t < L - Math.max(.4, L * .03); this.at = stop ? {x: sh.x + d.x * t, y: sh.y + d.y * t, z: sh.z + d.z * t} : null;
    // the edges, two of them in each frame. Only what is close to you: a fence far away in front of somebody is no news
    const a = cl(spread, .011, .05), h = hyp(d.x, d.z) || 1, r = {x: -d.z / h, y: 0, z: d.x / h}, u = {x: -d.y * d.x / h, y: h, z: -d.y * d.z / h}, near = Math.min(7, L * .8); this.n ^= 1; if (stop && t < 7) this.side.fill(1); else for (let i = this.n * 2; i < this.n * 2 + 2; i++) { const [v, s] = i === 0 ? [u, 1] : i === 1 ? [u, -1] : i === 2 ? [r, -1] : [r, 1], e = {x: d.x + v.x * a * s, y: d.y + v.y * a * s, z: d.z + v.z * a * s}, n = hyp(e.x, e.y, e.z); e.x /= n; e.y /= n; e.z /= n; this.side[i] = this.free(R, sh, e, near, own) < near - .02 ? 1 : 0; }
    this.show(true, R.gfx.cam);
  }
  show(on, cam) {
    const k = on ? (this.at ? 'x' : '') + this.side.join('') : ''; if (k !== this.was) { this.was = k; this.ticks.forEach((e, i) => e.classList.toggle('no', !!(on && (this.at || this.side[i])))); this.cross.classList.toggle('stop', !!(on && this.at)); this.x.hidden = !(on && this.at); }
    if (!on || !this.at) return; V.set(this.at.x, this.at.y, this.at.z).project(cam); const ok = V.z < 1 && Math.abs(V.x) < 1 && Math.abs(V.y) < 1; this.x.style.opacity = ok ? 1 : 0; if (ok) this.x.style.transform = `translate(${((V.x * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - V.y * .5) * innerHeight).toFixed(1)}px)`;
  }
}
