import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Bot } from '../bot';
import { signed } from './bots';
import { call } from './call';

type Props = { kind: 'league' | 'daily'; bot: Bot; onClose: () => void };
export function EnterDialog({ kind, bot, onClose }: Props) {
  const box = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  useEffect(() => { box.current?.showModal(); }, []);
  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (kind === 'league') {
        const r = await call<{ average: number; place: number; of: number }>('/api/league', 'POST', { name, bot });
        setDone(`${name.trim()} averaged ${signed(r.average) || 0} points over 100 hidden markets. That is place ${r.place} of ${r.of}.`);
      } else {
        const r = await call<{ points: number; best: number; rank: number }>('/api/daily', 'POST', { name, bot });
        setDone(`Your best today is ${signed(r.best) || 0} points. You are number ${r.rank} on today’s board.`);
      }
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }
  return (
    <dialog ref={box} onClose={onClose} aria-labelledby="enter-title">
      <h2 id="enter-title">{kind === 'league' ? 'Enter the league' : 'Post today’s score'}</h2>
      {done ? <>
        <p role="status">{done}</p>
        <div className="buttons">
          <Link className="button go" href="/league">See the table</Link>
          <button onClick={() => box.current?.close()}>Close</button>
        </div>
      </> : <form onSubmit={send}>
        <p>{kind === 'league'
          ? 'The server plays your bot in 100 markets nobody has seen. Anyone can open your bot and learn from it. Entering again replaces it.'
          : 'The server replays your bot on today’s market and keeps your best score. Your settings stay private.'}</p>
        <label>Name on the board
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={24} autoComplete="nickname" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="buttons">
          <button className="go" disabled={busy}>{busy ? 'Playing…' : kind === 'league' ? 'Play 100 markets' : 'Post score'}</button>
          <button type="button" onClick={() => box.current?.close()}>Cancel</button>
        </div>
      </form>}
    </dialog>
  );
}
