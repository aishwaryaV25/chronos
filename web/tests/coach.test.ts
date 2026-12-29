import assert from 'node:assert/strict';
import { test } from 'node:test';
import { START } from '../src/bot';
import { coach, facts, onlyRealNumbers } from '../src/coach';
import createChronos from '../src/engine/chronos.js';
import { whatIf, type Row } from '../src/reruns';
import { playMatch } from '../src/runner';

const engine = await createChronos();
const result = await playMatch(engine, 17, { kind: 'settings', settings: START });
const f = facts(result, [...whatIf(engine, 17, START)].filter((r): r is Row => r !== null));

test('an answer with real numbers is shown', async () => {
  const answer = `Holding shares cost you ${-f.pointsFromPriceMovesWhileHolding} points.`;
  assert.equal(await coach('Why did I lose?', f, async () => answer), answer);
});
test('an answer with an invented number is thrown away', async () => {
  assert.equal(await coach('Why did I lose?', f, async () => 'You lost 98765 points.'), null);
  assert.equal(onlyRealNumbers('You lost ninety-eight points.', f), false);
});
