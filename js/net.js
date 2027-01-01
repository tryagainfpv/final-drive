// The wire. One player hosts, everybody else connects straight to them, browser to browser. A public PeerJS server only makes the introduction.
// Text messages always arrive and in order. Positions go over a second channel that may drop some: a late position is worth nothing.
export const VER = new URL(import.meta.url).search || 'dev';   // the stamp of this release. Old and new copies would not understand each other
const AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = 'final-drive-game-', ROOM = 20;
export const newCode = () => Array.from({length: 5}, () => AB[Math.floor(Math.random() * AB.length)]).join('');
let lib;
const load = () => lib = lib || new Promise((ok, no) => { if (window.Peer) return ok(window.Peer); const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = () => ok(window.Peer); s.onerror = () => { lib = null; no(new Error('The connection library did not load')); }; document.head.append(s); });
const opts = () => { const q = new URLSearchParams(location.search).get('peer'); if (!q) return {debug: 0}; const [host, port] = q.split(':'); return {host, port: +port, path: '/', debug: 0}; };
const WHY = {'peer-unavailable': 'No lobby with that code', network: 'Could not reach the server that connects players', 'server-error': 'Could not reach the server that connects players', 'browser-incompatible': 'This browser cannot connect to other players', 'socket-error': 'Could not reach the server that connects players', 'socket-closed': 'Could not reach the server that connects players', 'unavailable-id': 'taken'};
export class Net {
  // on: {msg(id, m), bin(id, ArrayBuffer), join(id, info), left(id), lost(why)}
  constructor(on) { this.on = on; this.links = new Map(); this.me = 0; this.next = 1; this.host = false; this.dead = false; this.out = 0; this.in = 0; this.beat = setInterval(() => this.pulse(), 2000); }
  async open(id) { const Peer = await load(); return new Promise((ok, no) => { const p = this.peer = id ? new Peer(id, opts()) : new Peer(opts()), t = setTimeout(() => no(new Error(WHY.network)), 15000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(new Error(WHY[e.type] || e.message)); if (this.fail) this.fail(new Error(WHY[e.type] || e.message)); }); p.on('disconnected', () => { if (!this.dead && !p.destroyed) setTimeout(() => { try { !this.dead && p.reconnect(); } catch (e) {} }, 1500); }); }); }
  async create(code) {
    this.host = true; const p = await this.open(PRE + code); p.on('connection', c => c.on('open', () => {
      if (this.links.size >= ROOM - 1 || (c.metadata || {}).v !== VER) { c.send(JSON.stringify({k: 'no', t: this.links.size >= ROOM - 1 ? 'That lobby is full' : 'You two have different versions of the game. Both of you, reload the page.'})); setTimeout(() => c.close(), 600); return; }
      const id = this.next++; this.wire(id, c); this.to(id, {k: 'hi', id}); this.on.join(id, {...(c.metadata || {}), peer: c.peer}); }));
  }
  async join(code, info) {
    const p = await this.open(); return new Promise((ok, no) => { const c = p.connect(PRE + code, {reliable: true, serialization: 'raw', metadata: {...info, v: VER}}), t = setTimeout(() => no(new Error('No answer. The host may be behind a strict network')), 20000); this.fail = e => { clearTimeout(t); no(e); };
      c.on('open', () => { this.wire(0, c); }); this.first = m => { if (m.k === 'hi') { clearTimeout(t); this.fail = null; this.me = m.id; ok(m.id); } else if (m.k === 'no') { clearTimeout(t); no(new Error(m.t)); } }; });
  }
  wire(id, c) {
    const L = {id, c, u: null, seen: performance.now()}; this.links.set(id, L); try { const u = L.u = c.peerConnection.createDataChannel('u', {negotiated: true, id: 101, ordered: false, maxRetransmits: 0}); u.binaryType = 'arraybuffer'; u.onmessage = e => { L.seen = performance.now(); this.in += e.data.byteLength; this.on.bin(id, e.data); }; } catch (e) {}
    c.on('data', d => { L.seen = performance.now(); let m; try { m = JSON.parse(d); } catch (e) { return; } this.in += d.length; if (m.k === 'pulse') return; if (this.first) { const f = this.first; this.first = null; f(m); if (m.k === 'hi' || m.k === 'no') return; } this.on.msg(id, m); });
    const gone = () => this.drop(id); c.on('close', gone); c.on('error', gone); try { c.peerConnection.addEventListener('connectionstatechange', () => { const q = c.peerConnection.connectionState; if (['failed', 'closed'].includes(q)) gone(); else if (q === 'disconnected') setTimeout(() => { if (this.links.get(id) === L && c.peerConnection && c.peerConnection.connectionState === 'disconnected') gone(); }, 8000); }); } catch (e) {}
  }
  drop(id) { const L = this.links.get(id); if (!L) return; this.links.delete(id); try { L.c.close(); } catch (e) {} if (this.dead) return; if (this.host) this.on.left(id); else this.on.lost('The connection to the host was lost'); }
  // building a county can freeze a slow computer for a while, so silence is forgiven for half a minute
  pulse() { const t = performance.now(); for (const [id, L] of this.links) { if (t - L.seen > 32000) this.drop(id); else this.to(id, {k: 'pulse'}); } }
  to(id, m) { const L = this.links.get(id); if (L && L.c.open) { const s = typeof m === 'string' ? m : JSON.stringify(m); this.out += s.length; try { L.c.send(s); } catch (e) {} } }
  all(m, not) { const s = JSON.stringify(m); for (const id of this.links.keys()) if (id !== not) this.to(id, s); }
  up(m) { this.to(0, m); }
  bin(id, b) { const L = this.links.get(id); if (L && L.u && L.u.readyState === 'open' && L.u.bufferedAmount < 65536) { this.out += b.byteLength; try { L.u.send(b); } catch (e) {} } }
  binAll(b, not) { for (const id of this.links.keys()) if (id !== not) this.bin(id, b); }
  close() { this.dead = true; clearInterval(this.beat); for (const L of this.links.values()) try { L.c.close(); } catch (e) {} this.links.clear(); try { this.peer && this.peer.destroy(); } catch (e) {} }
}
