import type { Bot } from './bot';
import { causes } from './causes';
import createChronos from './engine/chronos.js';
import type { Settings } from './engine/chronos.js';
import { mark, missionOf, type Marks } from './missions';
import { changes, whatIf, winsNeeded, type Row } from './reruns';
import { playMany, playMatch, playPoints } from './runner';
import { smallest } from './smallest';
import { hunt } from './traps';

export type Ask =
  | { id: number; type: 'match'; seed: number; bot: Bot; events?: number[] }
  | { id: number; type: 'many'; first: number; count: number; bot: Bot }
  | { id: number; type: 'whatif'; seed: number; settings: Settings; events?: number[] }
  | { id: number; type: 'study'; seed: number; bot: Bot; events?: number[] }
  | { id: number; type: 'trap'; bots: Bot[]; events: number[] }
  | { id: number; type: 'hunt'; leader: Bot; others: Bot[] }
  | { id: number; type: 'mark'; mission: string; bot: Bot };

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
    if (data.type === 'trap') {
      const list: (number | null)[] = [];
      for (const bot of data.bots) list.push(await playPoints(e, 0, bot, { events: data.events }).catch(() => null));
      postMessage({ id: data.id, fates: list });
      return;
    }
    if (data.type === 'mark') {
      let shown = 0, last: Marks | null = null;
      for await (last of mark(e, missionOf(data.mission)!, data.bot)) {
        if (performance.now() - shown < 80) continue;
        await pause();
        if (data.id !== newest) return;
        shown = performance.now();
        postMessage({ id: data.id, marks: last });
      }
      postMessage({ id: data.id, marks: last });
      return;
    }
    if (data.type === 'study' || data.type === 'hunt') {
      // Tells the page how far it is, but not too often. False means the visitor has moved on.
      let shown = 0;
      const tell = async (news: { done: boolean }, key: 'causes' | 'small' | 'hunt') => {
        if (!news.done && performance.now() - shown < 80) return true;
        await pause();
        shown = performance.now();
        if (data.id === newest) postMessage({ id: data.id, [key]: news });
        return data.id === newest;
      };
      if (data.type === 'hunt') {
        for await (const news of hunt(e, data.leader, data.others, Math.random)) if (!await tell(news, 'hunt')) return;
        return;
      }
      for await (const news of causes(e, data.seed, data.bot, data.events)) if (!await tell(news, 'causes')) return;
      if (data.events) return; // it is already small
      for await (const news of smallest(e, data.seed, data.bot)) if (!await tell(news, 'small')) return;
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
