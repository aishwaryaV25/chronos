import { useSyncExternalStore } from 'react';
import { cleanBot, type Bot } from '../bot';
import { missionOf } from '../missions';

/** The bots that passed, kept in this browser. */
export type Passed = Record<string, Bot>;
const KEY = 'chronos-missions', NONE: Passed = {};
let text: string | null = null, now: Passed = NONE;

function read(): Passed {
  let next: string | null = null;
  try { next = localStorage.getItem(KEY); } catch { /* storage is switched off */ }
  if (next === text) return now;
  text = next;
  now = {};
  try {
    for (const [id, bot] of Object.entries(JSON.parse(next ?? '{}'))) {
      const clean = cleanBot(bot);
      if (missionOf(id) && clean) now[id] = clean;
    }
  } catch { /* not ours, so start again */ }
  return now;
}
const watching = new Set<() => void>();
function watch(tell: () => void) {
  watching.add(tell);
  addEventListener('storage', tell);
  return () => { watching.delete(tell); removeEventListener('storage', tell); };
}
export function keepPassed(id: string, bot: Bot) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [id]: bot })); } catch { return; }
  watching.forEach((tell) => tell());
}
export const usePassed = () => useSyncExternalStore(watch, read, () => NONE);
