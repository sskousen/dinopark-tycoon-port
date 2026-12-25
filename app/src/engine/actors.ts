/** Interpreter for the animation scripts stored in ACT files. See docs/05-actor-scripts.md. */
import type { Gfx } from './gfx.ts';
import type { Act } from '../data/assets.ts';
import type { Rng } from '../sim/state.ts';
export class Actor {
  pc = 0; base = 0; x = 0; y = 0; vx = 0; vy = 0; waiting = false; op = 0; p1 = 0; p2 = 0; count = 0; frame = 0; tag = 0;
  animDelay = 0; animAt = 0; mode = 0; idx = 0; list: number[] = []; layer = 0; visible = 0; until = 0; disabled = false; ended = false;
  constructor(public code: Uint8Array) {}
}
export class Actors {
  list: Actor[]; /** one extra sprite drawn between the layers */ extra: { layer: number; sprite: number; x: number; y: number; flip: boolean } | null = null; vars = new Int32Array(64); now = 0;
  constructor(public act: Act, private rng: Rng) { this.list = act.scripts.map(s => new Actor(s)); }
  setDisabled(v: boolean) { for (const a of this.list) a.disabled = v; }
  private b(a: Actor, o: number) { return a.code[o] ?? 3; }
  private i8(a: Actor, o: number) { return (this.b(a, o) << 24) >> 24; }
  private i16(a: Actor, o: number) { return ((this.b(a, o) << 8 | this.b(a, o + 1)) << 16) >> 16; }
  /** decode operands: [p1, p2, jump, length] */
  private args(a: Actor): [number, number, number, number] {
    const o = a.pc, c = this.b(a, o);
    if (c < 0x10 || c === 0x66 || c === 0xff) return [0, 0, 0, 1];
    if (c < 0x40) return [this.i8(a, o + 1), 0, 0, 2];
    if (c < 0x5c) return [this.i16(a, o + 1), 0, 0, 3];
    if (c < 0x66) return [this.i8(a, o + 1), this.i8(a, o + 2), 0, 3];
    if (c < 0x80) return [this.i16(a, o + 1), this.i8(a, o + 3), 0, 4];
    if (c < 0x90) return [this.i8(a, o + 1), this.i16(a, o + 2), 0, 4];
    if (c < 0xb0) return [this.i8(a, o + 1), this.i8(a, o + 2), this.b(a, o + 3), 4];
    if (c < 0xd0) return [this.i16(a, o + 1), this.i16(a, o + 3), 0, 5];
    if (c < 0xf0) return [this.i16(a, o + 1), this.i16(a, o + 3), this.b(a, o + 5), 6];
    if (c === 0xf7) return [this.i8(a, o + 1), this.i8(a, o + 2), 0, 3 + this.b(a, o + 2)];
    return [this.i8(a, o + 1), 0, 0, 3 + this.b(a, o + 1)];
  }
  private jump(a: Actor, rel: number) { a.pc += rel < 0x80 ? rel : -(rel - 0x7e); }
  private cond(op: number, a: Actor, p: number, q: number): boolean {
    const { x, y } = a;
    switch (op) {
      case 0x04: return a.mode === 5 ? a.frame === a.count - 1 : a.mode === 6 ? a.frame === 0 : a.mode === 7 ? a.idx === a.list.length - 1 : false;
      case 0x19: case 0x5e: return a.frame === p;
      case 0x1d: case 0x5f: return this.vars[p & 63] === 1;
      case 0x1e: case 0x60: return this.vars[p & 63] === 0;
      case 0x5c: case 0x90: return this.vars[p & 63] === q;
      case 0x45: case 0x66: return x === p; case 0x46: case 0x67: return y === p;
      case 0x4a: case 0x6b: return x < p; case 0x4b: case 0x6c: return x > p; case 0x4c: case 0x6d: return y < p; case 0x4d: case 0x6e: return y > p;
      case 0xb1: case 0xd0: return x === p || y === q; case 0xb2: case 0xd1: return x === p && y === q;
      case 0xb4: case 0xd3: return x < p || y < q; case 0xb5: case 0xd4: return x < p && y < q;
      case 0xb6: case 0xd5: return x > p || y > q; case 0xb7: case 0xd6: return x > p && y > q;
    }
    return false;
  }
  /** run one opcode; true when the actor has to wait */
  private step(a: Actor): boolean {
    const op = this.b(a, a.pc), [p, q, rel, len] = this.args(a), next = () => { a.pc += len; return false; };
    switch (op) {
      case 0x03: a.mode = 0; a.ended = true; return true;
      case 0x05: a.mode = 5; a.idx = 0; a.frame = 0; a.list = Array.from({ length: a.count }, (_, i) => i); return next();
      case 0x06: a.mode = 6; a.idx = 0; a.frame = a.count - 1; a.list = Array.from({ length: a.count }, (_, i) => i); return next();
      case 0x07: { a.mode = 7; a.idx = 0; a.frame = 0; a.list = [...Array(a.count).keys(), ...Array.from({ length: Math.max(0, a.count - 2) }, (_, i) => a.count - 2 - i)]; return next(); }
      case 0x10: a.layer = p; return next();
      case 0x11: a.frame = p; a.mode = 0; return next();
      case 0x12: a.visible = p; return next();
      case 0x14: a.vx = p; return next(); case 0x15: a.vy = p; return next();
      case 0x16: this.vars[p & 63] = 0; return next();
      case 0x1a: a.animDelay = p; return next();
      case 0x1b: a.base = p & 255; return next(); case 0x1c: a.count = p; return next();
      case 0x40: a.x = p; return next(); case 0x41: a.y = p; return next(); case 0x47: a.tag = p; return next();
      case 0x4e: a.until = this.now + p; a.op = 0x4e; return true;
      case 0x5d: this.vars[p & 63] = q; return next(); case 0x61: this.vars[p & 63] += q; return next();
      case 0xf2: case 0xf3: case 0xf4: case 0xf5: case 0xf6: { a.mode = op; a.list = [...a.code.subarray(a.pc + 2, a.pc + 2 + this.b(a, a.pc + 1))].map(v => (v << 24) >> 24).filter(v => v >= 0); a.idx = op === 0xf4 || op === 0xf5 ? a.list.length : -1; a.animAt = 0; return next(); }
      case 0x17: this.jump(a, p & 255); return false;
      case 0x01: case 0x04: case 0x19: case 0x1d: case 0x1e: case 0x45: case 0x46: case 0x4a: case 0x4b: case 0x4c: case 0x4d: case 0x5c:
      case 0xb1: case 0xb2: case 0xb4: case 0xb5: case 0xb6: case 0xb7: a.op = op; a.p1 = p; a.p2 = q; return true;
      case 0x5e: case 0x5f: case 0x60: if (this.cond(op, a, p, 0)) this.jump(a, q & 255); else a.pc += len; return false;
      case 0x66: case 0x67: case 0x6b: case 0x6c: case 0x6d: case 0x6e: if (this.cond(op, a, p, 0)) this.jump(a, q & 255); else a.pc += len; return false;
      case 0x90: case 0xd0: case 0xd1: case 0xd3: case 0xd4: case 0xd5: case 0xd6: if (this.cond(op, a, p, q)) this.jump(a, rel); else a.pc += len; return false;
    }
    return next();
  }
  private run(a: Actor) { for (let i = 0; i < 500; i++) if (this.step(a)) { a.waiting = true; return; } }
  /** one frame: move, draw, evaluate waits */
  tick(g: Gfx, now: number, frozen = false) {
    this.now = now;
    if (!frozen) for (const a of this.list) {
      if (a.disabled) continue; if (!a.waiting && !a.ended) this.run(a);
      if (a.until && now >= a.until || !a.until) {
        a.x += a.vx; a.y += a.vy; // opcode 0x18 sets a delay that the original's comparison never honours
        if (a.mode && a.visible && now >= a.animAt) {
          const n = a.list.length;
          switch (a.mode) {
            case 5: case 7: case 0xf2: a.idx = a.idx + 1 >= n ? 0 : a.idx + 1; break;
            case 6: case 0xf4: a.idx = a.idx <= 0 ? n - 1 : a.idx - 1; break;
            case 0xf3: if (a.idx < n - 1) a.idx++; break; case 0xf5: if (a.idx > 0) a.idx--; break;
            case 0xf6: a.idx = this.rng.next() * n >> 15; break;
          }
          a.frame = a.list[a.idx] ?? 0; a.animAt = now + a.animDelay * 2;
        }
      }
    }
    this.draw(g);
    if (!frozen) for (const a of this.list) {
      if (a.disabled || a.ended || !a.waiting) continue;
      let ok = false;
      if (a.op === 0x4e) { ok = now >= a.until; if (ok) a.until = 0; } else ok = this.cond(a.op, a, a.p1, a.p2);
      if (ok) { a.pc += this.args(a)[3]; a.waiting = false; a.op = 0; this.run(a); }
    }
  }
  draw(g: Gfx) {
    for (let l = 0; l < 16; l++) { for (const a of this.list) if (!a.disabled && a.layer === l && a.visible) g.spr(a.base + a.frame, a.x, a.y, false, this.act); const e = this.extra; if (e && e.layer === l) g.spr(e.sprite, e.x, e.y, e.flip, this.act); }
  }
}
