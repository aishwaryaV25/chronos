import { generateText } from 'ai';
import type { Bot } from '../bot';
import { coach, facts } from '../coach';
import { whatIf, type Row } from '../reruns';
import { playMatch } from '../runner';
import { engine } from './engine';

export const coachIsOn = () => process.env.COACH === 'on';

/** The facts are worked out again here. Nothing the page claims about the match is trusted. */
export async function answer(question: string, seed: number, bot: Bot): Promise<string | null> {
  const e = await engine();
  const result = await playMatch(e, seed, bot, { stopAt: Date.now() + 20_000 });
  const rows = bot.kind === 'settings'
    ? [...whatIf(e, seed, bot.settings)].filter((r): r is Row => r !== null) : [];
  return coach(question, facts(result, rows), async (prompt) => {
    const { text } = await generateText({ model: process.env.COACH_MODEL ?? 'anthropic/claude-haiku-5.5',
      prompt, maxOutputTokens: 300, abortSignal: AbortSignal.timeout(25_000) });
    return text;
  });
}
