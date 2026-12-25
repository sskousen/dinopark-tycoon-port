/**
 * Reads the static tables that the original program keeps in its data segment
 * (hit areas, prices, species, animation lists, texts). Nothing from the
 * executable is copied into this project: the user's own DINOPARK.EXE v1.04 is
 * read at run time.
 */
export const DGROUP = 0x2fd3;
export const EXE_SIZE = 268128;
export class Exe {
  private dv: DataView; private base: number; private img: number;
  constructor(private b: Uint8Array) {
    this.dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (this.dv.getUint16(0, true) !== 0x5a4d) throw new Error('DINOPARK.EXE is not a DOS program');
    this.img = this.dv.getUint16(8, true) * 16;
    this.base = this.img + DGROUP * 16;
    if (b.length !== EXE_SIZE || this.cstr(0x3d21) !== '1.04')
      throw new Error('This port reads its tables from DINOPARK.EXE version 1.04 (268,128 bytes); a different version was supplied');
  }
  u8(o: number) { return this.b[this.base + o]; }
  i8(o: number) { return (this.u8(o) << 24) >> 24; }
  u16(o: number) { return this.dv.getUint16(this.base + o, true); }
  i16(o: number) { return this.dv.getInt16(this.base + o, true); }
  i32(o: number) { return this.dv.getInt32(this.base + o, true); }
  i16s(o: number, n: number) { return Array.from({ length: n }, (_, i) => this.i16(o + i * 2)); }
  bytes(o: number, n: number) { return this.b.slice(this.base + o, this.base + o + n); }
  private strAt(p: number) { let s = ''; while (this.b[p]) s += String.fromCharCode(this.b[p++]); return s; }
  cstr(o: number) { return this.strAt(this.base + o); }
  /** string behind a far pointer stored at o */
  fstr(o: number) { const off = this.u16(o), seg = this.u16(o + 2); return off || seg ? this.strAt(this.img + seg * 16 + off) : ''; }
  /** offset list terminated by -1 */
  list(o: number) { const r: number[] = []; for (; this.i16(o) !== -1; o += 2) r.push(this.i16(o)); return r; }
}
