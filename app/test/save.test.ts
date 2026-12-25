import test from 'node:test'; import assert from 'node:assert/strict';
import { raw, geo, rules } from './util.ts';
import { decodeSave, encodeSave, saveName } from '../src/sim/save.ts';
import { newGame } from '../src/sim/state.ts';
for (const f of ['DINOSG.000', 'DINOSG.001']) test(`${f} round-trips`, () => {
  const b = raw(f), s = decodeSave(b, geo)!; assert.ok(s);
  const out = encodeSave(s, saveName(b)!), diff: string[] = [];
  b.forEach((x, i) => { if (x !== out[i]) diff.push(`${i}:${x}->${out[i]}`); });
  console.log(f, saveName(b), 'cash', s.cash, 'year', s.year, 'month', s.month, 'land', s.land, 'diff', diff.length, diff.slice(0, 40).join(' '));
  assert.deepEqual(encodeSave(decodeSave(out, geo)!, saveName(b)!), out);
});
test('new game round-trips and damaged files are refused', () => {
  const s = newGame(rules, geo), b = encodeSave(s, 'x'); assert.equal(decodeSave(b, geo)!.cash, 5000);
  assert.equal(decodeSave(b.slice(0, 4000), geo), null); const c = b.slice(); c[37] = 50; assert.equal(decodeSave(c, geo), null);
});
