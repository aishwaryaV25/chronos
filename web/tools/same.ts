import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { START } from '../src/bot';
import createChronos from '../src/engine/chronos.js';
import { playMatch } from '../src/runner';
// The native program and the browser engine must agree on every market.
const engine = await createChronos();
// Usage: tsx tools/same.ts [path to play, or a .txt file with 50 fingerprints]
const program = process.argv[2] ?? '../build/play';
const saved = program.endsWith('.txt') ? readFileSync(program, 'utf8').trim().split(/\s+/) : null;
for (let seed = 1; seed <= 50; seed++) {
  const native = saved ? saved[seed - 1]
    : /Fingerprint: (\w+)/.exec(execFileSync(program, [String(seed)], { encoding: 'utf8' }))?.[1];
  const web = (await playMatch(engine, seed, { kind: 'settings', settings: START })).fingerprint;
  if (native !== web) throw new Error(`Market ${seed} is different: ${native} and ${web}`);
}
console.log('50 markets: native and browser engines agree.');
