// Round a corner with Q and E, and down a sight with the wheel
import {THREE, soft} from './gfx.js';
import * as A from './audio.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
// ---------- leaning on foot ----------
// The feet stay, the head goes this far to the side and gets a little lower. t: -1 all the way left, 1 all the way right
export const OFF = .42, DIP = .07;
export const off = (yaw, t, k = 1) => [-Math.cos(yaw) * OFF * t * k, Math.sin(yaw) * OFF * t * k];
const o = {x: 0, y: 0, z: 0}, d = {x: 0, y: 0, z: 0};
// how far there is room that way: nobody leans into a wall, a shelf or an RV
function room(R, s) {
  const p = R.p; d.x = -Math.cos(R.yaw) * s; d.y = 0; d.z = Math.sin(R.yaw) * s; o.x = p.x; o.z = p.z; let t = OFF + .24;
  for (const h of p.crouch ? [1.08, .75] : [1.52, 1.12]) { o.y = p.y + h; t = Math.min(t, R.W.ray(o, d, OFF + .24)); for (const q of R.rvs) if (!q.out && Math.abs(q.x - p.x) < 7 && Math.abs(q.z - p.z) < 7) t = Math.min(t, q.ray(o, d, t)); }
  return cl((t - .24) / OFF);
}
export function peek(R, dt, k) {
  const p = R.p, ok = !(R.over || R.down || R.run || p.prone || p.roll || p.fly || p.mant || p.lad || R.act || p.swing > 0 || R.driving), s = ok ? (k.rt ? 1 : 0) - (k.lf ? 1 : 0) : 0; if (s && s !== p.ts) A.play('it_cloth', .45); p.ts = s;
  const to = s ? s * room(R, s) : 0; let x = p.tl || 0, v = p.tv || 0; if (!to && !x && !v) return; for (let i = 0, n = Math.ceil(dt / .012), h = dt / n; i < n; i++) { v += ((to - x) * 210 - v * 27) * h; x += v * h; } if (!to && Math.abs(x) < .002 && Math.abs(v) < .02) x = v = 0; p.tl = cl(x, -1, 1); p.tv = v;
}
// ---------- looking down a sight ----------
// one notch of the wheel while aiming: in, closer, and back out to the shoulder. What you chose stays with that gun
export function notch(R, up) {
  const g = R.gun, i = R.item; if (!g || !(g.scope || g.dot) || !R.aim || R.driving || R.over) return; const s = g.scope, L = R.looks = R.looks || {};
  if (up) { if (!L[i.u]) { L[i.u] = 1; if (s) R.zoom = s[0]; A.play('it_cloth', .3); } else if (s && R.scA > .5) R.zoom *= 1.18; } else if (L[i.u]) { if (s && R.zoom > s[0] * 1.02) R.zoom = Math.max(s[0], R.zoom * .85); else L[i.u] = 0; }
}
// a free wheel or a touch pad sends crumbs, an ordinary wheel whole steps
let sum = 0, at = 0; export function turn(e) { const y = e.deltaY * (e.deltaMode ? 33 : 1); if (e.timeStamp - at > 260 || y * sum < 0) sum = 0; at = e.timeStamp; sum += y; if (Math.abs(sum) < 45) return 0; const s = sum < 0 ? 1 : -1; sum = 0; return s; }
// The glass of a red dot or a holographic sight. The mark hangs far out in front, so it stays on the target and only shows where there is glass
export class Optic {
  constructor(scene) {
    const m = soft({side: THREE.DoubleSide, fog: false}), u = this.u = {mid: {value: new THREE.Vector2()}, px: {value: 1}, ring: {value: 0}, on: {value: 1}};
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec2 mid;uniform float px,ring,on;void main() {`).replace('#include <dithering_fragment>', `
      vec2 q=(gl_FragCoord.xy-mid)/px;float l=length(q);float a=1.-smoothstep(mix(3.6,2.2,ring),mix(4.8,3.2,ring),l),g=exp(-l*l/mix(80.,30.,ring))*.6;
      if(ring>.5){float r=abs(l-31.);a=max(a,1.-smoothstep(.9,2.,r));g=max(g,exp(-r*r/14.)*.32);vec2 w=abs(q);float n=min(w.x,w.y),f=max(w.x,w.y);a=max(a,(1.-smoothstep(.9,2.,n))*step(31.,f)*(1.-smoothstep(38.,39.5,f)));}
      vec3 red=mix(vec3(.9,.03,.02),vec3(1.25,.05,.03),a)+vec3(.5,.35,.25)*(1.-smoothstep(0.,1.6,l));float k=clamp(a+g,0.,1.);gl_FragColor=vec4(mix(vec3(.42,.66,.72),red,k),mix(.07,1.,k)*on);`); };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); this.m.matrixAutoUpdate = false; this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 9; scene.add(this.m); this.s = scene;
  }
  // h: the gun in the world, g: {y, z, w, h} of its glass
  show(h, g, k, gfx) { const m = this.m; m.visible = !!g && k > .05; if (!m.visible) return; const W = gfx.rt.width, H = gfx.rt.height; this.u.mid.value.set(W / 2, H / 2); this.u.px.value = H / 1000; this.u.ring.value = g.ring ? 1 : 0; this.u.on.value = k; m.matrix.makeScale(g.w, g.h, 1).setPosition(0, g.y, g.z).premultiply(h); m.matrixWorldNeedsUpdate = true; }
  free() { this.s.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}
