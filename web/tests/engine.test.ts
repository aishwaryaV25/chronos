import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asCode, botKey, cleanBot, START, type Bot } from '../src/bot';
import { causes, type Causes } from '../src/causes';
import createChronos from '../src/engine/chronos.js';
import { changes, whatIf, winsNeeded, type Row } from '../src/reruns';
import { LESSONS } from '../src/lessons';
import { cleanEvents } from '../src/market';
import { fits, mark, missionOf, MISSIONS, type Marks } from '../src/missions';
import { playMany, playMatch, playPoints } from '../src/runner';
import { fromHash, toHash } from '../src/share';
import { smallest, type SmallestState } from '../src/smallest';
import { fate, hunt, TRAP_EVENTS, type Hunt } from '../src/traps';

const engine = await createChronos();
const bot = { kind: 'settings' as const, settings: START };

test('market 17 matches the native engine', async () => {
  const r = await playMatch(engine, 17, bot);
  assert.equal(r.fingerprint, '3e1754de9149e14b');
  assert.equal(r.points[0].toFixed(1), '-101.6');
  assert.equal(r.place, 6);
});
test('keeping the tape does not change the match', async () => {
  for (let seed = 1; seed <= 20; seed++) {
    const a = await playMatch(engine, seed, bot), b = await playMatch(engine, seed, bot, { tape: true });
    assert.equal(a.fingerprint, b.fingerprint);
    assert.equal(b.tape!.starts.length, 600);
  }
});
test('the tape rebuilds your points at every step, and no book is ever crossed', async () => {
  const { tape, curves } = await playMatch(engine, 17, bot, { tape: true });
  const { fair, fills, orders, starts } = tape!;
  let cash = 0, held = 0, f = 0;
  for (let step = 1; step <= 600; step++) {
    for (; f < fills.length && fills[f] < step; f += 5) {
      held += fills[f + 1] * fills[f + 2];
      cash -= fills[f + 1] * fills[f + 2] * fills[f + 3];
    }
    assert.ok(Math.abs((cash + held * fair[step]) / 100 - curves[0][step]) < 1e-6, `step ${step}`);
    let bid = -Infinity, ask = Infinity;
    for (let i = starts[step - 1]; i < (starts[step] ?? orders.length); i += 4)
      if (orders[i] === 0) bid = Math.max(bid, orders[i + 1]); else ask = Math.min(ask, orders[i + 1]);
    assert.ok(bid < ask);
  }
});
test('the luck check from the guide: +70 is luck, +62 holds up', () => {
  const rows = [...whatIf(engine, 17, START)].filter((r): r is Row => r !== null);
  assert.equal(rows.length, changes(START).length);
  const find = (gain: number) => rows.find((r) => Math.round(r.gain) === gain);
  assert.equal(find(70)?.holds, false);
  assert.equal(find(62)?.holds, true);
  assert.equal(winsNeeded(engine, 9), 119);
});
test('a code bot plays the same match every time', async () => {
  const code = { kind: 'code' as const, source: asCode({ ...START, push: 4 }) };
  const a = await playMatch(engine, 17, code), b = await playMatch(engine, 17, code);
  assert.equal(a.fingerprint, b.fingerprint);
  assert.deepEqual(await playMany(engine, 17, 1, code), [a.points[0]]);
});
test('a slow bot is stopped by the deadline', async () => {
  await assert.rejects(playMany(engine, 1, 5, { kind: 'code', source: asCode(START) }, Date.now() - 1), /too slow/);
});
test('links survive a round trip, and broken ones are refused', () => {
  const shared = { seed: 17, bot: { kind: 'code' as const, source: '// é 日本\nfunction onStep() {}' }, print: 'x' };
  assert.deepEqual(fromHash(toHash(shared)), shared);
  assert.equal(fromHash('#m=broken'), null);
  assert.equal(fromHash(''), null);
  assert.equal(cleanBot({ kind: 'settings', settings: { ...START, size: 1e9 } }), null);
  assert.equal(cleanBot({ kind: 'settings', settings: { ...START, distance: '2' } }), null);
  assert.equal(cleanBot({ kind: 'code', source: 'x'.repeat(20_001) }), null);
  assert.equal(cleanBot(null), null);
  assert.equal(botKey(cleanBot({ kind: 'settings', settings: { ...START, extra: 1 } })!), botKey(bot));
});
test('taking a market apart and putting it back changes nothing', async () => {
  for (let seed = 1; seed <= 20; seed++) {
    const a = await playMatch(engine, seed, bot), b = await playMatch(engine, 0, bot, { events: engine.market_events(seed) });
    assert.equal(a.fingerprint, b.fingerprint);
  }
});
test('the smallest market still beats the bot, and every event in it is needed', async () => {
  for (const b of [bot, { kind: 'code' as const, source: asCode(START) }]) {
    let last: SmallestState | undefined;
    for await (last of smallest(engine, 17, b));
    const { events, goal, points, total } = last!.found!;
    assert.ok(events.length / 3 <= 12 && total > 900);
    assert.ok(points <= -goal);
    assert.deepEqual(cleanEvents(events), events);
    for (let i = 0; i < events.length; i += 3) {
      const rest = [...events.slice(0, i), ...events.slice(i + 3)];
      assert.ok(await playPoints(engine, 0, b, { events: rest }) > -goal, `event ${i / 3} is not needed`);
    }
  }
});
test('a small market survives a round trip in a link', () => {
  const trap = { seed: 0, bot, print: '', events: [2, 1, 30, 5, 0, -300] };
  assert.deepEqual(fromHash(toHash(trap)), trap);
  assert.equal(fromHash(toHash({ ...trap, events: [2, 1, 35] })), null);
});
test('impossible markets are refused', () => {
  assert.deepEqual(cleanEvents([5, 0, -300, 2, 1, 30]), [2, 1, 30, 5, 0, -300]);
  for (const bad of [[], [1, 0], [600, 0, 5], [-1, 0, 5], [1, 0, 0], [1, 0, 99_999], [1, 1, 15], [1, 2, 50], [1, 3, 10],
    [1, 1, 10, 1, 2, 10], [1, 0, 5.5], ['1', 0, 5], null, 'x', Array(300).fill(1)]) assert.equal(cleanEvents(bad), null, String(bad));
});
test('real markets never do more than a small market may', () => {
  for (let seed = 1; seed <= 2000; seed++)
    assert.ok(cleanEvents(Array.from(engine.market_events(seed)), 1200), `market ${seed}`);
});
test('the real cost of a moment is what happens without it', async () => {
  let last: Causes | undefined;
  for await (last of causes(engine, 17, bot));
  const { moments, worst, rivals } = last!, mine = await playPoints(engine, 17, bot);
  assert.equal(moments.length, 60);
  assert.equal(moments[31], mine - await playPoints(engine, 17, bot, { out: [1, 310, 320] }));
  assert.ok(worst && worst.to - worst.from <= 30 && worst.from < 320 && worst.to > 310);
  assert.equal(worst.points, await playPoints(engine, 17, bot, { out: [1, worst.from, worst.to] }));
  assert.ok(worst.cost >= -Math.min(...moments));
  const real = (await playMatch(engine, 17, bot)).curves[0];
  assert.deepEqual(worst.curve.slice(0, worst.from + 1), real.slice(0, worst.from + 1)); // nothing changes before it
  assert.deepEqual(rivals.map((r) => r.name).sort(), ['Patient', 'Pressure', 'Racer', 'Steady', 'Stoikov']);
});
test('sitting out works the same for a code bot', async () => {
  const code = { kind: 'code' as const, source: asCode(START) };
  assert.equal(await playPoints(engine, 17, code, { out: [1, 300, 330] }), await playPoints(engine, 17, bot, { out: [1, 300, 330] }));
});
test('the trap finder makes short and fair traps', async () => {
  const league = LESSONS.map((l) => ({ kind: 'settings' as const, settings: { ...START, ...l.settings } }));
  let n = 7;
  const random = () => (n = (n * 48271) % 2147483647) / 2147483647;
  let last: Hunt | undefined;
  for await (last of hunt(engine, league[1], [league[0], ...league.slice(2)], random));
  const events = last!.events!;
  assert.deepEqual(cleanEvents(events, TRAP_EVENTS), events);
  const fates = await Promise.all(league.map(async (b) => fate(await playPoints(engine, 0, b, { events }))));
  assert.equal(fates[1], 'caught');
  assert.ok(fates.includes('made'));
});
test('a bot that does nothing is never caught, and never wins', async () => {
  const idle = { kind: 'code' as const, source: 'function onStep() { return null; }' };
  assert.equal(fate(await playPoints(engine, 0, idle, { events: [10, 0, 2560, 20, 1, 40] })), 'even');
  assert.equal(fate(null), 'caught');
});

