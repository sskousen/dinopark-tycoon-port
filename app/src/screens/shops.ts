import { App, S } from '../engine/app.ts';
import type { Screen } from '../engine/app.ts';
import { money } from '../data/assets.ts';
import { clonePens } from '../sim/state.ts';
import type { Pen } from '../sim/state.ts';
import { Blueprint } from './blueprint.ts';
import { dinoPage } from './guide.ts';
export const samePens = (p: Pen[], q: Pen[]) => p.every((v, i) => { const w = q[i]; return v.fence === w.fence && v.elec === w.elec && v.species === w.species && v.count === w.count && v.auction === w.auction; });
const same = (p: ArrayLike<number>, q: ArrayLike<number>) => { for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return false; return true; };
const cashLeft = (a: App) => a.cash(0xb9, 0x1b, 0x2b, 9, 0x4c);
/** refuse to check out below zero */
export async function canPay(a: App) { if (a.s.cash2 < 0 && a.s.cash >= 0) { await a.msg(a.str(0x98)); return false; } return true; }
export async function confirmCancel(a: App) { return a.s.cash2 === a.s.cash || await a.ask(a.str(0xcf)); }

/** Real estate office (2d29:129c). */
export function realEstate(a: App): Screen {
  const { gfx: g, exe: e, rng } = a, bp = new Blueprint(a), c = [{ x: 0x38, y: 0x5d }, { x: 0x9a, y: 0x6d }, { x: 0x107, y: 0x74 }].map(p => ({ ...p, st: 0, spr: 0, n: 0 })); let gi = 0; const price = () => a.rules.landPrice[a.s.land2];
  const pop = (o: typeof c[0], shot: number, end: number, rest: number) => { if (o.spr === shot) a.audio.play('RICOCHE3.ABT'); if (o.spr === end) { o.spr = rest; o.st = 7; } else if (o.n) o.n--; else o.spr++; };
  const people = () => {
    let o = c[0];
    switch (o.st) {
      case 0: o.spr = 6; o.st = 1; break; case 1: o.st = 3; o.n = rng.mod(200); break; case 4: o.spr = 9; o.st = 2; o.n = 10; break; case 2: pop(o, 10, 13, -1); break; case 3: if (o.n) o.n--; else { o.st = 5; o.spr = 7; } break;
      case 5: if (o.spr === 7) { a.audio.play('HOWL.ABT'); o.spr = 8; } else if (!a.audio.playing()) { o.st = 6; o.spr = 7; } break; case 6: o.spr = 6; o.st = 1; break;
    }
    o = c[1];
    switch (o.st) {
      case 0: if (!o.spr) { o.spr = 0x17; o.st = 1; } else { o.spr = 0x24; o.st = 5; } break; case 1: if (o.spr === 0x20) { o.spr = 0x21; o.st = 5; } else o.spr++; break; case 4: o.spr = 0x29; o.st = 2; o.n = 10; break; case 2: pop(o, 0x2a, 0x2e, 0x24); break;
      case 3: if (o.n) o.n--; else o.st = 5; break; case 5: if (rng.mod(5) === 1) { o.spr = e.u8(0x5c8c); gi = 0; o.st = 6; } else { o.spr = rng.mod(2) + 0x21; o.n = rng.mod(50); o.st = 3; } break;
      case 6: o.spr = e.u8(0x5c8c + gi++); if (o.spr === 0xff) { o.st = 5; o.spr = e.u8(0x5c8a + gi); } break;
    }
    o = c[2];
    switch (o.st) {
      case 0: o.spr = 14; o.st = 1; o.x = 0x107; break; case 1: o.spr = o.spr === 17 ? 14 : o.spr + 1; if (--o.x === 0xf2) { o.spr = 14; o.st = 3; o.n = 100; } break; case 4: o.spr = 18; o.st = 2; o.n = 10; break; case 2: pop(o, 19, 22, -1); break; case 3: if (o.n) o.n--; break;
    }
  };
  const setup = () => {
    a.clear(); a.hitTable(0x5a52, 3); bp.hits(); for (let i = 0; i < 10; i++) if (a.s.pens[i].fence !== -2) a.setHit(5000 + i, -1, -1, false);
    if (!a.target) { a.bar(1, 4, 9); a.enable(9, a.s.land2 !== -1); return; }
    a.bar(1, 4, 2); a.enable(2, !samePens(a.s.pens, a.s.pens2)); bp.all(); for (let i = 0; i < 10; i++) if (a.s.pens[i].fence === -2 && a.s.pens2[i].fence > -2) bp.anim[i] = 0x34; bp.message(a.str(47));
  };
  return {
    song: 2, ticks: 2, act: 'REALEST.ACT', peek: false,
    init() { a.s.resetCart(); g.loadHalf('REALEST.PIC', 0, 0); g.loadHalf('BLUEPRNT.PIC', 0, 1); if (a.s.land2 !== -1) a.target = 320; setup(); },
    draw() {
      if (!g.scroll) { people(); for (const o of c) if (o.spr !== -1) g.spr(o.spr, o.x, o.y); if (a.s.land2 !== -1) { const r = e.i16s(0x5a52 + a.s.land2 * 16, 2); g.spr(2, r[0] + 9, r[1] + 17); } cashLeft(a); return; }
      for (let i = 0; i < 10; i++) { const n = bp.anim[i]; if (n < 0) continue; const [x0, , x1, y1] = bp.rect(i), s = g.act.sprites[n]; if (n === 0x32) a.audio.play('POPP1.ABT'); g.spr(n, n < 0x36 ? x0 + 1 : (x0 + x1 >> 1) - (s.w >> 1), y1 - 2 - s.h); if (n < 0x34) bp.anim[i]++; }
      bp.draw();
    },
    async event(id, ev) {
      const s = a.s; if (ev !== 3) return;
      if (id >= 5000) {
        const i = id - 5000, q = s.pens2[i]; if (q.fence < -1) { if (s.cash2 < price()) await a.msg(a.str(0x2c)); else { s.cash2 -= price(); q.fence = -1; } } else { s.cash2 += price(); q.fence = -2; }
        a.enable(2, !samePens(s.pens, s.pens2)); bp.pen(i); return;
      }
      if (id === 1) a.next = S.STATUS;
      else if (id === 2) {
        if (!await canPay(a)) return; for (let i = 0; i < 10; i++) if (s.pens2[i].fence !== -2 && s.pens[i].fence === -2 && s.land === -1) { /* first purchase decides the kind of land */ }
        s.pens = clonePens(s.pens2); if (s.land === -1) s.land = s.land2; s.improve[s.month] += s.cash - s.cash2; s.cash = s.cash2; a.next = S.MALL;
      } else if (id === 4) {
        if (g.scroll) { if (s.land === -1) { a.target = 0; s.cash2 = s.cash; s.pens2 = clonePens(s.pens); setup(); } else { s.pens2 = clonePens(s.pens); s.cash2 = s.cash; a.next = S.MALL; } }
        else if (await confirmCancel(a)) { s.land2 = s.land; s.cash2 = s.cash; s.pens2 = clonePens(s.pens); a.next = S.MALL; }
      } else if (id === 9 || id >= 100 && id <= 102) {
        if (id !== 9) { const n = id - 100; if (s.land2 !== -1 && n !== s.land2) c[s.land2].st = 0; if (s.land2 === -1) a.enable(9, 1); s.land2 = n; if (c[n].st !== 2 && c[n].st !== 7) c[n].st = 4; if (!a.dblClick) return; }
        for (let i = 0; i < 10; i++) s.pens[i].fence = s.pens2[i].fence = -2; a.target = 320; setup();
      }
    },
    help(id) { const r = g.scroll > 0; let n = -1; if (id === 9) n = 0x25; else if (!id) n = r ? 0x24 : a.s.land2 === -1 ? 0x23 : 0x2d; else if (id === 2) n = 0x26; else if (id === 4) n = r ? 0x28 : 0x27; else if (id === 1) n = 0x29; else if (id >= 100 && id <= 102) n = 0x2a; else if (id >= 5000 && r) n = a.s.pens2[id - 5000].fence > a.s.pens[id - 5000].fence ? 0x2b : 0x2e; return n < 0 ? null : a.str(n); },
  };
}

