// Cel look: hard light steps, tinted shade, ink lines from depth and facing, gradient sky. Plus a small box modeller.
import * as THREE from '../vendor/three.module.min.js';
export {THREE};
// cast shadows get a clean drawn edge instead of a soft blur
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/return mix\( 1\.0, shadow, shadowIntensity \);/g, 'return mix( 1.0, smoothstep( .36, .66, shadow ), shadowIntensity );');

// Two shadow maps for one sun: a fine one round the viewer, a wide one for everything else. Where the fine one has the answer, it wins
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap\[ i \][^;]*) : 1\.0;/, (all, g) => `
  #if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
  { float farS = 1., nl = dot( geometryNormal, directLight.direction ), slack = 0.;
  #ifdef SOFTSHADE // people and cloth keep a middle tone at the edge of the light: there, ignore shadows cast by the same body
  slack = nl < .13 ? .00042 : 0.;
  #endif
  { DirectionalLightShadow directionalLightShadow0 = directionalLightShadows[ 0 ]; farS = getShadow( directionalShadowMap[ 0 ], directionalLightShadow0.shadowMapSize, directionalLightShadow0.shadowIntensity, directionalLightShadow0.shadowBias - slack, directionalLightShadow0.shadowRadius, vDirectionalShadowCoord[ 0 ] ); }
  vec3 nc = vDirectionalShadowCoord[ 1 ].xyz; float ed = max(abs(nc.x - .5), abs(nc.y - .5)); if (ed < .49) { DirectionalLightShadow ns = directionalLightShadows[ 1 ]; float nearS = getShadow( directionalShadowMap[ 1 ], ns.shadowMapSize, ns.shadowIntensity, ns.shadowBias - slack, ns.shadowRadius, vDirectionalShadowCoord[ 1 ] ); farS = mix(nearS, farS, smoothstep(.44, .49, ed)); }
  #ifdef SOFTSHADE
  farS *= step( -.2, nl );
  #else
  farS *= step( .13, nl );
  #endif
  directLight.color *= receiveShadow ? farS : 1.0; }
  #elif UNROLLED_LOOP_INDEX == 0
  ${all}
  #endif`);
