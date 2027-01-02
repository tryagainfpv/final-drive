// Showing a new player around. In the garage Dot walks through the screens, and what she talks about is lit while the rest goes dark.
// On the first trip out Static is on the radio: each of his lines comes once, when it fits
import {SCRIPT, linesOf} from './lines.js';
import {TRADERS} from './econ.js';
import {speak, prime, has, length} from './say.js';
import * as A from './audio.js';
const LINE = Object.fromEntries(Object.keys(SCRIPT).map(f => [f, linesOf(f)])), text = (f, n) => LINE[f][n].t, at = (f, k) => LINE[f].findIndex(l => l.k === k), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const el = (h, p = document.body) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; p.append(e); return e; };
// a trader with a job whose missing things can be marked out there
const tracked = ui => { for (const t of Object.keys(TRADERS)) { ui.trd = t; ui.trv = 'jobs'; ui.draw(); if (ui.el.querySelector('.wb .job [data-do=track]')) return; } ui.trd = 't_dot'; ui.draw(); };
// bare: only the RV. go: what the screen has to show. lit: what she talks about
const STEPS = [
  {bare: 1}, {tab: 'stash', lit: ['.inv>section:nth-of-type(1)', '.inv>section:nth-of-type(2)']}, {tab: 'stash', lit: ['.inv>section:nth-of-type(3)']}, {tab: 'stash', lit: ['.inv>section:nth-of-type(4)']}, {tab: 'stash', lit: ['.inv>section:nth-of-type(2)', '.inv>section:nth-of-type(3)'], drag: 1},
  {tab: 'garage', lit: ['.gl', '.gr']}, {bare: 1}, {tab: 'work', lit: ['.seg .on', '.lft', '.rgt']}, {tab: 'store', lit: ['.seg .on', '.lft', '.rgt']},
  {tab: 'trade', go: ui => { ui.trd = 't_dot'; ui.trv = 'buy'; }, lit: ['.pick']}, {tab: 'trade', go: tracked, lit: ['.ware0']}, {tab: 'trade', go: tracked, lit: ['.wb .job [data-do=track]'], grow: 7}, {tab: 'trade', go: ui => { ui.trd = 't_boone'; ui.trv = 'buy'; }, lit: ['.fkit']}, {tab: 'road', lit: ['.road'], k: 'world'}, {tab: 'road', lit: ['.road', '.goer']}];
