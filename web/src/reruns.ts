import { LIMITS } from './bot';
import type { Engine, Settings } from './engine/chronos.js';

export type Row = { change: Partial<Settings>; gain: number; wins: number; holds: boolean };
export const MARKETS = 200;
const JUMP = { distance: 1, push: 2, follow: 1, size: 10 } as const;

// Every small change to one setting.
export function changes(now: Settings): Partial<Settings>[] {
  const list: Partial<Settings>[] = [];
  for (const key of ['distance', 'push', 'follow', 'size'] as const) {
    const { min, max } = LIMITS[key];
    for (const next of [Math.max(min, now[key] - JUMP[key]), Math.min(max, now[key] + JUMP[key])])
      if (next !== now[key]) list.push({ [key]: next });
  }
  list.push({ hold_place: !now.hold_place });
  return list;
}

/** The fewest wins that are not explained by luck when this many changes are tested. */
export function winsNeeded(engine: Engine, tested: number): number {
  for (let wins = MARKETS / 2; wins <= MARKETS; wins++)
    if (engine.holds_up(wins, MARKETS, tested)) return wins;
  return MARKETS;
}

export function points(engine: Engine, seed: number, settings: Settings, events?: number[]): number {
  const match = new engine.Match(seed, settings);
  if (events) match.use_events(events);
  match.finish();
  const p = match.points();
  match.delete();
  return p;
}

// Hands back one finished row at a time, so the page can fill in as it goes.
export function* whatIf(engine: Engine, seed: number, now: Settings, events?: number[]): Generator<Row | null> {
  const before = points(engine, seed, now, events);
  const other: number[] = [];
  for (let i = 0; i < MARKETS; i++) other.push(points(engine, 1001 + i, now));
  yield null;
  const list = changes(now);
  for (const change of list) {
    const next = { ...now, ...change };
    let wins = 0;
    for (let i = 0; i < MARKETS; i++) if (points(engine, 1001 + i, next) > other[i]) wins++;
    yield {
      change, wins,
      gain: points(engine, seed, next, events) - before,
      holds: engine.holds_up(wins, MARKETS, list.length),
    };
  }
}