// ---------- toon material ----------
// Alpha in the frame carries how a surface faces, so the ink pass can find creases. 0 means "never ink this".
const ramp = new THREE.DataTexture(new Uint8Array(Array.from({length: 128}, (_, i) => i % 4 === 3 ? 255 : i < 32 ? 0 : i < 72 ? 120 : 255)), 32, 1); // lit only a little past the edge of the light, so self shadows never show facets
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export function toon(o = {}, ink = 1, patch) {
  const m = new THREE.MeshToonMaterial({gradientMap: ramp, ...o});
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', ink ? 'gl_FragColor.a = .2 + .8 * clamp(dot(normal, vec3(.47,.62,.33)) * .5 + .5, 0., 1.);' : 'gl_FragColor.a = 9.;');
    if (patch) patch(s);
  };
  m.customProgramCacheKey = () => 'toon' + ink + (patch ? patch.key || patch.toString().length : '');
  return m;
}
// Surface codes: 1 plain, .9 painted wall or cloth, .8 gloss, .6 bare metal, .5 worn paint, .4 leather or wood, .33 old white body paint, .2 glass
export const SURF = {plain: 1, paper: .988, siding: .985, brick: .975, shingle: .965, tile: .955, planks: .9515, leaf: .93, soft: .9, gloss: .8, metal: .6, worn: .5, wood: .4, body: .33, coach: .31, glass: .2};
const surf = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
  varying vec3 vO;float hs(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
  .replace('#include <color_fragment>', `float sf=1.;
  #ifdef USE_COLOR_ALPHA
  sf=vColor.a;diffuseColor.rgb*=vColor.rgb;
  #elif defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
  diffuseColor.rgb*=vColor;
  #endif
  vec3 C=diffuseColor.rgb;
  if(sf<.99&&sf>.95){vec3 q=vO,C0=C;float n=ns(vO*1.1)*.6+ns(vO*4.3)*.4;vec3 nn=abs(normalize(cross(dFdx(vO),dFdy(vO))));float u=nn.x>nn.z?q.z:q.x;vec3 fw=fwidth(q);float fq=nn.y>.5&&sf<.96?max(fw.x,fw.z):max(fw.y,.5*max(fw.x,fw.z));
    if(sf>.9865){float w=C0.r-C0.b;vec2 b=vec2(u,q.y);float ink=0.,pale=0.;
      if(w>.16){vec2 g=vec2(b.x/.28,b.y/.36);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;f.y*=1.28;float r=length(f),t=atan(f.y,f.x);ink=step(r,.20+.07*cos(t*5.))*step(.09,r);pale=step(r,.07);vec2 h=abs(fract(g+vec2(.5,.0))-.5);ink=max(ink,step(abs(h.x-.02-.05*sin(g.y*6.28)),.016)*step(.20,abs(f.y)));}
      else if(w<-.02){float f=fract(b.x/.19);ink=step(.5,f)*step(f,.94);pale=step(.68,f)*step(f,.76);}
      else{vec2 g=b/vec2(.2,.3);vec2 f=abs(fract(g)-.5);float d=f.x+f.y;ink=step(.44,d)*step(d,.5)+step(d,.13);pale=step(d,.055);}
      C=mix(C,C*.80,clamp(ink,0.,1.));C=mix(C,min(C0*1.14,vec3(1.)),pale);C=mix(C,C*vec3(.90,.84,.74),smoothstep(.60,.62,n));C=mix(C,C*vec3(.84,.76,.62),smoothstep(.66,.68,ns(vec3(u*3.,q.y*.7,4.))*.7+n*.35));}
    else if(sf>.98){float f=fract(q.y/.17);C*=mix(1.,.74,step(.86,f)*step(nn.y,.5));C=mix(C,C*1.06,step(f,.12)*step(nn.y,.5));C=mix(C,C*.92,smoothstep(.58,.60,n));C=mix(C,C*vec3(.80,.74,.66),smoothstep(.70,.72,ns(vec3(u*2.,q.y*7.,1.))*.6+n*.5));}
    else if(sf>.97){float row=floor(q.y/.105);vec2 b=vec2(u/.24+.5*mod(row,2.),q.y/.105);vec2 f=fract(b);float id=hs(vec3(floor(b),3.));float m=step(.07,f.x)*step(.12,f.y);vec3 br=C*mix(.86,1.10,step(.35,id)*.6+step(.75,id)*.4);C=nn.y>.5?C:mix(mix(C,vec3(.62,.56,.50),.45),br,m*step(.30,n+id*.25));C=mix(C,C*.90,smoothstep(.60,.62,n));}
    else if(sf>.96){float row=floor(q.y/.125);vec2 b=vec2(u/.26+.5*mod(row,2.),q.y/.125);vec2 f=fract(b);float id=hs(vec3(floor(b),5.));C*=mix(.88,1.10,step(.4,id)*.5+step(.8,id)*.5);C*=mix(1.,.66,max(step(.86,f.y),step(f.x,.05)));C=mix(C,C*vec3(.86,.92,.78),smoothstep(.62,.64,n));}
    else if(sf<.953){float row=floor(q.z/.16);vec2 b=vec2(q.x/1.7+hs(vec3(row,2.,2.)),q.z/.16);vec2 f=fract(b);float id=hs(vec3(floor(b),8.));C*=mix(.86,1.10,step(.35,id)*.5+step(.72,id)*.5);C*=1.-.34*max(step(.93,f.y),step(f.x,.008));C=mix(C,C*.86,smoothstep(.62,.64,ns(vec3(q.x*2.2,row*3.,q.z*22.))));C=mix(C,C*.84,smoothstep(.62,.64,n));}
    else{vec2 f=abs(fract(vec2(q.x,q.z)/.42)-.5);C*=mix(1.,.80,step(.478,max(f.x,f.y)));C*=mix(1.,.93,step(.5,fract((floor(q.x/.42)+floor(q.z/.42))*.5)));C=mix(C,C*.88,smoothstep(.60,.62,n));}
    C=mix(C,C0*.92,smoothstep(.25,.62,fq/(sf>.9865?.16:sf>.96?.115:.3)));
  }
  if(sf<.95){float n=ns(vO*1.7)*.6+ns(vO*5.3)*.4,m=ns(vO*vec3(9.,4.,9.)+2.)*.7+ns(vO*31.)*.3;
    if(sf>.92){float a=ns(vO*2.6)*.6+ns(vO*6.5)*.4;C=mix(C,C*.80,smoothstep(.50,.52,a));C=mix(C,C*1.16,smoothstep(.60,.62,ns(vO*3.4+11.)*.6+ns(vO*8.)*.4));}
    else if(sf>.85){C=mix(C,C*.93,smoothstep(.56,.58,n));C=mix(C,C*1.05,smoothstep(.62,.64,ns(vO*2.3+7.)));C=mix(C,C*.86,smoothstep(.70,.72,m));}
    else if(sf>.7){C=mix(C,C*.9,smoothstep(.64,.66,m));}
    else if(sf>.55){C=mix(C,C*.82,smoothstep(.56,.58,m));C=mix(C,C*1.16,smoothstep(.68,.70,ns(vO*vec3(6.,22.,6.))));}
    else if(sf>.45){C=mix(C,C*.86,smoothstep(.55,.57,n));C=mix(C,C*vec3(.82,.70,.58),smoothstep(.68,.70,m+n*.18-.06));C=mix(C,vec3(.16,.072,.04),smoothstep(.80,.81,m+n*.12-.02));}
    else if(sf>.38){C=mix(C,C*.80,smoothstep(.55,.57,ns(vO*vec3(16.,3.,16.)+n)));C=mix(C,C*1.18,smoothstep(.68,.70,ns(vO*vec3(20.,5.,20.)+9.)));}
    else if(sf>.3&&sf<.32){vec3 nn=abs(normalize(cross(dFdx(vO),dFdy(vO))));float fy=fwidth(vO.y),f=fract(vO.y/.08),z=nn.x>.6?vO.z:vO.x,on=step(nn.y,.5)*step(.7,vO.y)*step(vO.y,1.53);C*=mix(1.,mix(.80,1.05,step(.2,f)),on*step(.2,1.-step(.2,f)+step(.9,f))*(1.-smoothstep(.02,.045,fy)));C=mix(C,C*vec3(.95,.93,.88),smoothstep(.56,.58,n));float st=ns(vec3(z*11.,vO.y*.8,3.))*.72+ns(vec3(z*31.,vO.y*1.6,9.))*.28;C=mix(C,C*vec3(.86,.86,.85),smoothstep(.66,.68,st+smoothstep(3.1,.5,vO.y)*.05)*step(nn.y,.6));C=mix(C,C*vec3(.80,.79,.77),smoothstep(.70,.72,m)*smoothstep(1.3,.6,vO.y));}
    else if(sf>.3){float low=smoothstep(1.5,.6,vO.y);C=mix(C,C*vec3(.95,.905,.82),smoothstep(.55,.57,n+low*.06));C=mix(C,C*vec3(.90,.80,.64),smoothstep(.68,.70,m+low*.12+n*.1-.045));C=mix(C,C*vec3(.74,.57,.42),smoothstep(.79,.80,m+low*.10+n*.08-.045));}
    else{float g=fract((vO.y*.8+vO.z*.55+vO.x*.55)*.9);C=mix(C,C*1.45+.03,step(.55,g)*step(g,.72)+step(.78,g)*step(g,.83));C*=.92;}
  }
  diffuseColor.rgb=C;`)
  .replace('#include <opaque_fragment>', `#include <opaque_fragment>
  #if NUM_DIR_LIGHTS>0
  if(sf<.85&&sf>.1){vec3 L=directionalLights[0].direction,V=normalize(vViewPosition);float s=dot(normal,normalize(L+V)),t=sf>.7?.965:sf>.55?.93:.985;gl_FragColor.rgb+=directionalLights[0].color*(sf>.7?.10:.075)*smoothstep(t,t+.006,s);}
  #endif`);
}; surf.key = 'surf';
export const paint = toon({vertexColors: true, shadowSide: THREE.DoubleSide}, 1, surf); export const paint2 = toon({vertexColors: true, side: THREE.DoubleSide}, 1, surf);
// anything green that moves in the wind, without ink
export const SLIM = {on: 0}; // slow computers see less far into the small things
// what the weather does to everything that is drawn: how wet, how much rain, how hard the wind, the color of the sky
export const WX = {wet: {value: 0}, rain: {value: 0}, gale: {value: 1}, sky: {value: new THREE.Color('#cfe6ee')}, t: {value: 0}};
const MIST = {value: new THREE.Vector2(200, 1250)}; export const wind = {value: 0}; const sway = s => { s.uniforms.wtime = wind; s.uniforms.gale = WX.gale; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wtime,gale;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
{vec3 ip=instanceMatrix[3].xyz;transformed.xz+=vec2(sin(wtime*1.5+ip.x*.3+ip.z*.2),cos(wtime*1.2+ip.z*.3))*transformed.y*transformed.y*.035*gale;}
#endif`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal);'); }; sway.key = 'sway';
export const plant = toon({vertexColors: true, side: THREE.DoubleSide}, 0, sway);
// paint that lies on top of something flat: road markings and the like
export const decal = toon({vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4}, 1, surf);
export const glow = new THREE.MeshBasicMaterial({vertexColors: true, fog: false});
glow.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.a=.5;'); };
export const soft = o => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o});

