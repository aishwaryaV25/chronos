import { randomBytes } from 'node:crypto';
import type { Bot } from '../bot';
import { playPoints } from '../runner';
import { fate, TRAP_COST } from '../traps';
import { db } from './db';
import { engine } from './engine';
import { getDay, playRound, table } from './league';
import { sha } from './sha';
import { Refusal } from './visitor';

const NEWEST = 40;        // only the newest traps are played, so the work stays small
const EACH = 3;           // traps per visitor
const SLOWEST = 5_000;    // milliseconds for one bot in one trap

export type TrapRow = { id: string; name: string; events: number[]; target: string; mine: boolean;
  caught: number; made: number; played: number };
export type SurvivorRow = { name: string; bot: Bot; house: boolean; mine: boolean; caught: number; made: number; played: number };

/** Today's league, best first. On a new day the house bots play before the page is shown. */
export async function standings(me: string | null) {
  const day = await getDay();
  const now = await table(day, me);
  if (now.entries.length) return now.entries;
  await playRound(10_000);
  return (await table(day, me)).entries;
}

/** Null means the bot's code broke in this market. */
async function play(bot: Bot, events: number[]): Promise<number | null> {
  try {
    return await playPoints(await engine(), 0, bot, { events, stopAt: Date.now() + SLOWEST });
  } catch {
    return null;
  }
}
const active = () => db()`select id from traps order by created_at desc limit ${NEWEST}`.then((r) => r.map((x) => x.id as string));

/** Sends every league bot into every trap it has not seen. Stops early, and the next visit carries on. */
export async function playTraps(limitMs = 40_000): Promise<void> {
  const until = Date.now() + limitMs, ids = await active();
  while (Date.now() < until) {
    const rows = await db()`select t.id as trap, t.events, b.id, b.bot, b.bot_hash from traps t cross join bots b
      left join trap_scores s on s.trap_id = t.id and s.bot_id = b.id and s.bot_hash = b.bot_hash
      where t.id = any(${ids}) and s.bot_id is null limit 60`;
    if (!rows.length) return;
    const done = [];
    for (const r of rows) {
      if (Date.now() > until) break;
      done.push({ trap: r.trap, bot: r.id, hash: r.bot_hash, points: await play(r.bot, r.events) });
    }
    // Saves nothing for a bot or a trap that was removed or replaced in the meantime.
    await db()`insert into trap_scores (trap_id, bot_id, bot_hash, points)
      select t.id, b.id, b.bot_hash, x.points
      from jsonb_to_recordset(${JSON.stringify(done)}::jsonb) as x(trap text, bot text, hash text, points double precision)
      join traps t on t.id = x.trap join bots b on b.id = x.bot and b.bot_hash = x.hash
      on conflict (trap_id, bot_id) do update set bot_hash = excluded.bot_hash, points = excluded.points`;
  }
}

export async function trapTables(me: string | null): Promise<{ traps: TrapRow[]; survivors: SurvivorRow[]; waiting: number }> {
  const sql = db(), ids = await active();
  if (!ids.length) return { traps: [], survivors: [], waiting: 0 };
  const [traps, scores, bots] = await Promise.all([
    sql`select id, name, events, target_name, owner, created_at from traps where id = any(${ids})`,
    sql`select s.trap_id, s.bot_id, s.points from trap_scores s join bots b on b.id = s.bot_id and b.bot_hash = s.bot_hash
      where s.trap_id = any(${ids})`,
    sql`select id, name, bot, house, owner from bots`,
  ]);
  const count = (list: typeof scores) => {
    const fates = list.map((s) => fate(s.points));
    return { played: list.length, caught: fates.filter((f) => f === 'caught').length, made: fates.filter((f) => f === 'made').length };
  };
  return {
    traps: traps.map((t): TrapRow => ({ id: t.id, name: t.name, events: t.events, target: t.target_name, mine: t.owner === me,
      ...count(scores.filter((s) => s.trap_id === t.id)) }))
      .sort((a, b) => b.caught - a.caught || a.events.length - b.events.length || a.name.localeCompare(b.name)),
    survivors: bots.map((b): SurvivorRow => ({ name: b.name, bot: b.bot, house: b.house, mine: b.owner === me,
      ...count(scores.filter((s) => s.bot_id === b.id)) })).filter((b) => b.played)
      .sort((a, b) => b.made - a.made || a.caught - b.caught || a.name.localeCompare(b.name)).slice(0, 50),
    waiting: ids.length * bots.length - scores.length,
  };
}

/** The server plays the trap itself. It must catch the leader, and somebody must make money in it. */
export async function setTrap(owner: string, name: string, events: number[], target: string) {
  const sql = db(), league = await standings(owner), leader = league[0];
  if (!leader) throw new Refusal('The league is still playing. Try again in a minute.', 409);
  if (leader.id !== target) throw new Refusal(`${leader.name} leads the league now. Reload the page and aim at that bot.`, 409);
  const points = await play(leader.bot, events);
  if (fate(points) !== 'caught')
    throw new Refusal(`${leader.name} must lose at least ${TRAP_COST} points in your market. That did not happen.`);
  let fair = false;
  const until = Date.now() + 20_000;
  // Settings bots first: they are quick, and one winner is enough.
  for (const b of league.slice(1).sort((a, z) => Number(a.bot.kind === 'code') - Number(z.bot.kind === 'code'))) {
    if (Date.now() > until) break;
    if ((fair = fate(await play(b.bot, events)) === 'made')) break;
  }
  if (!fair) throw new Refusal('No bot in the league makes money in your market, so it is not a fair trap.');
  const id = randomBytes(6).toString('hex');
  // Counting and adding happen in one statement, so nobody can get past the limit by pressing twice.
  const [row] = await sql`insert into traps (id, owner, name, events, events_hash, target_name)
    select ${id}, ${owner}, ${name}, ${JSON.stringify(events)}, ${sha(String(events))}, ${leader.name}
      where (select count(*) from traps where owner = ${owner}) < ${EACH}
    on conflict (events_hash) do nothing returning id`;
  if (!row) {
    const [{ n }] = await sql`select count(*)::int as n from traps where owner = ${owner}`;
    throw new Refusal(n >= EACH ? `You already have ${EACH} traps. Remove one first.` : 'Somebody already set exactly this trap.', 409);
  }
  await playTraps(15_000);
  const mine = (await trapTables(owner)).traps.find((t) => t.id === id);
  return { id, caught: mine?.caught ?? 1, played: mine?.played ?? 1 };
}

export const removeTrap = (owner: string, id: string) => db()`delete from traps where id = ${id} and owner = ${owner}`;
