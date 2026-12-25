import type { Exe } from '../data/exe.ts';
import { decodeStrings, decodeVars, money } from '../data/assets.ts';
import type { GameFiles } from '../data/files.ts';
import { GameState, Rng, loadRules, newGame, penGeometry } from '../sim/state.ts';
import type { Pen, Rules } from '../sim/state.ts';
import { Sim } from '../sim/sim.ts';
import { decodeSave, encodeSave, saveName } from '../sim/save.ts';
import { Gfx, W, H } from './gfx.ts';
import { Audio } from './audio.ts';
import { Input } from './input.ts';
import { Actors } from './actors.ts';
import { runDialog } from './dialog.ts';
import type { DialogSpec, Item } from './dialog.ts';

export interface Hit { x0: number; y0: number; x1: number; y1: number; id: number; on: boolean }
interface Button { id: number; sprite: number; x: number; y: number; state: number }
export const TICK = 1000 / 18.2065;
/** Screen numbers of the original program. */
export const S = { PARK: 0, MALL: 1, LAND: 2, STAFF: 3, DINER: 4, STATUS: 5, OFFICE: 6, STORE: 7, MART: 8, AUCTION: 10, TOPTEN: 14, BANK: 15, WIN: 16, LOSE: 17, MENU: 18, CREDITS: 19, DEMO: 20, QUIT: 99 };
const SONG = ['DINO5A.XMI', 'DINOCITY.XMI', 'DINOFKEY.XMI', 'EXTINCT.XMI', 'DINOPARK.XMI'], SONG_OF = [4, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 2, 3, 0, 0, 0, 0, 3, 1, 1, 2];
const IN_SHOP = new Set([2, 3, 4, 7, 8, 10]);