// ---------- modeller: collect simple solids, bake them into one mesh ----------
const shapes = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(.5, .5, 1, 12), cyl6: new THREE.CylinderGeometry(.5, .5, 1, 6), cone: new THREE.CylinderGeometry(0, .5, 1, 8), ball: new THREE.IcosahedronGeometry(.5, 1), rock: new THREE.IcosahedronGeometry(.5, 0),
  taper: new THREE.CylinderGeometry(.36, .5, 1, 4, 1).rotateY(Math.PI / 4).scale(1.414, 1, 1.414)
};
{ // gable: ridge along x
  const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]);
  shapes.gable = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}).translate(0, 0, -.5).rotateY(Math.PI / 2);
}
for (const k in shapes) if (shapes[k].index) shapes[k] = shapes[k].toNonIndexed();
for (const k of ['ball', 'rock', 'cone', 'cyl6', 'taper']) shapes[k].computeVertexNormals();
const circ = (r, n = 16, x = 0, y = 0, a0 = 0) => Array.from({length: n}, (_, i) => [x + Math.cos(a0 + i / n * 6.2832) * r, y + Math.sin(a0 + i / n * 6.2832) * r]);
export {circ};
export const rrect = (w, h, r, n = 3, x = 0, y = 0) => { const o = []; for (const [cx, cy, a] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const t = (a + i / n) * Math.PI / 2; o.push([x + cx + Math.cos(t) * r, y + cy + Math.sin(t) * r]); } return o; };
function bevel(w, h, d, b) { // six faces, twelve edge strips, eight corners; soft normals on the cuts
  const P = [], x = w / 2, y = h / 2, z = d / 2, v = (sx, sy, sz, ax) => [sx * (ax === 0 ? x : x - b), sy * (ax === 1 ? y : y - b), sz * (ax === 2 ? z : z - b)], tri = (a, c, e) => { const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], q = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]], m = [a[0] + c[0] + e[0], a[1] + c[1] + e[1], a[2] + c[2] + e[2]]; n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? P.push(...a, ...e, ...c) : P.push(...a, ...c, ...e); }, quad = (a, c, e, g) => { tri(a, c, e); tri(a, e, g); };
  for (const s of [-1, 1]) { quad(v(s, -1, -1, 0), v(s, 1, -1, 0), v(s, 1, 1, 0), v(s, -1, 1, 0)); quad(v(-1, s, -1, 1), v(1, s, -1, 1), v(1, s, 1, 1), v(-1, s, 1, 1)); quad(v(-1, -1, s, 2), v(1, -1, s, 2), v(1, 1, s, 2), v(-1, 1, s, 2)); for (const t of [-1, 1]) { quad(v(s, t, -1, 0), v(s, t, 1, 0), v(s, t, 1, 1), v(s, t, -1, 1)); quad(v(s, -1, t, 0), v(s, 1, t, 0), v(s, 1, t, 2), v(s, -1, t, 2)); quad(v(-1, s, t, 1), v(1, s, t, 1), v(1, s, t, 2), v(-1, s, t, 2)); for (const q of [-1, 1]) tri(v(s, t, q, 0), v(s, t, q, 1), v(s, t, q, 2)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
function turn(prof, seg) { // smooth around, creased where the profile turns sharply
  const P = [], N = [], ns = []; for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; ns.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); }
  const nn = (i, e) => { const a = ns[i], b = ns[i + e]; if (!b || a[0] * b[0] + a[1] * b[1] < .72) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1], na = nn(i, -1), nb = nn(i, 1); for (let k = 0; k < seg; k++) { const t = k / seg * 6.28319, u = (k + 1) / seg * 6.28319, c = Math.cos(t), s = Math.sin(t), d = Math.cos(u), e = Math.sin(u), put = (r, h, n, q, w) => { P.push(r * q, h, r * w); N.push(n[0] * q, n[1], n[0] * w); }; if (b[0] > 1e-6) { put(a[0], a[1], na, c, s); put(b[0], b[1], nb, c, s); put(b[0], b[1], nb, d, e); } if (a[0] > 1e-6) { put(a[0], a[1], na, c, s); put(b[0], b[1], nb, d, e); put(a[0], a[1], na, d, e); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _v = new THREE.Vector3();
export class Kit {
  constructor(sf = 1) { this.p = []; this.n = []; this.c = []; this.base = null; this.sf = sf; this.st = []; }
  add(shape, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) {
    const g = shapes[shape], P = g.attributes.position, N = g.attributes.normal;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(w, h, d)); if (this.base) _m.premultiply(this.base);
    _n.getNormalMatrix(_m); _c.set(col);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r, _c.g, _c.b, this.sf);
    }
    return this;
  }
  // ---------- finer solids ----------
  as(name) { this.sf = SURF[name]; return this; }
  // nest parts: everything until pop() is placed inside this frame
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.st.push(this.base); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); this.base = this.base ? this.base.clone().multiply(m) : m; return this; }
  pop() { this.base = this.st.pop(); return this; }
  geom(g, x, y, z, col, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const q = shapes._ = g.index ? g.toNonIndexed() : g; return this.add('_', x, y, z, sx, sy, sz, col, rx, ry, rz); }
  // box with cut edges, centred
  bev(x, y, z, w, h, d, col, b = .01, rx = 0, ry = 0, rz = 0) { b = Math.min(b, w * .45, h * .45, d * .45); return this.geom(bevel(w, h, d, b), x, y, z, col, rx, ry, rz); }
  // turned on a lathe: [[radius, height], ...]
  lathe(prof, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 16) { return this.geom(turn(prof, seg), x, y, z, col, rx, ry, rz); }
  rod(x, y, z, r, h, col, rx = 0, ry = 0, rz = 0, r2 = r, seg = 14, b = Math.min(r, h) * .18) { return this.lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r2, h / 2 - b], [r2 - b, h / 2], [0, h / 2]], col, x, y, z, rx, ry, rz, seg); }
  // bent pipe through points
  tube(pts, r, col, seg = 8, round = .35, closed = false) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', round), g = new THREE.TubeGeometry(c, Math.max(4, pts.length * 5), r, seg, closed); this.geom(g, 0, 0, 0, col); if (!closed) for (const e of [pts[0], pts[pts.length - 1]]) this.geom(new THREE.SphereGeometry(r, seg, 4), ...e, col); return this; }
  // flat outline pushed through, with cut edges. Outline lies in x y, thickness along z
  slab(pts, d, col, x = 0, y = 0, z = 0, b = .01, rx = 0, ry = 0, rz = 0, holes) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); if (holes) for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); const g = new THREE.ExtrudeGeometry(s, {depth: Math.max(.0005, d - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6}).translate(0, 0, -(d - b * 2) / 2); return this.geom(g, x, y, z, col, rx, ry, rz); }
  // the same outline drawn as a side view: points are [forward z, up y], thickness across x
  side(pts, w, col, x = 0, y = 0, z = 0, b = .008, holes) { return this.slab(pts.map(p => [-p[0], p[1]]), w, col, x, y, z, b, 0, Math.PI / 2, 0, holes && holes.map(h => h.map(p => [-p[0], p[1]]))); }
  ring(x, y, z, R, r, col, rx = 0, ry = 0, rz = 0, seg = 20, arc = Math.PI * 2) { return this.geom(new THREE.TorusGeometry(R, r, 7, seg, arc), x, y, z, col, rx, ry, rz); }
  orb(x, y, z, rx, ry, rz, col, s = 14) { return this.geom(new THREE.SphereGeometry(1, s, Math.ceil(s * .7)), x, y, z, col, 0, 0, 0, rx, ry, rz); }
  get n0() { return this.p.length; }
  // bend everything added since a mark: fn gets [x, y, z] and returns the new place
  // squash whatever was added since 'from' along the local z of the current placing
  flatten(from, m) { const B0 = this.base ? this.base.clone() : new THREE.Matrix4(), I = B0.clone().invert(), v = new THREE.Vector3(); return this.warp(from, (x, y, z) => { v.set(x, y, z).applyMatrix4(I); v.z *= m; v.applyMatrix4(B0); return [v.x, v.y, v.z]; }); }
  warp(from, fn) { for (let i = from; i < this.p.length; i += 3) { const q = fn(this.p[i], this.p[i + 1], this.p[i + 2]); this.p[i] = q[0]; this.p[i + 1] = q[1]; this.p[i + 2] = q[2]; } return this; }
  // box standing on y
  box(x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) { return this.add('box', x, y + h / 2, z, w, h, d, col, rx, ry, rz); }
  geo(pack) {
    const g = new THREE.BufferGeometry();
    if (pack) { const n = this.n.length / 3, N = new Int8Array(n * 4), C = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 4 + k] = Math.round(this.n[i * 3 + k] * 127); for (let i = 0; i < C.length; i++) C[i] = Math.round(Math.min(1, this.c[i]) * 65535); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); return g; } // half the memory, for the many big static pieces
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4));
    return g;
  }
  mesh(mat = paint, shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
export function sign(text, w, h, bg, fg, sub) {
  const c = document.createElement('canvas'), k = 512 / w; c.width = 512; c.height = Math.round(h * k); const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = fg; const m0 = Math.min(10, c.height * .07); x.lineWidth = Math.min(7, c.height * .045); x.strokeRect(m0, m0, c.width - m0 * 2, c.height - m0 * 2);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = c.height * (sub ? .43 : .6);
  do { x.font = `900 ${s}px Overpass, "Arial Black", sans-serif`; s -= 2; } while (x.measureText(text).width > c.width - 56 && s > 10);
  x.fillText(text, 256, c.height * (sub ? .385 : .54)); if (sub) { let q = c.height * .17; do { x.font = `700 ${q}px Overpass, Arial, sans-serif`; q -= 1; } while (x.measureText(sub).width > c.width - 60 && q > 8); x.fillText(sub, 256, c.height * .7); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  // the board has a back too: one colour, taken from the edge of the picture
  const g = new THREE.BufferGeometry(), a = w / 2, b = h / 2, d = -.012; g.setAttribute('position', new THREE.Float32BufferAttribute([-a, b, 0, a, b, 0, -a, -b, 0, a, -b, 0, a, b, d, -a, b, d, a, -b, d, -a, -b, d], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0, .004, .5, .004, .5, .004, .5, .004, .5], 2)); g.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
  const m = new THREE.Mesh(g, toon({map: t})); m.userData.own = 1; return m;
}

// ---------- light by time of day: 0 afternoon, .5 sunset, .8 dusk, 1 night ----------
const KEYS = [
  {t: 0, el: .85, sun: '#fff1d0', si: 2.5, sky: '#b9cdf0', gr: '#7c6c86', hi: 1.55, top: '#3f8fd0', hor: '#cfe6ee', fog: '#c4dde6'},
  {t: .5, el: .42, sun: '#ffc27a', si: 2.5, sky: '#b7a8dc', gr: '#7a5a74', hi: 1.35, top: '#5a78bd', hor: '#ffcf9a', fog: '#efc39c'},
  {t: .72, el: .2, sun: '#ff8a5c', si: 1.8, sky: '#9a86c8', gr: '#5f4a72', hi: 1.15, top: '#4a4c93', hor: '#f58e72', fog: '#b9809a'},
  {t: 1, el: .7, sun: '#a9c0ff', si: .2, sky: '#6678c4', gr: '#332f5a', hi: .2, top: '#070a1c', hor: '#151c3a', fog: '#10152c'}
];
const mix = (a, b, k) => _c.set(a).clone().lerp(new THREE.Color(b), k);
export function lightAt(t) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++; const a = KEYS[i], b = KEYS[i + 1], k = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), o = {};
  for (const n of ['sun', 'sky', 'gr', 'top', 'hor', 'fog']) o[n] = mix(a[n], b[n], k);
  for (const n of ['el', 'si', 'hi']) o[n] = a[n] + (b[n] - a[n]) * k; return o;
}

