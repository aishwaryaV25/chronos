import { randomBytes, randomInt } from 'node:crypto';
import { missionOf } from '../missions';
import { db } from './db';
import { taken } from './people';
import type { User } from './session';
import { Refusal } from './visitor';

const MOST_CLASSES = 20, MOST_MEMBERS = 300;
// No letters that look like numbers, because people copy these from a whiteboard.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 7 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
export const cleanCode = (x: unknown) => (typeof x === 'string' ? x : '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

export type ClassCard = { id: string; name: string; members: number; mine: boolean };
export async function classesOf(userId: string): Promise<ClassCard[]> {
  return (await db()`select c.id, c.name, c.user_id = ${userId} as mine,
    (select count(*)::int from class_members m where m.class_id = c.id) as members from classes c
    where c.user_id = ${userId} or exists (select 1 from class_members m where m.class_id = c.id and m.user_id = ${userId})
    order by c.created_at desc`) as ClassCard[];
}
export async function makeClass(user: User, name: string) {
  const id = randomBytes(8).toString('hex');
  const rows = await db()`insert into classes (id, user_id, name, code) select ${id}, ${user.id}, ${name}, ${newCode()}
    where (select count(*) from classes where user_id = ${user.id}) < ${MOST_CLASSES} returning id`;
  if (!rows.length) throw new Refusal(`You already run ${MOST_CLASSES} classes. Delete one first.`);
  return { id };
}
export async function deleteClass(user: User, id: string) {
  const rows = await db()`delete from classes where id = ${id} and user_id = ${user.id} returning id`;
  if (!rows.length) throw new Refusal('You do not run this class.', 403);
}
/** The old code stops working. Everyone who joined stays. */
export async function changeCode(user: User, id: string) {
  const rows = await db()`update classes set code = ${newCode()} where id = ${id} and user_id = ${user.id} returning code`;
  if (!rows.length) throw new Refusal('You do not run this class.', 403);
  return { code: rows[0].code as string };
}
export async function classBehind(code: string): Promise<{ id: string; name: string } | null> {
  const [r] = await db()`select id, name from classes where code = ${cleanCode(code)}`;
  return (r as { id: string; name: string } | undefined) ?? null;
}
export async function join(user: User, code: string, name: string) {
  const found = await classBehind(code);
  if (!found) throw new Refusal('No class has this code. Check it with your teacher.', 404);
  try {
    const rows = await db()`insert into class_members (class_id, user_id, name) select ${found.id}, ${user.id}, ${name}
      where (select count(*) from class_members where class_id = ${found.id}) < ${MOST_MEMBERS}
      on conflict (class_id, user_id) do update set name = excluded.name returning class_id`;
    if (!rows.length) throw new Refusal('This class is full.');
  } catch (e) {
    if (taken(e)) throw new Refusal('Someone in this class already uses that name.', 409);
    throw e;
  }
  return { id: found.id };
}
/** Members can leave. The person who runs the class can also remove someone. */
export async function leave(user: User, id: string, member: string) {
  const rows = await db()`delete from class_members m using classes c where c.id = m.class_id and m.class_id = ${id}
    and m.user_id = ${member} and (m.user_id = ${user.id} or c.user_id = ${user.id}) returning m.user_id`;
  if (!rows.length) throw new Refusal('That did not work. Reload the page and try again.', 403);
}

export type Member = { id: string; name: string; done: string[]; average: number | null; today: number | null; me: boolean };
export type ClassPage = { id: string; name: string; mine: boolean; code: string | null; teacher: string; members: Member[] };
/** Only for the person who runs the class and the people in it. */
export async function classPage(user: User, id: string): Promise<ClassPage | null> {
  const sql = db();
  const [[c], rows] = await Promise.all([
    sql`select c.id, c.name, c.code, c.user_id = ${user.id} as mine, u.name as teacher from classes c join users u on u.id = c.user_id
      where c.id = ${id} and (c.user_id = ${user.id}
        or exists (select 1 from class_members m where m.class_id = c.id and m.user_id = ${user.id}))`,
    sql`select m.user_id as id, m.name, array(select mission from passes p where p.user_id = m.user_id) as done,
      (select s.average from bots b join scores s on s.bot_id = b.id and s.bot_hash = b.bot_hash
        where b.owner = 'user:' || m.user_id and s.day = (now() at time zone 'utc')::date and s.error is null) as average,
      (select d.points from daily_scores d where d.owner = 'user:' || m.user_id and d.day = (now() at time zone 'utc')::date) as today
      from class_members m where m.class_id = ${id}`,
  ]);
  if (!c) return null;
  const members = rows.map((r): Member => ({ id: r.id, name: r.name, done: r.done.filter(missionOf), average: r.average, today: r.today,
    me: r.id === user.id }));
  members.sort((a, b) => b.done.length - a.done.length || (b.average ?? -1e9) - (a.average ?? -1e9) || a.name.localeCompare(b.name));
  return { id: c.id, name: c.name, mine: c.mine, code: c.mine ? c.code : null, teacher: c.teacher, members };
}