/** Employment office (2d29:2371). */
export function employment(a: App): Screen {
  const { gfx: g, exe: e, rng } = a, w = (i: number, o: number) => e.i16(0x5d5f + i * 0x36 + o), st = Array.from({ length: 6 }, (_, i) => ({ s: 0, idx: 0, wait: i === 2 ? 0 : rng.mod(50) })); let sel = -1; const rowY = (i: number) => 0x4d - 8 + i * 14;
  const sounds: string[] = []; for (let i = 0; i < 8; i++) sounds[e.i16(0x5ea1 + i * 6)] = e.fstr(0x5ea3 + i * 6);
  const row = (i: number) => { const y = rowY(i); if (i === sel) g.fill('bg', 0x151, y, 0xa5, 14, 0xf5); else g.raised('bg', 0x151, y, 0xa5, 14); let t = a.rules.staffName[i]; if (t.length > 10) t = t.split(' ')[0]; /* only room for the first word */ g.center('bg', t, 0x151 + 0x52, y + 3, 0xf9, 0); };
  const list = () => {
    let sum = 0; for (let i = 0; i < 6; i++) { row(i); g.right('bg', String(a.s.staff2[i]), 0x165, rowY(i) + 3, 0xf9, 0); const c = a.rules.salary[i] * a.s.staff2[i]; sum += c; g.right('bg', money(c), 0x1f0, 0x4f - 6 + i * 14, 0xf9, 1); }
    const y = 0x4f - 6 + 84; g.fill('bg', 0x1be, y, 0x32, 10, 0x78); g.right('bg', money(sum), 0x1f0, y, 0xf9, 1); if (sel >= 0) { a.enable(13, a.s.staff2[sel] < 99); a.enable(14, a.s.staff2[sel] > 0); } a.enable(2, !same(a.s.staff, a.s.staff2));
  };
  const back = () => { a.target = 0; a.dropButton(13); a.dropButton(14); st[sel].s = 1; st[sel].idx = 0; sel = -1; };
  return {
    song: 3, ticks: 3, act: 'EMPOFF.ACT',
    init() {
      a.s.resetCart(); g.loadHalf('EMPOFF.PIC', 0, 0); g.loadHalf('EMPOFF.PIC', 1, 1); a.hitTable(0x5aa2, 9); a.setHit(100, -1, -1, false); a.setHit(101, -1, -1, false); for (let i = 0; i < 6; i++) a.hit(0x151, rowY(i), 0x1f6, rowY(i) + 14, 105 + i); a.bar(1, 4, 2); list();
    },
    draw() {
      for (let i = 0; i < 6; i++) {
        const c = st[i]; let x = w(i, 0), y = w(i, 2), f = 0;
        if (c.s === 0) { f = w(i, 4); if (c.wait) c.wait--; else { c.wait = rng.mod(50); c.s = 1; } }
        else if (c.s === 1) { f = w(i, 4) + w(i, 6 + c.idx * 2); if (++c.idx === w(i, 26)) c.idx = 0; }
        else { x = w(i, 30); y = w(i, 32); f = c.s === 2 ? w(i, 28) : w(i, 34) + c.idx; }
        if (c.s === 3) { g.spr(f, x, y, false, g.loadAct(e.fstr(0x5c9d + i * 32))); for (let k = 0, n; k < 5 && (n = e.i16(0x5ca5 + i * 32 + k * 2)) !== -1; k++) if (n === f) { const snd = sounds[e.i16(0x5caf + i * 32 + k * 2)]; if (snd) a.audio.play(snd); } if (++c.idx === w(i, 36)) { c.idx = 0; c.s = 2; } } else g.spr(f, x, y);
      }
      cashLeft(a);
      if (a.pressed && a.pressId === 112 && !g.scroll) { const h = a.find(112)!, y = h.y0 + 0x30 - 8; let sum = 0; g.put('fb', 1, h.x0, h.y0); for (let i = 0; i < 6; i++) { const c = a.rules.salary[i] * a.s.staff2[i]; sum += c; g.right('fb', String(a.s.staff2[i]), h.x0 + 0x16, y + i * 12, 0xf9, 0); g.right('fb', money(c), h.x0 + 0xa9, y + i * 12, 0xf9, 0); } g.right('fb', money(sum), h.x0 + 0xa9, y + 72, 0xf9, 0); }
    },
    async event(id, ev) {
      const s = a.s; if (s.changed) { s.changed = false; list(); } if (ev !== 3) return;
      if (id >= 105 && id <= 110) {
        if (sel !== -1) { st[sel].s = 1; st[sel].idx = 0; } sel = id - 105; st[sel].idx = 0; st[sel].s = sel === 5 || !a.animate ? 2 : 3; const h = a.exe.i16s(0x5aa2, 144); for (let k = 0; k < 9; k++) { const n = h[k * 8 + 4]; if (n === 100 || n === 101) a.extraButton(n === 100 ? 13 : 14, h[k * 8] - 320, h[k * 8 + 1]); }
        list(); a.target = 320; return;
      }
      switch (id) {
        case 1: a.next = S.STATUS; break;
        case 2: if (g.scroll) { back(); list(); } else { s.staff.set(s.staff2); s.cash = s.cash2; a.next = S.MALL; } break;
        case 4: if (g.scroll) { back(); s.staff2.set(s.staff); list(); } else if (await confirmCancel(a)) a.next = S.MALL; break;
        case 13: if (s.staff2[sel] < 99) s.staff2[sel]++; list(); break;
        case 14: if (s.staff2[sel]) s.staff2[sel]--; list(); break;
      }
    },
    help(id) { const r = g.scroll > 0, m: Record<number, number> = { 105: 0x32, 106: 0x33, 107: 0x34, 108: 0x35, 109: 0x36, 110: 0x37, 112: 0x3e, 13: 0x38, 14: 0x39, 0: r ? 0x31 : 0x30, 2: r ? 0x3b : 0x3a, 4: 0x3c, 1: 0x3d }; return m[id] ? a.str(m[id]) : null; },
  };
}