export class Gfx {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance'});
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
    this.cam = new THREE.PerspectiveCamera(62, 1, .15, 2200); this.scale = 1; this.quality = 1;
    r.setClearColor(0, 0); this.rt = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4)}); this.rt.depthTexture.type = THREE.UnsignedIntType;
    this.u = {t: {value: this.rt.texture}, d: {value: this.rt.depthTexture}, px: {value: new THREE.Vector2()}, near: {value: .15}, far: {value: 1400}, hurt: {value: 0}, ink: {value: 1}, sat: {value: 1}, cut: {value: 0}, heat: {value: 0}, mist: MIST, zm: {value: 1}, nv: {value: new THREE.Vector4(0, 0, 9, 0)}};
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D t,d;uniform vec2 px;uniform float near,far,hurt,ink,sat,cut,heat,zm;uniform vec4 nv;uniform vec2 mist;
      float iz(vec2 p){float z=texture2D(d,p).x*2.-1.;return (far+near-z*(far-near))/(2.*near*far);}
      float gr9(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec4 c=texture2D(t,v);float w=iz(v),dist=1./w;vec2 o=px*ink*mix(1.5,.9,smoothstep(8.,70.,dist/zm));
        vec2 a=vec2(o.x,0.),b=vec2(0.,o.y);
        float e=max(2.*w-iz(v+a)-iz(v-a),2.*w-iz(v+b)-iz(v-b))/w;
        float k=smoothstep(.02,.07,e);
        float n0=texture2D(t,v+a).a,n1=texture2D(t,v-a).a,n2=texture2D(t,v+b).a,n3=texture2D(t,v-b).a;
        float s=step(.1,min(min(n0,n1),min(n2,n3)));
        s*=1.-step(1.03,max(max(n0,n1),max(n2,n3)));k=max(k,s*smoothstep(.09,.2,abs(n0-n1)+abs(n2-n3))*(1.-smoothstep(35.,90.,dist/zm))*.8);
        k*=step(.1,c.a)*(1.-step(1.03,c.a))*(1.-smoothstep(120.,420.,dist/zm))*(1.-.96*pow(clamp((dist-mist.x)/(mist.y-mist.x),0.,1.),.7));
        if(heat>.5){float hg=dot(c.rgb,vec3(.3,.59,.11)),hq=smoothstep(1.6,2.6,hg);c.rgb=mix(vec3(.012,.02,.035)+vec3(.16,.2,.24)*sqrt(clamp(hg,0.,1.)),vec3(1.,.9,.72)*clamp(hg*.36,.7,1.1),hq);}
        vec3 col=mix(c.rgb,c.rgb*.12+vec3(.012,.008,.02),k);
        float g=dot(col,vec3(.3,.59,.11));col=mix(vec3(g),col,sat);
        if(nv.x>0.){ /* night vision: nv.x how far the goggles are down, from the top of the picture, nv.y the flare when they wake up, nv.z gain, nv.w changes with every picture */
          float L9=dot(col,vec3(.3,.59,.11)),gl=0.;float t9=gr9(v*713.+nv.w)*6.283;for(int i=0;i<12;i++){float a9=float(i)*2.4+t9,r9=3.+float(i)*2.6;gl+=max(0.,dot(texture2D(t,v+vec2(cos(a9),sin(a9))*px*r9).rgb,vec3(.3,.59,.11))-.35);}
          float a=(L9+gl*.045)*nv.z;a=min(1.,1.05*a/(a+1.));vec2 gp=floor(v/px/1.6);float n9=gr9(gp*.0137+nv.w)+gr9(gp*.0191-nv.w*1.7)-1.;a=clamp(a+n9*(.055+.05*(1.-a))*(.35+a),0.,1.);
          vec3 N9=mix(vec3(.002,.014,.006),vec3(.24,.86,.34),a)+vec3(.5,.14,.42)*smoothstep(.72,1.,a);vec2 e9=abs(v-vec2(.5,.5+(1.-nv.x)*1.24))*2.;e9*=e9*e9;float d9=pow(e9.x+e9.y,.3333);N9*=(1.-smoothstep(.46,1.07,d9)*.992)*(1.+nv.y);col=mix(col,N9,smoothstep(-.012,.012,v.y-1.12+nv.x*1.24));}
        vec2 q=v-.5;float vg=dot(q,q);col*=1.-vg*.35;col=mix(col,vec3(.55,.03,.02),clamp(hurt*vg*3.2,0.,.75));
        float al=1.;if(cut>.5){float in0=step(.1,c.a),ou=max(max(step(.1,n0),step(.1,n1)),max(step(.1,n2),step(.1,n3)));vec2 z=o*.8;ou=max(ou,max(max(step(.1,texture2D(t,v+z).a),step(.1,texture2D(t,v-z).a)),max(step(.1,texture2D(t,v+vec2(z.x,-z.y)).a),step(.1,texture2D(t,v-vec2(z.x,-z.y)).a))));al=max(in0,ou);col=in0>.5?mix(c.rgb,c.rgb*.12+vec3(.012,.008,.02),k):vec3(.012,.008,.02);}
        gl_FragColor=vec4(col*al,al);
        #include <colorspace_fragment>
      }`
    });
    this.post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); this.post.frustumCulled = false; this.ps = new THREE.Scene(); this.ps.add(this.post); this.pc = new THREE.Camera();
    // the glass of a scope: the same finish, cut out round, dark where the eye is off its axis
    const lu = this.lu = {...this.u, t: {value: null}, d: {value: null}, px: {value: new THREE.Vector2()}, near: {value: .3}, far: {value: 2200}, ink: {value: 1}, heat: {value: 0}, zm: {value: 4}, k: {value: 1}, shy: {value: new THREE.Vector2()}, fl: {value: 1}, lum: {value: new THREE.Color(1, 1, 1)}}; const lf = mat.fragmentShader.replace('uniform vec2 mist;', 'uniform vec2 mist,shy;uniform float k9,fl;uniform vec3 lum;').replace('vec4 c=texture2D(t,v);', 'vec2 lq=(v-.5)*2.52,v=clamp(lq*.5+.5,0.,1.);vec4 c=texture2D(t,v);').replace('gl_FragColor=vec4(col*al,al);', `float lr=length(lq),sd=length(lq-shy),an=atan(lq.y,lq.x),f1=fl*1.26;col*=1.-.97*smoothstep(.84,1.03,sd);col*=1.-.9*smoothstep(.95,.985,lr);
        // the ring round the glass, in the flat tones of everything else: a rubber lip, a bright bevel where the sky falls on it, grooves, and an ink line outside
        float up=sin(an)*.8+cos(an)*-.35,ro=(lr-1.)/.2;vec3 rg=mix(vec3(.022,.024,.032),vec3(.05,.055,.07),step(-.25,up));rg=mix(rg,vec3(.115,.125,.15),step(.42,up)*step(.34,ro)*step(ro,.86));rg=mix(rg,vec3(.2,.215,.25),step(.66,up)*step(.56,ro)*step(ro,.72));
        rg*=1.-.55*step(ro,.2);rg*=1.-.4*step(.72,ro)*step(.5,fract(an*11.1408));rg=mix(rg,vec3(.008,.007,.012),max(1.-smoothstep(0.,f1,abs(lr-1.)-.006),smoothstep(.0,f1,lr-1.185)));rg*=lum;
        col=mix(col,rg,smoothstep(1.-f1,1.,lr));al=(1.-smoothstep(1.215-f1,1.215,lr))*k9;gl_FragColor=vec4(col*al,al);`); lu.k9 = lu.k;
    const lm = this.lm = new THREE.ShaderMaterial({uniforms: lu, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, vertexShader: mat.vertexShader, fragmentShader: lf}), lq = new THREE.Mesh(this.post.geometry, lm); lq.frustumCulled = false; this.ls = new THREE.Scene(); this.ls.add(lq); this.cz = new THREE.PerspectiveCamera(10, 1, .3, 2200); this.lens = null;
    this.size();
  }
  size() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, this.quality ? 1.5 : 1) * (this.quality ? 1 : .8);
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); const W = Math.floor(w * pr), H = Math.floor(h * pr); this.rt.setSize(W, H); this.u.px.value.set(1 / W, 1 / H); this.u.ink.value = Math.max(1, H / 900);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  low(on) { this.quality = on ? 0 : 1; SLIM.on = on ? 1 : 0; this.rt.samples = on ? 0 : 4; this.rt.dispose(); this.size(); }
  // What the scope shows, drawn into its glass. l: {x, y: its middle on the screen from -1 to 1, s: how much of the height it fills, zoom, k, heat, sh, before(), after()}
  glass(scene, l) {
    const r = this.r, H = this.rt.height, N = Math.max(64, Math.ceil(H * .58)), u = this.lu, c = this.cz; if (!this.rz || this.rz.width !== N || this.rz.samples !== this.rt.samples) { if (this.rz) { this.rz.depthTexture.dispose(); this.rz.dispose(); } this.rz = new THREE.WebGLRenderTarget(N, N, {type: THREE.HalfFloatType, samples: this.rt.samples, depthTexture: new THREE.DepthTexture(N, N)}); this.rz.depthTexture.type = THREE.UnsignedIntType; }
    c.position.copy(this.cam.position); c.quaternion.copy(this.cam.quaternion); c.fov = 2 * Math.atan(l.s * Math.tan(.541) / l.zoom) * 57.2958; c.updateProjectionMatrix(); c.updateMatrixWorld();
    l.before(); r.setRenderTarget(this.rz); r.render(scene, c); l.after(); r.setRenderTarget(null);
    const w = innerWidth, h = innerHeight, D = l.s * h * 1.26; u.t.value = this.rz.texture; u.d.value = this.rz.depthTexture; u.px.value.set(1 / N, 1 / N); u.near.value = c.near; u.far.value = c.far; u.ink.value = Math.max(1, H / 900) * N / (l.s * H); u.zm.value = l.zoom; u.heat.value = l.heat ? 1 : 0; u.k.value = l.k; u.shy.value.set(l.sh[0], l.sh[1]); u.fl.value = Math.min(.5, 3 / (l.s * H)); u.lum.value.copy(l.lum);
    const a = r.autoClear; r.autoClear = false; r.setViewport((l.x + 1) / 2 * w - D / 2, (l.y + 1) / 2 * h - D / 2, D, D); r.render(this.ls, this.pc); r.setViewport(0, 0, w, h); r.autoClear = a;
  }
  render(scene) {
    this.u.near.value = this.cam.near; this.u.far.value = this.cam.far;
    this.r.setRenderTarget(this.rt); this.r.render(scene, this.cam); this.r.setRenderTarget(null); this.r.render(this.ps, this.pc); if (this.glow && this.glow.R.scene === scene) this.glow.draw(this.r, this.cam); const l = this.lens; if (l && l.scene === scene && l.k > .01) this.glass(scene, l);
  }
}
// Sun, sky light, sky dome and fog for a scene
const FLASH = new THREE.Color('#dfe6ff');
export class Air {
  constructor(scene, far = 1250) {
    this.scene = scene; this.sun = new THREE.DirectionalLight(); this.hemi = new THREE.HemisphereLight(); this.sun.castShadow = true;
    const s = this.sun.shadow; s.mapSize.set(2048, 2048); const c = s.camera; c.left = c.bottom = -95; c.right = c.top = 95; c.near = 1; c.far = 360; s.bias = -.0008; s.normalBias = .12; s.autoUpdate = false; s.needsUpdate = true; this.n = 0;
    const f = this.fine = new THREE.DirectionalLight('#000', 0), q = f.shadow; f.castShadow = true; q.mapSize.set(2048, 2048); q.camera.near = 1; q.camera.far = 320; q.bias = -.0004; q.normalBias = .035; this.span = 0;
    scene.add(this.sun, this.sun.target, this.hemi); scene.add(f, f.target); // the sun must come first: the shader reads its shadow from light 0 and the fine map from light 1
    scene.fog = new THREE.Fog('#fff', far * .16, far);
    this.u = {top: {value: new THREE.Color()}, hor: {value: new THREE.Color()}, sun: {value: new THREE.Color()}, dir: {value: new THREE.Vector3()}, time: {value: 0}, night: {value: 0}, cov: {value: 0}, haze: {value: 0}, flash: {value: 0}, fogc: {value: new THREE.Color()}, bolt: {value: new THREE.Vector3()}}; this.wx = {cloud: 0, fog: 0, rain: 0, storm: 0, flash: 0, bolt: null}; this.far = far;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform vec3 top,hor,sun,dir,fogc,bolt;uniform float time,night,cov,haze,flash;
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 q){return n(q)*.5+n(q*2.1)*.28+n(q*4.3)*.15+n(q*9.)*.07;}
      void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(hor,top,smoothstep(0.,.55,floor(y*22.)/22.+fract(y*22.)*.02));
        float s=dot(d,dir);c=mix(c,sun*1.15,smoothstep(.9975,.998,s));c+=sun*.12*step(.985,s)*(1.-night*.6);
        float az=atan(d.x,d.z),el=asin(clamp(d.y,-1.,1.));
        vec2 sc=d.xz/(d.y+.4)*46.;for(int k=0;k<2;k++){vec2 g=floor(sc),f=fract(sc)-.5;float r=h(g+float(k)*17.);vec2 o=(vec2(h(g+3.),h(g+7.))-.5)*.7;c+=step(.80,r)*step(length(f-o),.035+.05*step(.965,r)+.02*step(.9,r))*night*smoothstep(.03,.16,d.y)*(.45+.55*h(g+11.));sc=sc*1.7+9.;}
        float m=0.,lt=0.;vec2 sd=normalize(vec2(sin(atan(dir.x,dir.z)-az),.75));
        for(int i=0;i<11;i++){float fi=float(i),a0=fi*.5712+h(vec2(fi,1.))*.45+time*.0012,e0=.10+.42*h(vec2(fi,2.))*h(vec2(fi,8.))+.05*h(vec2(fi,6.)),w=.10+.15*h(vec2(fi,3.));float da=mod(az-a0+3.14159,6.28318)-3.14159;vec2 p=vec2(da*cos(el),(el-e0))/w;if(abs(p.x)>1.7||p.y>1.3||p.y<-.12)continue;
          for(int j=0;j<6;j++){float fj=float(j)/5.-.5,hh=h(vec2(fi,float(j)+11.)),R=.24+.30*(1.-abs(fj)*1.5)+.16*hh;vec2 q=p-vec2(fj*2.1+(hh-.5)*.2,.02+.16*hh*(1.-abs(fj)));float in1=step(length(q*vec2(1.,1.12)),R)*step(-.09-.03*sin(p.x*5.+fi),p.y);m=max(m,in1);lt=max(lt,in1*step(length((q-sd*.10)*vec2(1.,1.12)),R*.84)*step(.06+.05*sin(p.x*6.+fi*2.),p.y));}}
        vec2 wq=(d.xz*mat2(.8,.6,-.6,.8))/(max(d.y,0.)+.12);float wi=smoothstep(.62,.63,n(wq*vec2(.75,3.6)+vec2(time*.002,0.))*.7+n(wq*vec2(2.6,9.))*.3)*smoothstep(.14,.24,el);c=mix(c,mix(hor,vec3(1.),.35*(1.-night)),wi*.24*(1.-m));
        vec3 wc=mix(vec3(1.),sun/max(sun.r,.01),smoothstep(.55,.3,sun.b/max(sun.r,.01)));vec3 cl=mix(mix(hor,top,.42),mix(hor,wc,.72*(1.-night)),lt);cl=mix(cl,mix(top,hor,.34+.3*lt),night*.85);c=mix(c,cl,m*.95*(1.-smoothstep(.5,.9,cov)));
        if(cov>.02){vec2 oq=wq*.62+vec2(time*.004,time*.0015);float a=fb(oq),b=n(oq*1.7+9.)*.6+n(oq*3.9+4.)*.4,lo=smoothstep(.05,.22,el),th=1.-cov*.85,k=mix(step(.62,cov*1.1),step(th,a),lo);vec3 g=mix(hor,top,.42);vec3 oc=mix(g,hor,.30*step(.50,b));oc=mix(oc,oc*.86,step(.62,a*.55+b*.45));oc=mix(mix(hor,g,.35),oc,lo);c=mix(c,oc,k*smoothstep(.02,.25,cov));}
        c+=vec3(.20,.22,.30)*flash*(1.-.5*y);
        if(bolt.y>0.&&el>-.02&&el<.7){float da=mod(az-bolt.x+3.14159,6.28318)-3.14159,j=0.,am=.10,fr=7.;for(int i=0;i<4;i++){j+=(n(vec2(el*fr,bolt.z+fr))-.5)*am;am*=.52;fr*=2.3;}float w=.0034*(1.1-el),s1=step(abs(da-j),w),q=.34-el,s2=step(0.,q)*step(abs(da-j-q*.34-(n(vec2(el*31.,bolt.z))-.5)*.03),w*.55),s3=step(0.,q-.1)*step(abs(da-j+(q-.1)*.42-(n(vec2(el*37.,bolt.z+5.))-.5)*.03),w*.45);c=mix(c,vec3(1.25,1.22,1.4),max(s1,max(s2,s3))*bolt.y);}
        c=mix(c,fogc,haze*(1.-.3*smoothstep(.15,.9,d.y)));gl_FragColor=vec4(c,0.);}`
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -1; scene.add(this.dome); this.az = .7; this.want = 19; this.sx = 1e9; this.sz = 1e9; this.dir = new THREE.Vector3();
  }
  // the fine shadows somewhere else for one picture, wide enough for what a scope sees. back() puts them where they were
  lend(x, y, z, span) { const f = this.fine, c = f.shadow.camera; this.was9 = [f.position.clone(), f.target.position.clone()]; c.left = c.bottom = -span; c.right = c.top = span; c.updateProjectionMatrix(); const g = span * 2 / 2048 * 8; f.target.position.set(Math.round(x / g) * g, y, Math.round(z / g) * g); f.position.copy(this.dir).multiplyScalar(150).add(f.target.position); f.updateMatrixWorld(); f.target.updateMatrixWorld(); }
  back() { if (!this.was9) return; const f = this.fine, c = f.shadow.camera; f.position.copy(this.was9[0]); f.target.position.copy(this.was9[1]); c.left = c.bottom = -this.span; c.right = c.top = this.span; c.updateProjectionMatrix(); this.was9 = null; }
  // fx, fz: how far ahead of the camera the fine map should sit
  set(t, x, y, z, time = 0, fx = 0, fz = 0) {
    const l = lightAt(t); this.sun.color.copy(l.sun); this.sun.intensity = l.si; this.hemi.color.copy(l.sky); this.hemi.groundColor.copy(l.gr); this.hemi.intensity = l.hi;
    this.dir.set(Math.cos(l.el) * Math.sin(this.az), Math.sin(l.el), Math.cos(l.el) * Math.cos(this.az));
    if (this.span !== this.want) { this.span = this.want; const c = this.fine.shadow.camera; c.left = c.bottom = -this.span; c.right = c.top = this.span; c.updateProjectionMatrix(); }
    const put = (L, g, X, Z) => { const sx = Math.round(X / g) * g, sz = Math.round(Z / g) * g; L.target.position.set(sx, y, sz); L.position.copy(this.dir).multiplyScalar(150).add(L.target.position); };  // move in steps so shadow edges do not crawl
    put(this.fine, this.span * 2 / 2048 * 8, x + fx, z + fz); if (--this.n < 0 || Math.hypot(x - this.sx, z - this.sz) > 9) { this.n = 14; this.sx = x; this.sz = z; put(this.sun, .8, x, z); this.sun.shadow.needsUpdate = true; } else this.sun.position.copy(this.dir).multiplyScalar(150).add(this.sun.target.position);
    this.u.top.value.copy(l.top); this.u.hor.value.copy(l.hor); this.u.sun.value.copy(l.sun); this.u.dir.value.copy(this.dir); this.u.time.value = time; const N9 = this.u.night.value = Math.max(0, (t - .7) / .3), w = this.wx, u = this.u, gray = (q, k, m) => { const g = q.r * .3 + q.g * .59 + q.b * .11; q.r += (g * .95 - q.r) * k; q.g += (g - q.g) * k; q.b += (g * 1.08 - q.b) * k; q.multiplyScalar(m); };
    // clouds take the sun away and make everything gray, a storm makes it dark, fog swallows what is far
    { const C = w.cloud, dk = 1 - .18 * w.rain - .34 * w.storm; gray(u.top.value, .78 * C, (1 + .55 * C * (1 - N9)) * dk); gray(u.hor.value, .7 * C, (1 - .12 * C) * dk); gray(l.fog, .7 * C, (1 - .06 * C) * dk); this.sun.intensity *= 1 - .8 * C; gray(this.sun.color, .5 * C, 1); this.hemi.intensity *= (1 + .34 * C * (1 - N9 * .6)) * (1 - .24 * w.storm); gray(this.hemi.color, .55 * C, 1); gray(this.hemi.groundColor, .5 * C, 1); if (w.flash > 0) { this.hemi.intensity *= 1 + w.flash * (.55 + 1.5 * N9); this.hemi.color.lerp(FLASH, Math.min(.6, w.flash * .6)); } u.cov.value = C; u.haze.value = Math.max(0, w.fog * 1.06 - .06) ** 1.5 * .97; u.flash.value = w.flash; u.fogc.value.copy(l.fog); w.bolt ? u.bolt.value.set(w.bolt.az, 1, w.bolt.s) : u.bolt.value.set(0, 0, 0); const k = (1 - w.fog) ** 2; this.scene.fog.far = 175 + (this.far - 175) * k; this.scene.fog.near = this.far * .16 * k + 2; this.far > 500 ? MIST.value.set(this.scene.fog.near, this.scene.fog.far) : MIST.value.set(1e4, 2e4); /* no fog in a garage */ }
    this.scene.fog.color.copy(l.fog); this.dome.position.set(x, y - 20, z);
  }
}
export function dispose(scene) { scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { o.material.map && o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); }
