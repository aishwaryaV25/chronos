import { attachDatabasePool } from '@vercel/functions';
import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { createHmac } from 'node:crypto';
import { Pool } from 'pg';
import { claim } from './claim';
import { tidyName } from './names';
import { COOKIE, sha } from './sha';

/** The sign-in buttons whose keys are set. Without any, the site works as if there were no accounts. */
export type Provider = 'google' | 'github';
export function providers(): Provider[] {
  const e = process.env;
  if (!e.DATABASE_URL) return [];
  return [...(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET ? ['google' as const] : []),
    ...(e.GITHUB_CLIENT_ID && e.GITHUB_CLIENT_SECRET ? ['github' as const] : [])];
}

export function options(pool: Pool) {
  const e = process.env, on = providers(), host = e.VERCEL_PROJECT_PRODUCTION_URL;
  return {
    database: pool,
    baseURL: e.VERCEL_ENV === 'production' && host ? `https://${host}` : e.BETTER_AUTH_URL,
    // Whoever has the database address can read every session anyway, so it can also be the secret.
    secret: e.BETTER_AUTH_SECRET ?? createHmac('sha256', e.DATABASE_URL!).update('chronos sign-in').digest('hex'),
    socialProviders: {
      ...(on.includes('google') && { google: { clientId: e.GOOGLE_CLIENT_ID!, clientSecret: e.GOOGLE_CLIENT_SECRET!, prompt: 'select_account' as const } }),
      ...(on.includes('github') && { github: { clientId: e.GITHUB_CLIENT_ID!, clientSecret: e.GITHUB_CLIENT_SECRET! } }),
    },
    user: { modelName: 'users' },
    session: { modelName: 'sessions', expiresIn: 60 * 60 * 24 * 30 },
    account: { modelName: 'accounts', updateAccountOnSignIn: false },
    verification: { modelName: 'verifications' },
    rateLimit: { enabled: false }, // the route counts for itself, without storing addresses
    advanced: { cookiePrefix: 'chronos', ipAddress: { disableIpTracking: true } },
    onAPIError: { errorURL: '/sign-in' },
    telemetry: { enabled: false },
    // Keep only what signing in needs: no photo, no address, no browser, and no key to the visitor's Google or GitHub.
    databaseHooks: {
      user: { create: { before: async (user) => ({ data: { ...user, name: tidyName(user.name), image: null } }) } },
      session: { create: { before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }) } },
      account: { create: { before: async (account) => ({ data: { ...account, accessToken: null, refreshToken: null, idToken: null,
        accessTokenExpiresAt: null, refreshTokenExpiresAt: null } }) } },
    },
    hooks: {
      // What this browser made before signing in moves into the account.
      after: createAuthMiddleware(async (ctx) => {
        const user = ctx.context.newSession?.user, secret = ctx.getCookie(COOKIE);
        if (!ctx.path.startsWith('/callback/') || !user || !secret) return;
        await claim(sha(secret), user.id);
        ctx.setCookie(COOKIE, '', { path: '/', maxAge: 0 });
      }),
    },
  } satisfies BetterAuthOptions;
}

/** The driver wants us to say that it must check the server's certificate. */
export const address = (url: string) => url.replace('sslmode=require', 'sslmode=verify-full');
const make = () => {
  const pool = new Pool({ connectionString: address(process.env.DATABASE_URL!), max: 5 });
  attachDatabasePool(pool);
  return betterAuth(options(pool));
};
let made: ReturnType<typeof make> | undefined;
export const auth = () => (made ??= make());
