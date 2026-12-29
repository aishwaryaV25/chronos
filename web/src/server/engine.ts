import createChronos, { type Engine } from '../engine/chronos.js';
let ready: Promise<Engine> | undefined;
/** The same engine file that runs in the browser. */
export const engine = () => (ready ??= createChronos());
