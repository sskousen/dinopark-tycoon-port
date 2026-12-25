import { S } from '../engine/app.ts';
import type { App, Screen } from '../engine/app.ts';
import type { Act } from '../data/assets.ts';
import { dinoPage } from './guide.ts';

interface Dino { sp: number; pen: number; act: Act; w: number; h: number; x: number; y: number; vx: number; xoff: number; yoff: number; flip: boolean; idx: number; st: number; list: number; delay: number; frameDelay: number; count: number; moveDelay: number; pause: number; parts: number; dx: number; dy: number; idx2: number; st2: number; list2: number; pause2: number; init: boolean; hit: number }
type Line = number[];
/** Behaviour of every species: state changes happen when the current frame list ends (23e4:1ae5-3373). */
class Dinos {
  private song = 0;
  constructor(private a: App) {}
  private r(n: number) { return this.a.rng.mod(n); }
  word(o: number) { return this.a.exe.i16(o); }
  ends(d: Dino) { return this.word(d.list + d.idx * 2) === -1; }
  think(d: Dino, L: Line) {
    const { a } = this, r = (n: number) => this.r(n), start = !d.init, h = a.rules.species[d.sp].handler, end = !start && this.ends(d), fits = d.x + d.w < L[2]; let base = 0; d.init = true;
    const home = () => { d.x = d.pen === 5 ? L[0] : a.geo[d.pen].x2; }, go = (s: number, p = -1, vx = NaN) => { d.st = s; if (p >= 0) d.pause = p; if (!Number.isNaN(vx)) d.vx = vx; }, begin = (s: number, p = 0, vx = 0) => { d.idx = 0; go(s, p, vx); };
    switch (h) {
      case 0x1ae5: base = 0x4a50; if (start) { begin(0); home(); if (d.pen === 9) d.x += 10; } else {
        if (d.st === 1 && !a.audio.playing()) d.pause = 0; if (!end) return; if (d.st === 0) go(1); else if (d.st === 1) { if (r(5) === 1) go(0); else go(2, r(50)); } else if (r(5) < 4) go(d.st === 2 ? 3 : 2, r(50)); else go(0);
        if (d.st === 1 && !a.audio.playing()) { a.audio.rate('DINO2A.ABT', 11000); a.audio.play('DINO2A.ABT'); d.pause = 100; } } break;
      case 0x1c8b: base = 0x4ac8; if (start) { begin(0, 0, 1); d.x = L[0] - (d.pen === 5 ? 20 : 0); } else {
        if (!end) return; switch (d.st) { case 2: go(6); if (!a.audio.playing()) a.audio.play('DINO3.ABT'); break; case 6: go(7); break; case 7: if (!a.audio.playing()) { go(8); this.song = 0; } else { this.roar = a.exe.i16(0x4bd6 + this.song * 2); if (a.exe.i16(0x4bd6 + ++this.song * 2) === -1) this.song = 0; } break; case 8: go(1, -1, -1); break; case 3: go(0, -1, 1); break; case 0: if (d.x + d.w >= L[2]) go(2, -1, 0); break; case 1: if (d.x <= L[0]) go(3, -1, 0); } } break;
      case 0x1e3b: base = 0x4be6; if (start) { begin(0); home(); } else { if (!end) return; if (d.st === 0) { if (r(5) === 4) go(1, r(50)); } else if (d.st === 1) go(d.pen === 1 || d.pen === 3 || r(2) === 0 ? 0 : 2); else if (r(4) === 3) go(0); } break;
      case 0x1f67: base = 0x4cb8; if (start) { begin(0); home(); } else { if (!end) return; go(d.st ? 0 : 1, r(20)); } break;
      case 0x2040: base = 0x4cf4; if (start) { begin(0); home(); } else { if (!end) return; go(d.st === 0 ? 1 : d.st === 2 ? 3 : r(2) === 0 ? (d.st === 1 ? 2 : 0) : d.st === 1 ? 0 : 2, r(50)); } break;
      case 0x2197: base = 0x4d6c; if (start) { begin(0, r(50)); d.st2 = 2; d.pause2 = 0; d.parts = 3; d.x = L[0]; d.dx = 0x7b; d.dy = 0x15; d.list2 = 0x4da8; } else { if (end) go(d.st ? 0 : 1, r(25)); if (this.word(d.list2 + d.idx2 * 2) === -1) { d.st2 = d.st2 === 2 ? 3 : 2; d.pause2 = r(25); d.list2 = base + d.st2 * 30; d.idx2 = 0; } } break;
      case 0x231f: base = 0x4e20; if (start) { begin(4, r(50)); home(); } else { if (!end) return; switch (d.st) { case 4: go(0); break; case 2: go(4, r(50)); break; case 0: go(r(5) < 3 ? 1 : 3); break; case 1: go(r(2) === 0 ? 2 : 3); break; case 3: if (r(3) === 2) go(2); } } break;
      case 0x247a: base = 0x4eb6; if (start) { begin(0); home(); } else { if (!end) return; const p = r(50); go(r(2), p); } break;
      case 0x2549: base = 0x4ef2; if (start) { d.x = L[0] + 5; if (d.x + d.w < L[2]) begin(0, 0, 1); else begin(4); } else { if (!end) return; switch (d.st) { case 4: if (fits) go(0, -1, 1); else go(2, -1, 0); break; case 0: if (fits) { if (r(5) === 3) go(4, r(500), 0); } else if (r(2) === 0) go(4, r(500), 0); else go(2, -1, 0); break; case 2: go(3, r(50), 0); break; case 3: go(4, r(500), 0); } } break;
      case 0x2739: base = 0x4f88; if (start) { begin(0); home(); } else { if (!end) return; switch (d.st) { case 4: go(3, r(50)); break; case 0: if (r(5) === 0) go(2); else go(1, r(50)); break; case 1: go(0, r(50)); break; case 2: { const p = r(50); go(r(4) === 0 ? 4 : 3, p); break; } case 3: go(1); } } break;
      case 0x28a8: base = 0x501e; if (start) { begin(0, 0, 1); d.x = L[0]; } else { if (!end) return; if (d.st === 0) { if (!fits || r(5) === 3) go(1, r(500), 0); } else if (d.st === 1) { if (r(2) === 0) { if (fits) go(0, -1, 1); } else go(2); } else if (d.st === 2) { if (fits) go(0, -1, 1); else go(1); } } break;
      case 0x2a13: base = 0x5078; if (start) { begin(0, 0, 1); d.x = L[0]; } else {
        if (d.st === 5 && !a.audio.playing()) d.pause = 0; if (!end) return; switch (d.st) { case 0: if (!fits || r(5) === 3) go(2, r(200), 0); break; case 3: if (r(2) === 0) { if (r(5) === 3) { go(4); a.audio.rate('DINO2A.ABT', 9000); a.audio.play('DINO2A.ABT'); } else if (fits) go(0, -1, 1); } else go(2, r(100)); break; case 2: go(3, r(100)); break; case 4: go(5, 500); break; case 5: go(2, r(50)); } } break;
      case 0x2c18: base = 0x512c; if (start) { begin(0, 0, 1); d.x = L[0]; if (d.pen === 5) { d.flip = true; go(6, -1, 0); } } else { if (!end) return; if (d.st === 0) { if (!fits) go(6, -1, 0); } else if (d.st === 4) go(6); else if (d.st === 6) go(4, r(50)); } break;
      case 0x2d34: base = 0x51fe; if (start) { begin(0); home(); } else { if (!end) return; if (d.st === 0) go(2, r(20)); else go([0, 3, 1, 0][d.st]); } break;
      case 0x2e1b: base = 0x52b2; if (start) { begin(0); home(); } else { if (!end) return; d.pause = r(100); } break;
      case 0x2eca: base = 0x52d0; if (start) { begin(0, r(50)); home(); } else { if (!end) return; if (d.st === 0) go(1, r(100)); else if (d.st === 1) { const p = r(100); go(r(2) === 0 ? 0 : 2, p); } else { if (r(2)) d.st = 0; d.pause = r(100); } } break;
      case 0x2ffc: base = 0x532a; if (start) { begin(0, r(50)); d.x = L[0] + 5; } else if (end) { if (d.st === 0) { d.x += 15; if (d.x + d.w >= L[2]) go(2); } else if (d.st === 2) go(3, r(100)); else { go(r(2) === 0 ? 2 : 1); d.pause = r(100); } } if (d.st < 2) { d.xoff = -19; d.yoff = 19; } else { d.xoff = -20; d.yoff = 10; } break;
      case 0x3156: base = 0x53a2; if (start) { begin(0, r(50)); d.st2 = 2; d.pause2 = 0; d.parts = 2; d.x = L[0]; d.dx = 0x4e; d.dy = 0x2b; d.list2 = 0x53de; } else {
        if (end) switch (d.st) { case 0: go(1, r(25)); break; case 1: d.pause = r(25); if (d.st2 === 2 && !d.idx2) { d.st = 4; d.parts = 1; } else d.st = 0; break; case 4: go(5, r(50)); break; case 5: go(0, r(25)); d.parts = 2; }
        if (this.word(d.list2 + d.idx2 * 2) === -1) { d.st2 = d.st2 === 2 ? 3 : 2; d.pause2 = r(25); d.list2 = base + d.st2 * 30; d.idx2 = 0; } } if (d.parts === 2) { d.xoff = -25; d.yoff = 0x27; } else { d.xoff = 13; d.yoff = 15; } break;
      case 0x3373: base = 0x5456; if (start) { begin(0); home(); } else { if (!end) return; go(d.st ? 0 : 1, r(20)); } break;
      default: base = 0x4cb8; if (start) begin(0); return;
    }
    d.list = base + d.st * 30;
  }
  /** Tyrannosaurus roar frame, replaced while its sound plays */
  roar = 0;
}

