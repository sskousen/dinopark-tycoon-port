import { Exe } from '../data/exe.ts';
/** Borland C++ rand(): 32-bit LCG, 15 bits returned. */
export class Rng {
  constructor(public state = 1) {}
  next() { this.state = (Math.imul(this.state, 0x15a4e35) + 1) | 0; return (this.state >> 16) & 0x7fff; }
  mod(n: number) { return this.next() % n; }
}
export interface Species { name: string; handler: number; xoff: number; yoff: number; moveDelay: number; frameDelay: number; appetite: number; diet: number; appeal: number; price: number }
export interface Pen { /** static word of the original record, kept for saves */ tag: number; x: number; y: number; x2: number; y2: number; /** -2 not owned, -1 none, 0 wood, 1 chain link, 2 cement */ fence: number; elec: number; species: number; count: number; auction: number }
/** Constant tables taken from the user's DINOPARK.EXE and VARS.DAT. */
export interface Rules {
  V: Int32Array; strings: string[]; species: Species[]; salary: number[]; staffName: string[]; days: number[]; neighbours: number[][];
  fencePrice: number[]; standPrice: number[]; adPrice: number[]; landPrice: number[]; foodPrice: number[][];
  t: { has: string; sHave: string; is: string; sAre: string };
}
export const NPENS = 10, NSTAFF = 6, VEGAS = 19;
export const MAINT = 0, VET = 1, SECURITY = 2, GUIDE = 3, CLERK = 4, MANAGER = 5;
export function loadRules(exe: Exe, V: Int32Array, strings: string[]): Rules {
  return {
    V, strings,
    species: Array.from({ length: 20 }, (_, i) => { const o = 0x4550 + i * 26; return { name: exe.fstr(o), handler: exe.u16(o + 4), xoff: exe.i16(o + 8), yoff: exe.i16(o + 10), moveDelay: exe.i16(o + 12), frameDelay: exe.i16(o + 14), appetite: exe.i16(o + 16), diet: exe.i16(o + 18), appeal: exe.i16(o + 20), price: exe.i32(o + 22) }; }),
    salary: Array.from({ length: 6 }, (_, i) => exe.i16(0x5d85 + i * 0x36)), staffName: Array.from({ length: 6 }, (_, i) => exe.fstr(0x5d87 + i * 0x36)),
    days: [...exe.bytes(0x7113, 13)], neighbours: Array.from({ length: 10 }, (_, i) => [0, 1, 2].map(k => exe.i8(0x7122 + i * 3 + k))),
    fencePrice: exe.i16s(0x6946, 4), standPrice: exe.i16s(0x693e, 4), adPrice: [0, 1, 2, 3].map(i => exe.i32(0x695e + 4 * i)), landPrice: exe.i16s(0x5a4c, 3),
    foodPrice: [0, 1, 2].map(i => exe.i16s(0x5ef5 + i * 6, 3)),
    t: { has: exe.cstr(0x71df), sHave: exe.cstr(0x71d8), is: exe.cstr(0x71ea), sAre: exe.cstr(0x71e4) },
  };
}
const i32 = (n: number) => new Int32Array(n), i16 = (n: number) => new Int16Array(n);
export class GameState {
  // calendar
  day = 0; month = 0; year = 0; season = 0; dow = 0; weekInQ = 0; quarters = 0; quarterPending = 0; yearEnd = 0;
  // money: `cash` is the real balance, `cash2` the balance shown while a shopping cart is open
  cash = 0; cash2 = 0; loan = 0; monthStart = 0; lastProfit = 0; yearStart = 0;
  admission = 0; admissions = i32(4);
  visitors = 0; monthVisitors = 0; onScreen = 0; giftCrowd = 0; foodCrowd = 0; restCrowd = 0; speciesCount = i16(20);
  pens: Pen[] = []; pens2: Pen[] = []; land = -1; land2 = -1;
  staff = i16(6); staff2 = i16(6);
  /** meat small/medium/large, plants, seeds */
  food = i16(9); food2 = i16(9);
  /** food stands, restrooms, gift stands, parking lots */
  stands = i16(4); stands2 = i16(4); ads = i16(4); ads2 = i16(4);
  stock = new Uint8Array(20).fill(1);
  hungry = 0; escaped = 0; sickType = 0; sickDays = 0; closureKind = 0; closureDays = 0;
  warnings = 0; disasters = 0; intro = 0; overfed = 0; gifts = 0; decor = i16(10); plantAge = 0; neglect = 0;
  auctionDays = 0; auctionItem = -1; auctionsLeft = 0; auctionShown = new Uint8Array(20); auctionOwn = new Uint8Array(20);
  queue: number[] = []; prevScreen = 0; screen = 0; stopCount = 0; stopped = 0;
  unk377 = new Uint8Array(0x30);
  // five years of monthly history (index year*12+month)
  tickets = i32(60); price = i32(60); foodInc = i32(60); giftInc = i32(60); foodCost = i32(60); giftCost = i32(60); dinoSales = i32(60);
  salaries = i32(60); dinoCost = i32(60); improve = i32(60); adCost = i32(60); dinoFood = i32(60);
  hFood = i16(60); hGift = i16(60); hClerk = i16(60);
  /** set whenever something a shop screen may be showing was changed by the simulation */
  changed = false;
  pause() { this.stopped = 1; this.stopCount++; }
  resume() { if (this.stopCount) this.stopCount--; if (!this.stopCount) this.stopped = 0; }
  /** reload the cart copies from the real state */
  resetCart() {
    if (this.prevScreen === 5) return;
    this.cash2 = this.cash; this.land2 = this.land; this.staff2.set(this.staff); this.food2.set(this.food);
    this.pens2 = clonePens(this.pens); this.stands2.set(this.stands);
  }
}
export const clonePens = (p: Pen[]) => p.map(q => ({ ...q }));
export function penGeometry(exe: Exe): Pen[] {
  return Array.from({ length: 10 }, (_, i) => { const o = 0x439c + i * 20; return { tag: exe.i16(o), x: exe.i16(o + 2), y: exe.i16(o + 4), x2: exe.i16(o + 6), y2: exe.i16(o + 8), fence: -2, elec: 0, species: -1, count: 0, auction: 0 }; });
}
export function newGame(r: Rules, geo: Pen[]): GameState {
  const s = new GameState();
  s.pens = clonePens(geo).map(p => ({ ...p, fence: -2, elec: 0, species: -1, count: 0, auction: 0 })); s.pens2 = clonePens(s.pens);
  s.admissions.fill(r.V[1]); s.cash = s.cash2 = s.loan = s.monthStart = r.V[0]; s.pause();
  return s;
}
