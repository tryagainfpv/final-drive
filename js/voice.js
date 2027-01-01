// Talking. Hold V. Sound goes straight from whoever speaks to those who may hear him, and to nobody else: each listener has a line of his own, and it is
// silent unless he is close enough, or on your team when you speak to the team. How loud somebody is, and where he comes from, is worked out where he is heard.
import * as A from './audio.js';
export const REACH = 60;                                                  // metres. Further away nobody hears you
// full volume at arm's length, then fading evenly for the ear
export const fade = d => d <= 3 ? 1 : d >= REACH ? 0 : Math.pow(1 - (d - 3) / (REACH - 3), 1.9);
export class Voice {
  constructor(G, party, ui) { this.G = G; this.P = party; this.ui = ui; this.mic = null; this.ch = 'near'; this.on = false; this.want = false; this.out = new Map(); this.in = new Map(); this.talk = new Map(); this.mute = new Set(); this.peer = null; this.tick = setInterval(() => this.step(), 60); }
  get can() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && !!window.RTCPeerConnection; }
  // the key goes down and up
  async hold(v) {
    if (!this.P.on) { if (v) this.ui.say('Voice chat works once you are in a lobby'); return; } this.want = v; if (!v) { this.set(false); return; } if (this.mic) { this.set(true); return; } if (this.asking) return;
    if (!this.can) { this.ui.say('This browser does not give the game a microphone', 'bad'); return; } this.asking = 1; this.ui.say('Allow the microphone to talk to the others');
    try { this.mic = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}}); for (const t of this.mic.getTracks()) { t.enabled = false; t.onended = () => this.drop(); } this.ui.say('Microphone on. Hold V to talk'); } catch (e) { this.ui.say(e && e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it in the address bar of your browser' : 'No microphone found', 'bad'); } this.asking = 0; if (this.want && this.mic) this.set(true);
  }
  // in the lobby there is only the team to talk to
  get lobby() { return !this.P.link; } get chan() { return this.lobby ? 'team' : this.ch; }
  flip() { this.ch = this.ch === 'near' ? 'team' : 'near'; this.ui.say(this.ch === 'near' ? 'You talk to whoever is near you' : 'You talk to your team only'); A.play('ui', .6); if (this.on) this.tell(); }
  set(v) { v = !!v && !!this.mic; if (v === this.on) return; this.on = v; A.play(v ? 'talk' : 'hush0', .5); this.tell(); this.step(); this.ui.talking(); }
  tell() { this.P.ask({k: 'talk', on: this.on ? 1 : 0, c: this.chan === 'team' ? 1 : 0}); }
  heard(m) { if (m.id === this.P.me) return; if (m.on) this.talk.set(m.id, {c: m.c ? 1 : 0, t: performance.now()}); else this.talk.delete(m.id); this.ui.talking(); }
  // where somebody stands, and how far from you that is. null: not out there
  far(id) { const N = this.P.link; if (!N || !N.R) return null; const m = N.mates.get(id), R = N.R; if (!m || !m.n || m.out || m.dead || R.over) return null; const p = R.driving ? R.rv : R.p; return {d: m.rv && m.rv === (R.driving ? R.rv : null) ? 0 : Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z), m}; }
  // may he hear me right now?
  may(p) { const me = this.P.mine; if (!me || !this.on) return false; const mate = p.team === me.team; if (this.lobby || p.raid !== me.raid) return mate; if (this.chan === 'team') return mate; const f = this.far(p.id); return f ? f.d < REACH : mate && !!(this.P.link && this.P.link.R.over); }
  step() {
    const L = this.P.L, net = this.P.net; if (!L || L.solo || !net || !net.peer) { if (this.out.size || this.in.size) this.close(); return; } if (this.peer !== net.peer) { this.close(); this.peer = net.peer; this.peer.on('call', c => this.ring(c)); }
    const now = performance.now(); for (const [id, t] of this.talk) if (now - t.t > 60000) this.talk.delete(id); if (this.on && now - (this.sent || 0) > 15000) { this.sent = now; this.tell(); }
    // one silent line to everybody, opened the first time you speak. It takes a moment, so it stays open
    if (this.mic) for (const p of L.p) { if (p.id === this.P.me || !p.peer) continue; let o = this.out.get(p.id); if (o && o.peer !== p.peer) { o.c.close(); this.out.delete(p.id); o = null; } if (!o && !(this.again && this.again[p.id] > now)) { (this.again = this.again || {})[p.id] = now + 6000; try { const s = new MediaStream([this.mic.getAudioTracks()[0].clone()]), c = this.peer.call(p.peer, s, {metadata: {v: 1}}); if (c) { o = {c, t: s.getAudioTracks()[0], peer: p.peer}; o.t.enabled = false; this.out.set(p.id, o); const gone = () => { if (this.out.get(p.id) === o) this.out.delete(p.id); o.t.stop(); }; c.on('close', gone); c.on('error', gone); } } catch (e) {} } if (o) o.t.enabled = this.may(p); }
    for (const [id, o] of this.out) if (!L.p.some(p => p.id === id)) { o.c.close(); this.out.delete(id); } for (const [id, o] of this.in) if (!L.p.some(p => p.id === id)) { this.hang(o); this.in.delete(id); }
    // everybody you hear gets his place
    const me = this.P.mine, N = this.P.link, R = N && N.R, C = A.context(); for (const [id, o] of this.in) { const p = L.p.find(q => q.id === id), t = this.talk.get(id); let g = 0, g3 = 0, cut = 16000; if (p && me && !this.mute.has(id) && t) { if (this.lobby || t.c) g = p.team === me.team ? 1 : 0; else { const f = this.far(id); if (f && f.d < .8) g = 1; else if (f) { g3 = fade(f.d); cut = 2200 + 13800 * Math.pow(Math.max(0, 1 - f.d / REACH), 1.3); const y = f.m.y + (f.m.rv ? 1.9 : 1.6), E = A.ear; if (f.d > 3 && E.sees && !E.sees(f.m.x, y, f.m.z)) { cut = Math.min(cut, 7000) * .32; g3 *= .8; } if (o.at) o.at.move(f.m.x, y, f.m.z, cut); } else g = p.team === me.team && R && R.over ? 1 : 0; } } o.vol = g + g3; if (o.g && C) { const n = C.currentTime, V = (this.G.S.voice ?? .9) * 1.25; o.g.gain.setTargetAtTime(g * V, n, .05); o.g3.gain.setTargetAtTime(g3 * V * 1.15, n, .05); } }
    A.snd.keep = this.in.size > 0; const k = this.now.map(q => q.id + ':' + q.c).join(); if (k !== this.was) { this.was = k; this.ui.talking(); }
  }
  // somebody opens his line to you. Only people in this lobby
  ring(c) {
    const p = this.P.L && this.P.L.p.find(q => q.peer === c.peer); if (!p) { c.close(); return; } c.answer(); c.on('stream', s => { const C = A.context(), old = this.in.get(p.id); if (old) this.hang(old); const o = {c, s}; this.in.set(p.id, o); if (!C) return; const a = o.a = new Audio(); a.muted = true; a.srcObject = s; a.play().catch(() => {}); // Chrome keeps a stream silent until something plays it
      // two ways in: from his place in the world, or, for the team, straight to both ears
      o.src = C.createMediaStreamSource(s); o.g = C.createGain(); o.g3 = C.createGain(); o.g.gain.value = o.g3.gain.value = 0; o.at = A.place(C.destination); o.src.connect(o.g).connect(C.destination); o.src.connect(o.g3).connect(o.at.in); }); const gone = () => { const o = this.in.get(p.id); if (o && o.c === c) { this.hang(o); this.in.delete(p.id); } }; c.on('close', gone); c.on('error', gone);
  }
  hang(o) { try { o.src && o.src.disconnect(); o.g && o.g.disconnect(); o.g3 && o.g3.disconnect(); o.at && o.at.end(); if (o.a) { o.a.srcObject = null; } o.c.close(); } catch (e) {} }
  // who is talking that you can hear: [{id, n, c, team}]
  get now() { const L = this.P.L; if (!L) return []; const me = this.P.mine; return [...this.talk].map(([id, t]) => { const p = L.p.find(q => q.id === id), o = this.in.get(id); return p && o && o.vol > .03 ? {id, n: p.name, c: t.c, mate: me && p.team === me.team, team: p.team} : null; }).filter(Boolean); }
  hush(id) { this.mute.has(id) ? this.mute.delete(id) : this.mute.add(id); }
  // the microphone is off for good until V is pressed again
  drop() { this.set(false); if (this.mic) for (const t of this.mic.getTracks()) t.stop(); this.mic = null; for (const o of this.out.values()) { o.t.stop(); o.c.close(); } this.out.clear(); this.again = {}; }
  close() { this.drop(); for (const o of this.in.values()) this.hang(o); this.in.clear(); this.talk.clear(); this.mute.clear(); this.peer = null; this.ui.talking(); }
}
