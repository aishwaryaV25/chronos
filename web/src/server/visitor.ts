import { createHmac, randomUUID } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { db } from './db';
import { sha } from './sha';

const COOKIE = 'chronos_owner';

/** The visitor's secret, hashed. There are no accounts: whoever has the cookie owns the bot. */
export async function owner(create: true): Promise<string>;
export async function owner(create?: false): Promise<string | null>;
export async function owner(create = false): Promise<string | null> {
  const jar = await cookies();
  let secret = jar.get(COOKIE)?.value;
  if (!secret && create) {
    secret = randomUUID();
    jar.set(COOKIE, secret, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 365, path: '/' });
  }
  return secret ? sha(secret) : null;
}

/** Counts requests in the database. Addresses are stored only as a keyed hash. */
export async function allowed(what: string, max: number, seconds: number, everyone = false): Promise<boolean> {
  let who = 'everyone';
  if (!everyone) {
    const h = await headers();
    const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0] ?? 'local';
    who = createHmac('sha256', process.env.DATABASE_URL!).update(ip).digest('hex').slice(0, 24);
  }
  const slot = Math.floor(Date.now() / 1000 / seconds);
  const [row] = await db()`insert into hits (key, slot, n) values (${`${what}:${who}`}, ${slot}, 1)
    on conflict (key, slot) do update set n = hits.n + 1 returning n`;
  return row.n <= max;
}

export class Refusal extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

/** Reads a small JSON body, and turns every failure into a plain sentence. */
export function route(work: (body: Record<string, unknown>) => Promise<unknown>) {
  return async (request: Request): Promise<Response> => {
    try {
      const text = await request.text();
      if (text.length > 60_000) throw new Refusal('That is too long.', 413);
      let body: unknown;
      try { body = JSON.parse(text || '{}'); } catch { throw new Refusal('That request is not valid.'); }
      if (!body || typeof body !== 'object') throw new Refusal('That request is not valid.');
      return Response.json(await work(body as Record<string, unknown>));
    } catch (e) {
      if (e instanceof Refusal) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: 'The server had a problem. Please try again.' }, { status: 500 });
    }
  };
}

export function cleanName(x: unknown): string {
  const name = typeof x === 'string' ? x.trim().replace(/\s+/g, ' ') : '';
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,23}$/u.test(name))
    throw new Refusal('Use 2 to 24 letters or numbers for the name.');
  return name;
}
