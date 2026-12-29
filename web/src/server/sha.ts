import { createHash } from 'node:crypto';
export const sha = (text: string) => createHash('sha256').update(text).digest('hex');
/** Marks what a visitor without an account has made. */
export const COOKIE = 'chronos_owner';
export const ownerOf = (userId: string) => `user:${userId}`;
