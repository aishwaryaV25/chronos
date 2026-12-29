import { useState, type FormEvent } from 'react';
import type { Bot } from '../bot';
import { call } from './call';

/** Remounted for each match, so an old answer never sits under a new result. */
export function CoachPanel({ seed, bot }: { seed: number; bot: Bot }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  async function ask(q: string) {
    setQuestion(q);
    setBusy(true);
    setAnswer('Thinking…');
    try {
      const reply = await call<{ answer: string | null }>('/api/coach', 'POST', { question: q, seed, bot });
      setAnswer(reply.answer ?? 'The coach’s answer used a number the engine never produced, so it was thrown away. The panel above shows what happened.');
    } catch (e) {
      setAnswer((e as Error).message);
    }
    setBusy(false);
  }
  return (
    <section className="coach">
      <h2>Ask the coach</h2>
      <p>Every number in an answer is checked against the engine. Your question and this match go to an AI provider.</p>
      <div className="buttons">
        {['Why did I finish here?', 'Which change should I try first?'].map((q) => (
          <button key={q} type="button" className="chip" disabled={busy} onClick={() => ask(q)}>{q}</button>
        ))}
      </div>
      <form className="ask" onSubmit={(e: FormEvent) => { e.preventDefault(); ask(question); }}>
        <input aria-label="Your question" value={question} maxLength={300} required placeholder="Ask about this match"
          onChange={(e) => setQuestion(e.target.value)} />
        <button disabled={busy}>Ask</button>
      </form>
      <p className="answer" aria-live="polite">{answer}</p>
    </section>
  );
}
