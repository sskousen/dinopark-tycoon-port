/** Plays the XMIDI songs with a small built-in FM style synthesiser. */
interface Ev { t: number; ch: number; type: number; a: number; b: number; dur: number }
export function parseXmi(d: Uint8Array): { events: Ev[]; length: number } {
  const str = (p: number) => String.fromCharCode(d[p], d[p + 1], d[p + 2], d[p + 3]); let p = 0;
  while (p < d.length - 8 && str(p) !== 'EVNT') p++;
  const len = (d[p + 4] << 24 | d[p + 5] << 16 | d[p + 6] << 8 | d[p + 7]) >>> 0; p += 8; const end = Math.min(d.length, p + len), events: Ev[] = []; let t = 0;
  const loops: { p: number; n: number }[] = [];
  const vlq = () => { let v = 0, b; do { b = d[p++]; v = v << 7 | b & 127; } while (b & 128 && p < end); return v; };
  while (p < end && events.length < 60000) {
    const b = d[p]; if (b < 0x80) { t += b; p++; continue; } p++;
    const ch = b & 15, k = b & 0xf0;
    if (b === 0xff) { const type = d[p++], l = vlq(); p += l; if (type === 0x2f) break; }
    else if (b === 0xf0 || b === 0xf7) { const l = vlq(); p += l; }
    else if (k === 0x90) { const n = d[p++], v = d[p++], dur = vlq(); if (v) events.push({ t, ch, type: k, a: n, b: v, dur }); }
    else if (k === 0xc0 || k === 0xd0) events.push({ t, ch, type: k, a: d[p++], b: 0, dur: 0 });
    else {
      const a = d[p++], v = d[p++];
      if (k === 0xb0 && a === 116) loops.push({ p, n: v || 1 });
      else if (k === 0xb0 && a === 117) { const l = loops[loops.length - 1]; if (l) { if (--l.n > 0) p = l.p; else loops.pop(); } }
      else events.push({ t, ch, type: k, a, b: v, dur: 0 });
    }
  }
  return { events, length: Math.max(t, 1) };
}
/** [carrier wave, modulator ratio, modulation depth, attack, decay, sustain, release] per General MIDI family */
const FAM: [OscillatorType, number, number, number, number, number, number][] = [
  ['sine', 1, 1.6, .003, .9, .15, .15], ['sine', 3.5, 1.4, .002, .7, .05, .2], ['sine', 1, .8, .01, .1, .9, .06], ['triangle', 2, 1.1, .003, .6, .15, .1],
  ['sine', 1, 1.5, .004, .5, .35, .08], ['sawtooth', 1, .1, .06, .2, .8, .15], ['sawtooth', 1, .1, .08, .3, .8, .2], ['sine', 1, 2.2, .03, .2, .75, .1],
  ['sine', 1, 1.8, .03, .2, .7, .08], ['triangle', 1, .3, .04, .1, .85, .08], ['square', 1, .2, .005, .2, .6, .06], ['sine', 2, 1, .15, .4, .7, .4],
  ['sine', 1.5, 1.5, .1, .5, .5, .4], ['sine', 3, 1.8, .003, .5, .1, .1], ['sine', 1.4, 2, .002, .3, 0, .1], ['sine', 7, 3, .02, .4, .2, .2]];
