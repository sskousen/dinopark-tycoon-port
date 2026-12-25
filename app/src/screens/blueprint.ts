import type { App } from '../engine/app.ts';
import type { Act } from '../data/assets.ts';
/** Plan of the ten pens on the right half of the picture, shared by land, store, dinosaur mart, office and auction. */
export class Blueprint {
  act: Act; anim = new Int16Array(10).fill(-1); private label = 0; private blink = 0;
  constructor(private a: App) { this.act = a.gfx.loadAct('BLUEPRNT.ACT'); }
  /** hit areas 5000-5009 */
  hits() { for (let i = 0; i < 10; i++) { const r = this.a.exe.i16s(0x5b32 + i * 16, 4); this.a.hit(r[0], r[1], r[2], r[3], 5000 + i); } }
  rect(i: number) { return this.a.exe.i16s(0x5b32 + i * 16, 4); }
  pen(i: number) {
    const { a, act } = this, g = a.gfx, p = a.s.pens[i], q = a.s.pens2[i], [x0, y0, x1, y1] = this.rect(i), x = x0 + 1, y = y0 + 1, w = x1 - x0 - 1, h = y1 - y0 - 1, screen = a.s.screen;
    g.fill('bg', x, y, w, h, 0x38);
    if (p.fence === -2) { if (q.fence === -2) { if (screen === 8) a.setHit(5000 + i, -1, -1, false); this.anim[i] = a.s.land2 + 0x36; } else this.anim[i] = 0x2f; }
    else { this.anim[i] = -1; g.hline('bg', x0, x1, y0, 0xf5); g.hline('bg', x0, x1, y1, 0xf5); g.vline('bg', x0, y0, y1, 0xf5); g.vline('bg', x1, y0, y1, 0xf5); if (screen === 2) a.setHit(5000 + i, -1, -1, false); }
    const cx = x + (w >> 1), put = (n: number, px: number, py: number) => g.put('bg', n, px, py, false, act);
    if (q.fence > -1) {
      const n = a.exe.i16(0x5c7a + q.fence * 2), xe = x + w - 4, ye = y + h - 4;
      for (let k = x; k <= xe; k += 4) { put(n, k, y); put(n, k, ye); } for (let k = y; k <= ye; k += 4) { put(n, x, k); put(n, xe, k); }
      if (q.elec) put(3, cx - (act.sprites[3].w >> 1), y + h - act.sprites[3].h - 10);
    }
    if (q.count && q.species !== -1) {
      put(5, cx - (act.sprites[5].w >> 1), y0 + 6); const t = `${q.count} ${a.rules.species[q.species].name.slice(0, 5)}` + (q.count > 1 ? "'S" : ''), tx = cx - (g.textW(t, 1) >> 1), ty = y + act.sprites[5].h + 8;
      g.text('bg', t, tx + 1, ty + 1, 0xf9, 1); g.text('bg', t, tx, ty, 0xf5, 1);
    }
  }
  all() { for (let i = 0; i < 10; i++) this.pen(i); }
  /** flashing instruction under the plan */
  message(text: string, sprite = -1) {
    const g = this.a.gfx; g.fill('bg', 0x14e, 0xa1, 200, 0x1b, 0x38); if (text) g.text('bg', text, 0x14e, 0xa1, 0xfc, 1); this.label = text ? g.textW(text, 1) : 1;
    if (sprite >= 0) g.put('bg', sprite, 0x158, 6 + 0xa3, false, this.act);
  }
  draw() {
    const { a } = this, g = a.gfx; a.cash(0xfa, 0xbb, 0x35, 9, 0xfa); const t = a.ticksPerFrame;
    if (this.blink / t < 3 || this.blink % t) this.blink++; else { g.fill('fb', 0x14e - g.scroll, 0xa1, this.label, 6, 0x38); this.blink = 0; }
  }
}
