export type Settings = {
  distance: number;
  push: number;
  follow: number;
  size: number;
  hold_place: boolean;
};
export type View = {
  step: number;
  fair: number;
  position: number;
  flow: number;
  bestBid: number | null;
  bestAsk: number | null;
};
/** Everything needed to rewind a match. Only there after keep_tape(). */
export type Tape = {
  fair: Float64Array; // 601 prices
  fills: Int32Array; // 5 numbers each: step, +1 bought or -1 sold, shares, price, seat
  orders: Int32Array; // 4 numbers each: 0 buy or 1 sell, price, seat, shares
  starts: Int32Array; // where the orders of step 1, 2, 3... begin
};
export type Result = {
  names: string[];
  points: number[];
  place: number;
  curves: number[][];
  edges: number[];
  holding: number;
  total: number;
  worst: { step: number; cost: number; position: number; move: number };
  fingerprint: string;
  tape?: Tape;
};
export interface Match {
  take_over(): void;
  /** Only these things happen: step, kind, value, step, kind, value... See market.ts. */
  use_events(events: ArrayLike<number>): void;
  /** This seat has no orders from step `from` until `to`. Call it last, before playing. */
  sit_out(seat: number, from: number, to: number): void;
  keep_tape(): void;
  done(): boolean;
  advance(): void;
  finish(): void;
  view(): View;
  /** `keep`: leave an order in its queue if its price is at most this many ticks wrong. -1 always replaces it. */
  reply(hasBid: boolean, bid: number, hasAsk: boolean, ask: number, size: number, keep: number): void;
  points(): number;
  result(): Result;
  delete(): void;
}
export interface CrashDemo {
  send(buy: boolean, price: number, qty: number): void;
  save(): void;
  lose_power(): void;
  restart(): void;
  running(): boolean;
  saved(): number;
  sent(): number;
  waiting(buy: boolean): number;
  delete(): void;
}
export interface Engine {
  Match: new (seed: number, settings: Settings) => Match;
  CrashDemo: new () => CrashDemo;
  holds_up(wins: number, n: number, changes: number): boolean;
  market_events(seed: number): Int32Array;
}
export default function createChronos(): Promise<Engine>;
