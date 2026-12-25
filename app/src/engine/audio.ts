import { decodeAbt } from '../data/assets.ts';
import type { GameFiles } from '../data/files.ts';
import { XmiPlayer } from './music.ts';
/** One digitised effect at a time, like the original driver, plus background music. */
export class Audio {
  ctx: AudioContext | null = null; sfxOn = true; musicOn = true; musicVol = 7;
  private bufs = new Map<string, { buf: AudioBuffer; rate: number }>(); private rates = new Map<string, number>();
  private cur: AudioBufferSourceNode | null = null; private gain!: GainNode; private endAt = 0; private looping = false; private player: XmiPlayer | null = null; private song = '';
  constructor(private files: GameFiles) {}
  /** browsers only allow sound after a user gesture */
  unlock() {
    if (!this.ctx) { try { this.ctx = new AudioContext(); } catch { return; } this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); this.player = new XmiPlayer(this.ctx); this.setMusicVol(this.musicVol); if (this.song) { const s = this.song; this.song = ''; this.music(s); } }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }
  suspend(v: boolean) { if (this.ctx) void (v ? this.ctx.suspend() : this.ctx.resume()); }
  private load(name: string) {
    let b = this.bufs.get(name); if (b || !this.ctx || !this.files.has(name)) return b;
    const { rate, pcm } = decodeAbt(this.files.get(name)), buf = this.ctx.createBuffer(1, Math.max(1, pcm.length), 22050), d = buf.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) d[i] = (pcm[i] - 128) / 128;
    this.bufs.set(name, b = { buf, rate }); return b;
  }
  rate(name: string, hz: number) { this.rates.set(name.toUpperCase(), hz); }
  play(name: string, loop = false) {
    name = name.toUpperCase(); this.stop(); if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return;
    const b = this.load(name); if (!b) return; const hz = this.rates.get(name) ?? b.rate, s = this.ctx.createBufferSource();
    s.buffer = b.buf; s.playbackRate.value = hz / 22050; s.loop = loop; this.gain.gain.value = 1; s.connect(this.gain); s.start(); this.cur = s; this.looping = loop; this.endAt = this.ctx.currentTime + b.buf.length / hz;
  }
  loop(name: string) { this.play(name, true); }
  stop() { if (this.cur) { try { this.cur.stop(); } catch {} this.cur = null; } this.looping = false; }
  get loops() { return !!this.cur && this.looping; }
  playing() { return !!this.cur && !!this.ctx && (this.looping || this.ctx.currentTime < this.endAt); }
  volume(v: number) { if (this.ctx) this.gain.gain.value = Math.max(0, Math.min(127, v)) / 127; }
  music(name: string) { if (this.song === name) return; this.song = name; this.player?.stop(); if (this.musicOn && this.player && this.files.has(name)) this.player.play(this.files.get(name)); }
  setMusic(on: boolean) { this.musicOn = on; if (!on) this.player?.stop(); else { const s = this.song; this.song = ''; if (s) this.music(s); } }
  setMusicVol(v: number) { this.musicVol = v; this.player?.volume(v / 11); }
}
