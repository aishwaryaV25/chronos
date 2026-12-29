import { loadBot } from '../src/sandbox';
// Every one of these must be stopped.
const step = (body: string) => `function onStep() { ${body} }`;
const NASTY: Record<string, string> = {
  'endless loop': step('while (true) {}'),
  'eats memory': step('const a = []; while (true) a.push(new Array(1e5).fill(1));'),
  'endless calls': step('return onStep();'),
  'random numbers': step('return { bid: Math.random() };'),
  'the clock': step('return { bid: Date.now() };'),
  'the precise clock': step('return { bid: performance.now() };'),
  'the network': step('return fetch("https://example.com");'),
  'the page': step('return document.cookie;'),
  'the computer': step('return process.exit();'),
  'loop while loading': 'while (true) {} function onStep() {}',
  'no onStep': 'const x = 1;',
  // Our own attacks:
  'slow regular expression': step('return /^(a+)+$/.test("a".repeat(40) + "b");'),
  'huge string': step('let s = "x"; while (true) s += s;'),
  'a clock through the Function constructor': step('return { bid: new Function("return Date.now()")() };'),
  'importing a module': step('return require("fs").readFileSync("/etc/passwd");'),
};
const view = { step: 1, fair: 10000, position: 0, flow: 0, bestBid: 9999, bestAsk: 10001 };
let bad = 0;
for (const [name, source] of Object.entries(NASTY)) {
  const from = Date.now();
  let bot;
  try {
    bot = await loadBot(source);
    bot.ask(view);
    console.log(`NOT STOPPED: ${name}`);
    bad++;
  } catch (e) {
    console.log(`stopped: ${name} (${(e as Error).message}) in ${Date.now() - from} ms`);
  }
  bot?.close();
}
if (bad) throw new Error(`${bad} nasty bots were not stopped.`);
