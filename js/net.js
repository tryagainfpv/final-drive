// The wire. One player hosts, everybody else connects straight to them, browser to browser. A public PeerJS server only makes the introduction.
// Text messages always arrive and in order. Positions go over a second channel that may drop some: a late position is worth nothing.
// One of the others is the heir: everybody keeps a silent second line to him. When the host is done or gone, those lines take over and nobody has to dial again.
export const VER = new URL(import.meta.url).search || 'dev';   // the stamp of this release. Old and new copies would not understand each other
const AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = 'odometer-0-game-', ROOM = 20, BIG = 50000;
export const newCode = () => Array.from({length: 5}, () => AB[Math.floor(Math.random() * AB.length)]).join('');
let lib;
const load = () => lib = lib || new Promise((ok, no) => { if (window.Peer) return ok(window.Peer); const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = () => ok(window.Peer); s.onerror = () => { lib = null; no(new Error('The connection library did not load')); }; document.head.append(s); });
const opts = () => { const q = new URLSearchParams(location.search).get('peer'); if (!q) return {debug: 0}; const [host, port] = q.split(':'); return {host, port: +port, path: '/', debug: 0}; };
const WHY = {'peer-unavailable': 'No lobby with that code', network: 'Could not reach the server that connects players', 'server-error': 'Could not reach the server that connects players', 'browser-incompatible': 'This browser cannot connect to other players', 'socket-error': 'Could not reach the server that connects players', 'socket-closed': 'Could not reach the server that connects players', 'unavailable-id': 'taken'}, now = () => performance.now();
export class Net {
  // on: {msg(id, m), bin(id, ArrayBuffer), join(id, info), left(id), lost(why), side(id, m), old(id, m), knows(id, peer), where(), slow()}
  // links: who we talk to. For a guest that is the host alone. spares: lines others keep to us, in case we have to take over. side: the one we keep to the heir
  constructor(on) { this.on = on; this.links = new Map(); this.spares = new Map(); this.olds = new Set(); this.side = null; this.box = []; this.me = 0; this.hub = 0; this.next = 1; this.host = false; this.dead = false; this.out = 0; this.in = 0; this.ms = 16; this.beat = setInterval(() => this.pulse(), 2000); }
  async open(id) { const Peer = await load(); return new Promise((ok, no) => { const p = this.peer = id ? new Peer(id, opts()) : new Peer(opts()), t = setTimeout(() => no(new Error(WHY.network)), 15000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(new Error(WHY[e.type] || e.message)); if (this.fail) this.fail(new Error(WHY[e.type] || e.message)); if (e.type === 'peer-unavailable' && this.nope) this.nope(); }); this.stay(p); p.on('connection', c => this.greet(c)); }); }
  stay(p) { p.on('disconnected', () => { if (!this.dead && !p.destroyed) setTimeout(() => { try { !this.dead && !p.destroyed && p.reconnect(); } catch (e) {} }, 1500); }); }
  async create(code) { this.host = true; this.code = code; await this.open(PRE + code); }
  // somebody calls
  greet(c) {
    c.on('open', () => {
      const q = c.metadata || {}; if (q.spare !== undefined) { if (q.v !== VER || !this.on.knows(q.spare, c.peer)) { c.close(); return; } this.wire(q.spare, c, this.host ? 'main' : 'spare'); return; } if (!this.host) { const p = this.on.where(); if (p) c.send(JSON.stringify({k: 'at', p})); setTimeout(() => c.close(), 900); return; } // the code still leads here, but somebody else is the host now
      if (this.links.size >= ROOM - 1 || q.v !== VER) { c.send(JSON.stringify({k: 'no', t: this.links.size >= ROOM - 1 ? 'That lobby is full' : 'You two have different versions of the game. Both of you, reload the page.'})); setTimeout(() => c.close(), 600); return; }
      const id = this.next++; this.wire(id, c); this.to(id, {k: 'hi', id, h: this.me}); this.on.join(id, {...q, peer: c.peer});
    });
  }
  async join(code, info) {
    this.code = code; const p = await this.open(); return new Promise((ok, no) => { let n = 0, c; const t = setTimeout(() => no(new Error('No answer. The host may be behind a strict network')), 24000); this.fail = e => { clearTimeout(t); no(e); };
      const dial = to => { c = p.connect(to, {reliable: true, serialization: 'raw', metadata: {...info, v: VER}}); const d = c; d.on('open', () => this.wire(-1, d)); }; dial(PRE + code);
      this.first = (m, L) => { if (m.k === 'hi') { clearTimeout(t); this.fail = this.first = null; this.me = m.id; this.hub = m.h || 0; this.links.delete(L.id); L.id = this.hub; this.links.set(L.id, L); ok(m.id); } else if (m.k === 'at' && n++ < 4) { this.links.delete(L.id); L.kind = 'old'; L.c.close(); dial(m.p); } else if (m.k === 'no' || m.k === 'at') { clearTimeout(t); this.first = null; no(new Error(m.t || 'The host cannot be reached')); } }; });
  }
  wire(id, c, kind = 'main') {
    const L = {id, c, u: null, seen: now(), kind}, had = kind === 'main' ? this.links.get(id) : kind === 'spare' ? this.spares.get(id) : null; if (kind === 'main') this.links.set(id, L); else if (kind === 'spare') this.spares.set(id, L); else this.side = L; if (had) { had.kind = 'old'; try { had.c.close(); } catch (e) {} }
    try { const u = L.u = c.peerConnection.createDataChannel('u', {negotiated: true, id: 101, ordered: false, maxRetransmits: 0}); u.binaryType = 'arraybuffer'; u.onmessage = e => { L.seen = now(); this.in += e.data.byteLength; if (L.kind === 'main') this.on.bin(L.id, e.data); }; } catch (e) {}
    c.on('data', d => { L.seen = now(); let m; try { m = JSON.parse(d); if (m.k === 'part') { L.part = m.i ? (L.part || '') + m.s : m.s; if (m.i < m.n - 1) return; m = JSON.parse(L.part); L.part = ''; } } catch (e) { return; } this.in += d.length; if (m.k === 'pulse') { L.ms = m.f || L.ms; return; } if (m.k === 'bye') { this.lose(L); return; } if (this.first && L.kind === 'main') { this.first(m, L); return; } if (L.kind === 'main') this.on.msg(L.id, m); else if (L.kind === 'old') this.on.old(L.id, m); else this.on.side(L.id, m); });
    const gone = () => this.lose(L); c.on('close', gone); c.on('error', gone); try { c.peerConnection.addEventListener('connectionstatechange', () => { const q = c.peerConnection.connectionState; if (['failed', 'closed'].includes(q)) gone(); else if (q === 'disconnected') setTimeout(() => { if (!L.end && c.peerConnection && c.peerConnection.connectionState === 'disconnected') gone(); }, this.on.slow() ? 26000 : 8000); }); } catch (e) {} return L;
  }
  // a line is dead. (While the county is being built, a computer may not answer for a long time, so that is forgiven above)
  lose(L) {
    if (L.end) return; L.end = 1; try { L.c.close(); } catch (e) {} this.olds.delete(L); if (this.side === L) this.side = null; if (this.spares.get(L.id) === L) this.spares.delete(L.id); if (this.links.get(L.id) !== L) return; this.links.delete(L.id); if (this.dead || L.kind !== 'main') return; if (this.host) this.on.left(L.id); else if (this.first) { const f = this.fail; this.first = null; f && f(new Error('The connection to the host was lost')); } else this.on.lost('The connection to the host was lost');
  }
  drop(id) { const L = this.links.get(id); if (L) this.lose(L); }
  get all_() { return [...this.links.values(), ...this.spares.values(), ...(this.side ? [this.side] : [])]; }
  // building a county can freeze a slow computer for a while. If it was ours, what the others said meanwhile is still to be read. If it was his, the line itself is alive, and then he gets a minute and a half
  pulse() { const t = now(), own = t - (this.pt || t); this.pt = t; for (const L of this.all_) { if (own > 5000) L.seen = Math.max(L.seen, t - 2500); const pc = L.c.peerConnection; if (t - L.seen > (pc && pc.connectionState === 'connected' ? 95000 : 32000)) this.lose(L); else this.raw(L, {k: 'pulse', f: Math.round(this.ms)}); } }
  raw(L, m) { if (!L || !L.c.open) return false; const s = typeof m === 'string' ? m : JSON.stringify(m); this.out += s.length; try { if (s.length < BIG) L.c.send(s); else { const n = Math.ceil(s.length / BIG); for (let i = 0; i < n; i++) L.c.send(JSON.stringify({k: 'part', i, n, s: s.slice(i * BIG, (i + 1) * BIG)})); } } catch (e) { return false; } return true; }
  to(id, m) { const L = this.links.get(id); return L ? this.raw(L, m) : false; }
  all(m, not) { const s = JSON.stringify(m); for (const id of this.links.keys()) if (id !== not) this.to(id, s); }
  // while nobody hosts, what has to be told waits
  up(m) { if (!this.links.has(this.hub)) { if (this.box.length < 800) this.box.push(m); } else this.to(this.hub, m); }
  bin(id, b) { const L = this.links.get(id); if (L && L.u && L.u.readyState === 'open' && L.u.bufferedAmount < 65536) { this.out += b.byteLength; try { L.u.send(b); } catch (e) {} } }
  binAll(b, not) { for (const id of this.links.keys()) if (id !== not) this.bin(id, b); }
  // ---------- changing hosts ----------
  // the silent line to the heir. done(1) when it stands, done(0) when he cannot be reached
  keep(id, peer, done) {
    if (this.side) { const L = this.side; this.side = null; L.kind = 'old'; this.lose(L); } if (!peer || this.dead) return; const k = this.dialing = {}; let c; const end = ok => { if (this.dialing !== k) { if (c && !ok) try { c.close(); } catch (e) {} return; } this.dialing = this.nope = null; clearTimeout(t); done(ok); }, t = setTimeout(() => { end(0); try { c.close(); } catch (e) {} }, 12000); this.nope = () => end(0); try { c = this.peer.connect(peer, {reliable: true, serialization: 'raw', metadata: {spare: this.me, v: VER}}); } catch (e) { end(0); return; } if (!c) { end(0); return; } c.on('open', () => { if (this.dialing !== k) { c.close(); return; } if (this.want === id) { this.want = null; const L = this.wire(id, c); this.flush(); end(1); return L; } this.wire(id, c, 'side'); end(1); });
  }
  // the host is somebody else from now on: the spare line becomes the real one. Without one, dial
  follow(id, peer) {
    for (const L of this.links.values()) this.retire(L); this.links.clear(); this.hub = id; const s = this.side; if (s && s.id === id && s.c.open) { this.side = null; s.kind = 'main'; this.links.set(id, s); this.flush(); return true; } this.want = id; let n = 0; const go = () => this.keep(id, peer, ok => { if (ok || this.dead || this.hub !== id) return; if (++n < 3) setTimeout(go, 800); else { this.want = null; this.on.lost('The new host cannot be reached'); } }); go(); return false;
  }
  flush() { const l = this.box; this.box = []; for (const m of l) this.up(m); }
  // an old line stays open for a moment: what was on its way still gets where it has to go
  retire(L, s = 6) { L.kind = 'old'; this.olds.add(L); setTimeout(() => this.lose(L), s * 1000); }
  // this game runs it from now on. Everybody who kept a line to us is connected at once. Returns what we had wanted to tell the host
  lead(next) { this.host = true; this.hub = this.me; this.next = Math.max(this.next, next || 1); for (const [id, L] of this.spares) { L.kind = 'main'; this.links.set(id, L); } this.spares.clear(); if (this.side) { this.retire(this.side, 0); this.side = null; } this.dialing = null; const l = this.box; this.box = []; this.gateAt(1500); return l; }
  // and this one no longer does
  yield_(id) { const H = this.links.get(id); this.host = false; this.hub = id; for (const L of this.links.values()) if (L !== H) this.retire(L, 9); this.links.clear(); if (H) this.links.set(id, H); }
  // the code of the lobby belongs to whoever opened it. Once he has left it is free, and the new host takes it over, so that friends still find their way in
  gateAt(ms) { clearTimeout(this.gt); this.gt = setTimeout(() => this.door(), ms); }
  door() { if (this.dead || !this.host || !this.code || this.gate || this.peer && this.peer.id === PRE + this.code) return; const p = new window.Peer(PRE + this.code, opts()); p.on('open', () => { if (this.dead) { p.destroy(); return; } this.gate = p; this.stay(p); p.on('connection', c => this.greet(c)); }); p.on('error', () => { if (this.gate === p) return; try { p.destroy(); } catch (e) {} this.gateAt(9000); }); }
  // wait: let the last words out first
  close(wait) { this.dead = true; clearInterval(this.beat); clearTimeout(this.gt); const L = [...this.all_, ...this.olds], P = [this.peer, this.gate], end = () => { for (const l of L) try { l.c.close(); } catch (e) {} for (const p of P) try { p && p.destroy(); } catch (e) {} this.links.clear(); this.spares.clear(); this.olds.clear(); this.side = null; }; if (wait) setTimeout(end, wait); else end(); }
}
