// node electron/package.mjs darwin-arm64 darwin-x64 win32-x64 linux-x64
import { packager } from '@electron/packager'; import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname, stage = root + 'electron/stage', pkg = JSON.parse(readFileSync(root + 'package.json', 'utf8'));
rmSync(stage, { recursive: true, force: true }); mkdirSync(stage, { recursive: true });
cpSync(root + 'dist', stage + '/dist', { recursive: true }); cpSync(root + 'electron/main.cjs', stage + '/main.cjs');
writeFileSync(stage + '/package.json', JSON.stringify({ name: 'dinopark-player', productName: 'DinoPark player', version: pkg.version, main: 'main.cjs' }));
const electronVersion = JSON.parse(readFileSync(root + 'node_modules/electron/package.json', 'utf8')).version;
for (const t of process.argv.slice(2)) {
  const [platform, arch] = t.split('-');
  console.log(await packager({ dir: stage, out: root + (process.env.OUT ?? 'release'), overwrite: true, platform, arch, electronVersion, appBundleId: 'org.example.dinoparkplayer', appCategoryType: 'public.app-category.games', icon: platform === 'darwin' ? root + 'electron/icon.icns' : undefined, prune: false }));
}
rmSync(stage, { recursive: true, force: true });
