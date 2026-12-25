import { App, S } from '../engine/app.ts';
import type { Screen } from '../engine/app.ts';
import { money } from '../data/assets.ts';
import { Actors } from '../engine/actors.ts';
import { saveScores, scores } from './mall.ts';
import { resetCoins } from './office.ts';
import { forgetAuction } from './auction.ts';
/** true when the player wants to go on */
const skip = (a: App) => { const i = a.input; let r = i.keys.length > 0; for (const q of i.edges) if (!q.down) r = true; i.keys.length = 0; i.edges.length = 0; return r; };
/** Publisher and developer logos (280b:0348). */
export async function intro(a: App) {
  const g = a.gfx; g.scroll = 0; g.dim = false; g.setClip(); g.fade = 0; g.loadHalf('CREDITS.PIC', 1, 0); const act = g.loadAct('MECC.ACT'), s = act.sprites[0], x = 320 - s.w >> 1, end = 100 - (s.h >> 1); let y = 0x63, y2 = 100 - s.h + 1; skip(a);
  g.begin(); a.present(); a.audio.play('MECCHARP.ABT'); await a.fadeTo(1); let stop = false;
  // the logo grows out of the middle line in two halves
  for (; y > end && !stop; stop = skip(a)) { y -= 2; y2 += 2; if (y < end) { y++; y2--; } g.begin(); g.setClip(0, 0, 319, 100); g.put('fb', 0, x, y, false, act); g.setClip(0, 101, 319, 199); g.put('fb', 0, x, y2, false, act); g.setClip(); g.rotate(0xb0, 0xe9, true); a.present(); await a.tick(1); }
  for (let i = 0; i < 27 + 18 && !stop; i++) { g.rotate(0xb0, 0xe9, true); a.present(); await a.tick(1); stop = skip(a); }
  await a.fadeTo(0); g.loadHalf('CREDITS.PIC', 0, 0); g.act = g.loadAct('MANLEY.ACT'); const m = new Actors(g.act, a.rng); g.begin(); m.tick(g, 0); a.present(); await a.fadeTo(1); skip(a);
  for (let t = 1; t < 900 && !m.vars[9] && !skip(a); t++) { g.begin(); m.tick(g, t); if (m.vars[8]) { a.audio.play('CLAPPER.ABT'); m.vars[8] = 0; } a.present(); await a.tick(1); }
  await a.fadeTo(0); g.act = g.btns;
}
let shown = false, demo = false;
export function startMenu(a: App): Screen {
  const { gfx: g } = a; let left = 0x168, press = 0, logo = -1, x = 0, y = 0, goal = 0, reveal = 0, hold = 0;
  return {
    song: 18, ticks: 3, act: 'CREDITS.ACT',
    init() { const s = a.s; while (s.stopped) s.resume(); s.pause(); a.playing = false; g.loadHalf('CREDITS.PIC', 2, 0); a.hit(0x32, 0x8e, 0x65, 0xb7, 100); a.hit(0x88, 0x8e, 0xbb, 0xb7, 101); a.hit(0xdb, 0x8e, 0x10e, 0xb7, 102); a.dateOn = false; goal = 320 - g.act.sprites[0].w >> 1; x = goal; y = 0x32; },
    draw() {
      press = a.pressed && a.pressId >= 100 ? 6 + (a.pressId - 100) * 2 : 0; if (press) g.spr(press, [0x32, 0x88, 0xdb][(press - 6) / 2], 0x8e);
      if (left < 0x141) {
        if (logo < 2) {
          if (goal < x) { if (x === 320) a.audio.play('COMET.ABT'); x = Math.max(goal, x - 20); } else { y -= 2; reveal -= 2; if (reveal < 1) { if (hold) hold--; else { logo++; if (logo < 2) { goal = 320 - g.act.sprites[logo + 1].w >> 1; y = 0x8b; reveal = g.act.sprites[logo + 3].h + 0x5e; x = 320; } } } }
          if (logo >= 0 && logo < 2) { g.spr(logo + 1, x, 0x1a); if (x === goal) { g.setClip(0, 0x2d, 319, 0x8b); g.spr(logo + 3, x, y); g.setClip(); } }
        }
      } else { if (left === 0x15e) a.audio.play('CRASHSYM.ABT'); if (left < 0x15f) g.spr(0, goal, y); }
      g.rotate(0xe8, 0xeb, false); g.rotate(0xec, 0xef, false);
      if (!--left) { if (!shown) { shown = true; a.next = S.DEMO; } else { shown = false; a.next = S.TOPTEN; } }
    },
    async event(id, ev) { if (ev !== 3) return; if (id === 100) { a.startNew(); resetCoins(a); forgetAuction(); a.playing = true; a.next = S.BANK; } else if (id === 101) { resetCoins(a); forgetAuction(); await a.saveDialog(false); left = 0xb4; } else if (id === 102) a.next = S.CREDITS; },
    help: id => id === 100 ? 'Start new game' : id === 101 ? 'Continue a saved game' : id === 102 ? 'Show the credits' : null, leave() { a.dateOn = true; },
  };
}
export function topTen(a: App): Screen {
  const g = a.gfx; let n = 0, mine = -1, glow = 0, lit = 0, dir = 1; const rgb = [0, 0, 0];
  return {
    song: 14, ticks: 3, act: 'TOPTEN.ACT',
    init() { g.loadHalf('TOPTEN.PIC', 0, 0); g.fill('bg', 0x23, 0x31, 0xf9, 0x83, 0x9c); const l = scores(a); l.forEach((q, i) => { const me = mine === -1 && !!a.lastScore && a.lastScore.name === q.name && a.lastScore.score === q.score; if (me) mine = i; const c = me ? 0xeb : 0x85, y = 0x31 + 5 + i * 12; g.text('bg', q.name, 0x2d, y, c, 0); g.right('bg', money(q.score), 0x112, y, c, 0); }); a.dateOn = false; a.bar(2); },
    draw() {
      if (n === 1) a.audio.loop('CRACKLE.ABT'); else if (n === 25) a.audio.play('FWUMP2A.ABT'); if (n < 27) g.spr(n, 0x2e, 0); else if (n === 27) { g.put('bg', 27, 0x2e, 0); g.spr(27, 0x2e, 0); a.ticksPerFrame = 1; } if (++n > 0x168) a.next = S.MENU; g.rotate(0xec, 0xef, true);
      if (mine >= 0) { lit += dir * 4; if (lit >= 60) dir = -1; else if (lit <= 0) { dir = 1; glow = (glow + 2) % 3; } rgb.fill(0); rgb[glow] = lit; g.pal.set(rgb, 0xeb * 3); } a.cashPlate();
    },
    event(id, ev) { if (ev === 3) a.next = S.MENU; }, leave() { a.dateOn = true; },
  };
}
export function best(a: App): Screen {
  const g = a.gfx; let n = 0, wait = 30, v = 14, x = 0, y = 0xbe;
  return {
    song: 16, ticks: 2, act: 'BAPA.ACT', init() { g.loadHalf('BAPA.PIC', 0, 0); x = 160 - (g.act.sprites[0].w >> 1); a.dateOn = false; },
    draw() {
      if (!n) { y -= v; if (v > 2) v--; g.spr(0, x, y); if (y + (g.act.sprites[0].h >> 1) < 101) n++; return; }
      if (n < 4) { if (n === 1) a.audio.play('MECCHARP.ABT'); const s = g.act.sprites[n]; x = 160 - (s.w >> 1); y = 100 - (s.h >> 1); if (n === 3) g.put('bg', 3, x, y); g.spr(n++, x, y); return; }
      if (n < 10) g.spr(n, x, y); n++; if (!--wait) a.next = S.TOPTEN;
    },
    event(id, ev) { if (ev === 3) { wait = 1; n = Math.max(n, 25); } }, leave() { a.dateOn = true; },
  };
}
export function niceTry(a: App): Screen {
  const g = a.gfx; let wait = 30, v = 2, x = 0, y = 0x34;
  return {
    song: 17, ticks: 2, act: 'NICETRY.ACT', init() { g.loadHalf('NICETRY.PIC', 0, 0); x = 160 - (g.act.sprites[0].w >> 1); a.dateOn = false; },
    draw() { const floor = 200 - g.act.sprites[0].h; let f = 0; if (y < floor) { y += v++; if (y >= floor) { y = floor; a.audio.play('GLASSBRK.ABT'); } } else { f = 1; if (!--wait) a.next = S.TOPTEN; } g.spr(f, x, y); },
    event(id, ev) { if (ev === 3) wait = 1; }, leave() { a.dateOn = true; },
  };
}
export function credits(a: App): Screen {
  const g = a.gfx; let n = 0, wait = 0; const goal = new Uint8Array(768); void demo;
  return {
    song: 19, ticks: 3, init() { g.bg.fill(0xf5); a.dateOn = false; g.loadHalf('CREDITS.PIC', 3, 0); g.bg.fill(0xf5); },
    draw() {
      if (wait) { wait--; for (let i = 0x27 * 3; i < 0xf0 * 3; i++) g.pal[i] += Math.sign(goal[i] - g.pal[i]); return; } if (n === 5) { a.next = S.MENU; return; }
      g.loadHalf('CREDITS.PIC', n++ + 3, 0); goal.set(g.pal); const w = goal.slice(0xfa * 3, 0xfa * 3 + 3); for (let i = 0x27; i < 0xf0; i++) g.pal.set(w, i * 3); wait = 0x32;
    },
    event(id, ev) { if (ev === 3) a.next = S.MENU; }, leave() { a.dateOn = true; },
  };
}
/** the park was sold or lost: high score check (280b:051d) */
export async function finish(a: App) {
  const s = a.s, l = scores(a), i = l.findIndex(q => q.score < s.cash); a.playing = false; if (i < 0) { a.lastScore = null; a.next = S.LOSE; return; }
  const name = (await a.prompt(`${a.str(150)}  What is your name?`, 20)) || 'Anonymous'; l.splice(i, 0, { name, score: s.cash }); l.length = 10; saveScores(a, l); a.lastScore = l[i]; a.next = i ? S.TOPTEN : S.WIN;
}
