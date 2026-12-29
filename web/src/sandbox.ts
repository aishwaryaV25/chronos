import variant from '@jitl/quickjs-singlefile-mjs-release-sync';
import { newQuickJSWASMModuleFromVariant, type QuickJSWASMModule } from 'quickjs-emscripten-core';
import type { View } from './engine/chronos.js';

type Answer = { bid?: unknown; ask?: unknown; size?: unknown; keep?: unknown } | null;
let quickjs: Promise<QuickJSWASMModule> | undefined;

// Runs a stranger's code with no page, no network, no clock and no random numbers.
export async function loadBot(source: string) {
  quickjs ??= newQuickJSWASMModuleFromVariant(variant);
  const runtime = (await quickjs).newRuntime();
  runtime.setMemoryLimit(8 * 1024 * 1024);
  runtime.setMaxStackSize(256 * 1024);
  let budget = 0;
  runtime.setInterruptHandler(() => --budget < 0); // counts work, not time
  const vm = runtime.newContext();
  const close = () => { vm.dispose(); runtime.dispose(); };
  const run = (code: string, checks: number, where: string) => {
    budget = checks;
    const r = vm.evalCode(code, 'bot.js');
    if (r.error) {
      const e = vm.dump(r.error);
      r.error.dispose();
      const line = /bot\.js:(\d+)/.exec(String(e?.stack))?.[1];
      const text = e?.message === 'interrupted'
        ? 'Your bot did too much work and was stopped.' : String(e?.message ?? e);
      throw new Error(`${where}${line ? `, line ${line}` : ''}: ${text}`);
    }
    const value = vm.dump(r.value);
    r.value.dispose();
    return value;
  };
  try {
    run('delete globalThis.Date; delete globalThis.performance; delete Math.random;', 10, 'Setup');
    run(source, 50, 'Reading your code');
    if (run('typeof onStep', 10, 'Setup') !== 'function')
      throw new Error('Your code needs a function called onStep.');
  } catch (e) {
    close();
    throw e;
  }
  return {
    ask: (view: View): Answer => run(`onStep(${JSON.stringify(view)})`, 20, `Step ${view.step}`),
    close,
  };
}
