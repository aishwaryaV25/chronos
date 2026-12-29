import { cleanBot, validSeed, type Bot } from './bot';

export type Shared = { seed: number; bot: Bot; print: string };

// The match goes after the # in the link, which browsers never send to a server.
export function toHash(match: Shared): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, ...match }));
  const text = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
  return `#m=${text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}
export function fromHash(hash: string): Shared | null {
  if (!hash.startsWith('#m=')) return null;
  try {
    const text = atob(hash.slice(3).replaceAll('-', '+').replaceAll('_', '/'));
    const m = JSON.parse(new TextDecoder().decode(Uint8Array.from(text, (c) => c.charCodeAt(0))));
    const bot = cleanBot(m.bot);
    return m.v === 1 && validSeed(m.seed) && typeof m.print === 'string' && bot
      ? { seed: m.seed, bot, print: m.print } : null;
  } catch {
    return null;
  }
}
