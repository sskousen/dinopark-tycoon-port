import { S } from '../engine/app.ts';
import type { App, Screen } from '../engine/app.ts';
import { clonePens } from '../sim/state.ts';
import { article } from '../sim/sim.ts';
import { Blueprint } from './blueprint.ts';
import { placeDino, placeable } from './shops.ts';
import { dinoPage } from './guide.ts';
const PLAYER = 7;
/** state kept while the player looks at the status screen */
interface Auction { bidder: number; last: number; dir: number; frame: number; price: number; standing: number; limit: number; chance: number; rival: boolean; phase: number; wait: number; clap: number; calls: number; f: number; text: string; from: number; py: number }
let live: Auction | null = null;
export const forgetAuction = () => { live = null; };
/** Dinosaur auction (module 37d5). */
export function auction(a: App): Screen {
  const { gfx: g, exe: e, rng } = a, bp = new Blueprint(a), P = a.rules.species, pos = (i: number) => e.i16s(0x6d3e + i * 4, 2), item = pos(7), mark = e.i16s(0x6d56, 2);
  const blink = [0, 1, 2].map(() => rng.mod(20) + 5); let cat = -1, catWait = rng.mod(10) + 1, tail = 1, tailDir = 1, plan = false, hand = -1; const from = live?.from ?? a.s.prevScreen;
  const A: Auction = live ?? { bidder: -1, last: -1, dir: 1, frame: 0, price: 0, standing: 0, limit: 0, chance: 0, rival: false, phase: 0, wait: 0, clap: 0, calls: 0, f: 0, text: '', from, py: 200 };
  const s = () => a.s, cur = () => s().auctionItem, off = () => { for (const id of [1, 5, 8]) a.enable(id, 0); };
  const nextItem = () => {
    const S = s(), kinds = new Set(S.pens.filter(p => p.species !== -1).map(p => p.species)).size; A.bidder = -1; A.last = -1; A.chance = Math.trunc(Math.trunc((2000 - 100 * kinds) * 7500 / 2000) / 100) + 25; A.rival = rng.mod(100) < A.chance;
    const free: number[] = []; for (let i = 0; i < 19; i++) if (!S.auctionOwn[i] && placeable(a, i) && !S.auctionShown[i]) free.push(i); const n = Math.min(S.auctionsLeft, free.length), pick: number[] = [];
    for (let i = 0; i < n; i++) pick.push(free.splice(rng.mod(free.length), 1)[0]); for (let i = 0; i < 20; i++) if (S.auctionOwn[i]) pick.push(i); A.wait = 30; A.phase = 0; A.f = 0; S.auctionsLeft--;
    if (!pick.length) { S.auctionItem = -1; off(); S.auctionDays = 0; A.wait = 50; A.text = a.str(1); return; }
    const sp = pick[rng.mod(pick.length)]; S.auctionItem = sp; S.auctionShown[sp] = 1; A.limit = Math.trunc(P[sp].price * (rng.mod(50) + 50) / 100); A.price = A.standing = P[sp].price >> 1; A.text = a.str(0, article(P[sp].name), P[sp].name, A.price); a.enable(8, S.cash2 > A.price); a.enable(5, 1); a.enable(1, 1);
  };
  const bid = () => {
    A.phase = 0; A.wait = 25; A.standing = A.price; let n = Math.trunc(Math.trunc(A.price * 105 / 100) / 50) * 50; if (n === A.standing) n += 50; A.price = n; const phr = (o: number) => e.fstr(o + rng.mod(3) * 4), who = A.bidder > 7 || A.bidder === 6 || A.bidder < 0 ? 0 : A.bidder;
    A.text = `${phr(0x6de2)} $${A.standing} from the ${e.fstr(0x6d82 + (who * 3 + rng.mod(3)) * 4)}.  ${phr(0x6dee)} $${n}?`; a.enable(8, n <= s().cash2 && A.bidder !== PLAYER); A.last = A.bidder;
  };
  const speech = () => { const w = 0xb6, x = 0x33, l = g.wrap(A.text, w).slice(0, 3); g.font = 0; g.fill('fb', x, 0x30, w, 0x22, 0xf5); l.forEach((t, i) => g.center('fb', t, x + (w >> 1), 0x30 + (0x21 - 9 * l.length >> 1) + i * 9, 0xf9, 0)); };
  const crowd = () => {
    if (a.animate) for (let i = 0; i < 3; i++) { const b = --blink[i]; if (!b) blink[i] = rng.mod(20) + 5; const spr = b < 5 ? b === 4 || !b ? 0x6b : -1 : 0x6c, [x, y] = e.i16s(0x6d5e + i * 4, 2); if (spr >= 0) g.spr(spr, x, y); }
    if (cat === -1) { if (a.animate && !--catWait) cat = 0; } else { g.spr(cat + 0x46, 0x3c, 0x57); if (++cat === 15) a.audio.play('CHAINRTL.ABT'); if (cat === 0x23) { cat = -1; catWait = rng.mod(500) + 1; } }
    if (A.bidder !== 1) g.spr(0x3e, 0x2d, 0x81); if (A.bidder !== 3) g.spr(0x3f, 0x7a, 0x80); g.spr(tail + 0x40, mark[0], mark[1]); tail += tailDir; if (tail === 3) tailDir = -1; else if (tail === 1) tailDir = 1;
    if (A.bidder === PLAYER) { g.spr(0x69, item[0], A.py); const top = 200 - g.act.sprites[0x68].h; A.py += A.dir * 16; if (A.py < top) { A.py = top; A.dir = 1; bid(); } else if (A.py > 199) { A.py = 200; A.bidder = -1; } }
    else if (A.bidder !== -1) { const [x, y] = pos(A.bidder); g.spr(e.i16(0x6d70 + A.bidder * 2) + (a.animate ? A.frame : 4), x, y); A.frame += A.dir; if (A.frame >= 4) { A.frame = 4; A.dir = -1; } else if (A.frame < 1) { A.bidder = -1; A.frame = 0; } }
  };
  return {
    song: 10, ticks: 2, act: 'AUCTION.ACT', peek: false,
    init() {
      const S = s(); S.pause(); g.loadHalf('BLUEPRNT.PIC', 0, 1); g.loadHalf('AUCTION.PIC', 0, 0); S.cash2 = S.cash; S.pens2 = clonePens(S.pens); bp.hits(); for (let i = 0; i < 10; i++) if (S.pens[i].fence === -2) a.setHit(5000 + i, -1, -1, false);
      a.bar(1, 5, 8, 2); for (let i = 0; i < 7; i++) { const [x, y] = pos(i); if (x >= 0) a.hit(x, y, x + 30, 0xb4, 100 + i); } bp.all();
      if (!live) nextItem(); else { if (A.last === PLAYER || A.price > S.cash2) a.enable(8, 0); } live = A;
    },
    draw() {
      if (plan) { bp.draw(); return; } const S = s(); crowd();
      if (!A.phase) {
        if (!a.audio.playing()) a.audio.play(rng.mod(2) ? 'AUCTIONB.ABT' : 'AUCTIONA.ABT'); g.spr((a.animate ? e.u8(0x6dfa + 1 + A.f) : rng.mod(2)) + 0x12, 0xf0, 0x3b); g.spr(0x45, 0x26, 0x2f); speech(); A.f = (A.f + 1) % 19;
        if (!--A.wait) { a.audio.stop(); A.phase = 1; A.f = 0; A.clap = 0; A.calls = 0; }
        else if (A.wait === 5) {
          if (!S.auctionDays) { a.next = S0; return; }
          if (A.bidder !== PLAYER && (A.rival || A.price === A.standing)) { const own = S.auctionOwn[cur()]; A.rival = own ? A.price < A.limit : rng.mod(2) === 1; let b = rng.mod(6); if (b === A.last) b = (b + 1) % 6; A.bidder = b; A.dir = 1; A.frame = 0; }
        }
        if (A.frame === 4 && A.bidder !== PLAYER) bid();
      } else if (A.phase === 1) {
        g.spr(A.f + 0x1b, 0xf0, 0x3b); g.spr(0x45, 0x26, 0x2f); speech();
        if (A.frame === 4 && A.bidder !== PLAYER) bid();
        else if (!A.clap && A.bidder === -1) {
          A.clap = 20; if (++A.calls < 3 + 0 && A.calls <= 2) { A.f = rng.mod(5); A.text = `$${A.standing} ${A.calls === 1 ? 'once...' : 'twice...'}`; }
          else { if (A.last === PLAYER) { S.cash2 -= A.standing; S.cash = S.cash2; a.enable(2, 0); } A.phase = 2; off(); A.f = 0; if (S.auctionOwn[cur()]) { S.auctionOwn[cur()] = 0; const n = Math.trunc(90 * A.standing / 100); S.dinoSales[S.month] += n; a.sim.addCash(n); } }
        } else if (A.clap) A.clap--;
      } else {
        if (!A.f) a.audio.play('SOLD.ABT'); if (A.f === 5) a.audio.play('MALLET2.ABT'); g.spr(A.f, A.f < 7 ? 0xf0 : 0xe8, A.f < 7 ? 0x35 : 0x34); g.spr(0x6a, 0xea, 15);
        if (A.f === 17) { if (!--A.clap) { if (A.last === PLAYER) { a.target = g.scroll = 320; plan = true; off(); a.enable(2, 0); hand = cur(); bp.message(a.str(0xde, P[hand].name), 5); g.begin(); bp.draw(); } else nextItem(); } } else A.f++;
      }
      if (!plan) a.cash(0xb9, 0x1b, 0x2b, 9, 0x4c);
    },
    async event(id, ev) {
      if (ev !== 3) return; const S = s();
      if (id >= 5000) { if (plan) { hand = await placeDino(a, bp, id - 5000, hand); a.enable(2, hand === -1); } return; }
      if (id >= 100 && id <= 106) { if (!plan) await a.msg(a.str(id + 0x35)); return; }
      if (id === 2) { if (plan) { plan = false; a.target = 0; S.pens = clonePens(S.pens2); a.enable(2, 1); nextItem(); } else a.next = S0; }
      else if (id === 8) { if (A.bidder === -1 && A.phase < 2 && cur() !== -1) { A.bidder = PLAYER; A.dir = -1; A.frame = 0; A.py = 200; if (A.phase === 1 && A.clap < 10) A.clap = 10; a.enable(8, 0); A.rival = rng.mod(100) < A.chance; } }
      else if (id === 5) { if (cur() !== -1) await a.sub(11, dinoPage(a, cur())); } else if (id === 1) a.next = S1;
    },
    leave() { const S = s(); S.resume(); if (a.next !== S1) { S.auctionDays = 0; if (a.next === S0) a.next = from === 1 || from === 0 ? from : 0; live = null; S.auctionItem = -1; } },
    help: id => !id ? a.str(g.scroll ? 3 : 2) : id === 8 ? e.cstr(0x7048) : null,
  };
}
const S0 = S.PARK, S1 = S.STATUS;
