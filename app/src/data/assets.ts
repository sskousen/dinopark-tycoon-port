/** Decoders for the original asset files. See docs/02-file-formats.md. */
export interface Picture { w: number; h: number; stride: number; pal: Uint8Array; px: Uint8Array }
export interface Sprite { w: number; h: number; x0: number; x1: number; y0: number; y1: number; /** colour, or -1 when transparent */ px: Int16Array }
export interface Act { sprites: Sprite[]; scripts: Uint8Array[] }
const dv = (d: Uint8Array) => new DataView(d.buffer, d.byteOffset, d.byteLength);
const tag = (d: Uint8Array) => String.fromCharCode(...d.subarray(0, 4));

export function picCount(d: Uint8Array) { return (dv(d).getUint32(4, true) >> 2) - 1; }
export function decodePic(d: Uint8Array, i: number): Picture {
  if (tag(d) !== 'UNCP') throw new Error('not a PIC file');
  const v = dv(d), o = v.getUint32(4 + 4 * i, true), len = v.getUint32(o, true);
  let p = o + 4; const w = v.getUint16(p, true), h = v.getUint16(p + 2, true);
  const pal = d.slice(p + 4, p + 772), clen = v.getUint16(p + 772, true); p += 774;
  const stride = w + (w & 1), px = new Uint8Array(stride * h), end = Math.min(d.length, o + 4 + len);
  if (clen < 0x41 && w < 0x41 || w < 0x41) px.set(d.subarray(p, Math.min(p + clen, p + px.length)));
  else for (let q = 0; p < end && q < px.length;) {
    const b = d[p++];
    if (b < 0x80) { const n = Math.min(b + 1, px.length - q); px.set(d.subarray(p, p + n), q); p += b + 1; q += n; }
    else { px.fill(d[p++], q, q + 257 - b); q += 257 - b; }
  }
  return { w, h, stride, pal, px };
}
export function decodeAct(d: Uint8Array): Act {
  const t = tag(d), v = dv(d); if (t !== 'UNCS' && t !== 'UNC2') throw new Error('not an ACT file');
  const n = v.getUint16(4, true); let p = t === 'UNC2' ? 10 : 6;
  const nScripts = v.getUint16(p, true); p += 4;
  const sprites: Sprite[] = [];
  for (let i = 0; i < n; i++) {
    const g = (k: number) => v.getUint16(p + k * 2, true);
    const w = g(0), h = g(1), x0 = v.getInt16(p + 4, true), x1 = v.getInt16(p + 6, true), y0 = g(4), y1 = g(5), cl = g(6), pl = g(7);
    p += 16; const px = new Int16Array(w * h).fill(-1); let s = p + cl, x = 0, y = 0;
    for (let c = p; c < p + cl; c++) {
      const b = d[c]; if (!b) break;
      if (b & 0x80) { y++; x = 0; }
      const run = b & 0x3f;
      if (b & 0x40) for (let j = 0; j < run; j++, s++) if (y < h && x + j < w) px[y * w + x + j] = d[s];
      x += run;
    }
    p += cl + pl; sprites.push({ w, h, x0, x1, y0, y1, px });
  }
  const scripts: Uint8Array[] = [];
  for (let i = 0; i < nScripts; i++) { const l = v.getUint16(p, true); scripts.push(d.slice(p + 2, p + 2 + l)); p += 2 + l; }
  return { sprites, scripts };
}
export function decodeAbt(d: Uint8Array): { rate: number; pcm: Uint8Array } {
  const v = dv(d), size = v.getUint16(0, true), rate = v.getUint16(2, true), block = d[4], pcm = new Uint8Array(size);
  let p = 9, s = d[8], n = 0; pcm[n++] = s;
  while (n < size && p < d.length) {
    const b = d[p++];
    if (b & 0x80) pcm[n++] = s = (b << 1) & 0xff;
    else if (b & 0x40) for (let k = b & 0x3f; k && n < size; k--) pcm[n++] = s;
    else {
      const mode = b >> 4, step = (b & 15) + 1, bits = mode === 1 ? 1 : mode === 2 ? 2 : 4, half = 1 << (bits - 1), mask = (1 << bits) - 1;
      for (let k = 0; k < block * bits / 8; k++) {
        const q = d[p++];
        for (let sh = 8 - bits; sh >= 0; sh -= bits) {
          const c = (q >> sh) & mask, delta = c < half ? -step * (half - c) : step * (c - half + 1);
          s = Math.max(0, Math.min(255, s + ((delta << 24) >> 24))); if (n < size) pcm[n++] = s;
        }
      }
    }
  }
  return { rate, pcm };
}
export function decodeStrings(d: Uint8Array): string[] {
  const v = dv(d), n = v.getUint32(0, true) >> 2;
  return Array.from({ length: n }, (_, i) => { let p = v.getUint32(i * 4, true), s = ''; while (p < d.length && d[p] !== 10 && d[p] !== 0) { if (d[p] !== 13) s += String.fromCharCode(d[p]); p++; } return s; });
}
export function decodeVars(d: Uint8Array): Int32Array { const v = dv(d); return Int32Array.from({ length: 90 }, (_, i) => v.getInt32(i * 4, true)); }

/** printf subset used by the game's texts: %d %ld %s %c %02d */
export function fmt(f: string, ...a: (string | number)[]) {
  let i = 0;
  return f.replace(/%(0?)(\d*)l?([dscu%])/g, (_m, z, w, c) => c === '%' ? '%' : String(a[i++] ?? '').padStart(+w || 0, z ? '0' : ' '));
}
export function money(n: number) { return (n < 0 ? '-$' : '$') + String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, ','); }
