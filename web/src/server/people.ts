import { randomBytes } from 'node:crypto';
import type { Bot } from '../bot';
import { fits, mark, missionOf, type Mission } from '../missions';
import { db } from './db';
import { engine } from './engine';
import type { Provider } from './auth';
import { ownerOf } from './sha';
import type { User } from './session';
import { Refusal } from './visitor';

const newId = () => randomBytes(8).toString('hex');
export const taken = (e: unknown) => (e as { code?: string }).code === '23505';

/** The browser says a bot passed. The server plays every market again before it believes that. */
export async function pass(user: User, mission: Mission, bot: Bot) {
  if (!fits(mission, bot)) throw new Refusal('This bot changes something the mission keeps fixed.');
  let passed = false;
  try {
    for await (const m of mark(await engine(), mission, bot, Date.now() + 50_000)) passed = m.passed;
  } catch (e) {
    throw new Refusal((e as Error).message);
  }
  if (!passed) throw new Refusal('This bot does not reach the goal of the mission.');
  await db()`insert into passes (user_id, mission, bot) values (${user.id}, ${mission.id}, ${JSON.stringify(bot)})
    on conflict (user_id, mission) do update set bot = excluded.bot`;
}
export async function passesOf(userId: string): Promise<Record<string, Bot>> {
  const rows = await db()`select mission, bot from passes where user_id = ${userId} order by created_at`;
  return Object.fromEntries(rows.filter((r) => missionOf(r.mission)).map((r) => [r.mission, r.bot]));
}

export type Saved = { id: string; name: string; bot: Bot };
const MOST_SAVED = 50;
export const savedBots = async (userId: string) =>
  (await db()`select id, name, bot from saved_bots where user_id = ${userId} order by created_at desc, id`) as Saved[];
export async function saveBot(user: User, name: string, bot: Bot) {
  const id = newId();
  const rows = await db()`insert into saved_bots (id, user_id, name, bot) select ${id}, ${user.id}, ${name}, ${JSON.stringify(bot)}
    where (select count(*) from saved_bots where user_id = ${user.id}) < ${MOST_SAVED} returning id`;
  if (!rows.length) throw new Refusal(`You already have ${MOST_SAVED} saved bots. Delete one first.`);
  return { id };
}

export type Profile = { handle: string | null; open: boolean; signsInWith: Provider[] };
export async function profileOf(userId: string): Promise<Profile> {
  const [r] = await db()`select p.handle, coalesce(p.open, false) as open,
    array(select distinct "providerId" from accounts where "userId" = ${userId} order by 1) as ways
    from users u left join profiles p on p.user_id = u.id where u.id = ${userId}`;
  return { handle: r?.handle ?? null, open: r?.open ?? false, signsInWith: r?.ways ?? [] };
}
export async function saveProfile(user: User, name: string, handle: string | null, open: boolean) {
  if (open && !handle) throw new Refusal('Choose an address for your public page.');
  const sql = db();
  try {
    await sql.transaction([
      sql`insert into profiles (user_id, handle, open) values (${user.id}, ${handle}, ${open})
        on conflict (user_id) do update set handle = excluded.handle, open = excluded.open`,
      sql`update users set name = ${name}, "updatedAt" = now() where id = ${user.id}`,
    ]);
  } catch (e) {
    if (taken(e)) throw new Refusal('That address is taken. Try another one.', 409);
    throw e;
  }
}
/** Someone's public page. Nothing is shown until they switch it on. */
export async function openProfile(handle: string): Promise<{ id: string; name: string } | null> {
  const [r] = await db()`select u.id, u.name from profiles p join users u on u.id = p.user_id where p.handle = ${handle} and p.open`;
  return (r as { id: string; name: string } | undefined) ?? null;
}

export type LeagueDay = { day: string; average: number; place: number; of: number };
export type League = { name: string; bot: Bot; days: LeagueDay[] };
/** Up to 60 days of someone's bot in the league, oldest first. */
export async function leagueOf(userId: string): Promise<League | null> {
  const owner = ownerOf(userId);
  const [bots, days] = await Promise.all([
    db()`select name, bot from bots where owner = ${owner}`,
    db()`select r.day::text, r.average, r.place::int, r.of::int from (
      select s.day, s.average, s.bot_id, rank() over (partition by s.day order by s.average desc) as place,
        count(*) over (partition by s.day) as of from scores s where s.error is null) r
      join bots b on b.id = r.bot_id where b.owner = ${owner} order by r.day desc limit 60`,
  ]);
  return bots[0] ? { name: bots[0].name, bot: bots[0].bot, days: days.reverse() as LeagueDay[] } : null;
}

/** Removes the account and everything that belongs to it. */
export async function forget(user: User) {
  const sql = db(), me = ownerOf(user.id);
  await sql.transaction([
    sql`delete from bots where owner = ${me}`,
    sql`delete from daily_scores where owner = ${me}`,
    sql`delete from traps where owner = ${me}`,
    sql`delete from hits where key like ${`%:${me}`}`,
    sql`delete from users where id = ${user.id}`, // takes the sessions, missions, saved bots and classes with it
  ]);
}
