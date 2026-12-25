/**
 * Compares the TypeScript simulation with results recorded from the original machine code
 * (port/re/scripts/oracle.py runs DINOPARK.EXE's own routines in an x86 emulator).
 */
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib'; import { rules, geo } from './util.ts';
import { LAYOUT, EXTRA, getField, setField } from '../src/sim/save.ts';
import { GameState, Rng, clonePens } from '../src/sim/state.ts';
import { Sim } from '../src/sim/sim.ts';
import { fmt } from '../src/data/assets.ts';
const file = process.env.ORACLE ?? new URL('../test/data/oracle.json.gz', import.meta.url).pathname;
const all = [...LAYOUT, ...EXTRA];
/** identify a message by its string-table entry */
const ids = (t: string) => { const m: number[] = []; rules.strings.forEach((f, i) => { const re = new RegExp('^' + f.split(/%0?\d*l?[ds]/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i'); if (f && re.test(t)) m.push(i); }); return m; };
if (!existsSync(file)) test('differential', { skip: 'run port/re/scripts/oracle.py first' }, () => {});
else {
  const cases = JSON.parse((file.endsWith('.gz') ? gunzipSync(readFileSync(file)) : readFileSync(file)).toString()) as any[];
  for (const fn of [...new Set(cases.map(c => c.fn))]) test(`${fn} matches the original`, async () => {
    let bad = 0, n = 0, fault = 0; const why: string[] = [];
    for (const c of cases.filter(c => c.fn === fn)) {
      // The original's starvingEat() can run off its neighbour table and decrement stand counts; not reproduced.
      if (JSON.stringify(c.before.stands2) !== JSON.stringify(c.after.stands2)) { fault++; continue; }
      // Above $9.75 the original multiplies attendance by whatever is on the stack (0 or millions of visitors); the port uses 0.
      if (c.after.admission > 975 && c.after.visitors > 0) { fault++; continue; }
      const s = new GameState(); s.pens = clonePens(geo); s.pens2 = clonePens(geo);
      for (const [k, t, cnt] of all) setField(s, k, t === 'pens' ? c.before[k].map((p: number[]) => ({ tag: p[0], x: p[1], y: p[2], x2: p[3], y2: p[4], fence: p[5], elec: p[6], species: p[7], count: p[8], auction: p[9] })) : c.before[k]);
      const msgs: string[] = []; let over = false; const rng = new Rng(c.seed | 0);
      const sim = new Sim(s, rules, rng, { message: async t => { msgs.push(t); }, parkChanged() {}, gameOver: async () => { over = true; }, goto() {}, seasonBell() {} });
      await (sim as any)[fn](); n++;
      const d: string[] = [];
      for (const [k, t, cnt] of all) {
        let v = getField(s, k, cnt); if (t === 'pens') v = v.map((p: any) => [p.tag, p.x, p.y, p.x2, p.y2, p.fence, p.elec, p.species, p.count, p.auction]);
        const a = JSON.stringify(typeof v === 'number' ? v : Array.from(v)), b = JSON.stringify(c.after[k]);
        if (a !== b && !['queueRaw'].includes(k)) d.push(`${k}: got ${a} want ${b} (was ${JSON.stringify(c.before[k])})`);
      }
      if ((rng.state >>> 0) !== c.rng) d.push('rng');
      if (msgs.length !== c.msgs.length || msgs.some((m, i) => !ids(m).includes(c.msgs[i]))) d.push(`messages ${JSON.stringify(msgs)} want ${c.msgs}`);
      if (over !== c.over) d.push('game over'); if (d.length) { bad++; why.push(d.join('\n   ')); }
    }
    console.log(`${fn}: ${n} cases compared, ${fault} skipped (original memory fault)`);
    assert.ok(n > 40); assert.equal(bad, 0, `${bad} of ${n} differ:\n` + why.slice(0, 4).join('\n--\n').slice(0, 5000));
  });
}
