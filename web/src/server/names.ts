export const NAME = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,23}$/u;
/** A name from Google or GitHub, made to fit our rules. */
export function tidyName(x: unknown): string {
  const text = String(x ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').replace(/^[ ._-]+/, '').slice(0, 24).trim();
  return NAME.test(text) ? text : 'Trader';
}
