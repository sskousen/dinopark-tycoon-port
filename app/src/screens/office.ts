import { App, S } from '../engine/app.ts';
import type { Screen } from '../engine/app.ts';
import { money } from '../data/assets.ts';
import { clonePens } from '../sim/state.ts';
import { Blueprint } from './blueprint.ts';
import { ages, dinoList, evolution, extinction, recons, sizes, types, whatAre } from './guide.ts';

/** coins the passer-by will still drop in this session */
let coinsLeft = 0;
export const resetCoins = (a: App) => { coinsLeft = a.exe.i16(0x62bc); };
/** Window shopping: a summary of the park, reachable from every shop (3051:0636). */
export function status(a: App): Screen {
  const { gfx: g, exe: e, rng } = a; let day = -1, st = 0, f = -1, n = 0, at = 0, back = 1;
  const figures = () => {
    const s = a.s; let dinos = 0, owned = 0, used = 0; const need = [0, 0], food = [0, 0];
    for (const p of s.pens) { if (p.fence > -2) owned++; if (p.species !== -1) { const sp = a.rules.species[p.species]; used++; dinos += p.count; need[sp.diet] += sp.appetite * p.count; } }
    for (let i = 0; i < 6; i++) food[i / 3 | 0] += s.food[i]; let weeks = dinos ? 32000 : -1; if (dinos) for (let k = 0; k < 2; k++) if (need[k]) weeks = Math.min(weeks, Math.trunc(food[k] / need[k]));
    [dinos, owned, used, weeks, s.stands[0] + s.stands[2], s.staff.reduce((p, c) => p + c, 0)].forEach((v, i) => { const t = v === -1 ? 'n/a' : String(v), w = g.textW(t, 0) + 2, x = 0x13a - w, y = 0x82 - 8 + i * 10; g.fill('bg', x, y, w, 8, 0x69); g.text('bg', t, x + 2, y, 0xf9, 0); });
  };
  const c = (k: number) => e.i16(0x62be + at * 6 + k * 2);
  let coins = Math.min(3, coinsLeft);
  return {
    song: 5, ticks: 2, act: 'WINSHOP.ACT',
    init() { a.s.pause(); back = a.returnTo = a.s.prevScreen; g.loadHalf('WINSHOP.PIC', 0, 0); n = rng.mod(50) + 25; a.hit(0, 0, 42, 49, 100, false); a.bar(2); figures(); },
    draw() {
      if (day !== a.s.day) { figures(); day = a.s.day; }
      switch (st) {
        case 0: if (--n <= 0) { f = -1; st = 1; at = rng.mod(e.i16(0x62be + 30)); } break; case 1: if (f < 4) f++; else { st = 3; if (coins) a.setHit(100, c(0), c(1) + 10, true); n = 8; } break;
        case 2: if (f < 0) { st = 0; n = rng.mod(50) + 25; } else f--; break; case 3: if (!--n) { a.setHit(100, -1, -1, false); st = 2; } break;
        case 4: if (++f === 10) { f = 4; st = 2; a.sim.addCash(1); } break;
      }
      if (st && f !== -1) g.spr(f, c(0), c(1), !!c(2)); if (st === 4) { if (f < 8) g.put('fb', 9, a.input.x, a.input.y, false, g.btns); else if (f === 8) a.audio.play('CRUNCH2.ABT'); }
      a.cash(0x3e, 5, 0x32, 9, 0x49);
    },
    event(id, ev) { if (ev !== 3) return; if (id === 2) a.next = back; else if (id === 100 && coins) { coins--; coinsLeft--; a.setHit(100, -1, -1, false); st = 4; } },
    leave() { a.s.resume(); }, help: id => id ? null : a.exe.cstr(0x64f0),
  };
}