/** Dino Diner (2d29:31a5). */
export function diner(a: App): Screen {
  const { gfx: g, exe: e } = a; let kind = -1, size = -1, sx = 0, sy = 0, hold = 0, wait = 0; const n = () => kind * 3 + size, price = () => a.rules.foodPrice[kind][size];
  const qty = () => { if (kind < 0) return; const w = g.textW('000', 0) + 4; for (let i = 0; i < 3; i++) { const [x, y] = e.i16s(0x5f07 + i * 4, 2); g.fill('bg', x - w, y - 8, w, 8, e.i16(0x5f13 + kind * 2)); g.right('bg', String(a.s.food2[kind * 3 + i]), x, y - 8, 0xf9, 0); } };
  const arrows = (on: boolean) => { for (const id of [0x67, 0x68]) a.setHit(id, -1, on ? sy + 9 : -1, on); };
  return {
    song: 4, ticks: 1, act: 'DINER.ACT', peek: true,
    init() { a.s.resetCart(); g.loadHalf('DINER.PIC', 0, 0); a.hitTable(0x5bd2, 8); a.bar(1, 4, 2); for (const id of [0x74, 0x75, 0x76]) a.setHit(id, -1, -1, false); arrows(false); a.enable(2, !same(a.s.food, a.s.food2)); },
    draw() { if (size !== -1) { if (a.s.food[n()] < a.s.food2[n()]) g.spr(0, 0x3e, sy + 9); if (price() <= a.s.cash2) g.spr(1, 0x6d, sy + 9); g.spr(2, sx, sy); } cashLeft(a); },
    async event(id, ev) {
      const s = a.s; let by = 1; if (s.changed) { s.changed = false; qty(); }
      if (hold && ev === 0) { if (wait) { wait--; return; } id = hold; by = 5; } else if (ev === 1) { if (id === 0x67 || id === 0x68) { hold = id; wait = 10; } return; } else if (ev === 2) { hold = 0; return; } else if (ev !== 3) return; else hold = 0;
      if (id === 0x67 && size !== -1) { by = Math.min(by, s.food2[n()] - s.food[n()]); if (by > 0) { s.food2[n()] -= by; s.cash2 += price() * by; } a.enable(2, !same(s.food, s.food2)); qty(); return; }
      if (id === 0x68 && size !== -1) { by = Math.min(by, 999 - s.food2[n()]); if (s.cash2 < price() * by) by = Math.min(by, 1); if (by > 0 && s.cash2 >= price() * by) { s.food2[n()] += by; s.cash2 -= price() * by; a.enable(2, 1); qty(); } return; }
      if (id >= 0x74 && id <= 0x76) { size = id - 0x74; const h = a.find(id)!; sx = h.x0; sy = h.y0; arrows(true); return; }
      if (id >= 0x71 && id <= 0x73) {
        size = -1; arrows(false); kind = id - 0x71; for (const k of [0x74, 0x75, 0x76]) a.setHit(k, -1, -1, true); g.image('DINER.PIC', kind + 1, 0x11, 0x31); qty();
        for (let i = 0; i < 3; i++) if (i === kind) a.setHit(0x71 + i, -1, -1, false); else a.setHit(0x71 + i, e.i16(0x5ed1 + kind * 12 + i * 4), e.i16(0x5ed3 + kind * 12 + i * 4), true); return;
      }
      if (id === 1) a.next = S.STATUS; else if (id === 4) { if (await confirmCancel(a)) a.next = S.MALL; }
      else if (id === 2 && await canPay(a)) { s.food.set(s.food2); s.dinoFood[s.month] += s.cash - s.cash2; s.cash = s.cash2; a.next = S.MALL; }
    },
    help(id) { const m: Record<number, number> = { 0: kind < 0 ? 0x3f : size < 0 ? 0x45 : 0x46, 0x71: 0x40, 0x72: 0x41, 0x73: 0x42, 0x74: 0x43, 0x75: 0x43, 0x76: 0x43, 0x67: 0x44, 0x68: 0x44 }; return m[id] ? a.str(m[id]) : null; },
  };
}

