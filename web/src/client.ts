import type { Bot } from './bot';
import type { Causes } from './causes';
import type { Result, Settings } from './engine/chronos.js';
import type { Marks } from './missions';
import type { Row } from './reruns';
import type { SmallestState } from './smallest';
import type { Hunt } from './traps';

export type WhatIfState = { rows: Row[]; total: number; needed: number };
type Reply = { id: number; result?: Result; points?: number[]; whatif?: WhatIfState; small?: SmallestState; causes?: Causes; fates?: (number | null)[]; hunt?: Hunt; marks?: Marks; error?: string };

// The lab does the long studies, so a new match never has to wait for one.
const workers: Partial<Record<'match' | 'lab', Worker>> = {};
let lastId = 0, lastWhatIf = 0, lastStudy = 0, lastMark = 0;
const waiting = new Map<number, (r: Reply) => void>();

function send(message: Record<string, unknown>, onReply: (r: Reply) => void, where: 'match' | 'lab' = 'match') {
  let worker = workers[where];
  if (!worker) {
    worker = workers[where] = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Reply>) => waiting.get(data.id)?.(data);
  }
  const id = ++lastId;
  waiting.set(id, onReply);
  worker.postMessage({ ...message, id });
  return id;
}
const once = <T,>(message: Record<string, unknown>, pick: (r: Reply) => T | undefined) =>
  new Promise<T>((resolve, reject) => {
    const id = send(message, (r) => {
      waiting.delete(id);
      const value = pick(r);
      if (value !== undefined) resolve(value);
      else reject(new Error(r.error));
    });
  });

export const playInWorker = (seed: number, bot: Bot, events?: number[]) =>
  once({ type: 'match', seed, bot, events }, (r) => r.result);
export const playManyInWorker = (first: number, count: number, bot: Bot) =>
  once({ type: 'many', first, count, bot }, (r) => r.points);

export function askWhatIf(seed: number, settings: Settings, events: number[] | undefined, onRows: (s: WhatIfState) => void) {
  waiting.delete(lastWhatIf); // forget the older question
  lastWhatIf = send({ type: 'whatif', seed, settings, events }, (r) => r.whatif && onRows(r.whatif));
}
type OnStudy = { causes: (c: Causes) => void; small: (s: SmallestState) => void };
export function askStudy(seed: number, bot: Bot, events: number[] | undefined, on: OnStudy) {
  waiting.delete(lastStudy);
  lastStudy = send({ type: 'study', seed, bot, events }, (r) => {
    if (r.causes) on.causes(r.causes);
    if (r.small) on.small(r.small);
  }, 'lab');
}
/** Marks a bot in every market of a mission. */
export function askMark(mission: string, bot: Bot, onNews: (m: Marks) => void, onError: (message: string) => void) {
  waiting.delete(lastMark);
  lastMark = send({ type: 'mark', mission, bot }, (r) => (r.marks ? onNews(r.marks) : onError(r.error ?? 'Something went wrong.')));
}
/** Points of every bot in one small market. Null means its code broke. */
export const playTrapInWorker = (bots: Bot[], events: number[]) =>
  once({ type: 'trap', bots, events }, (r) => r.fates);
export function askHunt(leader: Bot, others: Bot[], onNews: (h: Hunt) => void, onError: (message: string) => void) {
  waiting.delete(lastStudy);
  lastStudy = send({ type: 'hunt', leader, others }, (r) => (r.hunt ? onNews(r.hunt) : onError(r.error ?? 'Something went wrong.')), 'lab');
}