/** Bank (3373:2ac2). */
export function bank(a: App): Screen {
  const { gfx: g, rng } = a, V = a.rules.V; let blink = 0; const first = a.s.intro === 0;
  type W = { i: number; f: number; x: number; y: number; v: number; n: number; flip: boolean; rest: number }; const walkers: W[] = [];
  const start = (w: W) => { const left = rng.mod(2) === 0; w.flip = !left; w.v = left ? -1 : 1; w.x = left ? 0x131 : 0x6e; w.n = 200; w.f = rng.mod(3); w.y = 0x60 - g.act.sprites[8 + 3 * w.i].h + (w.i < 4 ? -1 : w.i < 7 ? 0 : 1); w.rest = 0; };
  const box = (v: number, x0: number, y0: number, x1: number, y1: number) => { const t = money(v); g.fill('bg', x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0xf7); g.text('bg', t, (x0 + x1 >> 1) - (g.textW(t, 0) >> 1), y1 - 9, 0xf9, 0); };
  const figures = () => { const s = a.s; box(s.cash, 0xf1, 0x7e, 0x131, 0x88); box(s.loan, 0xf1, 0x8e, 0x131, 0x98); box(a.sim.loanPayment(), 0xf1, 0x9e, 0x131, 0xa8); box(a.sim.borrowable(), 0x55, 0xb6, 0x7b, 0xc0); box(Math.min(s.cash, s.loan, V[0]), 0xf7, 0xb6, 0x11d, 0xc0); };
  return {
    song: 15, ticks: 2, act: 'BANK.ACT',
    init() {
      a.s.pause(); g.loadHalf('OFFICE.PIC', 10, 0); for (let i = 0; i < 10; i++) { const w = { i, f: 0, x: 0, y: 0, v: 0, n: 0, flip: false, rest: rng.mod(200) + 1 }; if (rng.mod(3) === 0) { start(w); w.x = rng.mod(0xc3) + 0x6e; } walkers.push(w); }
      if (!first) { a.hit(0x19, 0xb4, 0x50, 0xc3, 100); a.hit(0xc2, 0xb4, 0xf2, 0xc3, 0x65); a.bar(2); } figures();
    },
    async draw() {
      if (blink) blink--; else { a.actors!.vars[0] = 1; blink = rng.mod(10) + 10; }
      if (a.pressed && (a.pressId === 100 || a.pressId === 0x65)) { const h = a.find(a.pressId)!; g.spr(a.pressId - 100, h.x0, h.y0); }
      if (!a.s.intro) { a.s.intro = 4; if (g.fade < 1) { a.present(); await a.fadeTo(1); } await a.msg(a.str(0x81, money(a.s.cash))); a.next = S.MALL; return; }
      g.setClip(0x6e, 0x46, 0x12f, 0x73); for (const w of walkers) if (!w.rest) { g.spr(8 + 3 * w.i + w.f, w.x, w.y, w.flip); w.x += w.v; w.f = (w.f + 1) % 3; if (!--w.n) w.rest = rng.mod(200) + 1; } else if (!--w.rest) start(w); g.setClip();
    },
    async event(id, ev) {
      if (ev !== 3) return; const s = a.s;
      if (id === 2) a.next = first ? S.MALL : S.OFFICE;
      else if (id === 100) { const n = a.sim.borrowable(); if (n <= 0) await a.msg(a.str(0x83)); else { s.loan += n; await a.msg(a.str(0x82, money(n))); s.cash += n; s.cash2 = s.cash; } figures(); }
      else if (id === 0x65) { let n = Math.max(0, Math.min(s.cash, V[0])); if (!s.loan || n <= 0) return; if (n < s.loan) await a.msg(a.str(0x84, money(n))); else { await a.msg(a.str(0x85)); n = s.loan; } s.loan -= n; s.cash -= n; s.cash2 = s.cash; figures(); }
    },
    leave() { a.s.resume(); },
  };
}

