import { decodeAct, decodePic, picCount } from '../data/assets.ts';
import type { Act, Picture, Sprite } from '../data/assets.ts';
import type { GameFiles } from '../data/files.ts';
export const W = 320, H = 200, BW = 640;
/** Drawing target: the 640x200 background, or the 320x200 visible frame. */
export type Page = 'bg' | 'fb';
export class Gfx {
  bg = new Uint8Array(BW * H); fb = new Uint8Array(W * H); pal = new Uint8Array(768);
  scroll = 0; fade = 1; /** colours 0x27-0xef at two thirds while a dialog is open */ dim = false;
  clip = { x0: 0, y0: 0, x1: W - 1, y1: H - 1 }; lineWidth = 1; font = 0;
  btns: Act; act: Act;
  private pics = new Map<string, Picture>(); private acts = new Map<string, Act>();
  private glyphs: { w: number; px: Uint8Array }[][] = []; private fw = [0, 0]; private lh = [8, 6];
  constructor(private files: GameFiles) {
    this.btns = this.act = this.loadAct('BTNS.ACT');
    for (let f = 0; f < 2; f++) {
      const p = this.pic('FONT.PIC', f), g = []; let max = 0;
      for (let c = 0; c < 256; c++) {
        const cx = (c & 15) * 8, cy = (c >> 4) * 8, px = new Uint8Array(64); let w = 0;
        for (let y = 0; y < 8 && cy + y < p.h; y++) for (let x = 0; x < 8; x++) if (p.px[(cy + y) * p.stride + cx + x]) { px[y * 8 + x] = 1; w = Math.max(w, x + 1); }
        g.push({ w, px }); max = Math.max(max, w);
      }
      this.fw[f] = max; this.glyphs.push(g);
    }
  }
  pic(name: string, i: number) { const k = name + i; let p = this.pics.get(k); if (!p) { p = decodePic(this.files.get(name), i); if (this.pics.size > 60) this.pics.clear(); this.pics.set(k, p); } return p; }
  count(name: string) { return picCount(this.files.get(name)); }
  loadAct(name: string) { let a = this.acts.get(name); if (!a) this.acts.set(name, a = decodeAct(this.files.get(name))); return a; }
  /** load a full screen picture into one half of the background; the left picture supplies the palette */
  loadHalf(name: string, i: number, half: number, palette = half === 0) { const p = this.pic(name, i); this.blit(p, half * W, 0, W); if (palette) { this.pal.set(p.pal); this.pal.fill(0, 0, 3); } }
  blit(p: Picture, x: number, y: number, maxW = BW) {
    const n = Math.min(p.w, maxW, BW - x);
    for (let r = 0; r < p.h; r++) if (y + r >= 0 && y + r < H) this.bg.set(p.px.subarray(r * p.stride, r * p.stride + n), (y + r) * BW + x);
  }
  /** draw part of a picture file at a background position; colour 0 is transparent and the palette stays */
  image(name: string, i: number, x: number, y: number) {
    const p = this.pic(name, i);
    for (let r = Math.max(0, -y); r < p.h && y + r < H; r++) for (let c = Math.max(0, -x); c < p.w && x + c < BW; c++) { const v = p.px[r * p.stride + c]; if (v) this.bg[(y + r) * BW + x + c] = v; }
  }
  begin() { for (let y = 0; y < H; y++) this.fb.set(this.bg.subarray(y * BW + this.scroll, y * BW + this.scroll + W), y * W); }
  setClip(x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1) { this.clip = { x0, y0, x1, y1 }; }
  sprite(i: number, act = this.act): Sprite { return act.sprites[Math.max(0, Math.min(act.sprites.length - 1, i))]; }
  put(page: Page, i: number, x: number, y: number, flip = false, act = this.act) {
    const s = act.sprites[i]; if (!s) return;
    const w = page === 'bg' ? BW : W, d = page === 'bg' ? this.bg : this.fb, c = page === 'bg' ? { x0: 0, y0: 0, x1: BW - 1, y1: H - 1 } : this.clip;
    const xa = Math.max(0, c.x0 - x), xb = Math.min(s.w, c.x1 + 1 - x), ya = Math.max(0, c.y0 - y), yb = Math.min(s.h, c.y1 + 1 - y);
    for (let r = ya; r < yb; r++) for (let q = xa, o = (y + r) * w + x; q < xb; q++) { const v = s.px[r * s.w + (flip ? s.w - 1 - q : q)]; if (v >= 0) d[o + q] = v; }
  }
  /** draw on the visible frame at a world position (scrolls with the background) */
  spr(i: number, x: number, y: number, flip = false, act = this.act) { this.put('fb', i, x - this.scroll, y, flip, act); }
  fill(page: Page, x: number, y: number, w: number, h: number, c: number) {
    const pw = page === 'bg' ? BW : W, d = page === 'bg' ? this.bg : this.fb, a = Math.max(0, x), b = Math.min(pw, x + w);
    if (b > a) for (let r = Math.max(0, y); r < Math.min(H, y + h); r++) d.fill(c, r * pw + a, r * pw + b);
  }
  hline(p: Page, x0: number, x1: number, y: number, c: number) { this.fill(p, Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, this.lineWidth, c); }
  vline(p: Page, x: number, y0: number, y1: number, c: number) { this.fill(p, x, Math.min(y0, y1), this.lineWidth, Math.abs(y1 - y0) + 1, c); }
  line(p: Page, x0: number, y0: number, x1: number, y1: number, c: number) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    const steep = -dy > dx;
    for (;;) { this.fill(p, x0, y0, steep ? this.lineWidth : 1, steep ? 1 : this.lineWidth, c); if (x0 === x1 && y0 === y1) break; const t = 2 * e; if (t >= dy) { e += dy; x0 += sx; } if (t <= dx) { e += dx; y0 += sy; } }
  }
  raised(p: Page, x: number, y: number, w: number, h: number) {
    this.fill(p, x, y, w, h, 0xf7); const r = x + w - 1, b = y + h - 1, l = this.lineWidth; this.lineWidth = 1;
    this.vline(p, r, y, b, 0xf8); this.vline(p, r - 1, y, b, 0xf8); this.hline(p, x, r, b, 0xf8); this.hline(p, x, r, b - 1, 0xf8);
    this.vline(p, x, y, b, 0xf6); this.vline(p, x + 1, y, b - 1, 0xf6); this.hline(p, x, r, y, 0xf6); this.hline(p, x, r - 1, y + 1, 0xf6); this.lineWidth = l;
  }
  sunken(p: Page, x: number, y: number, w: number, h: number) {
    this.fill(p, x, y, w, h, 0xf7); const r = x + w - 1, b = y + h - 1, l = this.lineWidth; this.lineWidth = 1;
    this.vline(p, x, y, b, 0xf8); this.hline(p, x, r, y, 0xf8); this.hline(p, x, r, b, 0xf6); this.vline(p, r, y, b, 0xf6); this.lineWidth = l;
  }
  // text
  get lineH() { return this.lh[this.font]; }
  private adv(c: number) { const g = this.glyphs[this.font][c & 255]; return g.w ? g.w + 1 : (this.fw[this.font] >> 1) + 1; }
  textW(t: string, font = this.font) { const f = this.font; this.font = font; let w = 0; for (let i = 0; i < t.length; i++) w += this.adv(t.charCodeAt(i)); this.font = f; return w; }
  text(p: Page, t: string, x: number, y: number, c: number, font = this.font) {
    const f = this.font; this.font = font; const w = p === 'bg' ? BW : W, d = p === 'bg' ? this.bg : this.fb;
    for (let i = 0; i < t.length; i++) {
      const k = t.charCodeAt(i) & 255, g = this.glyphs[font][k];
      for (let r = 0; r < 8; r++) for (let q = 0; q < g.w; q++) if (g.px[r * 8 + q] && y + r >= 0 && y + r < H && x + q >= 0 && x + q < w) d[(y + r) * w + x + q] = c;
      x += this.adv(k);
    }
    this.font = f; return x;
  }
  /** text on the visible frame, limited to the clip rectangle */
  textClip(t: string, x: number, y: number, c: number, font = this.font) { const { x0, y0, x1, y1 } = this.clip, keep = this.fb.slice(); this.text('fb', t, x, y, c, font); for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) if (q < x0 || q > x1 || r < y0 || r > y1) this.fb[r * W + q] = keep[r * W + q]; }
  right(p: Page, t: string, x: number, y: number, c: number, font = this.font) { this.text(p, t, x - this.textW(t, font), y, c, font); }
  center(p: Page, t: string, x: number, y: number, c: number, font = this.font) { this.text(p, t, x - (this.textW(t, font) >> 1), y, c, font); }
  wrap(t: string, max = 200, font = this.font): string[] {
    const out: string[] = []; let line = '';
    for (const word of t.split(' ')) { const n = line ? line + ' ' + word : word; if (line && this.textW(n, font) > max) { out.push(line.trimEnd()); line = word; } else line = n; }
    if (line.trim()) out.push(line.trimEnd()); return out;
  }
  /** rotate palette entries a..b: up=last colour moves to the front */
  rotate(a: number, b: number, up = false) {
    const p = this.pal;
    if (up) { const t = p.slice(b * 3, b * 3 + 3); p.copyWithin(a * 3 + 3, a * 3, b * 3); p.set(t, a * 3); }
    else { const t = p.slice(a * 3, a * 3 + 3); p.copyWithin(a * 3, a * 3 + 3, b * 3 + 3); p.set(t, b * 3); }
  }
}
