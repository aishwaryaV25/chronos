import { useSyncExternalStore } from 'react';
import { cleanBot, type Bot } from '../bot';
import { missionOf } from '../missions';

/** The bots that passed, kept in this browser. With an account they are also on the server. */
export type Passed = Record<string, Bot>;
const KEY = 'chronos-missions', WHOSE = 'chronos-missions-of', NONE: Passed = {};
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
function write(all: Passed, whose?: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
    if (whose) localStorage.setItem(WHOSE, whose);
  } catch { return; }
  watching.forEach((tell) => tell());
}
export const keepPassed = (id: string, bot: Bot) => write({ ...read(), [id]: bot });
/** Brings an account's missions into this browser. On a shared computer, nobody gets what another person did. */
export function adopt(user: string, have: Passed) {
  let whose: string | null = null;
  try { whose = localStorage.getItem(WHOSE); } catch { return; }
  const mine = whose === null || whose === user ? read() : NONE;
  if (whose !== user || Object.keys(have).some((id) => !mine[id])) write({ ...mine, ...have }, user);
}
/** What this browser holds for this account. Null after signing out. */
export function passedBy(user: string): Passed | null {
  try { return localStorage.getItem(WHOSE) === user ? read() : null; } catch { return null; }
}
export function forgetMissions() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(WHOSE); } catch { return; }
  watching.forEach((tell) => tell());
}
export const usePassed = () => useSyncExternalStore(watch, read, () => NONE);
