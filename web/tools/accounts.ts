// Signs in made-up people and checks accounts, saved work, profiles and classes, including what a stranger must not be able to do.
// Start `npm run accounts:server`, wait until it is ready, then run `npm run accounts`. It uses the database in .env.local and
// removes its people at the end.
import { neon } from '@neondatabase/serverless';
import { START } from '../src/bot';
const B = 'http://localhost:3218', sql = neon(process.env.DATABASE_URL!);
let bad = 0;
const ok = (name: string, yes: unknown, more: unknown = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', name, yes ? '' : more); };
class Person {
  jar = new Map<string, string>();
  constructor(readonly who: string) {}
  async go(path: string, method = 'GET', body?: unknown, extra: Record<string, string> = {}) {
    const r = await fetch(path.startsWith('http') ? path : B + path, { method, redirect: 'manual', body: body === undefined ? undefined : JSON.stringify(body),
      headers: { origin: B, ...(body !== undefined && { 'content-type': 'application/json' }), cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join('; '), ...extra } });
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'), i = kv.indexOf('='); if (/max-age=0/i.test(c) || !kv.slice(i + 1)) this.jar.delete(kv.slice(0, i)); else this.jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch {}
    return { status: r.status, data, text, to: r.headers.get('location') ?? '' };
  }
  async signIn(way: 'github' | 'google', code = this.who) {
    const s = await this.go('/api/auth/sign-in/social', 'POST', { provider: way, callbackURL: '/me', errorCallbackURL: '/sign-in' });
    const state = new URL(s.data.url).searchParams.get('state');
    return { url: s.data.url as string, state, r: await this.go(`/api/auth/callback/${way}?code=${code}&state=${state}`) };
  }
}
const bot = (s: object) => ({ kind: 'settings', settings: { ...START, ...s } });
const alice = new Person('alice'), bob = new Person('bob'), carol = new Person('carol'), guest = new Person('guest');
const uid = async (w: string) => (await sql`select id, name, image from users where email = ${w + '@example.test'}`)[0];

// Guest work, then sign in
ok('guest enters the league', (await alice.go('/api/league', 'POST', { name: 'Test Alice bot', bot: bot({ push: 3 }) })).status === 200);
ok('guest has the visitor cookie', alice.jar.has('chronos_owner'));
const a = await alice.signIn('github');
ok('redirect address', new URL(a.url).searchParams.get('redirect_uri') === `${B}/api/auth/callback/github`, a.url);
ok('signed in, sent to /me', a.r.status === 302 && a.r.to.endsWith('/me'), [a.r.status, a.r.to, a.r.text.slice(0, 200)]);
const A = await uid('alice');
ok('name tidied, no photo', A?.name === 'Test alice b' && A.image === null, A);
ok('league bot moved into the account', (await sql`select 1 from bots where owner = ${'user:' + A.id} and name = 'Test Alice bot'`).length === 1);
ok('visitor cookie gone', !alice.jar.has('chronos_owner'));
const [acc] = await sql`select * from accounts where "userId" = ${A.id}`, [ses] = await sql`select * from sessions where "userId" = ${A.id}`;
ok('no provider keys stored', !acc.accessToken && !acc.refreshToken && !acc.idToken, acc);
ok('no address or browser stored', !ses.ipAddress && !ses.userAgent, ses);
// Attacks on signing in
const thief = new Person('thief');
ok('a stolen callback link does nothing', !(await thief.go(`/api/auth/callback/github?code=alice&state=${a.state}`)).to.endsWith('/me') && !thief.jar.has('chronos.session_token'));
const fresh = await alice.go('/api/auth/sign-in/social', 'POST', { provider: 'github', callbackURL: '/me' });
const st = new URL(fresh.data.url).searchParams.get('state');
await thief.go(`/api/auth/callback/github?code=thief&state=${st}`);
ok('someone else’s state is refused', !thief.jar.has('chronos.session_token'));
ok('no redirect to another site', (await guest.go('/api/auth/sign-in/social', 'POST', { provider: 'github', callbackURL: 'https://evil.test/x' })).status >= 400);
ok('no sign-in from another site', (await alice.go('/api/auth/sign-in/social', 'POST', { provider: 'github', callbackURL: '/me' }, { origin: 'https://evil.test' })).status >= 400);
for (const [m, p] of [['POST', '/update-user'], ['GET', '/list-sessions'], ['GET', '/get-session'], ['POST', '/sign-up/email'], ['POST', '/link-social'], ['POST', '/delete-user']])
  ok(`closed: ${p}`, (await alice.go('/api/auth' + p, m, m === 'POST' ? {} : undefined)).status === 404);
const un = new Person('x'); const u = await un.signIn('github', 'alice-unverified');
ok('an unverified email cannot take over', u.r.to.includes('error=') && !un.jar.has('chronos.session_token'), u.r.to);
const a2 = new Person('alice'); await a2.go('/api/league', 'POST', { name: 'Test Second bot', bot: bot({ push: 4 }) }); await a2.signIn('google');
ok('Google with the same email is the same account', (await sql`select count(*)::int n from users where email = 'alice@example.test'`)[0].n === 1 && (await sql`select 1 from accounts where "userId" = ${A.id}`).length === 2);
ok('the second league bot became a saved bot', (await sql`select 1 from saved_bots where user_id = ${A.id} and name = 'Test Second bot'`).length === 1
  && (await sql`select 1 from bots where name = 'Test Second bot'`).length === 0);
await bob.signIn('google'); await carol.signIn('github');
const BO = await uid('bob');
// Missions
ok('guest cannot save a mission', (await guest.go('/api/missions', 'POST', { mission: 'gap', bot: bot({}) })).status === 401);
ok('a failing bot is refused', (await bob.go('/api/missions', 'POST', { mission: 'gap', bot: bot({ distance: 5 }) })).status === 400);
ok('a bot that changes fixed settings is refused', (await bob.go('/api/missions', 'POST', { mission: 'gap', bot: bot({ distance: 2, push: 2 }) })).status === 400);
ok('a good bot counts', (await bob.go('/api/missions', 'POST', { mission: 'gap', bot: bot({}) })).status === 200);
// Saved bots
const saved = await bob.go('/api/bots', 'POST', { name: 'Test keep', bot: bot({}) });
await carol.go('/api/bots', 'DELETE', { id: saved.data.id });
ok('nobody else can delete a saved bot', (await sql`select 1 from saved_bots where id = ${saved.data.id}`).length === 1);
ok('guest cannot save a bot', (await guest.go('/api/bots', 'POST', { name: 'Test', bot: bot({}) })).status === 401);
// Profiles
ok('profile saved but closed', (await bob.go('/api/me', 'POST', { name: 'Test Bob', handle: 'test-bob', open: false })).status === 200);
ok('closed page shows nothing', !(await guest.go('/u/test-bob')).text.includes('Test Bob'));
await bob.go('/api/me', 'POST', { name: 'Test Bob', handle: 'test-bob', open: true });
const pub = (await guest.go('/u/test-bob')).text;
ok('open page shows the name and no email', pub.includes('Test Bob') && !pub.includes('bob@example.test') && !pub.includes(BO.id));
ok('same address refused', (await carol.go('/api/me', 'POST', { name: 'Test Carol', handle: 'TEST-bob', open: true })).status === 409);
ok('odd address refused', (await carol.go('/api/me', 'POST', { name: 'Test Carol', handle: '../me', open: true })).status === 400);
// Classes: alice teaches, bob joins, carol is a stranger
const made = await alice.go('/api/classes', 'POST', { name: 'Test class' }), id = made.data.id;
const code = (await sql`select code from classes where id = ${id}`)[0].code as string;
ok('teacher sees the code', (await alice.go(`/classes/${id}`)).text.includes(code));
ok('stranger sees nothing', !(await carol.go(`/classes/${id}`)).text.includes('Test class'));
ok('wrong code refused', (await bob.go('/api/classes/join', 'POST', { code: 'AAAAAAA', name: 'Bobby' })).status === 404);
ok('bob joins, in small letters', (await bob.go('/api/classes/join', 'POST', { code: code.toLowerCase(), name: 'Test Bobby' })).data?.id === id);
const seen = (await bob.go(`/classes/${id}`)).text;
ok('member sees the class but not the code or emails', seen.includes('Test Bobby') && !seen.includes(code) && !seen.includes('@example.test'));
ok('same name refused', (await carol.go('/api/classes/join', 'POST', { code, name: 'test bobby' })).status === 409);
await carol.go('/api/classes/join', 'POST', { code, name: 'Test Carol' });
ok('member cannot remove another', (await carol.go('/api/classes/leave', 'POST', { id, member: BO.id })).status === 403);
ok('member cannot delete the class', (await bob.go('/api/classes', 'DELETE', { id })).status === 403);
ok('member cannot change the code', (await bob.go('/api/classes/code', 'POST', { id })).status === 403);
ok('teacher removes carol', (await alice.go('/api/classes/leave', 'POST', { id, member: (await uid('carol')).id })).status === 200);
const next = await alice.go('/api/classes/code', 'POST', { id });
ok('the old code stops working', (await carol.go('/api/classes/join', 'POST', { code, name: 'Test Carol' })).status === 404 && next.data.code !== code);
ok('guest is sent to sign in', (await guest.go('/me')).text.includes('/sign-in') || (await guest.go('/me')).to.includes('/sign-in'));
// Leaving
const old = new Map(carol.jar); await carol.go('/api/auth/sign-out', 'POST', {}); carol.jar = old;
ok('an old cookie is dead after signing out', (await carol.go('/api/bots', 'POST', { name: 'Test', bot: bot({}) })).status === 401);
await carol.signIn('github');
const ids = [A.id, BO.id, (await uid('carol')).id], owners = ids.map((i) => 'user:' + i);
for (const p of [alice, bob, carol]) ok(`${p.who} deletes the account`, (await p.go('/api/me', 'DELETE', {})).status === 200);
const left = await sql`select (select count(*) from users where id = any(${ids}))::int users, (select count(*) from sessions where "userId" = any(${ids}))::int sessions,
  (select count(*) from accounts where "userId" = any(${ids}))::int accounts, (select count(*) from profiles where user_id = any(${ids}))::int profiles,
  (select count(*) from passes where user_id = any(${ids}))::int passes, (select count(*) from saved_bots where user_id = any(${ids}))::int saved,
  (select count(*) from classes where user_id = any(${ids}))::int classes, (select count(*) from class_members where user_id = any(${ids}))::int members,
  (select count(*) from bots where owner = any(${owners}))::int bots, (select count(*) from daily_scores where owner = any(${owners}))::int daily`;
ok('nothing is left', Object.values(left[0]).every((n) => n === 0), left[0]);
console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
