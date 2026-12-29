import { cleanBot, validSeed } from '@/bot';
import { answer, coachIsOn } from '@/server/coach';
import { allowed, Refusal, route } from '@/server/visitor';

export const maxDuration = 60;
export const POST = route(async ({ question, seed, bot }) => {
  if (!coachIsOn()) throw new Refusal('The coach is not here today.', 404);
  const clean = cleanBot(bot);
  if (!clean || !validSeed(seed) || typeof question !== 'string' || !question.trim() || question.length > 300)
    throw new Refusal('Ask a question of up to 300 letters.');
  if (!(await allowed('coach', 10, 3600))) throw new Refusal('You can ask 10 questions an hour. Try again later.', 429);
  if (!(await allowed('coach-all', 300, 86_400, true))) throw new Refusal('The coach has answered enough for today.', 429);
  return { answer: await answer(question, seed, clean) };
});
