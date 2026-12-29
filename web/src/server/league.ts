import { randomBytes, randomInt } from 'node:crypto';
import { botKey, type Bot } from '../bot';
import { playMany, playMatch } from '../runner';
import { db } from './db';
import { engine } from './engine';
import { sha } from './sha';
import { Refusal } from './visitor';

export const LEAGUE_MARKETS = 100;
const SLOWEST = 40_000; // milliseconds for one bot

export type Day = { day: string; seed: number; first: number; salt: string; commitment: string };
export type Entry = {
  id: string; name: string; bot: Bot; house: boolean; average: number; low: number; high: number;
  /** In how many markets it beat the bot one place below, and whether that is more than luck. */
  wins: number | null; clear: boolean; same: boolean; mine: boolean;
};

const today = () => new Date().toISOString().slice(0, 10);

/** Today's markets. They are drawn once, by whoever comes first after midnight UTC. */
export async function getDay(): Promise<Day> {
  const sql = db(), day = today();
  const find = async () => (await sql`select day::text, seed, first, salt, commitment from days where day = ${day}`)[0] as Day | undefined;
  const found = await find();
  if (found) return found;
  const first = randomInt(1_000_000, 1_999_000_000), salt = randomBytes(16).toString('hex');
  await sql`insert into days (day, seed, first, salt, commitment)
    values (${day}, ${randomInt(1_000, 1_000_000)}, ${first}, ${salt}, ${sha(`${day}:${first}:${salt}`)})
    on conflict do nothing`;
  await sql`delete from hits where slot < ${Math.floor(Date.now() / 1000 / 86_400) - 2} and key like 'day:%'`;
  return (await find())!;
}

const averageOf = (points: number[]) => points.reduce((a, b) => a + b, 0) / Math.max(1, points.length);

/** Plays today's hidden markets. A broken bot gives an error instead of points. */
async function play(day: Day, bot: Bot): Promise<{ points: number[]; error: string | null }> {
  try {
    const points = await playMany(await engine(), day.first, LEAGUE_MARKETS, bot, Date.now() + SLOWEST);
    return { points, error: null };
  } catch (e) {
    return { points: [], error: (e as Error).message.slice(0, 200) };
  }
}

// Saves nothing if the bot was replaced while it played.
const save = (day: Day, id: string, hash: string, points: number[], error: string | null) =>
  db()`insert into scores (day, bot_id, bot_hash, points, average, error)
    select ${day.day}, id, bot_hash, ${points}, ${averageOf(points)}, ${error} from bots
      where id = ${id} and bot_hash = ${hash}
    on conflict (day, bot_id) do update set bot_hash = excluded.bot_hash, points = excluded.points,
      average = excluded.average, error = excluded.error`;

/** Plays every bot that has no score for today. Stops early, and the next visit carries on. */
export async function playRound(limitMs = 45_000): Promise<void> {
  const until = Date.now() + limitMs, day = await getDay();
  while (Date.now() < until) {
    const rows = await db()`select b.id, b.bot, b.bot_hash from bots b
      left join scores s on s.bot_id = b.id and s.day = ${day.day} and s.bot_hash = b.bot_hash
      where s.bot_id is null order by b.house desc, random() limit 5`;
    if (!rows.length) return;
    for (const r of rows) {
      if (Date.now() > until) return;
      const { points, error } = await play(day, r.bot);
      await save(day, r.id, r.bot_hash, points, error);
    }
  }
}

export async function table(day: Day, me: string | null): Promise<{ entries: Entry[]; waiting: number }> {
  const sql = db();
  const [rows, [{ n }]] = await Promise.all([
    sql`select b.id, b.name, b.bot, b.house, b.owner, s.points, s.average from scores s
      join bots b on b.id = s.bot_id and b.bot_hash = s.bot_hash
      where s.day = ${day.day} and s.error is null order by s.average desc, b.created_at limit 200`,
    sql`select count(*)::int as n from bots b left join scores s
      on s.bot_id = b.id and s.day = ${day.day} and s.bot_hash = b.bot_hash where s.bot_id is null`,
  ]);
  const e = await engine();
  const entries = rows.map((r, i): Entry => {
    const mine: number[] = r.points, below: number[] | undefined = rows[i + 1]?.points;
    const wins = below ? mine.filter((p, k) => p > below[k]).length : null;
    return { id: r.id, name: r.name, bot: r.bot, house: r.house, average: r.average,
      low: Math.min(...mine), high: Math.max(...mine), wins,
      clear: wins !== null && e.holds_up(wins, LEAGUE_MARKETS, 1),
      same: !!below && mine.every((p, k) => p === below[k]), mine: r.owner === me };
  });
  return { entries, waiting: n };
}

/** The last finished day, with its secret, so anyone can check it. */
export async function lastRound(): Promise<(Day & { name: string; bot: Bot; average: number }) | null> {
  const [r] = await db()`select d.day::text, d.seed, d.first, d.salt, d.commitment, b.name, b.bot, s.average
    from days d join scores s on s.day = d.day and s.error is null
    join bots b on b.id = s.bot_id and b.bot_hash = s.bot_hash
    where d.day < ${today()} order by d.day desc, s.average desc limit 1`;
  return (r as (Day & { name: string; bot: Bot; average: number }) | undefined) ?? null;
}

const taken = (e: unknown) => (e as { code?: string }).code === '23505';

export async function enter(owner: string, name: string, bot: Bot) {
  const sql = db(), hash = sha(botKey(bot)), day = await getDay();
  const { points, error } = await play(day, bot); // play first: a broken bot never replaces a good one
  if (error) throw new Refusal(error);
  let row;
  try {
    [row] = await sql`insert into bots (id, owner, name, bot, bot_hash)
      values (${randomBytes(8).toString('hex')}, ${owner}, ${name}, ${JSON.stringify(bot)}, ${hash})
      on conflict (owner) do update set name = excluded.name, bot = excluded.bot, bot_hash = excluded.bot_hash
      returning id`;
  } catch (e) {
    if (taken(e)) throw new Refusal('That name is taken. Try another one.', 409);
    throw e;
  }
  await save(day, row.id, hash, points, null);
  const { entries } = await table(day, owner);
  return { average: averageOf(points), place: entries.findIndex((x) => x.mine) + 1, of: entries.length };
}

export async function postDaily(owner: string, name: string, bot: Bot) {
  const day = await getDay();
  let result;
  try {
    result = await playMatch(await engine(), day.seed, bot, { stopAt: Date.now() + SLOWEST });
  } catch (e) {
    throw new Refusal((e as Error).message);
  }
  const points = result.points[0];
  await db()`insert into daily_scores (day, owner, name, bot, points, place)
    values (${day.day}, ${owner}, ${name}, ${JSON.stringify(bot)}, ${points}, ${result.place})
    on conflict (day, owner) do update set name = excluded.name, bot = excluded.bot, points = excluded.points,
      place = excluded.place where excluded.points > daily_scores.points`;
  const [{ rank, best }] = await db()`select points as best, (select count(*)::int + 1 from daily_scores o
    where o.day = d.day and o.points > d.points) as rank from daily_scores d where day = ${day.day} and owner = ${owner}`;
  return { points, best, rank };
}

export async function dailyTable(day: Day, me: string | null) {
  const rows = await db()`select name, points, place, owner from daily_scores where day = ${day.day}
    order by points desc, created_at limit 20`;
  return rows.map((r) => ({ name: r.name as string, points: r.points as number, place: r.place as number, mine: r.owner === me }));
}
