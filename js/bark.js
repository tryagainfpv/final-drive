// What scavs and other crews say, and when. The host's game decides who says which line, and everybody near enough hears it from his mouth.
// Without a recording they mumble and shout like before
import {BOOK} from './lines.js';
import {speak, has, length, prime} from './say.js';
import * as A from './audio.js';
const rnd = (a, b) => a + Math.random() * (b - a), HIGH = {fire: 3, down: 3, hurt: 2, alarm: 3, ambush: 3, spot: 2, rv: 2, friend: 2, reload: 2, leave: 2, fight: 1}, LOUD = {...HIGH, kill: 0}, MUM = {muse: 1, ask: 1, reply: 1}, YELL = {spot: 1, rv: 1, fight: 1, alarm: 1, ambush: 1, leave: 1};
const COVER = o => o.wear.face && !['shades', 'goggles'].includes(o.wear.face) || o.wear.head === 'moto';
export class Barks {
  constructor(R) { this.R = R; this.live = []; this.t = 0; this.tick = 0; this.used = new Map(); this.later = []; this.idle = rnd(4, 9); this.yell = 0; this.ok = new Map(); this.mut = 0; for (const f of ['rusty', 'twitch', 'deb', 'junior', 'sarge', 'mason', 'reyes']) { prime(f + '-quiet'); prime(f + '-loud'); } prime('brick'); }
  // everybody has one voice, and next to him stands nobody with the same one if it can be helped
  voice(o) {
    if (o.vc) return o.vc; if (o.role === 'heavy') return o.vc = 'brick'; const fem = COVER(o), W = o.role === 'raider' ? {mason: 1, ...(fem ? {reyes: 1.4} : {})} : {rusty: 1, twitch: 1, junior: .8, ...(fem ? {deb: 1.1} : {}), ...(o.army ? {sarge: 3.4} : {})}, near = {}; for (const q of this.R.H.l) if (q !== o && q.vc && !q.dead && Math.hypot(q.x - o.x, q.z - o.z) < 28) near[q.vc] = (near[q.vc] || 0) + 1;
    let b = -1; for (const v in W) { const s = W[v] * (.35 + Math.random()) / (1 + (near[v] || 0) * 4); if (s > b) { b = s; o.vc = v; } } return o.vc;
  }
  // how far he is from whoever could hear him
  far(o) { let d = 1e9; for (const c of this.ears) d = Math.min(d, Math.hypot(c.x - o.x, c.z - o.z)); return d; }
  // one of his lines for this, the one not heard for the longest time
  pick(o, c) { const l = (BOOK[this.voice(o)] || {})[c]; if (!l) return null; const ok = l.filter(q => has(q[0], q[1])); if (!ok.length) return null; return ok.map(q => [q, (this.used.get(q[0] + q[1]) || -200) + rnd(0, 70)]).sort((a, b) => a[1] - b[1])[0][0]; }
  // returns how long he takes, or 0 if he keeps quiet
  say(o, c, sure) {
    if (o.dead || o.hide && c !== 'ambush') return 0; const loud = c in HIGH, lim = loud ? 56 : 21, d = this.far(o); if (d > lim) return 0; const hi = HIGH[c] || 0; if (o.talk > this.t && !(hi > 1 && hi > (o.tkh || 0))) return 0;
    let n = 0; for (const q of this.live) if (q.o !== o && q.till > this.t) { const e = Math.hypot(q.o.x - o.x, q.o.z - o.z); if (e < (loud ? 42 : 26)) { if (q.c === c && !sure && this.t - q.t0 < 1.6) return 0; n++; } } if (n > (loud ? hi > 1 ? 2 : 1 : 0) && !sure) return 0;
    const l = this.pick(o, c); if (!l) { if (MUM[c] && this.t > this.mut && d < 17) { this.mut = this.t + 9; this.send(o, 0, 0, c); return 1.5; } if (YELL[c] && this.t > this.yell) { this.yell = this.t + 1.8; this.send(o, 0, 1, c); return 1; } return 0; }
    this.used.set(l[0] + l[1], this.t); const s = length(l[0], l[1]); o.talk = this.t + s + .25; o.tkh = hi; this.send(o, l[0], l[1], c); return s;
  }
  shout(o) { if (!this.say(o, 'fight', 1)) this.send(o, 0, 1, 'fight'); }
  send(o, f, n, c) { this.R.tell({k: 'bark', i: o.i, f, n, c}); this.play(o, f, n, c); }
  // on everybody's computer
  play(o, f, n, c) {
    const y = (o.y ?? 0) + (o.crouch ? 1.1 : 1.62); if (!f) { A.at(n ? 'shout' : 'mutter', o.x, o.z, n ? .8 : .34, y); return; } for (const q of this.live) if (q.o === o) q.h.stop(.05); this.live = this.live.filter(q => q.o !== o);
    const loud = c in HIGH, big = o.role === 'heavy'; this.live.push({o, c, t0: this.t, till: this.t + length(f, n) + .2, h: speak(f, n, {at: [o.x, y, o.z], far: loud ? 62 : 24, v: (loud ? 1.5 : 1.05) * (big ? 1.2 : 1)})});
  }
  step(dt) {
    this.t += dt; for (const q of this.live) { if (q.o.dead || q.o.row === undefined) { q.h.stop(.07); q.till = 0; } else q.h.move(q.o.x, q.o.y + (q.o.crouch ? 1.1 : 1.62), q.o.z); } if (this.live.some(q => this.t > q.till)) this.live = this.live.filter(q => this.t <= q.till);
    const R = this.R; if (R.N && !R.N.host || (this.tick -= dt) > 0) return; const D = .2 - this.tick; this.tick = .2; const H = R.H, E = this.ears = (H.Ts || []).filter(c => !c.a && !c.dead); if (!E.length) return; for (const q of this.later) if ((q.t -= D) < 0) { q.done = 1; if (!q.o.dead && (!q.if || q.if())) this.say(q.o, q.c, q.sure); } this.later = this.later.filter(q => !q.done);
    const wait = (o, c, t, f, sure) => this.later.push({o, c, t, if: f, sure}), near = H.close || [];
    for (const o of near) {
      const b = o.was || (o.was = {st: o.st, hp: o.hp, rel: 0, burn: 0, down: 0, dead: o.dead, hide: o.hide}), dn = o.down > 0; if (o.dead) { if (!b.dead) { b.dead = 1; this.fell(o, near, wait); } continue; }
      if (o.st !== b.st) { const c = o.st === 'fight' ? b.hide ? 'ambush' : o.tg && o.tg.rv && Math.random() < .6 ? 'rv' : 'spot' : o.st === 'seek' ? b.st === 'fight' ? 'lost' : 'hear' : b.st === 'seek' && !b.war ? 'calm' : b.st === 'fight' ? 'lost' : 0; if (o.st === 'fight') b.war = 1; else if (o.st === 'idle') b.war = 0; b.st = o.st; if (c === 'ambush' || c === 'spot' || c === 'rv') this.say(o, c); else if (c && !(o.place && o.place.up > 0 && c === 'hear')) wait(o, c, rnd(.3, 1.1), () => o.st !== 'fight'); }
      if (o.burn > 0 && !b.burn) this.say(o, 'fire'); b.burn = o.burn > 0; if (dn && !b.down) this.say(o, 'down'); if (dn && o.busy > 0 && !b.up) { b.up = 1; const q = near.find(q => q !== o && q.team === o.team && !q.dead && !(q.down > 0) && Math.hypot(q.x - o.x, q.z - o.z) < 2.6); if (q) this.say(q, 'revive'); } if (!dn) b.up = 0; b.down = dn;
      if (b.hp - o.hp > 6 && !dn && !(o.burn > 0)) { if (!(Math.random() < .6 && this.pick(o, 'hurt') && this.say(o, 'hurt')) && Math.random() < .5) A.at('grunt', o.x, o.z, .8, o.y + 1.3); } b.hp = o.hp; if (o.rel > 0 && !b.rel && Math.random() < .7) this.say(o, 'reload'); b.rel = o.rel > 0; b.hide = o.hide;
    }
    // somebody of ours went down. Whoever was after him says so
    for (const c of E) { const out = c.down > 0; if (out && !c.felt) { const q = near.filter(o => !o.dead && !o.hide && !(o.down > 0) && o.st === 'fight' && Math.hypot(o.x - c.x, o.z - c.z) < 40).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; if (q) wait(q, 'kill', rnd(.7, 1.3), null, 1); } c.felt = out; }
    // in the middle of a fight
    if ((this.war = (this.war || 2) - D) < 0) { const l = near.filter(o => !o.dead && o.st === 'fight' && !(o.down > 0) && !(o.talk > this.t) && this.far(o) < 48); this.war = l.length ? rnd(2.4, 5.2) : 1; if (l.length) this.say(l[Math.floor(Math.random() * l.length)], 'fight'); }
    // and when nothing happens: one of them thinks aloud, or asks the one beside him something
    if ((this.idle -= D) < 0) {
      this.idle = 1.2; const l = near.filter(o => !o.dead && !o.hide && o.st === 'idle' && !(o.down > 0) && !(o.talk > this.t) && this.t > (o.mum || 0) && this.far(o) < 19); if (!l.length) return; const o = l.sort((a, b) => this.far(a) - this.far(b))[Math.floor(Math.random() * Math.min(3, l.length))], C = o.sq; o.mum = this.t + 24;
      if (o.role === 'raider') { const c = C && C.leaving ? 'leave' : C && C.st === 'home' ? 'home' : C && C.st === 'loot' ? 'loot' : 0; if (c && this.say(o, c)) this.idle = rnd(9, 18); return; }
      const q = Math.random() < .5 && near.find(q => q !== o && !q.dead && !q.hide && q.st === 'idle' && !q.team && q.role !== 'heavy' && Math.hypot(q.x - o.x, q.z - o.z) < 8), s = q && o.role !== 'heavy' ? this.say(o, 'ask') : 0; if (s) { q.mum = this.t + 20; wait(q, 'reply', s + rnd(.35, .8), () => q.st === 'idle' && o.st === 'idle', 1); this.idle = s + rnd(9, 17); } else { const s = this.say(o, 'muse'); if (s) this.idle = s + rnd(8, 17); }
    }
  }
  // one of theirs is dead: a friend who was close by notices, if he knows there is a fight
  fell(o, near, wait) { const q = near.filter(q => q !== o && !q.dead && !q.hide && q.team === o.team && !(q.down > 0) && Math.hypot(q.x - o.x, q.z - o.z) < 24 && (q.st === 'fight' || Math.hypot(q.x - o.x, q.z - o.z) < 9 && this.R.W.sees(q.x, q.y + 1.5, q.z, o.x, o.y + .6, o.z))).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; if (q && Math.random() < .75) wait(q, 'friend', rnd(.5, 1.1)); }
  free() { for (const q of this.live) q.h.stop(.03); this.live = []; this.later = []; }
}