interface Visitor { x: number; y: number; prev: number; node: number; steps: number; dir: number; mode: number; w: number; h: number; spr: number; frame: number; slow: number; wait: number; flip: boolean; pause: number; left: number; err: number; ax: number; ay: number; sx: number; sy: number; e1: number; e2: number; car: number }
interface Car { x: number; y: number; h: number; spr: number; vx: number; who: number }
const NONE = -100;
/** The park itself (module 23e4). */
export function park(a: App): Screen {
  const { gfx: g, exe: e, rng } = a, brain = new Dinos(a), dinos: Dino[] = [], order = e.bytes(0x4466, 10), lines: Line[] = Array.from({ length: 10 }, (_, i) => e.i16s(0x42fa + i * 16, 4)), node = (i: number) => e.i16s(0x475a + i * 12, 6);
  const groundY = (i: number, x: number) => { const [x0, y0, x1, y1] = lines[i], m = Math.trunc((y1 * 100 - y0 * 100) / (x1 - x0)), b = Math.trunc((y0 * 100 - m * x0) / 100); return Math.trunc(m * x / 100) + b; };
  const sparks = Array.from({ length: e.i16(0x453c) }, (_, i) => { const o = 0x4470 + i * 12; return { x: e.i16(o), y: e.i16(o + 2), a: e.u8(o + 4), b: e.u8(o + 5), flip: !!e.i16(o + 6), on: false, f: 0 }; });
  let park!: Act, birds = rng.mod(1000), queue: { s: number; x: number; y: number; bottom: number; flip: boolean }[] = [], people: (Visitor | null)[] = Array(32).fill(null), cars: (Car | null)[] = Array(10).fill(null), used = new Int8Array(64), stay = [0, 0, 0], arriving = false, next = 0, fountain = 0, fountainWait = 0, balloonY = NONE, balloonX = 0, sign = false; const num = () => people.filter(Boolean).length;
  // ---- scenery
  const scenery = () => {
    const s = a.s, pic = (i: number, x: number, y: number) => g.image('PENS.PIC', i, x, y), pt = (o: number) => e.i16s(o, 2); g.loadHalf('PENS.PIC', s.land * 2 + 1, 0); g.loadHalf('PENS.PIC', s.land * 2 + 2, 1); const avg = Math.max(0, Math.trunc(s.pens.reduce((t, p) => t + p.fence, 0) / 10));
    if (avg) { const r = e.i16(0x5496 + avg * 2); pic(r, 0xe3, 0); pic(r + 1, 0x140, 0); pic(r + 2, 0x15b, 100); } const wc = Math.min(3, s.stands[1]); if (wc) { const [x, y] = pt(0x54e8 + wc * 4); pic(wc + 0x38, x, y); } pic((s.neglect > 4 ? 1 : 0) + 0x31, 0x15b, 0x86);
    for (const v of order) { const k = v >> 4, n = Math.min(3, s.stands[k === 1 ? 2 : 0]); if (k && n) { const [x, y] = pt((k === 1 ? 0x5510 : 0x5504) + (n - 1) * 4); pic(n + (k === 1 ? 0x3b : 0x32), x, y); } const p = s.pens[v & 15]; if (p.fence > -1) pic(e.i16(0x5492 + p.fence * 2) + (v & 15), p.x, p.y); }
    pic(Math.min(3, s.stands[3]) + 0x3f, 0x227, 0x87); { const [x, y] = pt(0x54e0 + avg * 4); pic(avg + 0x2b, x, y); } { const [x, y] = pt(0x54d4 + avg * 4); pic(avg + 0x36, x, y); }
    if (s.gifts > 0) { const t = g.loadAct('PENS.ACT'); for (let i = 0; i < 4; i++) { const [x, y] = pt(0x54c4 + i * 4); g.put('bg', 0, x, y, false, t); } }
    if (s.gifts > 1) { const age = Math.min(2, Math.trunc(s.plantAge / 12)), t = g.loadAct(`PLANTS${age + 1}.ACT`); for (const v of order) { const i = v & 15, f = s.decor[i], q = t.sprites[f], [x, y] = pt(0x549c + i * 4); if (q) g.put('bg', f, x - (q.w >> 1), y - q.h + (f === 3 ? age * 7 : 0), false, t); } }
    if (s.gifts > 2 && s.gifts < 6) { const [x, y] = pt(0x54ec + s.gifts * 4); pic(s.gifts + 0x2b, x, y); } for (const q of sparks) { q.on = false; for (let i = 0; i < 10; i++) if (s.pens[i].elec && (q.a === i || q.b === i)) { q.on = true; q.f = rng.mod(9); } }
  };
  const herd = () => {
    dinos.length = 0; a.hits = a.hits.filter(h => h.id < 1000); const icons = g.loadAct('DINOS.ACT'); a.s.pens.forEach((p, pen) => {
      if (p.species === -1 || !p.count) return; const sp = a.rules.species[p.species], ic = icons.sprites[p.species] ?? icons.sprites[0], act = g.loadAct(a.str(179 + p.species)), id = 1000 + dinos.length;
      const d: Dino = { sp: p.species, pen, act, w: ic.w, h: ic.h, x: 0, y: 0, vx: 0, xoff: sp.xoff, yoff: sp.yoff, flip: false, idx: 0, st: 0, list: 0, delay: Math.max(1, sp.frameDelay), frameDelay: Math.max(1, sp.frameDelay), count: 0, moveDelay: sp.moveDelay, pause: 0, parts: 1, dx: 0, dy: 0, idx2: 0, st2: 0, list2: 0, pause2: 0, init: false, hit: id };
      brain.think(d, lines[pen]); if (pen === 5 && d.parts === 1) { d.flip = true; d.xoff = -d.xoff; } dinos.push(d); a.hits.unshift({ x0: 0, y0: 0, x1: 0, y1: 0, id, on: true });
    });
  };
  const live = (d: Dino) => {
    const L = lines[d.pen];
    if (a.animate) {
      brain.think(d, L);
      if (!d.pause) {
        if (d.pen !== 5 || !d.vx && d.parts === 1) d.delay--;
        if (!d.delay) {
          d.delay = d.frameDelay; d.idx++; d.count++; if (brain.ends(d)) { brain.think(d, L); d.idx = 0; }
          if (d.count >= d.moveDelay) { if (d.vx) { d.x += d.vx; if (d.x <= L[0]) d.x = L[0]; else if (d.x + d.w > L[2]) { d.x = Math.max(L[0], L[2] - d.w); while (!brain.ends(d)) d.idx++; brain.think(d, L); d.idx = 0; } } d.count = 0; }
        }
      } else d.pause--;
    }
    d.y = (d.pen === 5 ? a.geo[5].y2 : groundY(d.pen, d.x)) - d.h; const x = d.x + d.xoff, y = d.y + d.yoff, h = a.find(d.hit)!; h.x0 = x; h.y0 = y; h.x1 = x + d.w; h.y1 = y + d.h; let f = e.i16(d.list + d.idx * 2); if (d.act === g.loadAct('TREX.ACT') && d.st === 7 && brain.roar) f = brain.roar; g.spr(Math.max(0, f), x, y, d.flip, d.act);
    if (d.parts > 1) { g.spr(Math.max(0, e.i16(d.list2 + d.idx2 * 2)), x + d.dx, y + d.dy, d.flip, d.act); if (a.animate) { if (!d.pause2) d.idx2++; else d.pause2--; } if (d.parts === 3) g.spr(0, x + 0x43, y + 0x1b, d.flip, d.act); }
  };
  // ---- visitors and their cars
  const put = (s: number, x: number, bottom: number, flip = false) => { if (bottom >= 0 && bottom < 240) queue.push({ s, x, y: bottom - park.sprites[s].h, bottom, flip }); };
  const remove = (i: number) => { const p = people[i]; if (p && p.car !== -1) cars[p.car] = null; people[i] = null; };
  const settle = (p: Visitor) => { p.flip = p.sx !== -1; used[p.prev]--; used[p.node]++; if (p.mode === 2) p.pause = 0; };
  const route = (p: Visitor) => {
    const [x0, y0, x1, y1] = node(p.node), tx = p.w < x1 - x0 ? x0 + rng.mod(Math.max(1, x1 - x0 - 1 - p.w)) : x0, ty = y0 + rng.mod(Math.max(1, y1 - y0)); if (p.x === -1) { p.x = tx; p.y = ty; } const dx = tx - p.x, dy = ty - p.y, ax = Math.abs(dx), ay = Math.abs(dy);
    p.sx = dx < 0 ? -1 : 1; p.sy = p.y < ty ? 1 : -1; const tall = ax < ay, big = tall ? ay : ax, small = tall ? ax : ay; p.ax = tall ? 0 : p.sx; p.ay = tall ? p.sy : 0; p.err = small * 2 - big; p.e1 = (small - big) * 2; p.e2 = small * 2; p.left = big;
  };
  const decide = (i: number) => {
    const p = people[i]!, s = a.s; let ok = true; if (p.mode !== 2) p.pause = 0; if (balloonY !== NONE && i === 21 && p.spr === 0x50 && rng.mod(4) === 1) { p.spr = 0x71; p.wait = 2; } p.prev = p.node; const n = node(p.prev);
    if (!p.dir || p.prev < 0x25 || p.prev > 0x2e || p.steps !== 1) { p.node = p.dir ? n[4] : n[5]; if (n[4] === n[5]) p.dir ^= 1; p.steps--; } else { p.node = p.prev + 11; p.steps = 2; p.pause = 1; }
    if (p.steps < 1) {
      if (p.mode === 2) {
        const k = p.prev === 0x17 ? 0 : p.prev === 0x1c ? 1 : p.prev === 0x21 ? 2 : -1; ok = false;
        if (k < 0) { p.steps = 1; if (!used[p.node]) { p.pause = 0; ok = true; } else p.pause = 1000; } else { if (!k && i === 21) balloonY = 1; if (k === 2) p.dir = 1; p.pause = stay[k]; p.mode = 0; p.steps = rng.mod(4) + 3; }
      } else { p.steps = rng.mod(5); p.pause = rng.mod(100); p.dir = rng.mod(2); }
    }
    const line = (first: number, crowd: number) => { if (i === 21 && balloonY !== NONE || !crowd || used[first - crowd]) return false; p.node = first - crowd; p.mode = 2; p.steps = 1; p.dir = 1; return true; }; let gone = false;
    switch (p.node) {
      case 1000: if (!(i === 21 && balloonY !== NONE)) { if (s.onScreen < num()) { p.node = 0x22; p.mode = 0; p.steps = 2; p.dir = 1; break; } if (line(0x18, s.giftCrowd)) break; } p.node = p.dir ? 0x10 : 0xe; break;
      case 1001: if (!line(0x1d, s.foodCrowd)) p.node = p.dir ? 0xd : 0xb; break; case 1002: if (!line(0x22, s.restCrowd)) p.node = p.dir ? 2 : 0; break;
      case 1003: p.pause = 1; p.dir = 1; if (p.car === -1) { p.node = rng.mod(2) === 0 ? 0x2b : 0x2a; p.steps = 20; } else if (p.car < 6) { p.node = 0x2a; p.steps = 6 - p.car; } else { p.node = 0x2b; p.steps = p.car - 5; } break;
      case 1004: gone = true; if (p.car === -1) remove(i); else if (!p.dir) { p.node = p.car + 0x25; p.steps = rng.mod(10) + 10; gone = false; } else { cars[p.car]!.vx = 1; p.mode = 3; } break;
    }
    if (!gone && people[i]) { route(p); if (ok) settle(p); }
  };
  const arrive = () => {
    const i = people.indexOf(null); if (i < 0) return; const at = arriving ? (rng.mod(2) === 0 ? 0x2f : 0x24) : rng.mod(19), spr = i * 3 + 0x11, q = park.sprites[spr], [x0, y0, x1] = node(at), p: Visitor = { x: q.w < x1 - x0 ? x0 + rng.mod(Math.max(1, x1 - x0 - 1 - q.w)) : x0, y: y0, prev: at, node: at, steps: arriving ? rng.mod(10) + 10 : rng.mod(4) + 1, dir: arriving ? 0 : rng.mod(2), mode: 0, w: q.w, h: q.h, spr, frame: 0, slow: q.h > 12 ? 1 : 0, wait: 0, flip: false, pause: 0, left: 0, err: 0, ax: 0, ay: 0, sx: 0, sy: 0, e1: 0, e2: 0, car: -1 };
    const c = cars.indexOf(null); if (c >= 0) { const s = rng.mod(13) + 0x79, [cx, cy] = e.i16s(0x4a28 + c * 4, 2); cars[c] = { x: arriving ? 0x280 : cx, y: cy, spr: s, h: park.sprites[s].h, vx: arriving ? -1 : 0, who: i }; p.car = c; if (arriving) { p.mode = 3; p.dir = 0; } } if (p.mode !== 3) used[p.node]++; people[i] = p;
  };
  const walk = (i: number) => {
    const p = people[i]!; if (i === 21 && p.spr !== 0x50) return;
    if (p.pause) { if (p.mode === 2) { if (!used[p.node]) { p.pause = 0; settle(p); } } else if (!--p.pause) settle(p); p.frame = 1; return; }
    if (p.wait) { p.wait--; return; } if (!p.left) decide(i); else p.left--; if (!people[i] || p.mode === 3) return;
    if (p.err < 0) { p.x += p.ax; p.y += p.ay; p.err += p.e2; } else { p.x += p.sx; p.y += p.sy; p.err += p.e1; } p.frame = (p.frame + 1) & 3; p.wait = p.slow;
  };
  const visitors = () => {
    const b = people[21]; if (balloonY !== NONE && b) { if (b.spr === 0x50) balloonY = b.y - 3; else { balloonY -= 2; if (--b.wait < 1) { b.spr++; b.frame = 0; if (b.spr > 0x78) { b.spr = 0x77; if (balloonY < -20) { b.spr = 0x50; balloonY = NONE; } } b.wait = 2; } } balloonX = b.x + (b.flip ? 2 : -2); } else if (!b) balloonY = NONE;
    people.forEach((p, i) => { if (!p || p.mode === 3) return; put(p.spr + (p.spr > 0x70 ? 0 : e.i16(0x4548 + p.frame * 2)), p.x, p.y, p.flip); if (a.animate) walk(i); });
    cars.forEach((c, i) => { if (!c) return; if (a.animate && c.vx) { c.x += c.vx; if (c.x < 0x281) { const [cx] = e.i16s(0x4a28 + i * 4, 1); if (cx === c.x && c.vx < 0) { c.vx = 0; const p = people[c.who]; if (p) { p.mode = 0; p.node = p.prev = i + 0x30; [p.x, p.y] = node(p.node); used[p.node]++; p.dir = 0; p.steps = rng.mod(10) + 10; decide(c.who); } } } else { remove(c.who); return; } } put(c.spr, c.x, c.y); });
  };
  const carousel = (front: boolean) => { if (a.s.gifts <= 5) return; if (front && ++fountainWait === 3) { fountain = (fountain + 1) & 3; fountainWait = 0; } g.spr((front ? 8 : 12) + fountain, 0x1b3, 0x33, false, park); };
  return {
    song: 0, ticks: 1, act: 'PARK.ACT', pan: true, peek: true,
    init() {
      park = g.loadAct('PARK.ACT'); scenery(); a.bar(2); sign = a.s.auctionDays !== 0; a.hit(0x25f, 0x91, 0x27f, 0xaf, 100, sign); herd(); stay = stay.map(() => rng.mod(100) + 50); const n = a.s.onScreen || (a.s.visitors ? 1 : 0); for (let i = 0; i < Math.min(32, n); i++) arrive();
      if (!a.s.staff[2]) { const parked = cars.filter(Boolean) as Car[]; if (parked.length) parked[rng.mod(parked.length)].spr = 0x86; } arriving = true; a.redrawPark = () => { scenery(); herd(); a.setHit(100, -1, -1, a.s.auctionDays !== 0); };
    },
    draw() {
      queue = []; g.act = park; carousel(false); put(0x89, 0x210, 0xb7); visitors(); queue.sort((p, q) => p.bottom - q.bottom); for (const q of queue) g.spr(q.s, q.x, q.y, q.flip, park);
      for (const s of sparks) if (s.on) { g.spr(e.i16(0x4a16 + s.f * 2) + 1, s.x, s.y, s.flip, park); if (a.animate && ++s.f > 8) s.f = 0; } const auc = a.s.auctionDays !== 0 && !a.s.stopped; if (auc) g.spr(0x10, 0x25f, 0xaf - park.sprites[0x10].h, false, park); if (sign !== auc) { sign = auc; a.setHit(100, -1, -1, auc); }
      for (const v of order) for (const d of dinos) if (d.pen === (v & 15)) live(d); carousel(true); if (balloonY !== NONE) g.spr(0x71, balloonX, balloonY - park.sprites[0x71].h, false, park); a.cashPlate();
      if (!birds) { birds = rng.mod(1000) + 500; if (!a.audio.playing()) a.audio.play('BIRDS.ABT'); } else birds--; g.rotate(0xe8, 0xeb, false); if (a.frames & 1) g.rotate(0xec, 0xef, false); if (num() < a.s.onScreen) { if (!next) { arrive(); next = rng.mod(10) + 15; } else next--; }
    },
    async event(id, ev) { if (ev === 3) { if (id === 2) a.next = S.MALL; else if (id === 100) a.next = S.AUCTION; else if (id >= 1000) { const d = dinos[id - 1000]; if (d) await a.sub(11, dinoPage(a, d.sp)); } } a.edgeScroll(id); },
    help: id => id === 2 ? a.str(5) : id === 100 ? a.str(24) : id >= 1000 ? 'Show dinosaur information' : null,
  };
}