/** Mail order catalogue (3373:10a3). */
export function store(a: App): Screen {
  const { gfx: g, exe: e, rng } = a, bp = new Blueprint(a); let tab = 0, plan = false, fence = -1, stand = -1, ad = -1, blink = 0, fenceCost = 0, bought = false, spent = 0; const R = a.rules;
  const buyable = (p: number) => { const ok = a.s.cash2 >= p; a.enable(9, ok); return ok; };
  const stands = () => { for (let i = 0; i < 4; i++) if (a.s.stands2[i]) { const h = a.find(0xcd + i); if (!h) continue; g.put('bg', i * 3 + Math.min(3, a.s.stands2[i]) + 3, h.x0 + 2, h.y0 + 2); if (a.s.stands2[i] === 3) { h.on = false; if (stand === i) stand = -1; } } };
  const ads = () => { for (let i = 0; i < 4; i++) { const h = a.find(0xd1 + i); if (!h) continue; const own = !!a.s.ads2[i]; if (own) g.put('bg', i + 0x10, h.x0 + 2, h.y0 + 2); h.on = !own; } };
  const refresh = () => {
    const s = a.s; a.target = 0; if (plan) { s.resume(); plan = false; } const dirty = bought || !samePens(s.pens, s.pens2) || !same(s.stands, s.stands2) || !same(s.ads, s.ads2); let ok = false;
    if (tab === 1) ok = fence !== -1 && buyable(R.fencePrice[fence]); else if (tab === 2) { stands(); ok = stand !== -1 && buyable(R.standPrice[stand]); } else if (tab === 3) { ok = ad !== -1 && !s.ads2[ad] && buyable(R.adPrice[ad]); ads(); }
    else if (tab === 4) { let y = 0x5a; for (const l of g.wrap(a.str(s.gifts + 0x8e), 0x6e)) { g.center('bg', l, 0xe1, y, 0xb3, 0); y += 10; } }
    a.enable(9, ok); a.enable(2, dirty);
  };
  const page = (t: number) => { a.clear(); const o = e.u16(0x68ec + t * 4); a.hitTable(o, e.i16(0x6900 + t * 2)); bp.hits(); for (let i = 0; i < 10; i++) if (a.s.pens[i].fence === -2) a.setHit(5000 + i, -1, -1, false); a.bar(1, 9, 4, 2); g.image('STORE.PIC', t + 1, 0x1b, 0x30); tab = t; refresh(); };
  const doFence = async (i: number) => {
    const s = a.s, p = s.pens[i], q = s.pens2[i], elec = R.fencePrice[3];
    if (fence === 3) { if (q.fence < 0) await a.msg(a.str(99)); else if (!q.elec) { if (s.cash2 >= elec) { s.cash2 -= elec; fenceCost += elec; q.elec = 1; } else await a.msg(a.str(100)); } else { s.cash2 += elec; fenceCost -= elec; q.elec = 0; } }
    else if (p.fence !== fence) {
      const old = q.fence < 0 || q.fence === p.fence ? 0 : R.fencePrice[q.fence], cost = R.fencePrice[fence];
      if (q.fence === fence) { s.cash2 += old; fenceCost -= old; q.fence = p.fence; if (q.fence === -1) { if (q.elec) { s.cash2 += elec; fenceCost -= elec; } q.elec = 0; } }
      else if (s.cash2 + old >= cost) { s.cash2 += old - cost; fenceCost += cost - old; q.fence = fence; } else await a.msg(a.str(101));
    }
    bp.pen(i); a.enable(2, !samePens(s.pens, s.pens2));
  };
  const buy = () => {
    const s = a.s;
    if (tab === 1 && fence !== -1) {
      plan = true; s.pause(); fenceCost = 0; for (let i = 0; i < 10; i++) { const p = s.pens[i]; a.setHit(5000 + i, -1, -1, fence === 3 ? !p.elec && s.pens2[i].fence > -1 : p.fence < fence && p.fence !== -2); }
      bp.all(); bp.message(a.str(102), fence); a.target = 320; a.enable(9, 0); a.enable(1, 0); a.enable(2, 0);
    } else if (tab === 2 && stand !== -1) { s.cash2 -= R.standPrice[stand]; s.stands2[stand]++; buyable(R.standPrice[stand]); a.enable(2, 1); blink = 5; }
    else if (tab === 3 && ad !== -1) { s.ads2[ad] = 1; s.cash2 -= R.adPrice[ad]; blink = 5; a.enable(9, 0); a.enable(2, 1); }
  };
  return {
    song: 7, ticks: 2, act: 'STORE.ACT',
    init() { a.s.resetCart(); a.s.ads2.set(a.s.ads); g.loadHalf('STORE.PIC', 0, 0); g.loadHalf('BLUEPRNT.PIC', 0, 1); page(0); bp.all(); },
    draw() {
      if (plan) { bp.draw(); return; } cashLeft(a); let id = 0;
      if (tab === 1 && fence !== -1) { buyable(R.fencePrice[fence]); id = 0xc9 + fence; } else if (tab === 2 && stand !== -1) { if (!blink) buyable(R.standPrice[stand]); id = 0xcd + stand; } else if (tab === 3 && ad !== -1) { if (!blink) buyable(R.adPrice[ad]); id = 0xd1 + ad; }
      const h = id ? a.find(id) : null; if (h && !(blink & 1)) g.spr(3, h.x0, h.y0);
      if (blink && !--blink) { a.enable(9, 0); if (tab === 2) { stand = -1; stands(); } else if (tab === 3) { ad = -1; ads(); } }
    },
    async event(id, ev) {
      const s = a.s; if (ev !== 3) return; if (id >= 100 && id < 0xc9) { page(id - 100); return; } if (plan && id >= 5000) { await doFence(id - 5000); return; }
      const dbl = () => a.dblClick && a.enabled(9);
      if (id >= 0xc9 && id <= 0xcc) { fence = id - 0xc9; buyable(R.fencePrice[fence]); if (dbl()) buy(); }
      else if (id >= 0xcd && id <= 0xd0) { if (blink) return; stand = id - 0xcd; buyable(R.standPrice[stand]); if (dbl()) buy(); }
      else if (id >= 0xd1 && id <= 0xd4) { if (blink) return; ad = id - 0xd1; buyable(R.adPrice[ad]); if (dbl()) buy(); }
      else if (id === 9) { if (!blink) buy(); } else if (id === 1) a.next = S.STATUS;
      else if (id === 4) {
        if (plan) { s.pens2 = clonePens(s.pens); s.cash2 += fenceCost; bp.all(); a.enable(1, 1); refresh(); } else if (await confirmCancel(a)) a.next = S.MALL;
      } else if (id === 2) {
        if (plan) { s.cash -= fenceCost; bought = true; spent += fenceCost; for (let i = 0; i < 10; i++) if (s.pens[i].fence < s.pens2[i].fence && s.pens2[i].fence > -1) s.improve[s.month] += R.fencePrice[s.pens2[i].fence]; s.pens = clonePens(s.pens2); a.enable(1, 1); refresh(); return; }
        if (!await canPay(a)) return; s.pens = clonePens(s.pens2);
        for (let i = 0; i < 4; i++) { if (s.stands[i] < s.stands2[i]) s.improve[s.month] += (s.stands2[i] - s.stands[i]) * R.standPrice[i]; if (!s.ads[i] && s.ads2[i]) s.adCost[s.month] += R.adPrice[i]; } s.stands.set(s.stands2); s.ads.set(s.ads2);
        spent += s.cash - s.cash2; if (spent >= 10000 && s.gifts < 7 && ++s.gifts === 1) { for (let i = 0; i < 10; i++) s.decor[i] = rng.mod(7); s.plantAge = 0; } s.cash = s.cash2; a.next = S.MALL;
      }
    },
    leave() { if (plan) { a.s.resume(); plan = false; } },
    help(id) { let n = 0; if (id >= 0xc9 && id <= 0xcb) n = 0x60; else if (id === 0xcc) n = 0x61; else if (id >= 0xd1 && id <= 0xd4) n = 0x5f; else if (!id) n = 0x62; else if (id === 0x65 && !tab) n = 0x5d; else if (id >= 0x65 && id <= 0x67) n = 0x5e; return n ? a.str(n) : null; },
  };
}

