// From a list of worn items to the models and colours that draw them. The player and every scav go through here,
// so anything you see on somebody is a thing you can take off them.
import {ITEMS} from './data.js';
import {lin} from './rig.js';
const W = [1, 1, 1, 0];
export const SKIN = ['#e6b48e', '#e2ab84', '#d49a74', '#c68a62', '#a8714e', '#8a5a3e', '#6a4430'], HAIR = ['hair'];
// s: {slot: item id}, o: {head, skin, beard, mohawk, hair, grime, seed, heavy}
export function dress(s, o = {}) {
  const I = k => s[k] && ITEMS[s[k]], m = [], t = {C: lin(o.skin || SKIN[1]), A: W, B: W, D: W, E: W, F: W, G: W, H: W}, wear = d => { if (!d) return; m.push(...d.m); for (const k in d.t) t[k] = lin(...d.t[k]); };
  // the big one at the base wears what the army left him
  if (o.heavy > 1) { t.A = lin('#6d7550', 'camo'); t.B = lin('#656d4c', 'camo'); t.F = lin('#a39a72'); t.D = lin('#98906a'); t.H = lin('#3a3d36'); return {m: ['heavy', s.pants ? 'jgPants' : 'hvBoxers', ...[['top', 'jgTop'], ['vest', 'jgPlate'], ['hands', 'hvGloves'], ['head', 'jgHelm']].filter(k => s[k[0]]).map(k => k[1])], t, z: 0, bulk: 0}; }
  if (o.heavy) { t.B = lin('#6a6048'); return {m: ['heavy', s.pants ? 'hvPants' : 'hvBoxers', ...[['top', 'hvTop'], ['vest', 'hvPlate'], ['hands', 'hvGloves'], ['face', 'hvMask']].filter(k => s[k[0]]).map(k => k[1])], t, z: 0, bulk: 0}; } // a different build: his own things fit him and nothing else does
  const hat = I('head'), mask = I('face'), top = I('top'), vest = I('vest'), full = hat && hat.full;
  m.push(o.head || 'headA', 'arms'); if (top) wear(top); else m.push('chest'); if (I('pants')) wear(I('pants')); else { m.push('boxers'); t.B = lin('#c8d2d8'); } wear(vest); wear(I('hands')); wear(I('bag'));
  if (hat) wear(hat); if (o.nv) { const i = m.indexOf('nvg'); if (i >= 0) m[i] = 'nvgd'; } if (mask && !full) wear(mask);
  const hood = mask && mask.hood; if (!hat && !hood) { if (o.mohawk) { m.push('mohawk'); t.D = lin(o.mohawk); } else if (!o.bald) m.push('hair'); } else if (hat && hat.hair && !hood && !o.bald) m.push('hairShort');
  if (o.beard && !full && !(mask && !['shades', 'goggles'].includes(s.face))) m.push('beard');
  const T0 = s.top, V = s.vest, sleeve = !T0 || T0 === 'tank' ? 0 : ['tee', 'tee2', 'polo', 'campshirt', 'hivis'].includes(T0) ? .262 : /^flannel/.test(T0) ? .36 : .49, loose = T0 && !['tee', 'tee2', 'polo', 'tank', 'longsleeve'].includes(T0), nobelt = loose || ['riot', 'harness', 'eod', 'padvest', 'plates', 'assault'].includes(V), bulk = (vest && top && top.bulk || 0) * (V === 'riot' ? 1.9 : 1);
  return {pack: !!s.bag, sleeve: sleeve + (nobelt ? 10 : 0) + (loose ? 40 : 0), m, t, z: Math.max(top && top.z || 0, vest ? (vest.z || 0) + bulk : 0), bulk};
}
