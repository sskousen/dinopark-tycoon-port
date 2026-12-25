import { App } from '../engine/app.ts';
import type { Screen } from '../engine/app.ts';
const BACK = App.BACK;
/** The information pages opened from the office guide (modules 3637 and 3767). */
const helpText = (a: App) => (id: number) => id ? null : a.str(a.find(6) ? 6 : 7);
/** text panel lines, stored as far pointers ending with 0 */
const lines = (a: App, o: number) => { const r: string[] = []; for (; a.exe.u16(o) || a.exe.u16(o + 2); o += 4) r.push(a.exe.fstr(o)); return r; };
function panel(a: App, o: number, x: number, y: number) { const g = a.gfx; g.fill('bg', 5, 0x2b, 0x82, 6 * 8 + 0x12, 0x27); for (const l of lines(a, o)) { g.text('bg', l, x, y, 0xe0, 0); y += 11; } }
function pictures(a: App, file: string, act: string, count: number, x: number, w: number, h: number, text: number, tx: number, ty: number): Screen {
  const g = a.gfx; let n = 0; const show = () => { g.fill('bg', x, 0, w, h, 0x27); g.image(file, 1 + n, x, 0); a.actors!.vars[0] = 1; a.enable(6, n > 0); a.enable(7, n < count - 1); };
  return { song: 11, ticks: 2, act, init() { g.loadHalf(file, 0, 0); g.put('bg', 9, 10, 8); panel(a, text, tx, g.act.sprites[9].h + ty); a.bar(6, 2, 7); show(); }, draw() {}, event(id, ev) { if (ev !== 3) return; if (id === 2) a.next = BACK; else if (id === 6 && n) { n--; show(); } else if (id === 7 && n < count - 1) { n++; show(); } }, help: helpText(a) };
}
export const sizes = (a: App) => pictures(a, 'SIZES.PIC', 'SIZES.ACT', 3, 0x96, 0xa0, 0xaf, 0x6ac4, 10, 0x26);
export const recons = (a: App) => pictures(a, 'RECONS.PIC', 'RECONS.ACT', 9, 0x9b, 0xa5, 0x78, 0x6ad4, 5, 0x12);
/** whole-screen pages */
function pages(a: App, act: string | undefined, count: number, show: (n: number) => void): Screen {
  let n = 0, hold = 0, wait = 0; const go = (d: number) => { if (n + d < 0 || n + d >= count) return; n += d; show(n); if (a.actors) a.actors.vars[0] = 1; a.enable(6, n > 0); a.enable(7, n < count - 1); };
  return { song: 11, ticks: 2, act, init() { a.bar(6, 2, 7); go(0); }, draw() {}, event(id, ev) { if (ev === 1 && (id === 6 || id === 7)) { hold = id; wait = 10; } else if (ev === 2) hold = 0; else if (ev === 3) { hold = 0; if (id === 2) a.next = BACK; else if (id === 6) go(-1); else if (id === 7) go(1); } else if (hold && !--wait) { wait = 10; go(hold === 6 ? -1 : 1); } }, help: helpText(a) };
}
export const ages = (a: App) => pages(a, 'AGES.ACT', 4, n => a.gfx.loadHalf('AGES.PIC', n, 0));
export const types = (a: App) => pages(a, undefined, a.gfx.count('TYPES.PIC'), n => a.gfx.loadHalf('TYPES.PIC', n, 0));
export function whatAre(a: App): Screen { const g = a.gfx; return pages(a, undefined, 5, n => { if (!n) g.loadHalf('WHATARE.PIC', 0, 0); g.fill('bg', 9, 0x31, 0x12d, 0x78, 0); g.image('WHATARE.PIC', n + 1, 9, 0x31); }); }
export function evolution(a: App): Screen { const g = a.gfx; return { song: 11, ticks: 2, act: 'EVOL.ACT', pan: true, init() { g.loadHalf('EVOL.PIC', 0, 0); g.loadHalf('EVOL.PIC', 1, 1); a.bar(2); }, draw() {}, event(id, ev) { if (ev === 3 && id === 2) a.next = BACK; a.edgeScroll(id); }, help: helpText(a) }; }

