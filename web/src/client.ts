import type { Bot } from './bot';
import type { Result, Settings } from './engine/chronos.js';
import type { Row } from './reruns';

export type WhatIfState = { rows: Row[]; total: number; needed: number };
type Reply = { id: number; result?: Result; points?: number[]; whatif?: WhatIfState; error?: string };

let worker: Worker | undefined;
let lastId = 0, lastWhatIf = 0;
const waiting = new Map<number, (r: Reply) => void>();

function send(message: Record<string, unknown>, onReply: (r: Reply) => void) {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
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

export const playInWorker = (seed: number, bot: Bot) =>
  once({ type: 'match', seed, bot }, (r) => r.result);
export const playManyInWorker = (first: number, count: number, bot: Bot) =>
  once({ type: 'many', first, count, bot }, (r) => r.points);

export function askWhatIf(seed: number, settings: Settings, onRows: (s: WhatIfState) => void) {
  waiting.delete(lastWhatIf); // forget the older question
  lastWhatIf = send({ type: 'whatif', seed, settings }, (r) => r.whatif && onRows(r.whatif));
}
