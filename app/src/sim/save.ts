/** Reads and writes the original DINOSG.nnn saved games (4,051 bytes). */
import { GameState, NPENS } from './state.ts';
import type { Pen } from './state.ts';
type Kind = 'i32' | 'u8' | 'i16' | 'pens';
/** field, storage type, element count, address in the original data segment (also used by the differential tests) */
export const LAYOUT: [string, Kind, number, number][] = [
  ['monthVisitors', 'i32', 1, 0x70ea], ['month', 'i16', 1, 0xd06a], ['year', 'i16', 1, 0xd068], ['season', 'i16', 1, 0xd066], ['weekInQ', 'i16', 1, 0xc2cd],
  ['escaped', 'i16', 1, 0x70e8], ['quarterPending', 'i16', 1, 0xc349], ['yearEnd', 'i16', 1, 0xc347], ['day', 'i16', 1, 0x62b8],
  ['tickets', 'i32', 60, 0xcf5f], ['price', 'i32', 60, 0xce6f], ['speciesCount', 'i16', 20, 0xc34f], ['unk377', 'u8', 48, 0xc377],
  ['hFood', 'i16', 60, 0xcd7f], ['hGift', 'i16', 60, 0xcd07], ['hClerk', 'i16', 60, 0xcdf7],
  ['foodInc', 'i32', 60, 0xcc17], ['giftInc', 'i32', 60, 0xcb27], ['foodCost', 'i32', 60, 0xca37], ['giftCost', 'i32', 60, 0xc947],
  ['salaries', 'i32', 60, 0xc767], ['dinoCost', 'i32', 60, 0xc677], ['improve', 'i32', 60, 0xc587], ['adCost', 'i32', 60, 0xc497],
  ['dinoFood', 'i32', 60, 0xc3a7], ['dinoSales', 'i32', 60, 0xc857], ['admissions', 'i32', 4, 0xc337], ['stock', 'u8', 20, 0xbe94],
  ['monthStart', 'i32', 1, 0x70f0], ['cash2', 'i32', 1, 0xbe34], ['cash', 'i32', 1, 0x5c6c], ['lastProfit', 'i32', 1, 0x70f4],
  ['pens', 'pens', 10, 0x439c], ['pens2', 'pens', 10, 0xba8a], ['land', 'i16', 1, 0x70e6], ['land2', 'i16', 1, 0xbe0a],
  ['prevScreen', 'i16', 1, 0x3c68], ['screen', 'i16', 1, 0x3c60], ['hungry', 'i32', 1, 0x70f8], ['food', 'i16', 9, 0x70cc], ['stands', 'i16', 4, 0x70de],
  ['staff', 'i16', 6, 0x70c0], ['auctionDays', 'i16', 1, 0x70ee], ['yearStart', 'i32', 1, 0x70fc], ['ads', 'i16', 4, 0x6956], ['loan', 'i32', 1, 0xc327],
  ['intro', 'u8', 1, 0xc326], ['overfed', 'u8', 1, 0xc325], ['warnings', 'u8', 1, 0xc2c8], ['disasters', 'i16', 1, 0xc2c6], ['gifts', 'i16', 1, 0xc323],
  ['decor', 'i16', 10, 0xc30f], ['plantAge', 'i16', 1, 0xc30d], ['stopCount', 'i16', 1, 0x3d1d], ['stopped', 'i16', 1, 0x3c6a],
  ['closureDays', 'i16', 1, 0xc309], ['closureKind', 'i16', 1, 0xc307], ['sickType', 'i16', 1, 0xc305], ['sickDays', 'i16', 1, 0xc303],
  ['visitors', 'i32', 1, 0xc34b], ['queueRaw', 'i16', 26, 0xc2d1], ['dow', 'i16', 1, 0x7101], ['auctionItem', 'i16', 1, 0x6d3a], ['auctionsLeft', 'i16', 1, 0xc298],
  ['auctionShown', 'u8', 20, 0xc270], ['food2', 'i16', 9, 0xbb52],
];
/** Live values the original does not save; used by the differential tests only. */
export const EXTRA: [string, Kind, number, number][] = [
  ['staff2', 'i16', 6, 0xbb64], ['stands2', 'i16', 4, 0xba82], ['quarters', 'i16', 1, 0xc2cf], ['admission', 'i32', 1, 0xc2c2], ['onScreen', 'i16', 1, 0xc32b],
  ['foodCrowd', 'i16', 1, 0xc331], ['giftCrowd', 'i16', 1, 0xc32f], ['restCrowd', 'i16', 1, 0xc32d], ['neglect', 'i16', 1, 0xc30b], ['auctionOwn', 'u8', 20, 0xc284],
];
export const SAVE_SIZE = 4051, HEADER = 42;
const size = { i32: 4, i16: 2, u8: 1, pens: 20 };
export function getField(s: any, k: string, n: number): any {
  if (k === 'queueRaw') return [...s.queue, ...Array(25).fill(-1)].slice(0, 25).concat(s.queue.length);
  return s[k];
}
export function setField(s: any, k: string, v: any) {
  if (k === 'queueRaw') s.queue = v.slice(0, Math.max(0, Math.min(25, v[25])));
  else if (ArrayBuffer.isView(s[k])) (s[k] as any).set(v); else s[k] = v;
}
export function encodeSave(s: GameState, name: string): Uint8Array {
  const b = new Uint8Array(SAVE_SIZE), v = new DataView(b.buffer); let p = HEADER;
  const txt = (t: string, o: number, max: number) => { for (let i = 0; i < Math.min(max, t.length); i++) b[o + i] = t.charCodeAt(i) & 255; };
  txt('DINOSG', 0, 6); txt(name, 6, 30); txt('1.04', 37, 4);
  for (const [k, t, n] of LAYOUT) {
    const val = getField(s, k, n);
    for (let i = 0; i < n; i++, p += size[t]) {
      if (t === 'pens') { const q = val[i] as Pen; [q.tag, q.x, q.y, q.x2, q.y2, q.fence, q.elec, q.species, q.count, q.auction].forEach((w, j) => v.setInt16(p + j * 2, w, true)); continue; }
      const x = n === 1 ? val : val[i];
      if (t === 'i32') v.setInt32(p, x, true); else if (t === 'i16') v.setInt16(p, x, true); else b[p] = x;
    }
  }
  return b;
}
export function saveName(b: Uint8Array): string | null {
  if (b.length < HEADER || String.fromCharCode(...b.subarray(0, 6)) !== 'DINOSG') return null;
  let s = ''; for (let i = 6; i < 37 && b[i]; i++) s += String.fromCharCode(b[i]); return s;
}
/** Returns null when the file is not a valid version 1.04 save. */
export function decodeSave(b: Uint8Array, geometry: Pen[]): GameState | null {
  if (b.length !== SAVE_SIZE || saveName(b) === null || String.fromCharCode(...b.subarray(37, 41)) !== '1.04') return null;
  const s = new GameState(), v = new DataView(b.buffer, b.byteOffset, b.byteLength); let p = HEADER;
  for (const [k, t, n] of LAYOUT) {
    const a: any[] = [];
    for (let i = 0; i < n; i++, p += size[t]) {
      if (t === 'pens') { const g = (j: number) => v.getInt16(p + j * 2, true), q = geometry[i]; a.push({ tag: q.tag, x: q.x, y: q.y, x2: q.x2, y2: q.y2, fence: g(5), elec: g(6), species: g(7), count: g(8), auction: g(9) }); }
      else a.push(t === 'i32' ? v.getInt32(p, true) : t === 'i16' ? v.getInt16(p, true) : b[p]);
    }
    setField(s, k, n === 1 ? a[0] : a);
  }
  if (s.pens.length !== NPENS || s.month < 0 || s.month > 12 || s.season < 0 || s.season > 3 || s.year < 0 || s.land < -1 || s.land > 2) return null;
  if ([...s.pens, ...s.pens2].some(q => q.species < -1 || q.species > 19 || q.fence < -2 || q.fence > 2 || q.count < 0)) return null;
  s.auctionItem = -1; s.staff2.set(s.staff); s.stands2.set(s.stands);
  return s;
}
