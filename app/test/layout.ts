import { LAYOUT, EXTRA } from '../src/sim/save.ts';
if (process.argv[2] === '--print') console.log(JSON.stringify([...LAYOUT, ...EXTRA]));
