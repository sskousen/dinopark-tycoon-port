import { GameFiles, REQUIRED } from './data/files.ts';
import { Exe } from './data/exe.ts';
import { App, S } from './engine/app.ts';
import type { Host, Screen } from './engine/app.ts';
import { Input } from './engine/input.ts';
import type { Act } from './data/assets.ts';
import { Smoother } from './smooth.ts';
import { Store, readPicked, shareFile } from './platform.ts';
import { mall } from './screens/mall.ts';
import { diner, dinoMart, employment, realEstate, store as shop } from './screens/shops.ts';
import { bank, office, status } from './screens/office.ts';
import { auction } from './screens/auction.ts';
import { park } from './screens/park.ts';
import { best, credits, finish, intro, niceTry, startMenu, topTen } from './screens/title.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('screen'), stage = $('stage'), setup = $('setup'), note = $('note'), bar = $('tools');
const db = new Store(), user = db.view('u/'), data = db.view('g/');
const smoother = new Smoother($<HTMLCanvasElement>('smooth'));
let app: App | null = null;

// ---- layout: the 320x200 picture had tall pixels, so it is shown at 4:3
function layout() {
  const w = innerWidth, h = innerHeight, T = 48, side = Math.min(w - T, h * 4 / 3), below = Math.min(w, (h - T) * 4 / 3), wide = side >= below, cw = Math.floor(Math.max(side, below));
  document.body.classList.toggle('wide', wide); stage.style.width = cw + 'px'; stage.style.height = Math.floor(cw * 3 / 4) + 'px';
}
addEventListener('resize', layout); layout();

function makeHost(files: GameFiles, getAct: () => Act | null): Host {
  const g = canvas.getContext('2d', { alpha: false })!, img = g.createImageData(320, 200), cursors = new Map<string, string>(); let cur = ''; void files;
  const cursorUrl = (kind: number, flip: boolean) => {
    const act = getAct(), s = act?.sprites[kind]; if (!act || !s || !app) return 'default'; const c = document.createElement('canvas'), z = 2; c.width = s.w * z; c.height = s.h * z; const q = c.getContext('2d')!, pal = app.gfx.pal;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = s.px[y * s.w + x]; if (v < 0) continue; const p = v * 3; q.fillStyle = `rgb(${pal[p] * 255 / 63 | 0},${pal[p + 1] * 255 / 63 | 0},${pal[p + 2] * 255 / 63 | 0})`; q.fillRect((flip ? s.w - 1 - x : x) * z, y * z, z, z); }
    return `url(${c.toDataURL()}) ${kind === 0 ? 5 * z : flip || kind === 1 ? 0 : s.w * z - 1} ${kind === 2 ? s.h * z >> 1 : 0}, ${kind === 0 ? 'pointer' : 'default'}`;
  };
  return {
    now: () => performance.now(), /* the game stands still while a panel covers it */ frame: () => new Promise(r => { const f = () => { if (covered()) setTimeout(f, 100); else r(); }; requestAnimationFrame(f); }), show: d => { img.data.set(d); g.putImageData(img, 0, 0); smoother.show(d); }, smooth: on => smoother.set(on), canSmooth: smoother.ok,
    cursor(kind, flip) { const k = kind + (flip ? 'f' : ''); if (k === cur) return; cur = k; let u = cursors.get(k); if (!u && app && app.gfx.fade === 1) cursors.set(k, u = cursorUrl(kind, flip)); if (!u) { cur = ''; return; } canvas.style.cursor = u; },
    store: user,
    field(x, y, w, h, value, max) {
      const i = document.createElement('input'), k = stage.clientWidth / 320, v = stage.clientHeight / 200; i.type = 'text'; i.maxLength = max; i.value = value; i.autocomplete = 'off'; i.spellcheck = false; i.className = 'field'; i.setAttribute('aria-label', 'Text');
      Object.assign(i.style, { left: x * k + 'px', top: y * v + 'px', width: w * k + 'px', height: h * v + 'px', fontSize: Math.max(12, 8 * v) + 'px' }); i.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); app?.input.keys.push(e.key); } }; stage.append(i); i.focus(); i.select(); return i;
    },
  };
}