/** Put a dinosaur in a pen or pick one up; returns the species now in hand (3373:1a3d). */
export async function placeDino(a: App, bp: Blueprint, i: number, hand: number): Promise<number> {
  const q = a.s.pens2[i];
  if (hand === -1) { if (q.count) { hand = q.species; if (!--q.count) q.species = -1; } }
  else if (q.species === hand) { if (q.count < 2) { q.count++; hand = -1; } else await a.msg(a.str(199)); }
  else if (q.count < 2) { const t = q.species; q.species = hand; q.count = 1; hand = t; } else await a.msg(a.str(0x67));
  if (hand === -1) bp.message(''); else bp.message(a.str(0xde, a.rules.species[hand].name), 5); bp.pen(i); return hand;
}
/** is there a pen that can take this species? */
export const placeable = (a: App, sp: number) => sp !== 19 && a.s.pens2.some(q => q.fence > -2 && q.species === -1 || q.species === sp && q.count < 2);

let martScroll = 0;
/** Dinosaur Mart (3373:21c9). */
export function dinoMart(a: App): Screen {
  const { gfx: g } = a, bp = new Blueprint(a), P = a.rules.species; let sel = -1, item = -1, plan = false, claw = -1, truck = 0, tx = 0, ty = 0, goal = 0, v = 10, bx = 0, by = 0, ax = 0, frozen = false;
  const sold = (n: number) => { const h = a.find(100 + n)!; g.put('bg', 0x10, h.x0 + 8, h.y0 + 9); h.on = false; }, vegasGone = () => { const h = a.find(0x77)!; g.put('bg', 0x47, h.x0, 0x7b); h.on = false; };
  const skip = () => { goal = g.scroll + 321; tx = g.scroll + 320; };
  const setup = () => {
    plan = false; claw = -1; a.clear(); g.loadHalf('DINOMART.PIC', 1, 1); for (let i = 0; i < 10; i++) { const x = 2 + i * 64; a.hit(x, 0x3b, x + 0x3a, 0x5f, 100 + i * 2); a.hit(x, 0x72, x + 0x3a, 0x96, 101 + i * 2); }
    a.target = g.scroll = martScroll; for (let i = 0; i < 19; i++) if (!a.s.stock[i]) sold(i); if (a.s.stock[19] === 255) vegasGone(); a.bar(1, 5, 9, 2); a.enable(9, 0); a.actors!.setDisabled(!a.animate); frozen = !a.animate;
  };
  const toPlan = () => {
    a.audio.stop(); a.s.pause(); martScroll = g.scroll; a.target = g.scroll = 320; plan = true; a.clear(); g.loadHalf('BLUEPRNT.PIC', 0, 1); bp.hits(); for (let i = 0; i < 10; i++) if (a.s.pens[i].fence === -2) a.setHit(5000 + i, -1, -1, false);
    bp.all(); a.bar(4, 2); a.enable(2, 0); bp.message(a.str(0xde, P[sel].name), 5); a.actors!.setDisabled(true); g.begin();
  };
  const buy = async () => {
    if (sel === -1) return; if (sel !== 19 && !placeable(a, sel)) { await a.msg(a.str(0x69)); sel = -1; a.enable(9, 0); return; }
    claw = 0; tx = g.scroll - g.act.sprites[0].w - 1; goal = bx + 8; ty = sel & 1 ? 0x95 : 0x5e; v = 10; truck = 0; if (sel === 19) goal = bx - 7; a.s.cash2 -= P[sel].price; item = sel; a.s.dinoCost[a.s.month] += P[sel].price; for (const id of [9, 5, 2, 1]) a.enable(id, 0);
    if (!a.animate) skip(); else a.audio.loop('SHORTMTR.ABT');
  };
  return {
    song: 8, ticks: 1, act: 'DINOMART.ACT', pan: true, peek: true,
    init() { a.s.resetCart(); a.s.pens2 = clonePens(a.s.pens); g.loadHalf('DINOMART.PIC', 0, 0); a.audio.rate('CRACKLE.ABT', 16000); ax = 320 - g.act.sprites[24].w >> 1; setup(); },
    draw() {
      if (plan) { bp.draw(); return; } if (frozen === a.animate) { frozen = !a.animate; a.actors!.setDisabled(frozen); } a.actors!.list[7].x = ax + g.scroll;
      if (sel !== -1) { if (claw === -1) a.enable(9, a.s.cash2 >= P[sel].price); g.spr(sel + 0x19, bx, by); g.spr(sel + 0x2d, bx + 11, by + 0x27); } if (claw === -1) return;
      if (tx < goal) {
        if (truck < 0x11 || truck > 0x17) { const d = goal - tx; if (Math.abs(d) < 50) v = Math.max(1, Math.trunc(d / 5)); tx += v; if (tx > g.scroll + 320) { if (sel === 19) { sel = -1; claw = -1; for (const id of [2, 5, 1]) a.enable(id, 1); return; } toPlan(); bp.draw(); return; } g.spr(truck, tx, ty); }
        else {
          if (truck === 0x11) a.audio.play('CRACKLE.ABT'); if (v < 300) v += 3; tx += v >> 3; if (tx > g.scroll + 320) { toPlan(); g.begin(); bp.draw(); return; } let n = truck + 1; if (truck === 0x17) { n = 0x16; a.audio.play('SHORTMTR.ABT', true); } g.spr(truck, tx, ty); truck = n;
        }
      } else {
        g.spr(truck, tx, ty); if (claw === 0) a.audio.stop(); else if (claw === 4) a.audio.play('EGGCLAMP.ABT'); const cx = bx + 8, cy = by + 9;
        if (sel === 19) {
          if (claw < 11) g.spr(claw + 1, cx, cy); else if (claw < 18) { g.spr(claw + 0x3d, cx, cy); if (claw === 14) a.audio.play('SPLOIT22.ABT'); } else if (claw === 18) { g.spr(0x4e, cx, cy); g.put('bg', 0x4e, cx, cy); } else if (claw < 25) g.spr(claw + 0x2e, bx, 0x7b);
          else if (claw === 25) { vegasGone(); a.s.stock[19] = 255; truck = 0; goal = 0x2b2; v = 10; a.s.cash2 += P[19].price; a.s.dinoCost[a.s.month] -= P[19].price; claw = 99; } if (claw !== 99) claw++;
        } else { g.spr(claw + 1, cx, cy); if (claw === 10) a.audio.play('EGGDROP.ABT'); if (claw < 14) claw++; else { sold(sel); truck = 0x11; ty -= 11; tx++; v = 16; goal = 0x2b2; claw = 0; } }
      }
    },
    /** the price board is an actor, so the balance goes on top of it */
    over() { if (!plan) cashLeft(a); },
    async event(id, ev) {
      const s = a.s; if (!plan) a.edgeScroll(id); if (ev !== 3) return;
      if (plan && id >= 5000) { sel = await placeDino(a, bp, id - 5000, sel); a.enable(2, sel === -1); return; }
      if (!plan && claw !== -1 && id !== 15) { skip(); return; }
      if (!plan && id >= 100 && id <= 0x77) { sel = id - 100; const h = a.find(id)!; bx = h.x0; by = h.y0; const ok = s.cash2 >= P[sel].price; a.enable(9, ok); if (a.dblClick && ok) await buy(); return; }
      switch (id) {
        case 1: martScroll = g.scroll; a.next = S.STATUS; break; case 9: await buy(); break;
        case 5: if (sel === -1) await a.msg(a.str(0x68)); else await a.sub(11, dinoPage(a, sel)); break;
        case 2: s.cash = s.cash2; if (!plan) { martScroll = g.scroll; s.pens = clonePens(s.pens2); a.next = S.MALL; } else { s.resume(); s.stock[item] = 0; s.pens = clonePens(s.pens2); for (const p of s.pens) if (p.auction && p.species === -1) p.auction = 0; s.pens2 = clonePens(s.pens); setup(); } break;
        case 4: if (plan) { s.cash2 = s.cash; s.dinoCost[s.month] -= P[item].price; s.resume(); sel = -1; s.stock[item] = 1; s.pens2 = clonePens(s.pens); setup(); } break;
      }
    },
    leave() { if (plan) { a.s.resume(); plan = false; } },
    help: id => id === 0 ? a.str(plan ? 0x6b : 0x6a) : id >= 100 && id <= 0x77 ? a.str(0x6c) : id >= 5000 ? a.str(0x6d) : null,
  };
}
