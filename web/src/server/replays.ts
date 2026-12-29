import { cache } from 'react';
import { botKey, type Bot } from '../bot';
import { playMatch } from '../runner';
import { db } from './db';
import { engine } from './engine';
import { sha } from './sha';
import { Refusal } from './visitor';

export type Replay = { id: string; seed: number; bot: Bot; points: number; place: number;
  fingerprint: string; names: string[]; curves: number[][]; events: number[] | null };

/** The server plays the match itself, so a shared result can never be made up. */
export async function saveReplay(seed: number, bot: Bot, events: number[] | null): Promise<string> {
  const key = `${seed}:${botKey(bot)}${events ? `:${events}` : ''}`;
  const id = Buffer.from(sha(key), 'hex').toString('base64url').replace(/[-_]/g, '').slice(0, 10);
  if ((await db()`select 1 from replays where id = ${id}`).length) return id;
  let r;
  try {
    r = await playMatch(await engine(), seed, bot, { stopAt: Date.now() + 20_000, events: events ?? undefined });
  } catch (e) {
    throw new Refusal((e as Error).message);
  }
  const curves = r.curves.map((c) => c.filter((_, i) => i % 6 === 0).map((p) => Math.round(p * 10) / 10));
  await db()`insert into replays (id, seed, bot, points, place, fingerprint, names, curves, events)
    values (${id}, ${seed}, ${JSON.stringify(bot)}, ${r.points[0]}, ${r.place}, ${r.fingerprint},
      ${JSON.stringify(r.names)}, ${JSON.stringify(curves)}, ${events && JSON.stringify(events)}) on conflict do nothing`;
  return id;
}

export const getReplay = cache(async (id: string): Promise<Replay | null> => {
  if (!/^[A-Za-z0-9]{6,12}$/.test(id)) return null;
  const [r] = await db()`select id, seed, bot, points, place, fingerprint, names, curves, events from replays where id = ${id}`;
  return (r as Replay | undefined) ?? null;
});