// ---- first run and file management
const missing = () => REQUIRED.filter(n => !data.get(n));
function saveNumber() { const used = new Set(user.names()); let n = 0; while (used.has('DINOSG.' + String(n).padStart(3, '0'))) n++; return 'DINOSG.' + String(n).padStart(3, '0'); }
const equal = (a: Uint8Array | undefined, b: Uint8Array) => !!a && a.length === b.length && a.every((v, i) => v === b[i]);
function take(m: Map<string, Uint8Array>) {
  let n = 0; for (const [k, d] of m) {
    if (/^DINOSG\.\d+$/.test(k)) { if (!user.names().some(q => /^DINOSG/.test(q) && equal(user.get(q), d))) user.put(/^DINOSG\.\d{3}$/.test(k) && !user.get(k) ? k : saveNumber(), d); }
    else if (k === 'TOPTEN.DAT') { if (!user.get(k)) user.put(k, d); } else data.put(k, d); n++;
  } return n;
}
let running = false;
async function picked(list: Iterable<File>) {
  try {
    note.textContent = 'Reading files…'; const n = take(await readPicked(list)), miss = missing(); if (!n) note.textContent = 'No DinoPark Tycoon files were found there.';
    else if (miss.length) note.textContent = `${n} files added. Still missing: ${miss.slice(0, 8).join(', ')}${miss.length > 8 ? ` and ${miss.length - 8} more` : ''}.`; else note.textContent = `${n} files added.`;
    refresh();
  } catch (e) { note.textContent = (e as Error).message; }
}
function refresh() {
  const ok = !missing().length; $('play').toggleAttribute('hidden', !ok); $('play').textContent = running ? 'Back to the game' : 'Play'; $('intro').toggleAttribute('hidden', ok); const ul = $('saves'); ul.replaceChildren();
  for (const n of user.names().filter(q => /^DINOSG/.test(q)).sort()) {
    const d = user.get(n)!, li = document.createElement('li'), t = document.createElement('span'), b = document.createElement('button'), x = document.createElement('button'); let name = ''; for (let i = 6; i < 37 && d[i]; i++) name += String.fromCharCode(d[i]);
    t.textContent = `${name || '(no name)'} – ${n}`; b.textContent = 'Export'; b.onclick = () => void shareFile(n, d); x.textContent = 'Delete'; x.onclick = () => { if (x.textContent === 'Delete') x.textContent = 'Really delete?'; else { user.remove(n); refresh(); } }; li.append(t, b, x); ul.append(li);
  }
  $('savebox').toggleAttribute('hidden', !ul.children.length);
}
const open = (v: boolean) => { setup.hidden = !v; if (v) refresh(); app?.audio.suspend(v); };
// ---- manual: opens at the chapter that belongs to the current screen
const manual = $('manual'), covered = () => !setup.hidden || !manual.hidden, contents = $('contents'); let readAt = 0;
const CHAPTER: Record<number, string> = { [S.LAND]: 'm-9-land-and-season', [S.STAFF]: 'm-1-hiring', [S.DINER]: 'm-8-food', [S.STORE]: 'm-3-fences', [S.MART]: 'm-2-dinosaurs-large-and-small', [S.AUCTION]: 'h-12-auctions', [S.BANK]: 'h-3-money' };
function openManual(v: boolean) {
  if (!v) readAt = manual.scrollTop; manual.hidden = !v; if (app) { app.input.release(); app.input.keys.length = 0; } app?.audio.suspend(covered()); if (!v) return;
  const ch = setup.hidden && app ? document.getElementById(CHAPTER[app.s.screen] ?? '') : null; if (ch) ch.scrollIntoView(); else manual.scrollTop = readAt; manual.focus({ preventScroll: true });
}
$('m-close').onclick = () => openManual(false); $('m-top').onclick = () => contents.scrollIntoView(); $('read').onclick = () => openManual(true);
// plain links would change the address, and Back would then leave the page
manual.addEventListener('click', e => { const a = (e.target as HTMLElement).closest('a'); if (!a) return; e.preventDefault(); document.getElementById(a.hash.slice(1))?.scrollIntoView(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !manual.hidden) { e.preventDefault(); openManual(false); } });
for (const id of ['files', 'folder']) $<HTMLInputElement>(id).onchange = e => { const i = e.target as HTMLInputElement; void picked([...i.files!]); };
$('pick').onclick = () => $('files').click(); $('pickdir').onclick = () => $('folder').click();
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer?.files.length) { open(true); void picked([...e.dataTransfer.files]); } });
$('play').onclick = () => { open(false); if (!running) void start(); else app?.audio.unlock(); };

