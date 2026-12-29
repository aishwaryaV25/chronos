import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSignIn } from '../account/next';
import type { Bot } from '../bot';
import { openBot } from '../share';
import { signed } from './bots';
import { call, CallError } from './call';

type Kind = 'league' | 'daily' | 'save';
const WORDS: Record<Kind, { title: string; text: string; label: string; go: string; busy: string }> = {
  league: { title: 'Enter the league', label: 'Name on the board', go: 'Play 100 markets', busy: 'Playing…',
    text: 'The server plays your bot in 100 markets nobody has seen. Anyone can open your bot and learn from it. Entering again replaces it.' },
  daily: { title: 'Post today’s score', label: 'Name on the board', go: 'Post score', busy: 'Playing…',
    text: 'The server replays your bot on today’s market and keeps your best score. Your settings stay private.' },
  save: { title: 'Save this bot', label: 'Name of the bot', go: 'Save it', busy: 'Saving…',
    text: 'It goes to your own page, and only you can see it there.' },
};
type Props = { kind: Kind; bot: Bot; onClose: () => void };
export function EnterDialog({ kind, bot, onClose }: Props) {
  const words = WORDS[kind], signIn = useSignIn();
  const box = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [guest, setGuest] = useState(false);
  // Next keeps the page we leave. A dialog left open there would block every click on the next page.
  useEffect(() => {
    const dialog = box.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (kind === 'save') {
        await call('/api/bots', 'POST', { name, bot });
        setDone(`${name.trim()} is saved.`);
      } else if (kind === 'league') {
        const r = await call<{ average: number; place: number; of: number }>('/api/league', 'POST', { name, bot });
        setDone(`${name.trim()} averaged ${signed(r.average) || 0} points over 100 hidden markets. That is place ${r.place} of ${r.of}.`);
      } else {
        const r = await call<{ points: number; best: number; rank: number }>('/api/daily', 'POST', { name, bot });
        setDone(`Your best today is ${signed(r.best) || 0} points. You are number ${r.rank} on today’s board.`);
      }
    } catch (e) {
      setError((e as Error).message);
      setGuest(e instanceof CallError && e.status === 401);
    }
    setBusy(false);
  }
  return (
    <dialog ref={box} onClose={() => { if (!box.current?.open) onClose(); }} aria-labelledby="enter-title">
      <h2 id="enter-title">{words.title}</h2>
      {done ? <>
        <p role="status">{done}</p>
        <div className="buttons">
          {kind === 'save' ? <Link className="button go" href="/me">See your bots</Link>
            : <Link className="button go" href="/league">See the table</Link>}
          <button onClick={() => box.current?.close()}>Close</button>
        </div>
      </> : <form onSubmit={send}>
        <p>{words.text}</p>
        <label>{words.label}
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={24} autoComplete={kind === 'save' ? 'off' : 'nickname'} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="buttons">
          {guest ? <button type="button" className="go" onClick={() => signIn(openBot(bot))}>Sign in to save it</button>
            : <button className="go" disabled={busy}>{busy ? words.busy : words.go}</button>}
          <button type="button" onClick={() => box.current?.close()}>Cancel</button>
        </div>
      </form>}
    </dialog>
  );
}