/** Extinction theories: a meteor, then a slow winter, with palette fades (3637:0cde). */
export function extinction(a: App): Screen {
  const { gfx: g, exe: e } = a; let part = 1, t = 0, mx = 0, my = 0, sub = 0; const base = new Uint8Array(768), RANGES = [[0x2d, 0x2f], [0x60, 0x6b], [0x7c, 0xaa]];
  const target = (ranges: number[][], v: number) => { const p = base.slice(); for (const [x, y] of ranges) p.fill(v, x * 3, y * 3 + 3); return p; };
  const fade = async (to: Uint8Array) => { const now = g.fb.slice(); g.fb.set(a.shown); for (let left = 1; left;) { left = 0; for (let i = 0x2d * 3; i < 0xab * 3; i++) { const d = to[i] - g.pal[i]; if (d) { g.pal[i] += Math.sign(d) * Math.min(4, Math.abs(d)); left = 1; } } if (left) { a.present(); await a.tick(1); } } g.fb.set(now); };
  return {
    song: 12, ticks: 2, act: 'THEORIES.ACT',
    init() { g.loadHalf('THEORIES.PIC', 0, 0); base.set(g.pal); g.put('bg', 9, 10, 8); panel(a, 0x6aec, 5, g.act.sprites[9].h + 0x12); a.bar(2); void e; },
    async draw() {
      const v = a.actors!.vars;
      if (part === 1) {
        if (t === 0x32) { mx = 0xc6; my = 3; } if (t < 0x3f) g.spr(14, 0xb0, 0x3d);
        if (t > 0x36) {
          if (t < 0x3c) { if (t === 0x37) a.audio.play('COMET.ABT'); g.spr(10, mx, my); mx -= 9; my += 13; }
          else if (t < 0x40) { if (t === 0x3c) a.audio.play('EXPLODE.ABT'); a.ticksPerFrame = 4; g.spr(Math.min(13, t - 0x31), 0x8c, 3); }
          else if (t === 0x40) { a.ticksPerFrame = 2; g.spr(13, 0x8c, 3); await fade(target(RANGES, 63)); }
          else if (t === 0x50) await fade(base); else if (t > 0x50) { part = 2; t = 0; v[10] = 1; v[0] = 1; panel(a, 0x6b04, 5, g.act.sprites[9].h + 0x1e); }
        }
      } else {
        if (sub % 4 === 0) { if (t === 0x32) await fade(target([RANGES[2]], 63)); else if (t === 100) await fade(target(RANGES, 63)); else if (t === 0x96) await fade(target(RANGES, 0)); else if (t > 0xb4) a.next = BACK; sub = 0; } else sub++;
        if (v[2] && a.actors!.list[2].frame === 0) a.audio.play('PUFF.ABT'); if (t === 15) v[1] = 1; else if (t === 30) v[2] = 1; else if (t === 0x5a) v[2] = 0; else if (t === 0x5f) v[3] = 1; else if (t === 0x61) a.audio.play('FWUMP.ABT');
      }
      t++;
    },
    event(id, ev) { if (ev === 3 && id === 2) a.next = BACK; }, help: helpText(a),
  };
}

/** Index of all dinosaurs; picking one opens its page. */
export function dinoList(a: App): Screen {
  const { gfx: g, exe: e } = a;
  return {
    song: 11, ticks: 2, act: 'ABOUT.ACT',
    init() { g.loadHalf('ABOUT.PIC', 0, 0); for (const [o, n, id] of [[0x6b16, 10, 100], [0x6b26, 9, 110]]) { const r = e.i16s(o, 4); for (let i = 0; i < n; i++) a.hit(r[0] - 320, r[1] + i * 13, r[2] - 320, r[3] + i * 13, id + i); } a.bar(2); },
    draw() { if (a.pressed && a.pressId >= 100) { const h = a.find(a.pressId); if (h) g.spr(9, h.x0, h.y0); } },
    async event(id, ev) { if (ev !== 3) return; if (id === 2) a.next = BACK; else if (id >= 100) await a.sub(11, dinoPage(a, id - 100, true)); }, help: helpText(a),
  };
}
/** Page about one species (3637:10ca). */
export function dinoPage(a: App, n: number, browse = false): Screen {
  const g = a.gfx; const show = () => { g.loadHalf('ABOUT.PIC', n + 1, 0); if (a.actors) a.actors.vars[0] = 1; };
  return { song: 11, ticks: 2, act: 'ABOUT.ACT', init() { show(); a.bar(6, 2, 7); void browse; }, draw() { if (n === 19) g.rotate(0xe0, 0xe2, true); }, event(id, ev) { if (ev !== 3) return; if (id === 2) a.next = BACK; else if (id === 6) { n = n ? n - 1 : 18; show(); } else if (id === 7) { n = n + 1 >= 19 ? 0 : n + 1; show(); } }, help: helpText(a) };
}
