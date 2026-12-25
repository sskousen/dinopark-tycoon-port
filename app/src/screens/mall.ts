import { App, S } from '../engine/app.ts';
import type { Screen } from '../engine/app.ts';
import { money } from '../data/assets.ts';
/** Dino City mall: the hub between all shops (module 2b83). */
export function mall(a: App): Screen {
  const { gfx: g, exe: e, rng } = a, signs = Array.from({ length: 6 }, (_, i) => e.i16s(0x5868 + i * 10, 4)), peeks = e.bytes(0x595f, 45);
  const wait = Array.from({ length: 10 }, () => rng.mod(1000)); let open = false, hint = -1, going = 0, bubble: string[] = [], bx = 0, by = 0, flipB = false;
  let bannerAt: [number, number] | null = null, blimp = '', bx2 = 0, last = -1, sign = 0, signWait = 0, temp = 0, tempAt = -1, walker = 0, path = -1, walking = false, speed = 0x226, seq = 0, idx = 0; const day = g.pal.slice(0);
  const vars = () => a.actors!.vars, V = 32;
  const isNight = () => { const h = new Date().getHours(); return h < 9 || h > 20; }; let night = isNight();
  const banner = () => { const n = last === 6 ? 0xff : rng.mod(7); const s = a.s; blimp = last === 6 ? money(topScore(a).score) : n === 6 ? a.str(0xaa, topScore(a).name.toUpperCase()) : a.str(n + 0xa4); last = n; bx2 = 0; };
  const drawSigns = () => { for (let i = 0; i < 6; i++) if (i !== 4) g.put('bg', signs[i][open || i === 3 ? 0 : 1], signs[i][2], signs[i][3]); };
  const actor = (n: number) => a.actors!.list[n]; 
  const chance = (n: number) => { if (!wait[n]) { if (!vars()[n]) wait[n] = rng.mod(1000); } else if (!--wait[n]) { vars()[n] = 1; if (n === 2 || n === 0) a.audio.loop('BIPLANE.ABT'); } };
  const sky = () => { if (night) { g.pal.set(day.subarray(0x31 * 3, 0x31 * 3 + 3), 0x31 * 3); g.pal.set(day.subarray(0x30 * 3, 0x30 * 3 + 3), 0x30 * 3); } else { const c = [36, 48, 63]; for (const i of [0x30, 0x31]) g.pal.set(dayColour ?? c, i * 3); } };
  let dayColour: Uint8Array | null = null;
  const walk = () => {
    // a visitor strolls through the arcade; positions and walk frames come from the original tables
    const o = 0x592d + Math.max(0, path) * 11; if (walker) { walker--; return; }
    if (!walking) { path++; if (path === 4) { path = -1; walker = rng.mod(500) + 1; a.actors!.extra = null; return; } walking = true; const q = 0x592d + path * 11; px = e.i16(q + 2); speed = 0x226; seq = 0; idx = 0; return; }
    const end = e.i16(o + 4), kind = e.u8(o + 8), dir = e.i16(o + 6); if (kind === 0x4a ? px < end : px > end) { walking = false; return; }
    px += Math.trunc(speed / 0x80) * (dir === -1 ? -1 : 1); if (!seq) { speed -= 8; idx = speed < 0x80 ? 2 : speed < 0x100 ? 0 : 1; } else speed--;
    let f = peeks[seq * 15 + idx]; if (!seq || speed & 1) idx++; if (f === 0xff) { idx = 0; speed = 0x226; if (seq === 1) seq = 0; else if (rng.mod(10) === 2) seq = 1; f = peeks[seq * 15]; } frame = f; a.actors!.extra = { layer: path * 2 + 1, sprite: f, x: px, y: e.i16(o) - g.act.sprites[f].h, flip: e.u8(o + 9) === 1 };
  }; let px = 0, frame = 0;
  return {
    song: 1, ticks: 1, act: 'MALL.ACT',
    init() {
      const s = a.s; a.next = -1; g.loadHalf('MALL.PIC', 0, 0); day.set(g.pal); dayColour = g.pal.slice(0x9ecb - 0x9c3d, 0x9ecb - 0x9c3d + 3); a.hitTable(0x58a6, 7); a.setHit(0x6a, -1, -1, false); a.bar(1, 3, 0xb);
      if (s.intro & 2) while (s.stopped) s.resume(); s.cash2 = s.cash; s.land2 = s.land; if (s.land === -1) a.enable(0xb, 0); open = s.land !== -1; drawSigns(); actor(5).visible = 0; actor(5).disabled = true; sky();
      const fenced = s.pens.some(p => p.fence >= 0), dinos = s.pens.some(p => p.species !== -1), food = s.food.slice(0, 6).some(v => v), staff = s.staff.some(v => v);
      hint = s.land === -1 ? 3 : !fenced ? 5 : !staff ? 2 : !dinos ? 1 : !food ? 0 : !(s.intro & 1) ? 4 : !(s.intro & 2) ? 6 : -1; const v = vars(); v[8] = open ? 1 : 0; v[7] = hint < 0 ? 0 : 1; const arrow = actor(6);
      if (hint >= 0) {
        const r = e.i16s(0x58a6 + hint * 16, 4), x = hint < 6 ? r[0] + r[2] >> 1 : 200, y = (hint < 3 ? 0x5a : hint < 6 ? 0x9e : 0xbe) - g.act.sprites[50].h; arrow.x = x; arrow.y = y; arrow.visible = 1;
        flipB = x < 0xb5; bx = flipB ? x + 0x18 : x - 0x7b; by = y - 0x19; g.font = 0; bubble = g.wrap(a.str(hint + 8), 0x60).slice(0, 3);
      }
      banner(); walker = 1;
    },
    draw() {
      a.cashPlate(); const v = vars(), plane = actor(0), heli = actor(2); if (night) { chance(0); chance(1); } else chance(2); chance(3); chance(4); walk();
      if (v[0]) { const x0 = plane.x + 0x17, y0 = plane.y + 4; bannerAt = [x0, y0]; if (a.frames & 1) bx2 += 2; if (bx2 >= g.textW(blimp, 0) + 0x2c) banner(); if (!rng.mod(20)) { const d = plane.y - 2; plane.y = d === 0 ? plane.y + (rng.mod(2) ? -1 : 1) : 2; } a.audio.volume(Math.max(0, 127 - (plane.x >> 1))); }
      if (a.audio.loops && !v[0] && !v[2]) a.audio.stop(); if (v[2]) a.audio.volume(Math.max(0, 127 - (heli.x >> 1)));
      const auc = a.s.auctionDays > 0 && !a.s.stopped, act = actor(5); a.setHit(0x6a, -1, -1, auc); act.disabled = !auc; act.visible = auc ? 1 : 0;
      if (!signWait--) {
        signWait = 0x48; sign = (sign + 1) % 3; const n = new Date(); if (isNight() !== night) { night = !night; sky(); if (!night) a.audio.play('ROOSTER.ABT'); } let t: string;
        if (!sign) t = `${n.getMonth() + 1}/${n.getDate()}`; else { if (tempAt !== n.getHours()) { const base = 80 - 8 * Math.abs(n.getMonth() - 6); temp = base + rng.mod(15) - Math.round(6 * (1 - Math.cos((n.getHours() - 4) / 12 * Math.PI)) * -1) - 6; tempAt = n.getHours(); } t = sign === 1 ? `${n.getHours() % 12 || 12}:${String(n.getMinutes()).padStart(2, '0')}` : `${Math.max(1, temp)}F`; }
        g.fill('bg', 0xa4, 0x74, 0x19, 7, 0xf9); g.center('bg', t, 0xa4 + 13, 0x75, 0xf5, 1);
      }
    },
    over() {
      if (bannerAt && vars()[0]) { const [x, y] = bannerAt; g.setClip(Math.max(0, x), y, Math.min(319, x + 0x2b), y + 7); g.textClip(blimp, x + 0x2c - bx2, y, 0xf9, 0); g.setClip(); }
      if (hint >= 0) { g.put('fb', 0, bx, by, flipB); const x = bx + (flipB ? 0x13 : 0xd); g.fill('fb', x, by + 1, 0x60, 0x22, 0xf5); bubble.forEach((t, i) => g.center('fb', t, x + 0x30, by + 1 + (0x21 - 9 * bubble.length >> 1) + i * 9, 0xf9, 0)); }
    },
    async event(id, ev) {
      if (going) { a.next = going; return; }
      if (ev !== 3 || !id) return; let to = -1;
      if (id >= 100 && id <= 105 && !open && id !== 103 && id !== 104) { await a.msg(a.str(0xdd)); return; }
      switch (id) {
        case 100: to = S.DINER; break; case 101: to = S.MART; break; case 102: to = S.STAFF; break; case 104: to = S.OFFICE; break; case 105: to = S.STORE; break; case 106: to = S.AUCTION; break; case 1: to = S.STATUS; break;
        case 103: if (a.s.pens.every(p => p.fence > -2)) await a.msg(a.str(0xc6)); else to = S.LAND; break;
        case 11: if (a.s.land !== -1) { a.s.intro |= 2; while (a.s.stopped) a.s.resume(); await a.sim.day(); to = S.PARK; } break;
        case 3: if (await a.ask(a.str(0xce))) await a.saveDialog(true); if (await a.ask(a.str(0x19))) { a.startNew(); a.playing = false; to = S.MENU; } break;
      }
      if (to >= 0 && a.next === -1) a.next = to;
    },
    help: id => { const n: Record<number, number> = { 100: 15, 101: 16, 102: 17, 103: 18, 104: 19, 105: 20, 106: 24, 1: 21, 3: 22, 11: 23 }; return n[id] ? a.str(n[id]) : null; },
  };
}
export interface Score { name: string; score: number }
export function scores(a: App): Score[] {
  const d = a.host.store.get('TOPTEN.DAT') ?? (a.files.has('TOPTEN.DAT') ? a.files.get('TOPTEN.DAT') : undefined);
  return Array.from({ length: 10 }, (_, i) => { const o = i * 25; if (!d || d.length < o + 25) return { name: 'MECC', score: 10000 * (10 - i) }; let n = ''; for (let k = 0; k < 21 && d[o + k]; k++) n += String.fromCharCode(d[o + k]); return { name: n, score: new DataView(d.buffer, d.byteOffset + o + 21, 4).getUint32(0, true) }; });
}
export const topScore = (a: App) => scores(a)[0];
export function saveScores(a: App, l: Score[]) { const b = new Uint8Array(250), v = new DataView(b.buffer); l.forEach((q, i) => { for (let k = 0; k < Math.min(20, q.name.length); k++) b[i * 25 + k] = q.name.charCodeAt(k) & 255; v.setUint32(i * 25 + 21, q.score, true); }); a.host.store.put('TOPTEN.DAT', b); }
