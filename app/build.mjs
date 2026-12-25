import { build, context } from 'esbuild';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { marked } from 'marked';
/** Puts the two guides from ../docs into the page, so that they can be read without a connection. */
function addManual() {
  const part = (file, key, title) => {
    const toc = [], text = readFileSync('../docs/' + file, 'utf8').replace(/^# .*\n/, '').replace(/^\*\*Looking for the effect.*\n/m, '').replace(/^- Repeat the measurements.*\n/m, '').replace(/^---$/gm, '');
    const html = marked.parse(text).replace(/<h([23])>(.*?)<\/h\1>/g, (_m, n, t) => { const id = key + '-' + t.replace(/<[^>]*>/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (n === '2') toc.push(`<li><a href="#${id}">${t}</a></li>`); return `<h${+n + 1} id="${id}">${t}</h${+n + 1}>`; })
      .replace(/<table>/g, '<div class="table"><table>').replace(/<\/table>/g, '</table></div>').replace(/href="MANUAL\.md"/g, 'href="#m"').replace(/href="HOW-TO-PLAY\.md"/g, 'href="#h"');
    return { toc: `<h3>${title}</h3><ul>${toc.join('')}</ul>`, html: `<h2 id="${key}">${title}</h2>${html}` };
  };
  const a = part('MANUAL.md', 'm', 'What every decision does'), b = part('HOW-TO-PLAY.md', 'h', 'Rules, strategy and controls'), page = readFileSync('dist/index.html', 'utf8');
  if (!page.includes('<!--MANUAL-->')) throw new Error('index.html has no place for the manual');
  writeFileSync('dist/index.html', page.replace('<!--MANUAL-->', () => `<nav id="contents">${a.toc}${b.toc}</nav>${a.html}${b.html}`));
}
/** Personal builds only: the original game is copyrighted, so a build that contains it must not be passed on. */
function addGame() {
  const from = process.env.DINOPARK_DIR ?? '../..', names = readdirSync(from).filter(n => /\.(ACT|PIC|ABT|XMI|DAT|DMO)$|^DINOPARK\.EXE$/i.test(n)).sort(); // saved games stay out
  if (!names.some(n => /^DINOPARK\.EXE$/i.test(n))) throw new Error('No game files in ' + from + '; set DINOPARK_DIR to the original game folder');
  mkdirSync('dist/game'); for (const n of names) cpSync(from + '/' + n, 'dist/game/' + n.toUpperCase());
  writeFileSync('dist/game/index.json', JSON.stringify(names.map(n => n.toUpperCase())));
  writeFileSync('dist/index.html', readFileSync('dist/index.html', 'utf8').replace('<html lang="en">', '<html lang="en" data-game="game/">')); console.log(`personal build: ${names.length} game files included`);
}
const tests = process.argv.includes('--tests'), serve = process.argv.includes('--serve');
if (tests) {
  rmSync('dist-test', { recursive: true, force: true });
  await build({ entryPoints: readdirSync('test').filter(f => f.endsWith('.ts')).map(f => 'test/' + f), bundle: true, platform: 'node', format: 'esm', outdir: 'dist-test', sourcemap: 'inline', logLevel: 'warning' });
} else {
  rmSync('dist', { recursive: true, force: true }); mkdirSync('dist'); cpSync('public', 'dist', { recursive: true }); addManual(); if (process.argv.includes('--with-game')) addGame();
  const o = { entryPoints: ['src/main.ts'], bundle: true, format: 'esm', target: ['es2022', 'safari15.4', 'chrome94'], outdir: 'dist', minify: !serve, sourcemap: serve, logLevel: 'info' };
  if (serve) { const c = await context(o); await c.watch(); const { port } = await c.serve({ servedir: 'dist', host: '127.0.0.1', port: 8093 }); console.log(`http://127.0.0.1:${port}/`); }
  else {
    await build(o);
    // stamp the service worker so that a new build replaces the cached one
    const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter(f => f.isFile() && f.name !== 'sw.js').map(f => (f.parentPath + '/' + f.name).replace(/^dist\//, '')).sort();
    const h = createHash('sha256'); files.forEach(f => h.update(readFileSync('dist/' + f)));
    writeFileSync('dist/sw.js', readFileSync('dist/sw.js', 'utf8').replace('__VERSION__', h.digest('hex').slice(0, 12)).replace('"__FILES__"', JSON.stringify(files)));
  }
}
