/** One thing that happens in a market. Prices move in 1/256 ticks, the rest are shares. */
export type MarketEvent = { step: number; kind: 0 | 1 | 2; value: number };
export const PRICE = 0, BUYS = 1, SELLS = 2;
export const TICK = 256, STEPS = 600;
/** The most that one step of a real market can do: drift 396 + wobble 423 + jump 3584, rounded up. */
export const MAX_MOVE = 18 * TICK, MAX_SHARES = 40;

export const flat = (list: MarketEvent[]) => list.flatMap((e) => [e.step, e.kind, e.value]);
export function unflat(n: ArrayLike<number>): MarketEvent[] {
  const list: MarketEvent[] = [];
  for (let i = 0; i + 2 < n.length; i += 3) list.push({ step: n[i], kind: n[i + 1] as 0 | 1 | 2, value: n[i + 2] });
  return list;
}
/** In the order the exchange sees them: at each step the trader comes first, then the price moves. */
export const inOrder = (list: MarketEvent[]) =>
  [...list].sort((a, b) => a.step - b.step || Number(a.kind === PRICE) - Number(b.kind === PRICE));

/** Checks events from a link or a request. Every one must be something a real market could do. */
export function cleanEvents(x: unknown, most = 80): number[] | null {
  if (!Array.isArray(x) || !x.length || x.length % 3 || x.length > most * 3 || !x.every((n) => Number.isInteger(n))) return null;
  const list = inOrder(unflat(x));
  const seen = new Set<string>();
  for (const { step, kind, value } of list) {
    const spot = `${step}:${kind === PRICE}`; // one price move and one trader at each step
    if (step < 0 || step >= STEPS || seen.has(spot)) return null;
    seen.add(spot);
    if (kind === PRICE ? value === 0 || Math.abs(value) > MAX_MOVE
      : (kind !== BUYS && kind !== SELLS) || value < 10 || value > MAX_SHARES || value % 10) return null;
  }
  return flat(list);
}
/** The same events, each with the fair price before and after it, counted from the start in ticks. */
export function withPrices(list: MarketEvent[]) {
  let price = 0;
  const out: (MarketEvent & { before: number; after: number })[] = [];
  for (const e of list) {
    const before = price;
    if (e.kind === PRICE) price += e.value / TICK;
    out.push({ ...e, before, after: price });
  }
  return out;
}
/** "the price falls 9.5" or "someone buys 30 shares" */
export function inWords({ kind, value }: MarketEvent): string {
  if (kind !== PRICE) return `someone ${kind === BUYS ? 'buys' : 'sells'} ${value} shares`;
  const size = Math.abs(value) / TICK;
  return `the price ${value > 0 ? (size >= 5 ? 'jumps' : 'rises') : 'falls'} ${size.toFixed(1)}`;
}
