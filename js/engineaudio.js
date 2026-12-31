// Joins the engine model (enginedsp.js) to a game or a page: one of these per engine you can hear. The model runs in an AudioWorklet,
// off the main thread, or in a script node where the browser will not load one.
//
//   const ctx = new AudioContext();                       // inside a click or key handler
//   const engine = new EngineAudio(ctx, ctx.destination);
//   engine.use('turbo4');
//   engine.set({rpm, red, throttle, level: 1}, dt);        // every frame
import {CARS, EngineCore} from './enginedsp.js';

const LEVEL = .68, mods = new WeakMap();
const load = (c, url) => {
  if (!mods.has(c)) mods.set(c, (async () => {
    if (c.audioWorklet) for (const u of [].concat(url || new URL('./enginedsp.js' + new URL(import.meta.url).search, import.meta.url).href)) try { await c.audioWorklet.addModule(u); return true; } catch (e) {}
    return false;
  })());
  return mods.get(c);
};

// From what the game knows to what the model wants. m remembers the smoothed throttle (load) and the limiter (lim) between frames.
// Use it directly when you run EngineCore yourself, for example to render to a file
export function inputs(m, s, dt = .016) {
  const th = s.throttle, rr = s.rpm / s.red;
  m.load += (th - m.load) * (1 - Math.exp(-dt / (th > m.load ? .035 : .025)));
  m.lim = th > .4 && !s.shifting && (rr > .985 || m.lim && rr > .955) ? 1 : 0;
  const w = Math.abs(s.shaft || 0);
  return {
    off: 0, rpm: s.rpm * (s.pitch || 1), load: m.load, boost: m.load < .2 ? 0 : s.boost || 0, cut: s.shifting ? 1 : 0, limit: m.lim,
    gear: w > 4 ? Math.min(2400, 450 + w * 2.75) : 0, push: Math.max(m.load, th < .1 ? .75 : .3) * (s.cabin || 1) * (s.reverse ? 2 : 1)
  };
}

export class EngineAudio {
  // out: the node to play into. o.url: where enginedsp.js is, if it is not beside this file (or a list of places to try in turn).
  // o.worklet: false forces the script node
  constructor(c, out, o = {}) {
    this.c = c; this.load = 0; this.lim = 0; this.off = 1; this.balance = {};
    this.onpop = null;                                    // called when fuel goes off in the pipe: light the exhaust here
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 9000;
    this.g = c.createGain(); this.g.gain.value = 0;
    this.pan = c.createStereoPanner ? c.createStereoPanner() : null;
    this.tone.connect(this.g); if (this.pan) this.g.connect(this.pan).connect(out); else this.g.connect(out);
    this.ready = (o.worklet === false ? Promise.resolve(false) : load(c, o.url)).then(ok => {
      if (this.dead) return;
      const key = this.key || 'turbo4', feel = this.balance;
      if (ok) try {
        this.node = new AudioWorkletNode(c, 'engine-sounds', {numberOfInputs: 0, outputChannelCount: [1], processorOptions: {key, feel}});
        this.node.port.onmessage = () => this.onpop && this.onpop();
        this.node.connect(this.tone); return;
      } catch (e) {}
      const e = this.core = new EngineCore(c.sampleRate, key, feel), s = this.node = c.createScriptProcessor(1024, 0, 1);
      s.onaudioprocess = ev => {
        const o = ev.outputBuffer.getChannelData(0); if (e.p.off) { o.fill(0); return; }
        e.process(o, null, o.length); if (e.banged) { e.banged = 0; this.onpop && this.onpop(); }
      };
      s.connect(this.tone);
    });
  }
  tell(d) { if (this.core) this.core.take(d); else if (this.node) this.node.port.postMessage(d); }

  // Put in an engine: a name in CARS, or a definition object of your own
  use(key) {
    if (this.key === key) return;
    this.key = key; this.e = typeof key === 'object' ? key : CARS[key] || CARS.turbo4; this.load = 0; this.lim = 0; this.tell({key});
  }
  // Change the numbers while it runs, without a restart
  tune(def) { this.key = this.e = def; this.tell({def}); }
  // Layer balance, for example {pops: 0, rasp: 2}. See FEEL
  feel(f) { Object.assign(this.balance, f); this.tell({feel: f}); }
  // Fire one by hand. They also happen by themselves
  bang(k = .8) { this.tell({bang: k}); }
  flutter(k = .8) { this.tell({flutter: k}); }

  to(p, v, t = .04) { p.setTargetAtTime(v, this.c.currentTime, t); }
  // Call every frame. s: rpm, red, throttle 0..1, boost 0..1, shaft (driven wheel speed x final drive, rad/s), shifting, reverse,
  //    level (0 is silent and stops the work), tone (Hz, lower is duller: distance or inside the car), pan -1..1,
  //    pitch (doppler, 1 is none), cabin (gears get louder inside, 1 is outside)
  set(s, dt = .016) {
    if (!this.e) return;
    this.to(this.g.gain, LEVEL * s.level);
    if (!s.level) { this.quiet = (this.quiet || 0) + dt; if (this.quiet > .4 && !this.off) { this.off = 1; this.tell({p: {off: 1}}); } return; }
    this.quiet = 0; this.off = 0;
    this.tell({p: inputs(this, s, dt)});
    this.to(this.tone.frequency, s.tone || 9000, .05); if (this.pan) this.to(this.pan.pan, s.pan || 0, .05);
  }
  // Take it out for good
  dispose() { this.dead = 1; if (this.node) { if (!this.core) this.node.port.postMessage({end: 1}); this.node.onaudioprocess = null; this.node.disconnect(); } this.g.disconnect(); if (this.pan) this.pan.disconnect(); }
}