/** Office desk, ledger and dinosaur guide menu (3051:30cb). */
export function office(a: App): Screen {
  const { gfx: g, exe: e } = a, bp = new Blueprint(a); let page = -1, turn = -1, detail = 0, plan = false; const years: number[] = Array(8).fill(1), sum = (h: Int32Array, y: number) => { let t = 0; for (let m = 0; m < (y ? 12 : a.s.month); m++) t += h[y * 12 + m]; return t; };
  const Y = (h: number, text: string, x: number, y: number, right = true) => right ? g.right('bg', text, x, y - 8, h, 0) : g.text('bg', text, x, y - 8, h, 0);
  const slot = () => page === 8 ? 7 : page, yearSel = () => { let y = 0; while (y < 4 && !(years[slot()] >> y & 1)) y++; return y; };
  const toggle = (i: number) => { const h = a.find(0xfb + i); if (!h) return; g.raised('bg', h.x0, h.y0, h.x1 - h.x0 + 1, h.y1 - h.y0 + 1); const t = `Year ${a.s.year - i + 1}`; g.center('bg', t, h.x0 + h.x1 + 1 >> 1, h.y0 + 5, years[slot()] >> i & 1 ? e.u8(0x63d4 + i) : 0xf9, 1); };
  const toggles = () => { let y = 0x2d; for (let i = a.s.month === 0 && a.s.day === 0 ? 1 : 0; i <= Math.min(4, a.s.year); i++) { a.hit(0x24a, y, 0x26b, y + 16, 0xfb + i); toggle(i); y += 17; } };
  const totals = (y: number, m: number): [number, number, number] => { const s = a.s, k = y * 12 + m, inc = Math.trunc(s.price[k] * s.tickets[k] / 100) + s.foodInc[k] + s.giftInc[k] + s.dinoSales[k], out = s.salaries[k] + s.foodCost[k] + s.giftCost[k] + s.dinoCost[k] + s.improve[k] + s.adCost[k] + s.dinoFood[k]; return [inc, out, inc - out]; };
  const graph = (p: number) => {
    const s = a.s, r = a.find(0xfa)!, { x0, y0: top, x1, y1: bot } = r, bits = years[slot()], lines: { c: number; v: number[] }[] = [];
    if (p >= 7) {
      const y = yearSel(), n = `${s.year - y + 1}`, x = p === 8 ? 0x23f : 0x235; g.fill('bg', x, 0x12, g.textW(n, 0) * 2 + 2, 8, 0x9f); g.text('bg', n, x, 0x12, 0xf9, 0); if (p === 8) return;
      const rows = [y >= 4 || !s.year ? [0, 0, 0] : totals(y + 1, 11)]; for (let m = 0; m < (y ? 12 : s.month); m++) rows.push(totals(y, m)); for (let k = 0; k < 3; k++) lines.push({ c: 188 + k, v: rows.map(q => q[[1, 0, 2][k]]) });
    } else {
      const val = (k: number) => p === 3 ? s.tickets[k] : p === 4 ? s.foodInc[k] - s.foodCost[k] : s.giftInc[k] - s.giftCost[k];
      for (let y = 0; y < 5; y++) if (bits >> y & 1) lines.push({ c: e.u8(0x63d4 + y), v: [s.year && y < 4 ? val(y * 12 + 23) : 0, ...Array.from({ length: y ? 12 : s.month }, (_, m) => val(y * 12 + m))] });
    }
    let lo = 0, hi = 0; if (p < 7) for (let k = 0; k < (Math.min(4, s.year) + 1) * 12; k++) { const v = p === 3 ? s.tickets[k] : p === 4 ? s.foodInc[k] - s.foodCost[k] : s.giftInc[k] - s.giftCost[k]; lo = Math.min(lo, v); hi = Math.max(hi, v); } for (const l of lines) for (const v of l.v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    g.fill('bg', x0, top, x1 - x0, bot - top + 3, 0x9f); g.fill('bg', 0x14f, top, x0 - 0x150, bot - top + 10, 0x9f); const scale = Math.ceil(10 * (hi - lo) / (bot - top)), yOf = (v: number) => scale ? bot + Math.trunc(lo * 10 / scale) - Math.trunc(v * 10 / scale) : bot;
    g.hline('bg', x0, x1, yOf(0), 0xf9); g.lineWidth = 3; for (const l of lines) for (let i = 1; i < l.v.length; i++) g.line('bg', x0 + (i - 1) * 16, yOf(l.v[i - 1]) - 1, x0 + i * 16, yOf(l.v[i]) - 1, l.c); g.lineWidth = 1;
    for (let i = 0; i < 5; i++) g.vline('bg', x0 + i * 48, top, bot, 0xf9); g.text('bg', a.str(0xa1), 0x18b, 0x92, 0xf9, 0);
    let unit = 1, step = 0; const q = Math.trunc((hi - lo) / 4); do { step = Math.trunc(q / unit) * unit; unit *= 10; } while (Math.trunc(step / unit) > 10);
    if (!step) { g.right('bg', money(0), 0x183, yOf(0) - 4, 0xf9, 0); return; } for (let v = Math.ceil(lo / step) * step; v <= hi + step && yOf(v) - 4 > top - 8; v += step) g.right('bg', money(v), 0x183, yOf(v) - 4, 0xf9, 0);
  };
  const prices = () => { for (let i = 0; i < 4; i++) { const l = a.find(0x145 + i)!, r = a.find(0x149 + i)!, w = r.x1 - l.x0 + 1, x = l.x0 - 2, y = l.y0 - 11, v = a.s.admissions[i]; g.fill('bg', x, y, w, r.y1 - l.y0 + 1, 0x9f); g.center('bg', `$${Math.trunc(v / 100)}.${String(v % 100).padStart(2, '0')}`, x + (w >> 1), y + 1, 0xf9, 0); } };
  const quarters = () => {
    const s = a.s, y = yearSel(), gift = page !== 4, own = gift ? s.hGift : s.hFood, other = gift ? s.hFood : s.hGift; let k = 0;
    for (let i = 0; i < 4; i++) { const x = 0x188 + i * 48; let n = 0, c = 0; for (let j = 0; j < 3 && (y || k <= s.month); j++, k++) { n = own[y * 12 + k]; c = a.sim.splitClerks(gift ? 1 : 0, n, other[y * 12 + k], s.hClerk[y * 12 + k]); } g.fill('bg', x, 0x20, 0x2d, 9, 0x9f); g.right('bg', String(n), x + 0x2d, 0x21, 0xf9, 0); g.fill('bg', x, 0x2c, 0x2d, 9, 0x9f); g.right('bg', String(c), x + 0x2d, 0x2d, 0xf9, 0); }
  };
  const box = (i: number) => { const h = 9, y = 0x2d - g.btns.sprites[75].h + i * 12 + 9, sp = g.btns.sprites[75]; g.fill('bg', 0x24f, y, sp.w, sp.h, 0x9f); g.put('bg', 75 + (a.s.pens2[i].auction ? 1 : 0), 0x24f, y, false, g.btns); return h; };
  const summary = () => {
    const s = a.s, y = yearSel(), put = (v: number, x: number, yy: number) => { const t = money(v), w = g.textW(t, 0); g.fill('bg', x - w, yy - 8, w, 8, 0x9f); g.text('bg', t, x - w, yy - 8, 0xf9, 0); return v; }; let inc = 0, out = 0, adm = 0; for (let m = 0; m < (y ? 12 : s.month); m++) adm += Math.trunc(s.price[y * 12 + m] * s.tickets[y * 12 + m] / 100);
    [adm, sum(s.foodInc, y), sum(s.giftInc, y), sum(s.dinoSales, y)].forEach((v, i) => { inc += put(v, 0x1d3, 0x3d + i * 12); });
    [sum(s.salaries, y), sum(s.foodCost, y) + sum(s.giftCost, y), sum(s.dinoCost, y), sum(s.improve, y), sum(s.adCost, y), sum(s.dinoFood, y)].forEach((v, i) => { out += put(v, 0x267, 0x3d + i * 12); });
    put(inc, 0x1d3, 0x93); put(out, 0x267, 0x93); put(inc - out, 0x267, 0xa1);
  };
  const desk = () => { a.clear(); a.dateOn = true; a.hitTable(0x6208, 11); a.bar(1, 10, 2); a.target = 0; page = -1; plan = false; };
  const open = (p: number) => {
    g.loadHalf('OFFICE.PIC', p, 1, true); page = p; a.clear(); a.dateOn = p !== 9; a.target = 320; const s = a.s;
    if (p === 9) a.hitTable(0x62f0, 8);
    else {
      a.hitTable(0x6370, 6); if (p !== 1) for (let i = 0; i < 6; i++) { const h = a.find(100 + i)!; a.setHit(100 + i, i < p - 2 ? 0x142 : 0x26c - (h.x1 - h.x0), -1); }
      if (p === 2) for (let i = 0; i < 10; i++) { const q = s.pens[i], y = 0x2d + i * 12 + 11; Y(0xf9, String(i + 1), 0x174, y); if (!q.count) { Y(0xf9, '- EMPTY -', 0x17a, y, false); continue; } const sp = a.rules.species[q.species]; box(i); a.hit(0x24f, y - 9, 0x25b, y, 300 + i); Y(0xf9, String(q.count), 0x1eb, y); Y(0xf9, money(sp.price * q.count), 0x23a, y); Y(0xf9, sp.name, 0x17a, y, false); }
      if (p === 3) { s.intro |= 1; for (let i = 0; i < 4; i++) { const x = 0x18a + i * 48, open = !(i < s.season || i === s.season && s.day !== 0); a.hit(x, 0x2a, x + 0x12, 0x32, 0x145 + i, open); a.hit(x + 0x14, 0x2a, x + 0x28, 0x32, 0x149 + i, open); if (!open) g.fill('bg', x, 0x2a, 0x29, 9, 0x9f); } prices(); }
      if (p >= 3 && p <= 5) { a.hit(0x186, 0x37, 0x246, 0x90, 0xfa, false); if (p !== 3) quarters(); graph(p); toggles(); }
      if (p === 6) { let n = 0, c = 0; for (let i = 0; i < 6; i++) { const y = 0x44 + i * 13, k = a.rules.salary[i] * s.staff[i]; g.center('bg', String(s.staff[i]), 0x1d5, y - 8, 0xf9, 0); Y(0xf9, money(k), 0x258, y); n += s.staff[i]; c += k; } Y(0xf9, String(n), 0x1de, 0x95); Y(0xf9, money(c), 0x22c, 0xa8); }
      if (p >= 7) { a.hit(0x186, 0x1e, 0x246, 0x90, 0xfa, false); g.raised('bg', 0x230, 0xa2, 0x3f, 14); a.hit(0x230, 0xa2, 0x26f, 0xb0, 0x101); if (p === 7) toggles(); else summary(); graph(p); g.center('bg', p === 7 ? 'Summary' : 'Report', 0x230 + 0x1f, 0xa5, 0xf9, 0); }
    }
    a.bar(2);
  };
  const plural = (n: number) => n === 1 ? '' : 's';
  const say = (i: number, ...v: (string | number)[]) => a.msg(a.str(i, ...v));
  return {
    song: 6, ticks: 1, act: 'OFFICE.ACT', peek: false,
    init() { a.s.resetCart(); a.s.pens2 = clonePens(a.s.pens); g.loadHalf('OFFICE.PIC', 0, 0); a.s.pause(); desk(); },
    async draw() { if (turn !== -1) { const t = turn; turn = -1; open(t); g.scroll = 320; g.begin(); } if (a.s.yearEnd) { a.s.yearEnd = 0; if (g.fade < 1) { a.present(); await a.fadeTo(1); } await say(0x4a); } if (plan) bp.draw(); },
    async event(id, ev) {
      if (ev !== 3) return; const s = a.s;
      if (!g.scroll) {
        switch (id) {
          case 1: a.next = S.STATUS; break; case 2: s.pens = clonePens(s.pens2); a.next = S.MALL; break;
          case 10: a.clear(); g.loadHalf('BLUEPRNT.PIC', 0, 1); bp.hits(); for (let i = 0; i < 10; i++) a.setHit(5000 + i, -1, -1, false); bp.all(); a.bar(2); plan = true; page = 0; a.target = 320; break;
          case 100: if (!s.visitors) await say(0x4b); else await say(0x4c, s.visitors, s.visitors === 1 ? 'person' : 'people'); break;
          case 101: await say(0x53, s.food[0] + s.food[1] + s.food[2], s.food[3] + s.food[4] + s.food[5]); break;
          case 102: case 108: { const gift = id === 108, c = a.sim.clerksFor(gift ? 1 : 0), n = s.stands[gift ? 2 : 0]; if (!c) await say(gift ? 0x50 : 0x4d); else if (!n) await say(gift ? 0x51 : 0x4e); else await say(gift ? 0x52 : 0x4f, c, plural(c), n, plural(n)); break; }
          case 103: { const own = s.pens.filter(p => p.fence > -1).length, used = s.pens.filter(p => p.species !== -1).length; let n = 0; if (s.staff[0] < Math.trunc(own / 5)) n = 0x58; if (s.staff[1] < Math.trunc(used / 10)) n = 0x59; if (s.visitors > s.staff[3] * 1000) n = 0x5a; if (s.visitors > s.staff[2] * 500) n = 0x5b; await say(n || 0x5c); break; }
          case 104: if (s.lastProfit > 0) await say(0x54, money(s.lastProfit)); else if (s.lastProfit < 0) await say(0x55, money(-s.lastProfit)); else await say(0x56); break;
          case 105: { let n = 0, free = 0; for (const p of s.pens) if (p.species === -1) { if (p.fence > -2) free++; } else n += p.count; await say(0x57, n, free); if (s.hungry) { await say(0x6e + Math.min(4, Math.trunc(s.hungry / 7)), n > 1 ? 'Some' : 'Your', n > 1 ? 's have' : ' has'); } break; }
          case 106: turn = 1; break; case 107: turn = 9; break; case 109: a.next = S.BANK; break;
          case 110: if (await a.ask('Are you sure you want to sell your park?')) { for (const p of s.pens) { if (p.fence > -2) s.cash += Math.trunc(a.rules.landPrice[s.land] * (s.year + 10) / 10); if (p.species !== -1) s.cash += a.rules.species[p.species].price; } s.cash -= s.loan; s.cash2 = s.cash; await a.finish(); } break;
        }
        return;
      }
      if (id >= 100 && id <= 105) turn = id - 98;
      else if (id >= 150 && id <= 157) { const m = [whatAre, ages, evolution, types, sizes, recons, extinction, dinoList]; await a.sub(id === 156 ? 12 : 11, m[id - 150](a)); }
      else if (id >= 0xfb && id <= 0xff) { if (page === 3) { years[3] ^= 1 << id - 0xfb; toggle(id - 0xfb); } else { years[slot()] = 1 << id - 0xfb; for (let i = 0; i < 5; i++) toggle(i); if (page < 7) quarters(); } graph(page); }
      else if (id >= 0x145 && id <= 0x148) { if (s.admissions[id - 0x145] > 50) s.admissions[id - 0x145] -= 50; prices(); }
      else if (id >= 0x149 && id <= 0x14c) { if (s.admissions[id - 0x149] < 950) s.admissions[id - 0x149] += 50; prices(); }
      else if (id >= 300 && id < 310) { const p = s.pens2[id - 300]; p.auction ^= 1; if (p.auction) s.pens2.forEach((q, k) => { if (k !== id - 300 && q.species === s.pens[id - 300].species && q.auction) { q.auction = 0; box(k); } }); box(id - 300); }
      else if (id === 0x101) { detail ^= 1; turn = 7 + detail; } else if (id === 2) desk();
    },
    leave() { a.s.resume(); a.dateOn = true; },
    help(id) { if (!id) return a.str(!g.scroll ? 0x47 : page === 9 ? 0x48 : 0x49); const t = [0x6208, 0x6370]; for (const o of t) for (let i = 0; i < (o === 0x6208 ? 11 : 6); i++) if (e.i16(o + i * 16 + 8) === id && (o === 0x6208) === !g.scroll) return e.fstr(o + i * 16 + 10); return null; },
  };
}
