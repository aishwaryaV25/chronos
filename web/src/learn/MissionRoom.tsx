'use client';
import Link from 'next/link';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { signed } from '../arena/bots';
import { SettingsPanel } from '../arena/SettingsPanel';
import { TinyMarket } from '../arena/TinyMarket';
import { sameBot, type Bot } from '../bot';
import { askMark } from '../client';
import { goalText, MISSIONS, missionOf, reached, type Goal, type Marks, type Numbers } from '../missions';
import { toHash } from '../share';
import { MarketBars } from './MarketBars';
import { keepPassed, usePassed } from './progress';

const CodeBot = lazy(() => import('../arena/CodeBot'));
const FIXED = {
  distance: (n: unknown) => `distance ${n}`, push: (n: unknown) => `push ${n}`, follow: (n: unknown) => `follow ${n}`,
  size: (n: unknown) => `${n} shares per order`, hold_place: () => 'hold your place',
};

/** The number behind a goal, said the way the goal says it. */
function now({ what }: Goal, n: Numbers): string {
  if (what === 'won') return `${n.won}`;
  if (what === 'held') return n.held.toFixed(0);
  const text = Math.abs(n[what]).toFixed(1);
  return n[what] < 0 ? `−${text}` : `+${text}`;
}

export function MissionRoom({ id, children }: { id: string; children?: React.ReactNode }) {
  const mission = missionOf(id)!, place = MISSIONS.indexOf(mission), next = MISSIONS[place + 1];
  const passed = usePassed();
  const [bot, setBot] = useState<Bot>(mission.start);
  const [marks, setMarks] = useState<{ bot: Bot; marks: Marks } | null>(null);
  const [before, setBefore] = useState<number[] | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [pick, setPick] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const done = useRef<HTMLDivElement>(null);

  function check(b: Bot, first = false) {
    setBusy(true);
    setError('');
    setPick(null);
    if (marks?.marks.numbers) setBefore(marks.marks.points);
    askMark(mission.id, b, (m) => {
      setMarks({ bot: b, marks: m });
      if (!m.numbers) return;
      setBusy(false);
      if (!m.passed || first) return;
      keepPassed(mission.id, b);
      requestAnimationFrame(() => done.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    }, (message) => { setError(message); setBusy(false); });
  }
  // Show at once what the first bot does. A new mission is a new page, so this runs once.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  useEffect(() => check(mission.start, true), []);

  const list = marks?.marks.points ?? [], numbers = marks?.marks.numbers ?? null;
  const fresh = marks && sameBot(marks.bot, bot);
  const worst = numbers && mission.first + list.indexOf(numbers.worst);
  const seen = pick ?? worst;
  const arena = (seed: number, events?: number[]) => `/${toHash({ seed, bot: marks!.bot, print: '', ...(events && { events }) })}`;
  const all = MISSIONS.every((m) => m.id === id || passed[m.id]);
  const locked = bot.kind === 'settings'
    ? (Object.keys(FIXED) as (keyof typeof FIXED)[]).filter((k) => !mission.free.includes(k) && bot.settings[k]) : [];

  return (
    <main className="board mission">
      <header>
        <p className="crumb"><Link href="/learn">Learn</Link> <span>Mission {place + 1} of {MISSIONS.length}: {mission.skill}</span>
          {passed[id] && <b>✓ Done</b>}</p>
        <h1>{mission.title}</h1>
        {mission.story.map((p) => <p key={p} className="story">{p}</p>)}
        {children}
      </header>
      <div className={`room ${bot.kind === 'code' ? 'wide' : ''}`}>
        <section className="ticket" aria-label="Your bot">
          <h2>Your bot</h2>
          {bot.kind === 'settings'
            ? <>
                <SettingsPanel settings={bot.settings} free={mission.free} onChange={(settings) => setBot({ kind: 'settings', settings })} />
                {locked.length > 0 && <p className="hint">Fixed in this mission: {locked.map((k) => FIXED[k](bot.settings[k])).join(', ')}.</p>}
              </>
            : <Suspense fallback={<p className="wait">Loading the editor…</p>}>
                <CodeBot source={bot.source} onChange={(source) => setBot({ kind: 'code', source })} />
              </Suspense>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="go" onClick={() => check(bot)} disabled={busy}>
            {busy ? `Playing market ${Math.min(mission.count, list.length + 1)} of ${mission.count}…` : `Test it in ${mission.count} markets`}</button>
          {!sameBot(bot, mission.start) && !busy &&
            <button className="link again" onClick={() => setBot(mission.start)}>Start over</button>}
        </section>

        <section className="result" aria-label="How it did">
          <h2>Your goal</h2>
          <ul className="goals" aria-live="polite">{mission.goals.map((g) => {
            const ok = !!numbers && reached(g, numbers);
            return (
              <li key={g.what} className={ok ? 'yes' : ''}>
                <i aria-hidden="true">{ok ? '✓' : ''}</i>
                <span>{goalText(g, mission.count)}{ok && <span className="hidden"> (reached)</span>}</span>
                <b>{numbers ? now(g, numbers) : '…'}</b>
              </li>);
          })}</ul>

          {marks?.marks.passed && fresh && !busy && <div className="passed" ref={done} role="status">
            <h2>{all ? 'You finished every mission' : 'Mission done'}</h2>
            <p>{mission.lesson}</p>
            <div className="buttons">
              {next ? <Link className="button go" href={`/learn/${next.id}`}>Next: {next.title}</Link>
                : <Link className="button go" href={arena(17)}>Take it to the arena</Link>}
              <Link className="button" href="/learn">All missions</Link>
            </div>
          </div>}

          {mission.trap && <div className="trapbox"><h2>The small market</h2><TinyMarket events={mission.trap} />
            {marks && <p><Link href={arena(17, mission.trap)}>Watch your bot in it</Link></p>}</div>}

          <h2>Every market, from worst to best</h2>
          <MarketBars points={list} before={before} count={mission.count} first={mission.first} pick={pick} onPick={setPick} />
          {numbers && seen !== null && <p className="seen">
            {pick === null ? 'Your worst market' : `Market ${seen}`}: <b>{signed(list[seen - mission.first]) || 0} points</b>{' '}
            <Link href={arena(seen)}>Watch it in the arena</Link>
            <span>Average <b>{now({ what: 'average', value: 0 }, numbers)}</b></span>
            {before && <span><i className="dots" />Your last bot</span>}
          </p>}
          {!marks?.marks.passed && <p className="help">{hint ? mission.hint
            : <button className="link" onClick={() => setHint(true)}>Show a hint</button>}</p>}
        </section>
      </div>
    </main>
  );
}