const RATE = 120;
export class XmiPlayer {
  private out: GainNode; private song: ReturnType<typeof parseXmi> | null = null; private i = 0; private t0 = 0; private timer: ReturnType<typeof setInterval> | null = null;
  private prog = new Uint8Array(16); private vol = new Uint8Array(16).fill(100); private expr = new Uint8Array(16).fill(127); private pan = new Uint8Array(16).fill(64); private bend = new Float32Array(16);
  private live = new Set<AudioScheduledSourceNode>(); private noise: AudioBuffer;
  constructor(private ctx: AudioContext) {
    this.out = ctx.createGain(); const c = ctx.createDynamicsCompressor(); this.out.connect(c); c.connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  volume(v: number) { this.out.gain.value = v * 1.6; }
  play(d: Uint8Array) { this.stop(); this.song = parseXmi(d); this.i = 0; this.t0 = this.ctx.currentTime + .1; this.timer = setInterval(() => this.pump(), 60); }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; for (const n of this.live) try { n.stop(); } catch {} this.live.clear(); }
  private pump() {
    const s = this.song, now = this.ctx.currentTime; if (!s || !s.events.length) return; if (this.t0 + s.length / RATE < now - 1) { this.t0 = now; this.i = 0; }
    for (;;) {
      if (this.i >= s.events.length) { this.i = 0; this.t0 += s.length / RATE; if (this.t0 > now + 1) return; }
      const e = s.events[this.i], t = this.t0 + e.t / RATE; if (t > now + .3) return; this.i++;
      if (e.type === 0xc0) this.prog[e.ch] = e.a; else if (e.type === 0xe0) this.bend[e.ch] = ((e.b << 7 | e.a) - 8192) / 8192 * 2;
      else if (e.type === 0xb0) { if (e.a === 7) this.vol[e.ch] = e.b; else if (e.a === 11) this.expr[e.ch] = e.b; else if (e.a === 10) this.pan[e.ch] = e.b; }
      else if (e.type === 0x90 && t > now - .05) this.note(e, Math.max(t, now));
    }
  }
  private keep(n: AudioScheduledSourceNode) { this.live.add(n); n.onended = () => this.live.delete(n); }
  private note(e: Ev, t: number) {
    if (this.live.size > 90) return; const c = this.ctx, g = c.createGain(), lv = (e.b / 127) ** 1.3 * (this.vol[e.ch] / 127) * (this.expr[e.ch] / 127) * .32, p = c.createStereoPanner(); p.pan.value = (this.pan[e.ch] - 64) / 64; g.connect(p); p.connect(this.out);
    if (e.ch === 9) {
      const low = e.a < 37 || e.a === 41 || e.a === 43 || e.a === 45 || e.a === 47 || e.a === 48 || e.a === 50, len = low ? .22 : e.a === 38 || e.a === 40 ? .16 : e.a === 46 || e.a >= 49 && e.a < 60 ? .35 : .05;
      g.gain.setValueAtTime(lv * (low ? 2 : .8), t); g.gain.exponentialRampToValueAtTime(.0005, t + len);
      if (low) { const o = c.createOscillator(), f = e.a < 37 ? 130 : 90 + (e.a - 40) * 14; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 2.5, t + len); o.connect(g); o.start(t); o.stop(t + len); this.keep(o); }
      else { const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = this.noise; f.type = e.a === 38 || e.a === 40 ? 'bandpass' : 'highpass'; f.frequency.value = e.a === 38 || e.a === 40 ? 1900 : 7000; n.connect(f); f.connect(g); n.start(t); n.stop(t + len); this.keep(n); }
      return;
    }
    const [wave, ratio, depth, atk, dec, sus, rel] = FAM[this.prog[e.ch] >> 3], f = 440 * 2 ** ((e.a - 69 + this.bend[e.ch]) / 12), len = Math.max(.03, e.dur / RATE), o = c.createOscillator(), m = c.createOscillator(), md = c.createGain();
    o.type = wave; o.frequency.value = f; m.frequency.value = f * ratio; const k = wave === 'sawtooth' ? .35 : 1; md.gain.setValueAtTime(f * depth, t); md.gain.exponentialRampToValueAtTime(Math.max(1, f * depth * .3), t + dec); m.connect(md); md.connect(o.frequency); o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv * k, t + atk); g.gain.setTargetAtTime(lv * k * sus, t + atk, dec / 3); g.gain.setTargetAtTime(0, t + Math.max(len, atk), rel / 3);
    o.start(t); m.start(t); o.stop(t + len + rel * 2); m.stop(t + len + rel * 2); this.keep(o); this.keep(m);
  }
}
