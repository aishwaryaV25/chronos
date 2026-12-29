import { randomBytes } from 'node:crypto';
import { db } from './db';
import { ownerOf } from './sha';

/** Moves a visitor's bot, scores and traps into their account. If both have one, the account's own stays. */
export async function claim(guest: string, userId: string) {
  const sql = db(), me = ownerOf(userId);
  await sql.transaction([
    // Only one bot can be in the league. The other one is kept as a saved bot.
    sql`insert into saved_bots (id, user_id, name, bot) select ${randomBytes(8).toString('hex')}, ${userId}, name, bot from bots
      where owner = ${guest} and exists (select 1 from bots where owner = ${me})`,
    sql`delete from bots where owner = ${guest} and exists (select 1 from bots where owner = ${me})`,
    sql`update bots set owner = ${me} where owner = ${guest}`,
    sql`insert into daily_scores (day, owner, name, bot, points, place, created_at)
      select day, ${me}, name, bot, points, place, created_at from daily_scores where owner = ${guest}
      on conflict (day, owner) do update set name = excluded.name, bot = excluded.bot, points = excluded.points, place = excluded.place
        where excluded.points > daily_scores.points`,
    sql`delete from daily_scores where owner = ${guest}`,
    sql`update traps set owner = ${me} where owner = ${guest}`,
  ]);
}
