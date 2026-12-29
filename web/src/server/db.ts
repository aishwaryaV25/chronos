import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
let client: NeonQueryFunction<false, false> | undefined;
/** Made on first use, so the site still builds without a database. */
export function db() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set.');
  return (client ??= neon(process.env.DATABASE_URL));
}
