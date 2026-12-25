import type { App } from './app.ts';
export type Item =
  | { t: 'label'; x: number; y: number; text: string }
  | { t: 'btn'; id: number; x: number; y: number; w: number; h: number; text: string }
  | { t: 'icon'; id: number; x: number; y: number; w: number; h: number }
  | { t: 'check'; id: number; x: number; y: number; text: string; on: boolean }
  | { t: 'spin'; id: number; x: number; y: number; text: string; val: number; max: number }
  | { t: 'list'; id: number; x: number; y: number; w: number; h: number; rows: string[]; sel: number; top: number }
  | { t: 'entry'; id: number; x: number; y: number; w: number; h: number; val: string; max: number };
export interface DialogSpec { x: number; y: number; w: number; h: number; title?: string; items: Item[]; /** returns a result to close, or undefined to stay open */ click?(id: number, d: DialogSpec): number | undefined | Promise<number | undefined>; }
const ICON: Record<number, number> = { 2: 16, 4: 10 };
interface Box { id: number; x: number; y: number; w: number; h: number; it: Item; part: number }
const boxes = (app: App, d: DialogSpec): Box[] => d.items.flatMap((it): Box[] => {
  const lh = app.gfx.lineH;
  switch (it.t) {
    case 'label': return [];
    case 'check': return [{ id: it.id, x: it.x - 2, y: it.y - 3, w: app.gfx.textW(it.text) + 20, h: 14, it, part: 0 }];
    case 'spin': { const x = it.x + app.gfx.textW(it.text) + 4; return [{ id: it.id, x, y: it.y - 4, w: 14, h: lh + 8, it, part: -1 }, { id: it.id, x: x + 34, y: it.y - 4, w: 14, h: lh + 8, it, part: 1 }]; }
    case 'list': return [{ id: it.id, x: it.x, y: it.y, w: it.w - 15, h: it.h, it, part: 0 }, { id: it.id, x: it.x + it.w - 14, y: it.y, w: 14, h: it.h >> 1, it, part: -1 }, { id: it.id, x: it.x + it.w - 14, y: it.y + (it.h >> 1), w: 14, h: it.h - (it.h >> 1), it, part: 1 }];
    default: return [{ id: it.id, x: it.x, y: it.y, w: it.w, h: it.h, it, part: 0 }];
  }
});
export async function runDialog(app: App, d: DialogSpec): Promise<number> {
  const g = app.gfx, inp = app.input, snap = g.fb.slice(), oldDim = g.dim, oldFont = g.font, oldAct = g.act, oldClip = { ...g.clip };
  g.font = 0; g.setClip(); g.dim = true; app.dialogs++;
  const now = new Date(); let head = now.getMonth() === 11 && now.getDate() === 25 ? 0x4a : 0x3f + Math.floor(Math.random() * 11); if (head === 0x41) head = 0x42; // the original skips this sprite: it would cover the text
  const nose = (x: number, y: number) => head === 0x43 && x >= d.x + (d.w >> 1) && x <= d.x + (d.w >> 1) + 10 && y >= d.y - 24 && y <= d.y - 14;
  if (d.title) d.w = Math.max(d.w, g.textW(d.title) + 6);
  let press: Box | null = null, result = 0, blink = 0; const entry = d.items.find(i => i.t === 'entry') as Extract<Item, { t: 'entry' }> | undefined;
  const field = entry ? app.textField(entry) : null; inp.edges.length = 0; inp.keys.length = 0;
  const draw = () => {
    g.fb.set(snap); const { x, y, w, h } = d, hs = g.btns.sprites[head];
    g.fill('fb', x, y - 12, w, h + 12, 0xf5); g.fill('fb', x + 2, y - 10, w - 4, 11, 0xf7);
    for (const yy of [y + 1, y + h - 2, y - 11]) g.hline('fb', x + 1, x + w - 2, yy, 0xf9); g.vline('fb', x + 1, y - 11, y + h - 2, 0xf9); g.vline('fb', x + w - 2, y - 11, y + h - 2, 0xf9);
    if (d.title) g.center('fb', d.title, x + (w >> 1), y - 9, 0xf9);
    g.put('fb', head, x + (w >> 1) - (hs.w >> 1), y - 46, false, g.btns);
    for (const it of d.items) switch (it.t) {
      case 'label': g.text('fb', it.text, it.x, it.y, 0xf9); break;
      case 'btn': { const p = press?.it === it; if (p) g.sunken('fb', it.x, it.y, it.w, it.h); else g.raised('fb', it.x, it.y, it.w, it.h); g.center('fb', it.text, it.x + (it.w >> 1), it.y + (it.h - g.lineH >> 1) + 1, 0xf9); break; }
      case 'icon': g.put('fb', (ICON[it.id] ?? 16) + (press?.it === it ? 1 : 0), it.x, it.y, false, g.btns); break;
      case 'check': g.put('fb', it.on ? 76 : 75, it.x, it.y - 1, false, g.btns); g.text('fb', it.text, it.x + g.btns.sprites[75].w + 3, it.y, 0xf9); break;
      case 'spin': { g.text('fb', it.text, it.x, it.y, 0xf9); const x = it.x + g.textW(it.text) + 4; for (const [k, s] of [[0, '-'], [34, '+']] as const) { g.raised('fb', x + k, it.y - 4, 14, g.lineH + 8); g.center('fb', s, x + k + 7, it.y, 0xf9); } g.center('fb', String(it.val), x + 24, it.y, 0xf9); break; }
      case 'list': {
        g.sunken('fb', it.x, it.y, it.w - 15, it.h); const n = Math.floor((it.h - 4) / 9);
        for (let i = 0; i < n && it.top + i < it.rows.length; i++) { const r = it.top + i, yy = it.y + 2 + i * 9; if (r === it.sel) g.fill('fb', it.x + 2, yy, it.w - 19, 9, 0xf5); let s = it.rows[r]; while (g.textW(s) > it.w - 23) s = s.slice(0, -1); g.text('fb', s, it.x + 4, yy + 1, 0xf9); }
        const m = it.h >> 1; g.raised('fb', it.x + it.w - 14, it.y, 14, m); g.raised('fb', it.x + it.w - 14, it.y + m, 14, it.h - m);
        for (let k = 0; k < 4; k++) { g.hline('fb', it.x + it.w - 8 - k, it.x + it.w - 7 + k, it.y + (m >> 1) - 2 + k, 0xf9); g.hline('fb', it.x + it.w - 8 - k, it.x + it.w - 7 + k, it.y + m + (m >> 1) + 2 - k, 0xf9); } break;
      }
      case 'entry': { g.fill('fb', it.x, it.y, it.w, it.h, 0xf7); let s = it.val + (blink % 18 < 9 ? '_' : ''); while (g.textW(s) > it.w - 4) s = s.slice(1); g.text('fb', s, it.x + 2, it.y + 1, 0xf9); break; }
    }
  };
  const fire = async (id: number) => { const r = d.click ? await d.click(id, d) : id; if (r !== undefined) result = r; };
  while (!result) {
    blink++; if (entry && field) entry.val = field.value; draw(); app.present(); await app.tick(1); const list = boxes(app, d);
    const hitAt = (x: number, y: number) => list.find(b => x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 1 && y <= b.y + b.h) ?? null;
    app.setCursor(hitAt(inp.x, inp.y) ? 0 : 1);
    if (inp.wheel) { const l = d.items.find(i => i.t === 'list'); if (l?.t === 'list') l.top = Math.max(0, Math.min(l.rows.length - Math.floor((l.h - 4) / 9), l.top + Math.sign(inp.wheel))); inp.wheel = 0; }
    for (let e; !result && (e = inp.edges.shift());) {
      const b = hitAt(e.x, e.y);
      if (e.down) { if (nose(e.x, e.y)) app.audio.play('HONK.ABT'); press = b; draw(); app.present(); continue; }
      const p = press; press = null; if (!p || !b || p.it !== b.it || p.part !== b.part) continue; const it = b.it;
      if (it.t === 'check') { it.on = !it.on; await fire(it.id); }
      else if (it.t === 'spin') { it.val = Math.max(0, Math.min(it.max, it.val + b.part)); await fire(it.id); }
      else if (it.t === 'list') { const n = Math.floor((it.h - 4) / 9); if (b.part) it.top = Math.max(0, Math.min(it.rows.length - n, it.top + b.part * (n - 1))); else { const r = it.top + Math.floor((e.y - it.y - 2) / 9); if (r >= 0 && r < it.rows.length) { it.sel = r; await fire(it.id); if (field && entry) field.value = entry.val; } } }
      else if (it.t === 'entry') field?.focus(); else if (it.t !== 'label') await fire(it.id);
    }
    for (let k; !result && (k = inp.key());) {
      const icons = d.items.filter(i => i.t === 'icon') as { id: number }[];
      if (k === 'Escape') await fire(icons.some(i => i.id === 4) ? 4 : 2); else if (k === 'Enter' && icons.length) await fire(2);
      else if (k === 'ArrowUp' || k === 'ArrowDown') { const l = d.items.find(i => i.t === 'list'); if (l?.t === 'list') { const n = Math.floor((l.h - 4) / 9); l.sel = Math.max(0, Math.min(l.rows.length - 1, l.sel + (k === 'ArrowUp' ? -1 : 1))); if (l.sel < l.top) l.top = l.sel; if (l.sel >= l.top + n) l.top = l.sel - n + 1; await fire(l.id); if (field && entry) field.value = entry.val; } }
    }
  }
  if (entry && field) entry.val = field.value; field?.remove(); g.fb.set(snap); g.dim = oldDim; g.font = oldFont; g.act = oldAct; g.clip = oldClip; app.dialogs--; inp.edges.length = 0; app.present(); return result;
}
