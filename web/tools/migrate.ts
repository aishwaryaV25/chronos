import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { botKey, START, type Bot } from '../src/bot';
import { sha } from '../src/server/sha';
// Creates the tables and the five house bots. Safe to run again.
const sql = neon(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!);
const text = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '');
for (const statement of text.split(';').map((s) => s.trim()).filter(Boolean)) await sql.query(statement);
const { LESSONS } = await import('../src/lessons');
for (const l of LESSONS) {
  const bot: Bot = { kind: 'settings', settings: { ...START, ...l.settings } };
  const name = `Like ${l.bot}`;
  await sql`insert into bots (id, owner, name, bot, bot_hash, house)
    values (${'house-' + l.bot.toLowerCase()}, ${'house:' + l.bot}, ${name}, ${JSON.stringify(bot)}, ${sha(botKey(bot))}, true)
    on conflict (id) do update set name = excluded.name, bot = excluded.bot, bot_hash = excluded.bot_hash`;
}
console.log('Tables and house bots are ready.');