// a line on its own later on: what Dot says when you come back
const AFTER = {home: {tab: 'stash', lit: ['.win[data-a=trade]', '.win[data-a=garage]']}, county: {tab: 'road', lit: ['.road,.lob .start']}, dead: {tab: 'trade', go: ui => { ui.trd = 't_boone'; ui.trv = 'buy'; }, lit: ['.fkit']}};
export class Tour {
  constructor(G, ui) {
    this.G = G; this.ui = ui; this.on = 0; this.e = null; this.v = null; addEventListener('resize', () => this.place()); setInterval(() => this.on && this.place(), 250);
    addEventListener('keydown', e => { if (!this.on) return; e.stopImmediatePropagation(); if (['Enter', 'Space', 'ArrowRight'].includes(e.code)) { e.preventDefault(); if (!e.repeat) this.next(); } else if (e.code === 'ArrowLeft') this.back(); else if (e.code === 'Tab') e.preventDefault(); }, true);
    prime('dot');
  }
  // again: he asked for it, and then the radio tells it all once more as well
  start(again) { const P = this.G.P; if (again || !P.tut) P.tut = {}; P.tut.g = 0; let n = 0; this.l = STEPS.map(s => ({...s, n: s.k ? at('dot', s.k) : n++})); this.long = 1; this.open(); }
  // one line, pointing at something
  one(...l) { this.l = l.map(k => ({...AFTER[k], n: at('dot', k)})); this.long = 0; this.open(); }
  open() {
    this.stop(); this.on = 1; this.i = 0; this.e = el(`<div id="tour"><svg><path fill-rule="evenodd"/><g></g></svg><div class="drag9" hidden></div><div class="sign say9"><img alt=""><div><b></b><p></p><div class="fb"><button class="go9">Next</button><button class="q bk9">Back</button><span></span><button class="q sk9">Skip</button></div></div></div></div>`);
    this.e.querySelector('.go9').onclick = () => this.next(); this.e.querySelector('.bk9').onclick = () => this.back(); this.e.querySelector('.sk9').onclick = () => this.end(1); this.show();
  }
  get s() { return this.l[this.i]; }
  show() {
    const s = this.s, ui = this.ui, q = c => this.e.querySelector(c); ui.slot = 'ram'; document.body.classList.toggle('bare9', !!s.bare); ui.tab = s.tab === 'road' && this.G.party.on ? 'lobby' : s.tab || 'garage'; if (ui.view !== 'base') ui.show('base'); if (s.go) s.go(ui); ui.draw(); if (s.bare) this.G.base.look(null); else this.G.baseCam(); const w = ui.el.querySelector(s.lit ? s.lit[s.lit.length - 1] : 'none9'); if (w) w.scrollIntoView({block: 'nearest'});
    q('img').src = ui.faceOf('t_dot'); q('b').textContent = 'Dot'; q('p').textContent = text('dot', s.n); q('.fb span').textContent = this.long ? `${this.i + 1} of ${this.l.length}` : ''; q('.go9').textContent = this.i < this.l.length - 1 ? 'Next' : this.long ? 'Got it' : 'OK'; q('.bk9').hidden = !this.i; q('.sk9').hidden = !this.long || this.i === this.l.length - 1; q('.go9').focus({preventScroll: true});
    if (this.v) this.v.stop(); this.v = speak('dot', s.n); this.sig = ''; this.card = null; this.drag(s.drag); this.place();
  }
  // the dark with holes in it, and the card where it covers none of them
  place() {
    if (!this.on) return; const s = this.s, W = innerWidth, H = innerHeight, g = s.grow || 5, l = (s.lit || []).map(c => this.ui.el.querySelector(c)).filter(Boolean).map(e => e.getBoundingClientRect()).filter(r => r.width > 4).map(r => ({x: Math.max(2, r.left - g), y: Math.max(2, r.top - g), r: Math.min(W - 2, r.right + g), b: Math.min(H - 2, r.bottom + g)})), c = this.e.querySelector('.say9'), sig = [W, H, c.offsetHeight, ...l.flatMap(r => [r.x | 0, r.y | 0, r.r | 0, r.b | 0])].join(); if (sig === this.sig) return; this.sig = sig;
    const box = r => { const k = 12; return `M${r.x + k} ${r.y}H${r.r - k}a${k} ${k} 0 0 1 ${k} ${k}V${r.b - k}a${k} ${k} 0 0 1 ${-k} ${k}H${r.x + k}a${k} ${k} 0 0 1 ${-k} ${-k}V${r.y + k}a${k} ${k} 0 0 1 ${k} ${-k}z`; }; this.e.querySelector('path').setAttribute('d', `M0 0H${W}V${H}H0z${l.map(box).join('')}`); this.e.querySelector('g').innerHTML = l.map(r => `<path d="${box(r)}"/>`).join(''); this.e.querySelector('svg>path').style.opacity = s.bare ? 0 : 1;
    const w = c.offsetWidth, h = c.offsetHeight, m = 20; let best = 1e12, X = (W - w) / 2, Y = H - h - m * 2; if (!s.bare) { const cx = l.reduce((a, r) => a + (r.x + r.r) / 2, 0) / (l.length || 1), cy = l.reduce((a, r) => a + (r.y + r.b) / 2, 0) / (l.length || 1); for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) { const x = m + (W - w - m * 2) * i / 12, t9 = document.documentElement.classList.contains('full') ? 110 : m, y = t9 + (H - h - t9 - m) * j / 8; let v = Math.hypot(x + w / 2 - cx, (y + h / 2 - cy) * 1.1); for (const r of l) v += Math.max(0, Math.min(x + w, r.r + 10) - Math.max(x, r.x - 10)) * Math.max(0, Math.min(y + h, r.b + 10) - Math.max(y, r.y - 10)) * .5; if (v < best) { best = v; X = x; Y = y; } } }
    c.style.left = Math.round(X) + 'px'; c.style.top = Math.round(Y) + 'px';
  }
  // something slides from the stash into the backpack, over and over
  drag(on) {
    const d = this.e.querySelector('.drag9'); if (this.mv) this.mv.cancel(); this.mv = null; d.hidden = true; if (!on) return; const S = this.ui.el.querySelectorAll('.inv>section'), a = S[2] && S[2].querySelector('.it'), g = S[1] && [...S[1].querySelectorAll('.grid')].pop(); if (!a || !g) return; const r = a.getBoundingClientRect(), t = g.getBoundingClientRect(); d.replaceChildren(a.querySelector('span').cloneNode(true)); d.insertAdjacentHTML('beforeend', '<svg class="hand9" viewBox="0 0 24 24"><path d="M5 2l14 12-6 .6 3.6 6.6-3 1.6-3.5-6.8L5 20z" fill="#fff" stroke="#14191b" stroke-width="1.6" stroke-linejoin="round"/></svg>'); Object.assign(d.style, {width: r.width + 'px', height: r.height + 'px', left: 0, top: 0}); d.hidden = false;
    const A0 = `translate(${r.left}px,${r.top}px)`, B = `translate(${t.left + (t.width - r.width) * .5}px,${t.top + t.height * .6}px)`; this.mv = d.animate([{transform: A0, opacity: 0}, {transform: A0, opacity: 1, offset: .12}, {transform: A0, opacity: 1, offset: .2}, {transform: B, opacity: 1, offset: .72}, {transform: B, opacity: 1, offset: .86}, {transform: B, opacity: 0}], {duration: 2600, iterations: Infinity, easing: 'ease-in-out'});
  }
  next() { A.play('ui', 1); if (this.i >= this.l.length - 1) return this.end(); this.i++; this.show(); }
  back() { if (!this.i) return; A.play('ui', 1); this.i--; this.show(); }
  // no: he would rather find out himself, so the radio stays quiet too
  end(no) { const P = this.G.P, ui = this.ui, long = this.long; this.stop(); if (long) { P.tut = P.tut || {}; P.tut.g = 1; if (no) P.tut.no = 1; ui.trd = 't_dot'; ui.trv = 'buy'; } this.G.save(); if (long && no) ui.tab = 'stash'; ui.draw(); this.G.baseCam(); }
  stop() { if (this.v) this.v.stop(); this.v = null; if (this.mv) this.mv.cancel(); this.mv = null; if (this.e) this.e.remove(); this.e = null; this.on = 0; document.body.classList.remove('bare9'); }
  // back in the garage for the first time: what now?
  arrive() { const P = this.G.P, T = P.tut, o = this.last; this.last = null; if (!T || T.no || !T.g || !o) return; if (o === 'dead' ? !T.dead : !T.home) { T[o === 'dead' ? 'dead' : 'home'] = 1; this.one(o === 'dead' ? 'dead' : 'home', ...(T.county ? [] : ['county'])); T.county = 1; } }
}
// ---------- Static, on the radio ----------
const GAP = 7;
export class Guide {
  constructor(R) { this.R = R; const T = R.P.tut; this.T = T && !T.no ? (T.r = T.r || {}) : null; this.t = 0; this.free = 3.5; this.q = []; this.tick = 0; this.e = document.getElementById('radio'); this.hush(); if (this.T) prime('static-radio'); }
  say(k, now) { if (!this.T || this.T[k] || this.q.includes(k)) return; now ? this.q.unshift(k) : this.q.push(k); }
  hush() { if (this.v) this.v.stop(); this.v = null; this.till = 0; if (this.e) this.e.hidden = true; }
  step(dt, s) {
    if (!this.T) return; this.t += dt; if (this.till && this.t > this.till && !(this.v && this.v.v && !this.v.done)) { this.till = 0; this.v = null; this.e.hidden = true; this.free = this.t + GAP; }
    if ((this.tick -= dt) < 0) { this.tick = .4; this.look(); } if (this.till || this.t < this.free || !this.q.length || this.R.ui.view) return; const k = this.q.shift(); if (this.R.driving ? ['foot', 'scav', 'loud', 'hurt', 'loot', 'mark'].includes(k) : ['drive', 'place', 'exit'].includes(k)) return; /* it comes back when it fits again */ const n = at('static-radio', k), t = text('static-radio', n); this.T[k] = 1; this.v = has('static-radio', n) ? speak('static-radio', n, {radio: 1}) : null; if (!this.v) A.play('radio', .35);
    this.till = this.t + Math.max(length('static-radio', n) + .6, 2.2 + t.length * .055); this.e.innerHTML = `<img src="${this.R.ui.faceOf('t_static')}" alt=""><div><b>Static</b><p>${esc(t)}</p></div>`; this.e.hidden = false;
  }
  // what is going on, and is there something to say about it?
  look() {
    const R = this.R, p = R.p, rv = R.rv, W = R.W, T = this.T, dr = R.driving, x = dr ? rv.x : p.x, z = dr ? rv.z : p.z; this.say('start'); if (!T.start) return; /* the first line comes first */ if (R.trip > 12 && dr) this.say('drive');
    if (dr && !T.place && T.drive) for (const q of W.keep) { const d = Math.hypot(q.x - x, q.z - z); if (d < q.r + 130 && d > q.r * .7) { this.say('place'); break; } }
    if (!dr && (this.foot = (this.foot || 0) + .4) > 1.6) this.say('foot'); if (!dr) for (const o of R.H.l) if (!o.dead && !o.hide && !o.team && Math.hypot(o.x - x, o.z - z) < 48) { if (o.st !== 'fight') this.say('scav', 1); break; }
    if (!dr && R.shots > 0 && W.keep.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 40)) this.say('loud', 1); if (p.hp < 70 && !dr) this.say('hurt', 1); if (R.hist.looted > 1 && !dr) this.say('loot'); if (R.ui.finder && R.ui.finder.l.length) this.say('mark');
    for (const q of R.rvs) if (q !== rv && !q.out && !q.dead && q.own !== R.team && Math.hypot(q.x - x, q.z - z) < 120) { this.say('crew', 1); break; } if (!rv.out && !rv.dead && rv.hull < rv.st.hull * .5) this.say('rv', 1); if (R.t > .72 && R.day.name === 'Evening') this.say('dark'); if (R.n9 > 1) this.say('back', 1); if (R.sky.rain > .4) this.say('rain'); if (R.sky.fog > .8) this.say('fog'); if (R.day.name === 'Dawn' && R.t < .8 && R.trip > 30) this.say('dawn'); if (R.trip > 15 && W.keep.some(q => q.wail && Math.hypot(q.x - x, q.z - z) < 700)) this.say('siren'); for (const q of W.keep) { if (!this.was9) this.was9 = new Set(); if (q.r && Math.hypot(q.x - x, q.z - z) < q.r + 60 && q.crew && q.crew.some(c => c.dead)) this.was9.add(q); else if (this.was9.has(q) && q.crew && !q.crew.some(c => c.dead) && Math.hypot(q.x - x, q.z - z) < q.r + 260) { this.was9.delete(q); this.say('again', 1); } } if (R.P.raids < 1 && R.trip > 480) this.say('enough');
    if (dr && R.trip > 60) for (const q of R.outs) if (Math.hypot(q.x - x, q.z - z) < 90) { this.say('exit', 1); break; }
  }
}
