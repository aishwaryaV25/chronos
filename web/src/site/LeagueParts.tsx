'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { call } from '../arena/call';
import type { Bot } from '../bot';
import { playManyInWorker } from '../client';

/** Bots are still playing. Look again until everyone has a score. */
export function KeepFresh({ waiting, what = 'bot' }: { waiting: number; what?: 'bot' | 'match' }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(timer);
  }, [router]);
  if (what === 'match') return <p className="hint" role="status">{waiting} {waiting === 1 ? 'match is' : 'matches are'} still being played…</p>;
  return <p className="hint" role="status">{waiting} {waiting === 1 ? 'bot is' : 'bots are'} still playing today’s markets…</p>;
}

export function Leave() {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    setError('');
    try {
      await call('/api/league', 'DELETE');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  if (!sure) return <button className="link" onClick={() => setSure(true)}>remove</button>;
  return <>
    <button className="link" onClick={remove}>remove it for good?</button>
    {error && <small className="error" role="alert"> {error}</small>}
  </>;
}

type Last = { day: string; first: number; salt: string; commitment: string; name: string; bot: Bot; average: number };
/** Opens yesterday's seal and replays the winner, all in the visitor's own browser. */
export function Verify({ last }: { last: Last }) {
  const [text, setText] = useState('');
  async function check() {
    setText('Playing 100 markets in your browser…');
    try {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${last.day}:${last.first}:${last.salt}`));
      const code = Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
      if (code !== last.commitment) return setText('The seal does not match. These are not the markets that were promised.');
      const points = await playManyInWorker(last.first, 100, last.bot);
      const average = points.reduce((a, b) => a + b, 0) / points.length;
      setText(Math.abs(average - last.average) < 1e-9
        ? `Checked. The seal matches, and ${last.name} really averaged ${average.toFixed(1).replace('-', '−')} points.`
        : 'The seal matches, but the score is different.');
    } catch (e) {
      setText((e as Error).message);
    }
  }
  return (
    <>
      <p>On {last.day}, {last.name} won with {last.average.toFixed(1).replace('-', '−')} points in markets {last.first} to {last.first + 99}.</p>
      <button onClick={check}>Check it yourself</button>
      <p role="status">{text}</p>
    </>
  );
}
