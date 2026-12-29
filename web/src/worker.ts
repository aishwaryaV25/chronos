import type { Bot } from './bot';
import createChronos from './engine/chronos.js';
import type { Settings } from './engine/chronos.js';
import { changes, whatIf, winsNeeded, type Row } from './reruns';
import { playMany, playMatch } from './runner';
import { smallest } from './smallest';

export type Ask =
  | { id: number; type: 'match'; seed: number; bot: Bot; events?: number[] }
  | { id: number; type: 'many'; first: number; count: number; bot: Bot }
  | { id: number; type: 'whatif'; seed: number; settings: Settings; events?: number[] }
  | { id: number; type: 'study'; seed: number; bot: Bot };

const engine = createChronos();
const pause = () => new Promise((r) => setTimeout(r));
let newest = 0;

onmessage = async ({ data }: MessageEvent<Ask>) => {
  newest = data.id;
  try {
    const e = await engine;
    if (data.type === 'match') {
      postMessage({ id: data.id, result: await playMatch(e, data.seed, data.bot, { tape: true, events: data.events }) });
      return;
    }
    if (data.type === 'many') {
      postMessage({ id: data.id, points: await playMany(e, data.first, data.count, data.bot) });
      return;
    }
    if (data.type === 'study') {
      let shown = 0;
      for await (const small of smallest(e, data.seed, data.bot)) {
        if (!small.done && performance.now() - shown < 80) continue;
        await pause();
        if (data.id !== newest) return;
        shown = performance.now();
        postMessage({ id: data.id, small });
      }
      return;
    }
    const rows: Row[] = [];
    const total = changes(data.settings).length, needed = winsNeeded(e, total);
    for (const row of whatIf(e, data.seed, data.settings, data.events)) {
      await pause(); // let newer messages in
      if (data.id !== newest) return; // the visitor has moved on
      if (row) rows.push(row);
      const best = [...rows].sort((a, b) => Number(b.holds) - Number(a.holds) || b.gain - a.gain);
      postMessage({ id: data.id, whatif: { rows: best, total, needed } });
    }
  } catch (error) {
    postMessage({ id: data.id, error: (error as Error).message });
  }
};
