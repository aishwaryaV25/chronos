import type { Settings } from './engine/chronos.js';

export type Bot =
  | { kind: 'settings'; settings: Settings }
  | { kind: 'code'; source: string };

export const START: Settings = { distance: 2, push: 0, follow: 0, size: 30, hold_place: false };
export const LIMITS = {
  distance: { min: 1, max: 6, step: 1 },
  push: { min: 0, max: 6, step: 1 },
  follow: { min: 0, max: 4, step: 1 },
  size: { min: 10, max: 60, step: 10 },
} as const;
export const MAX_SOURCE = 20_000;
export const MAX_SEED = 2_000_000_000;

export const validSeed = (x: unknown): x is number =>
  Number.isInteger(x) && (x as number) >= 0 && (x as number) <= MAX_SEED;

/** Turns anything from a link or a request into a safe bot, or null. */
export function cleanBot(x: unknown): Bot | null {
  const b = x as { kind?: unknown; source?: unknown; settings?: Record<string, unknown> } | null;
  if (b?.kind === 'code')
    return typeof b.source === 'string' && b.source.length > 0 && b.source.length <= MAX_SOURCE
      ? { kind: 'code', source: b.source } : null;
  if (b?.kind !== 'settings' || !b.settings || typeof b.settings.hold_place !== 'boolean') return null;
  const settings = { hold_place: b.settings.hold_place } as Settings;
  for (const key of ['distance', 'push', 'follow', 'size'] as const) {
    const n = b.settings[key];
    if (!Number.isInteger(n) || (n as number) < LIMITS[key].min || (n as number) > LIMITS[key].max) return null;
    settings[key] = n as number;
  }
  return { kind: 'settings', settings };
}

/** One spelling for each bot, so the same bot always gets the same link. */
export function botKey(bot: Bot): string {
  if (bot.kind === 'code') return `code:${bot.source}`;
  const { distance, push, follow, size, hold_place } = bot.settings;
  return `settings:${distance},${push},${follow},${size},${hold_place}`;
}
export const sameBot = (a: Bot, b: Bot) => botKey(a) === botKey(b);

/** The code editor starts from the sliders, so nobody faces an empty page. */
export function asCode(s: Settings): string {
  return `// You see the market once per step.
// Answer with two prices.
function onStep(m) {
  // Sell off what you hold:
  const push = ${s.push};
  // Follow recent buying and selling:
  const follow = ${s.follow};
  const centre = m.fair
    - (push * m.position) / 100
    + follow * m.flow;
  return {
    bid: Math.floor(centre - ${s.distance}),
    ask: Math.ceil(centre + ${s.distance}),
    size: ${s.size},${s.hold_place ? `
    keep: 1, // hold your place in the queue` : ''}
  };
}
`;
}