// ---- game
const SCREENS: Record<number, (a: App) => Screen> = { [S.PARK]: park, [S.MALL]: mall, [S.LAND]: realEstate, [S.STAFF]: employment, [S.DINER]: diner, [S.STATUS]: status, [S.OFFICE]: office, [S.STORE]: shop, [S.MART]: dinoMart, [S.AUCTION]: auction, [S.TOPTEN]: topTen, [S.BANK]: bank, [S.WIN]: best, [S.LOSE]: niceTry, [S.MENU]: startMenu, [S.CREDITS]: credits, [S.DEMO]: credits };
async function start() {
  running = true; bar.hidden = false;
  try {
    const files = new GameFiles(); for (const n of data.names()) files.set(n, data.get(n)!);
    const a: App = app = new App(files, new Exe(files.get('DINOPARK.EXE')), new Input(canvas), makeHost(files, () => app?.gfx.btns ?? null)); a.finish = () => finish(a); a.loadOptions(); a.audio.unlock();
    const q = new URLSearchParams(location.search); a.speed = Math.max(0.25, Math.min(20, Number(q.get('speed')) || 1)); (globalThis as { dinopark?: App }).dinopark = a;
    if (!q.has('nointro')) await intro(a); let n = S.MENU; for (;;) { const make = SCREENS[n] ?? SCREENS[S.MENU]; await a.runScreen(SCREENS[n] ? n : S.MENU, make(a)); n = a.next; }
  } catch (e) { console.error(e); running = false; app?.audio.stop(); app?.audio.music(''); note.textContent = `The game stopped: ${(e as Error).message}. Your saved games are safe; press Play to start again.`; app = null; open(true); }
}
const press = (id: string, f: () => void) => { $(id).onclick = () => { app?.audio.unlock(); f(); ($(id) as HTMLButtonElement).blur(); }; };
press('t-menu', () => app?.openMenu()); press('t-help', () => { if (app) app.helpMode = !app.helpMode; }); press('t-manual', () => openManual(true)); press('t-files', () => open(true));
press('t-full', () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => {}); });
if (!document.documentElement.requestFullscreen) $('t-full').hidden = true;
// Android's Back button (see MainActivity.java): true when the game used it
const packaged = 'AndroidShell' in globalThis || location.protocol === 'app:';
if (packaged) $('t-full').hidden = true;
(globalThis as { dinoparkBack?: () => boolean }).dinoparkBack = () => { if (!manual.hidden) { openManual(false); return true; } if (!app) return false; if (!setup.hidden) $('play').click(); else app.input.keys.push('Escape'); return true; };
document.addEventListener('visibilitychange', () => { app?.input.release(); app?.audio.suspend(document.hidden || covered()); });

(async () => {
  try { await db.open(); db.onError = e => { note.textContent = `Could not save on this device: ${e}`; open(true); }; } catch (e) { note.textContent = `This browser does not allow storage (${(e as Error)?.message}), so files and saved games cannot be kept.`; }
  // people who host the game for themselves can place their files next to it: ?data=folder/ with an index.json listing the names
  // and a personal build has them inside (build.mjs --with-game)
  const built = document.documentElement.dataset.game, from = new URLSearchParams(location.search).get('data') ?? built;
  if (from && missing().length) try { const base = new URL(from, location.href); if (base.origin === location.origin) { const names: string[] = await (await fetch(new URL('index.json', base))).json(), m = new Map<string, Uint8Array>(); await Promise.all(names.map(async n => { const r = await fetch(new URL(encodeURIComponent(n), base)); if (r.ok) m.set(n.toUpperCase(), new Uint8Array(await r.arrayBuffer())); })); take(m); } } catch (e) { note.textContent = `Could not load the files: ${(e as Error).message}`; }
  if (built && !missing().length) { open(false); void start(); } else open(true);
  if ('serviceWorker' in navigator && isSecureContext && !packaged && location.port !== '8093') void navigator.serviceWorker.register('sw.js').catch(() => {});
})();