const settings = (s: object): Bot => ({ kind: 'settings', settings: { ...START, ...s } });
const markAll = async (id: string, b: Bot) => {
  let last: Marks | null = null;
  for await (last of mark(engine, missionOf(id)!, b)) { /* only the end counts */ }
  return last!;
};
const fixed = (id: string, from: string, to: string): Bot => {
  const { start } = missionOf(id)!;
  assert.ok(start.kind === 'code' && start.source.includes(from));
  return { kind: 'code', source: start.source.replace(from, to) };
};
/** One bot that passes each mission. */
const ANSWERS: Record<string, Bot> = {
  gap: settings({ distance: 2 }), holding: settings({ push: 3 }), luck: settings({ push: 4 }),
  size: settings({ push: 3, size: 20 }), queue: settings({ push: 3, hold_place: true }),
  flow: settings({ push: 3, follow: 2, hold_place: true }), worst: settings({ push: 5, hold_place: true }),
  trap: settings({ push: 3, follow: 2, hold_place: true }),
  code: fixed('code', 'm.fair; //', 'm.fair - (4 * m.position) / 100; //'),
  beyond: fixed('beyond', '2 * m.flow', '0.2 * memory'),
};
for (const m of MISSIONS)
  test(`mission "${m.title}": the first bot fails, and a better one passes`, async () => {
    assert.ok(fits(m, m.start) && fits(m, ANSWERS[m.id]));
    assert.equal((await markAll(m.id, m.start)).passed, false);
    const after = await markAll(m.id, ANSWERS[m.id]);
    assert.equal(after.passed, true, JSON.stringify(after.numbers));
  });
test('a mission refuses bots that change what it keeps fixed', () => {
  assert.equal(fits(missionOf('gap')!, settings({ distance: 2, push: 1 })), false);
  assert.equal(fits(missionOf('gap')!, { kind: 'code', source: asCode(START) }), false);
  assert.equal(fits(missionOf('code')!, bot), false);
});
test('code can hold its place in the queue, like the settings', async () => {
  const held = { ...START, push: 0, hold_place: true };
  for (let seed = 1; seed <= 10; seed++)
    assert.equal(await playPoints(engine, seed, { kind: 'settings', settings: held }), await playPoints(engine, seed, { kind: 'code', source: asCode(held) }));
});