/** One game screen. Handlers mirror the function pointers the original installs for each screen. */
export interface Screen {
  song: number; ticks: number; act?: string; peek?: boolean; /** allow touch panning of the 640 pixel wide picture */ pan?: boolean;
  init(): void | Promise<void>; draw(): void | Promise<void>; /** drawn on top of the animated actors */ over?(): void;
  /** ev: 0 idle, 1 pressed, 2 released, 3 clicked */
  event(id: number, ev: number): void | Promise<void>; help?(id: number): string | null; leave?(): void;
}
/** Host services supplied by the web page. */
export interface Host {
  now(): number; frame(): Promise<void>; show(rgba: Uint8ClampedArray): void; /** switches the smoothing filter; returns the new state */ smooth(on: boolean): boolean; canSmooth: boolean; cursor(kind: number, flip: boolean): void;
  store: { get(n: string): Uint8Array | undefined; put(n: string, d: Uint8Array): void; names(): string[] };
  field(x: number, y: number, w: number, h: number, value: string, max: number): HTMLInputElement;
}
export class App {
  gfx: Gfx; audio: Audio; rules: Rules; geo: Pen[]; rng = new Rng((Date.now() ^ performance.now() * 1000) | 0); s: GameState; sim: Sim; actors: Actors | null = null;
  hits: Hit[] = []; buttons: Button[] = []; dateOn = true; dateX = 0; dateY = 0; private flip = -1; btnW: number; btnH: number;
  next = -1; target = 0; ticksPerFrame = 2; frames = 0; playing = false; /** scenery animation on/off (menu option) */ animate = true; dialogs = 0; helpMode = false;
  dblClick = false; pressed = false; pressId = 0; pressHit: Hit | null = null; private lastClick = { t: 0, id: 0 }; private last = 0; private menuWanted = false;
  private head = { f: 0x33, d: 1, wait: 1 }; scr!: Screen; private rgba = new Uint8ClampedArray(W * H * 4); private kbd = false; speed = 1; smooth = false;
  constructor(public files: GameFiles, public exe: Exe, public input: Input, public host: Host) {
    this.gfx = new Gfx(files); this.audio = new Audio(files); this.rules = loadRules(exe, decodeVars(files.get('VARS.DAT')), decodeStrings(files.get('STRINGS.DAT'))); this.geo = penGeometry(exe);
    this.s = newGame(this.rules, this.geo); this.sim = this.makeSim(); this.btnW = this.gfx.btns.sprites[16].w; this.btnH = this.gfx.btns.sprites[16].h; input.onGesture = () => this.audio.unlock();
  }
  str(i: number, ...a: (string | number)[]) { return this.sim.str(i, ...a); }
  private makeSim() {
    return new Sim(this.s, this.rules, this.rng, {
      message: t => this.msg(t).then(() => {}), parkChanged: () => { this.redrawPark?.(); }, goto: n => { this.next = n; }, seasonBell: () => this.audio.play('BELL.ABT'),
      gameOver: async () => { await this.finish(); },
    });
  }
  /** set by the park and blueprint screens */
  redrawPark: (() => void) | null = null;
  /** the entry the player just made in the top ten */ lastScore: { name: string; score: number } | null = null;
  finish: () => Promise<void> = async () => {};
  startNew() { this.s = newGame(this.rules, this.geo); this.sim = this.makeSim(); }
  // ---- timing and output
  async tick(n: number) {
    const due = this.last + n * TICK / this.speed; do await this.host.frame(); while (this.host.now() < due);
    const t = this.host.now(); this.last = t - due > TICK * 3 ? t : due;
  }
  /** the last complete frame, for effects that only change colours */ shown = new Uint8Array(W * H);
  present() {
    const { fb, pal, fade, dim } = this.gfx, o = new Uint32Array(this.rgba.buffer), lut = new Uint32Array(256);
    for (let i = 0; i < 256; i++) { const k = fade * (dim && i >= 0x27 && i < 0xf0 ? 2 / 3 : 1) * 255 / 63; lut[i] = 0xff000000 | (pal[i * 3 + 2] * k & 255) << 16 | (pal[i * 3 + 1] * k & 255) << 8 | pal[i * 3] * k & 255; }
    for (let i = 0; i < fb.length; i++) o[i] = lut[fb[i]]; this.host.show(this.rgba);
  }
  async fadeTo(v: number) { const a = this.gfx.fade; for (let i = 1; i <= 4; i++) { this.gfx.fade = a + (v - a) * i / 4; this.present(); await this.tick(1); } }
  setCursor(k: number, flip = false) { this.host.cursor(k, flip); }
  textField(e: { x: number; y: number; w: number; h: number; val: string; max: number }) { return this.host.field(e.x, e.y, e.w, e.h, e.val, e.max); }
  // ---- hit areas and buttons
  clear() { this.hits = []; this.buttons = []; this.pressHit = null; }
  hit(x0: number, y0: number, x1: number, y1: number, id: number, on = true) { const h = { x0, y0, x1, y1, id, on }; this.hits.push(h); return h; }
  /** add hit areas from a table of 16-byte records in the original data segment */
  hitTable(o: number, n: number) { for (let i = 0; i < n; i++) { const r = this.exe.i16s(o + i * 16, 5); this.hit(r[0], r[1], r[2], r[3], r[4]); } }
  find(id: number) { return this.hits.find(h => h.id === id); }
  setHit(id: number, x: number, y: number, on?: boolean) { const h = this.find(id); if (!h) return; if (x !== -1) { h.x1 += x - h.x0; h.x0 = x; } if (y !== -1) { h.y1 += y - h.y0; h.y0 = y; } if (on !== undefined) h.on = on; }
  hitAt(x: number, y: number) { return this.hits.find(h => h.on && x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) ?? null; }
  bar(...ids: number[]) {
    for (const id of ids) { this.buttons.push({ id, sprite: this.spriteFor(id), x: 0, y: 0, state: 1 }); this.hit(0, 0, this.btnW - 1, this.btnH - 1, id); }
    if (!this.find(15)) this.hit(0, 0, this.btnW, this.btnH, 15, this.dateOn); this.dateY = 196 - this.btnH; this.layout();
  }
  private spriteFor(id: number) { const e = this.exe; for (let i = 0; i < e.u16(0x3d15); i++) if (e.i16(0x3ca5 + i * 8) === id) return e.i16(0x3ca7 + i * 8); return 16; }
  /** a button outside the bar, at a fixed screen position */
  extraButton(id: number, x: number, y: number) { this.dropButton(id); const sprite = this.spriteFor(id), s = this.gfx.btns.sprites[sprite]; this.buttons.push({ id, sprite, x, y, state: 1 }); this.hits.unshift({ x0: x, y0: y, x1: x + s.w - 1, y1: y + s.h - 1, id, on: true }); this.syncButtons(); }
  dropButton(id: number) { this.buttons = this.buttons.filter(b => b.id !== id); this.hits = this.hits.filter(h => h.id !== id); }
  private layout() {
    const n = this.buttons.length + (this.dateOn ? 1 : 0), w = this.btnW + 1; let x = 160 - Math.floor(n * w / 2);
    if (this.dateOn) { this.dateX = x - 1; this.setHit(15, this.gfx.scroll + this.dateX, this.dateY); x += w; }
    for (const b of this.buttons) { b.x = x; b.y = 199 - this.btnH; x += w; } this.syncButtons();
  }
  private syncButtons() { for (const b of this.buttons) this.setHit(b.id, this.gfx.scroll + b.x, b.y); if (this.dateOn) this.setHit(15, this.gfx.scroll + this.dateX, this.dateY); }
  /** move a button to a fixed screen position */
  moveButton(id: number, x: number, y: number) { const b = this.buttons.find(q => q.id === id); if (b) { b.x = x; b.y = y; this.syncButtons(); } }
  /** 0 disabled, 1 enabled, 2 pressed */
  enable(id: number, on: number | boolean) { const b = this.buttons.find(q => q.id === id); if (b) { b.state = +on; this.setHit(id, -1, -1, !!+on); } }
  enabled(id: number) { return (this.buttons.find(q => q.id === id)?.state ?? 0) !== 0; }
  private drawButtons() {
    const g = this.gfx; this.syncButtons();
    for (const b of this.buttons) { g.put('fb', b.sprite + (b.state === 2 ? 1 : 0), b.x, b.y, false, g.btns); if (!b.state) g.put('fb', 32, b.x, b.y, false, g.btns); }
    if (this.dateOn) { const m = this.s.month + 0x27; g.put('fb', m > 0x32 ? 0x27 : m, this.dateX, this.dateY, false, g.btns); if (this.flip >= 0) { g.put('fb', 0x21 + this.flip, this.dateX, this.dateY, false, g.btns); if (++this.flip > 5) this.flip = -1; } }
  }
  private drawHead() {
    const h = this.head, x = this.s.screen === S.MART || this.s.screen === S.STAFF ? 0x89 + this.gfx.scroll : 0x89;
    if (!h.wait) { h.f += h.d; if (h.f === 0x36) { h.f = this.rng.mod(9) + 0x36; h.wait = 10; } else if (h.f === 0x33) h.wait = this.rng.mod(500) + 1; }
    else if (!--h.wait) { if (h.f === 0x33) h.d = 1; else { h.d = -1; h.f = 0x35; } }
    this.gfx.spr(h.f, x, 0, false, this.gfx.btns);
  }
  /** balance text on the frame; the colour shows whether the clock runs */
  cash(x: number, y: number, w: number, h: number, bg: number) { const g = this.gfx, t = money(this.s.cash2), c = this.s.stopped ? 0xfd : 0xf5; g.fill('fb', x, y, w, h, bg); g.text('fb', t, x + (w - g.textW(t, 0) >> 1), y + (h - 8 >> 1) + 1, c, 0); }
  cashPlate() { this.gfx.put('fb', 8, 2, 0xb4, false, this.gfx.btns); this.cash(5, 0xb8, 0x46, 0xc, 0); }
  // ---- dialogs
  async msg(text: string, yesNo = false): Promise<number> {
    const g = this.gfx, f = g.font; g.font = 0; const lines = g.wrap(text), lh = g.lineH, h = (lines.length + 2) * (lh + 2) + 16, y = 100 - (h >> 1), items: Item[] = []; let ty = 0x68 - (h >> 1);
    for (const l of lines) { items.push({ t: 'label', x: 160 - (g.textW(l) >> 1), y: ty, text: l }); ty += lh + 2; } ty += lh >> 1; let x = 160 - (this.btnW >> 1) * (yesNo ? 2 : 1);
    if (yesNo) { items.push({ t: 'icon', id: 4, x, y: ty, w: this.btnW, h: this.btnH }); x += this.btnW + 1; } items.push({ t: 'icon', id: 2, x, y: ty, w: this.btnW, h: this.btnH }); g.font = f;
    return this.dialog({ x: 0x32, y, w: 0xdc, h: Math.max(h, ty + this.btnH + 6 - y), items });
  }
  async ask(text: string) { return await this.msg(text, true) === 2; }
  dialog(d: DialogSpec) { return runDialog(this, d); }
  async prompt(text: string, max = 20): Promise<string> {
    const g = this.gfx; g.font = 0; const lines = g.wrap(text), lh = g.lineH; let y = 100 - ((lines.length + 2) * (lh + 2) + 16 >> 1); const top = y - 4, items: Item[] = []; y += 4;
    for (const l of lines) { items.push({ t: 'label', x: 160 - (g.textW(l) >> 1), y, text: l }); y += lh + 2; } y += lh >> 1;
    const e: Item = { t: 'entry', id: 200, x: 60, y, w: 200, h: lh + 4, val: '', max }; items.push(e); y += lh * 2 + 2; items.push({ t: 'icon', id: 2, x: 160 - (this.btnW >> 1), y, w: this.btnW, h: this.btnH });
    await this.dialog({ x: 0x32, y: top, w: 0xdc, h: y + this.btnH + 6 - top, items }); return (e as { val: string }).val.trim();
  }
  // ---- saved games
  saves() { return this.host.store.names().filter(n => /^DINOSG\.\d{3}$/.test(n)).sort().map(n => ({ file: n, name: saveName(this.host.store.get(n)!) })).filter((q): q is { file: string; name: string } => q.name !== null); }
  async saveDialog(saving: boolean): Promise<number> {
    const list = this.saves(), g = this.gfx; g.font = 0;
    if (!saving && !list.length) { await this.msg(this.str(0xc9)); return 4; } if (saving && list.length >= 100) await this.msg(this.str(200));
    const rows = list.map(q => q.name || '(no name)'); if (saving && list.length < 100) rows.push('Untitled'); const L: Item = { t: 'list', id: 0x67, x: 0x28, y: saving ? 58 : 44, w: 0xaa, h: 94, rows, sel: saving ? rows.length - 1 : 0, top: 0 };
    L.top = Math.max(0, L.sel - 9); const E: Item = { t: 'entry', id: 0x66, x: 0x28, y: 42, w: 0xf0, h: 12, val: rows[L.sel], max: 30 };
    const by = L.y + 8, items: Item[] = [L, { t: 'icon', id: 2, x: 0xe0, y: by, w: this.btnW, h: this.btnH }, { t: 'icon', id: 4, x: 0xe0, y: by + this.btnH + 8, w: this.btnW, h: this.btnH }]; if (saving) items.unshift(E);
    for (let i = 0; i < 3; i++) items.push({ t: 'label', x: 0x2b, y: L.y + 100 + i * 10, text: this.str((saving ? 0xae : 0xab) + i) });
    const r = await this.dialog({ x: 0x1e, y: 34, w: 0x104, h: L.y + 100 + 34 - 34, title: this.str(saving ? 0xcc : 0xcb), items, click: id => { if (id === 0x67) { E.val = rows[L.sel]; return undefined; } return id === 0x66 ? undefined : id; } });
    if (r !== 2) return 4;
    if (saving) {
      let file = list[L.sel]?.file; if (!file) { const used = new Set(list.map(q => q.file)); let n = 0; while (used.has('DINOSG.' + String(n).padStart(3, '0'))) n++; file = 'DINOSG.' + String(n).padStart(3, '0'); }
      this.host.store.put(file, encodeSave(this.s, E.val.trim() || 'Untitled')); return 2;
    }
    const s = decodeSave(this.host.store.get(list[L.sel].file)!, this.geo); if (!s) { await this.msg(this.str(0x1a)); return 4; }
    this.s = s; this.sim = this.makeSim(); this.playing = true; s.stopCount = 0; s.stopped = 0; if (!(s.intro & 2)) s.pause();
    s.prevScreen = 0; this.next = s.intro === 0 ? S.BANK : s.yearEnd && s.month === 0 && s.day === 0 ? S.OFFICE : S.MALL; return 2;
  }
  openMenu() { this.menuWanted = true; }
  private async menu() {
    const g = this.gfx, a = this.audio; g.font = 0; const lh = g.lineH, bw = g.textW('Save Game') + 12;
    for (let done = false; !done;) {
      const chk = (id: number, text: string, on: boolean, i: number): Item => ({ t: 'check', id, x: 0x32, y: 0x50 + i * lh * 2, text, on });
      const items: Item[] = [{ t: 'icon', id: 2, x: 160 - (this.btnW >> 1), y: 0xb5 - this.btnH, w: this.btnW, h: this.btnH }, chk(0x69, 'Music', a.musicOn, 0), chk(0x68, 'Sound FX', a.sfxOn, 1), chk(0x67, 'Animation', this.animate, 2), ...(this.host.canSmooth ? [chk(0x6b, 'Smooth', this.smooth, 3)] : []),
        { t: 'spin', id: 0x6a, x: 0x32, y: 0x50 + lh * 8 + 2, text: 'Music Vol', val: a.musicVol, max: 11 }];
      let y = 0x50; for (const [id, text, on] of [[100, 'Load Game', true], [0x65, 'Save Game', this.playing], [0x66, 'Quit Game', true]] as const) if (on) { items.push({ t: 'btn', id, x: 0xc0, y, w: bw, h: lh + 8, text }); y += lh * 2 + 4; }
      const r = await this.dialog({ x: 0x28, y: 0x44, w: 0xf0, h: 0x78, title: this.str(202), items, click: (id, d) => {
        const it = d.items.find(q => 'id' in q && q.id === id)!;
        if (id === 0x69 && it.t === 'check') { a.setMusic(it.on); return undefined; } if (id === 0x68 && it.t === 'check') { a.sfxOn = it.on; if (!it.on) a.stop(); return undefined; }
        if (id === 0x67 && it.t === 'check') { this.animate = it.on; return undefined; } if (id === 0x6b && it.t === 'check') { this.smooth = this.host.smooth(it.on); return undefined; } if (id === 0x6a && it.t === 'spin') { a.setMusicVol(it.val); return undefined; } return id;
      } });
      this.saveOptions();
      if (r === 100) { if (this.playing && await this.ask(this.str(0xce))) await this.saveDialog(true); if (await this.saveDialog(false) === 2) done = true; }
      else if (r === 0x65) await this.saveDialog(true);
      else if (r === 0x66) { if (!this.playing) { this.next = S.MENU; done = true; } else if (await this.ask(this.str(0xcd))) { let ok = true; if (await this.ask(this.str(0xce))) ok = await this.saveDialog(true) === 2; if (ok) { this.playing = false; this.next = S.MENU; done = true; } } }
      else done = true;
    }
    this.input.edges.length = 0;
  }
  saveOptions() { this.host.store.put('PORT.CFG', new TextEncoder().encode(JSON.stringify({ music: this.audio.musicOn, sfx: this.audio.sfxOn, vol: this.audio.musicVol, animate: this.animate, smooth: this.smooth }))); }
  loadOptions() { const d = this.host.store.get('PORT.CFG'); if (d) try { const o = JSON.parse(new TextDecoder().decode(d)); this.audio.musicOn = o.music; this.audio.sfxOn = o.sfx; this.audio.setMusicVol(o.vol); this.animate = o.animate; this.smooth = this.host.smooth(!!o.smooth); } catch {} }
  // ---- main loop
  inShop() { const { screen } = this.s; return IN_SHOP.has(screen) || screen === S.STATUS && IN_SHOP.has(this.returnTo); }
  /** screen to go back to from the status screen */ returnTo = 1;
  monthFlip() { this.flip = 0; }
  private async mouse() {
    const { input: i, gfx: g, scr } = this; let done = false; const cur = this.hitAt(g.scroll + i.x, i.y); this.dblClick = false;
    const send = async (id: number, ev: number) => { done = true; await scr.event(id, ev); };
    for (let e; this.next === -1 && (e = i.edges.shift());) {
      const h = this.hitAt(g.scroll + e.x, e.y);
      if (e.down) { this.kbd = false; this.pressed = true; this.pressHit = h; this.pressId = h?.id ?? 0; if (this.buttons.some(b => b.id === this.pressId && b.state)) { this.enable(this.pressId, 2); this.drawButtons(); this.present(); } await send(this.pressId, 1); continue; }
      if (!this.pressed) continue; this.pressed = false; const p = this.pressHit, b = this.buttons.find(q => q.id === this.pressId); if (b?.state === 2) this.enable(b.id, 1); await send(this.pressId, 2);
      if (h !== p || i.panning || this.next !== -1) continue; const id = p?.id ?? 0; this.dblClick = e.t - this.lastClick.t < 450 && this.lastClick.id === id; this.lastClick = { t: e.t, id };
      if (this.helpMode) { this.helpMode = false; await this.help(id); continue; }
      if (id === 15) { const d = this.s.day + 1; await this.msg(`${this.str(this.s.month % 12 + 0x74)} ${d}${d >= 11 && d <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] ?? 'th'}`); continue; } await send(id, 3);
    }
    if (!done && this.next === -1) await scr.event(this.pressed ? cur?.id ?? 0 : cur?.id ?? 0, 0);
    this.setCursor(cur ? 0 : 1);
  }
  private async help(id: number) { const t = this.scr.help?.(id); await this.msg(t ?? 'Point at an item and press F1, or tap "?" and then an item, for help on it.'); }
  private async globalKeys() {
    const { input: i, gfx: g } = this;
    if (i.wheel && this.scr.pan) this.target = Math.max(0, Math.min(320, this.target + Math.sign(i.wheel) * 32)); i.wheel = 0;
    if (i.drag && this.scr.pan && !this.buttons.some(b => b.id === this.pressId)) this.target = Math.max(0, Math.min(320, this.target + i.drag)); i.drag = 0;
    for (let k; (k = i.key());) {
      if (k === 'Escape') this.menuWanted = true; else if (k === 'C-s') { const on = !(this.audio.musicOn || this.audio.sfxOn); this.audio.setMusic(on); this.audio.sfxOn = on; if (!on) this.audio.stop(); }
      else if (k === 'F1' || k === '?' || k === '/') await this.help(this.hitAt(g.scroll + i.x, i.y)?.id ?? 0);
      else if (k === 'Tab') { const v = this.hits.filter(h => h.on && h.x1 > g.scroll && h.x0 < g.scroll + W); if (v.length) { const c = v.indexOf(this.hitAt(g.scroll + i.x, i.y)!), h = v[(c + 1) % v.length]; i.x = Math.max(0, Math.min(319, (h.x0 + h.x1 >> 1) - g.scroll)); i.y = Math.min(199, h.y0 + h.y1 >> 1); this.kbd = true; } }
      else if (k === ' ' || k === 'Enter') { const t = performance.now(); i.edges.push({ down: true, x: i.x, y: i.y, t }, { down: false, x: i.x, y: i.y, t }); }
      else if (k.startsWith('Arrow')) { this.kbd = true; i.x = Math.max(0, Math.min(319, i.x + (k === 'ArrowLeft' ? -8 : k === 'ArrowRight' ? 8 : 0))); i.y = Math.max(0, Math.min(199, i.y + (k === 'ArrowUp' ? -8 : k === 'ArrowDown' ? 8 : 0))); }
    }
    if (this.menuWanted && this.next === -1) { this.menuWanted = false; await this.menu(); }
  }
  /** move toward a side while the button is held on an empty spot (park, dinosaur mart, evolution) */
  edgeScroll(id: number) {
    const { input: i, gfx: g } = this; if (i.touch || this.kbd) return; const go = i.down && !id && !this.pressId ? i.right ? 16 : 8 : i.right ? 8 : 0, left = i.x < 160;
    if (!id) this.setCursor(!g.scroll && left || g.scroll === 320 && !left ? 1 : 2, left); if (go) this.target = Math.max(0, Math.min(320, g.scroll + (left ? -go : go)));
  }
  /** set by a sub screen to go back to the screen that opened it */
  static BACK = -2;
  private fadeIn = false;
  /** open another screen on top of the current one (dinosaur guide and information pages) */
  async sub(n: number, scr: Screen) {
    const g = this.gfx, k = { bg: g.bg.slice(), pal: g.pal.slice(), scroll: g.scroll, act: g.act, clip: { ...g.clip } }, m = { hits: this.hits, buttons: this.buttons, actors: this.actors, scr: this.scr, target: this.target, ticksPerFrame: this.ticksPerFrame, dateOn: this.dateOn, dateX: this.dateX, dateY: this.dateY, redrawPark: this.redrawPark }, s = this.s, { screen, prevScreen } = s;
    s.pause(); await this.runScreen(n, scr); s.resume(); await this.fadeTo(0); g.bg.set(k.bg); g.pal.set(k.pal); g.scroll = k.scroll; g.act = k.act; g.clip = k.clip; Object.assign(this, m); s.screen = screen; s.prevScreen = prevScreen; if (this.next === App.BACK) this.next = -1; this.pressed = false; this.pressId = 0; this.fadeIn = true;
  }
  /** run one screen until this.next is set */
  async runScreen(n: number, scr: Screen) {
    const { gfx: g, s } = this; this.next = -1; s.screen = n; await this.fadeTo(0); this.scr = scr; this.clear(); this.dateOn = true; this.target = g.scroll = 0; g.setClip(); g.lineWidth = 1; g.font = 0; this.redrawPark = null; this.helpMode = false;
    g.dim = false; g.act = scr.act ? g.loadAct(scr.act) : g.btns; this.actors = scr.act ? new Actors(g.act, this.rng) : null; this.ticksPerFrame = scr.ticks; this.head = { f: 0x33, d: 1, wait: this.rng.mod(500) + 1 };
    this.audio.stop(); await scr.init(); this.s.prevScreen = n; g.scroll = this.target; this.audio.music(SONG[SONG_OF[scr.song]]); this.input.edges.length = 0; this.input.keys.length = 0; this.pressed = false; let shown = false;
    const st = () => this.s;
    while (this.next === -1) {
      g.begin(); this.frames++; await scr.draw(); if (this.next !== -1) break; if (scr.peek) this.drawHead(); g.setClip(); this.actors?.tick(g, this.frames * this.ticksPerFrame, !this.animate); scr.over?.(); g.setClip(); this.drawButtons();
      if (this.kbd) g.put('fb', 0, this.input.x - 5, this.input.y, false, g.btns); this.present(); this.shown.set(g.fb); if (!shown || this.fadeIn) { shown = true; this.fadeIn = false; this.last = this.host.now(); await this.fadeTo(1); }
      await this.tick(this.ticksPerFrame); await this.mouse(); await this.globalKeys(); g.scroll = this.target;
      const q = st(); if (!q.stopped && ++this.dayFrame >= 20) { const m = q.month; await this.sim.day(); this.dayFrame = 0; if (q.month !== m) this.monthFlip(); }
      if (st().quarterPending && !this.inShop()) await this.sim.endQuarter();
    }
    scr.leave?.(); this.audio.stop(); this.redrawPark = null; g.act = g.btns; this.actors = null;
  }
  private dayFrame = 0;
}
