import { cleanBot, validSeed, type Bot } from './bot';
import { cleanEvents } from './market';

/** `events` is only there for a small market made of a few events. Its seed says which market they
    came from, and is 0 if somebody built it by hand. */
export type Shared = { seed: number; bot: Bot; print: string; events?: number[] };

// The match goes after the # in the link, which browsers never send to a server.
export function toHash(match: Shared): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, ...match }));
  const text = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
  return `#m=${text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}
/** The address that opens a bot in the arena. */
export const openBot = (bot: Bot) => `/${toHash({ seed: 17, bot, print: '' })}`;
export function fromHash(hash: string): Shared | null {
  if (!hash.startsWith('#m=')) return null;
  try {
    const text = atob(hash.slice(3).replaceAll('-', '+').replaceAll('_', '/'));
    const m = JSON.parse(new TextDecoder().decode(Uint8Array.from(text, (c) => c.charCodeAt(0))));
    const bot = cleanBot(m.bot), events = m.events === undefined ? undefined : cleanEvents(m.events);
    return m.v === 1 && validSeed(m.seed) && typeof m.print === 'string' && bot && events !== null
      ? { seed: m.seed, bot, print: m.print, ...(events && { events }) } : null;
  } catch {
    return null;
  }
}
