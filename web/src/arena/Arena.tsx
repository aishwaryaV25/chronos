'use client';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { asCode, botKey, sameBot, START, type Bot } from '../bot';
import type { Causes } from '../causes';
import { askStudy, askWhatIf, playInWorker, type WhatIfState } from '../client';
import type { Result, Settings } from '../engine/chronos.js';
import { fromHash } from '../share';
import type { SmallestState } from '../smallest';
import { Book } from './Book';
import { NTH, signed } from './bots';
import { call } from './call';
import { CloseUp } from './CloseUp';
import { CoachPanel } from './CoachPanel';
import { EnterDialog } from './EnterDialog';
import { RaceChart, type Ghost } from './RaceChart';
import { RealCost } from './RealCost';
import { SettingsPanel } from './SettingsPanel';
import { InSmallMarket, SmallMarket } from './SmallMarket';
import { Standings } from './Standings';
import { readTape } from './tape';
import { WhatIf } from './WhatIf';
import { Why } from './Why';

const CodeBot = lazy(() => import('./CodeBot'));
const END = 600, QUICK = 230, SLOW = 45; // steps in a match, and steps per second
type Played = { seed: number; bot: Bot; events?: number[]; result: Result };
export type Start = { seed: number; bot: Bot; print: string; events?: number[] };

export function Arena({ start, coach, accounts }: { start?: Start; coach: boolean; accounts: boolean }) {
  const [seed, setSeed] = useState(start?.seed ?? 17);
  const [events, setEvents] = useState(start?.events); // only for a small market
  const [settings, setSettings] = useState<Settings>(start?.bot.kind === 'settings' ? start.bot.settings : START);
  const [source, setSource] = useState(start?.bot.kind === 'code' ? start.bot.source : '');
  const [mode, setMode] = useState<Bot['kind']>(start?.bot.kind ?? 'settings');
  const [played, setPlayed] = useState<Played | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [rows, setRows] = useState<WhatIfState | null>(null);
  const [small, setSmall] = useState<SmallestState | null>(null);
  const [causes, setCauses] = useState<Causes | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(true);
  const [at, setAt] = useState(END);
  const [hover, setHover] = useState<number | null>(null);
  const [speed, setSpeed] = useState(0); // 0 means paused
  const [focus, setFocus] = useState<string | null>(null);
  const [today, setToday] = useState<number | null>(null);
  const [dialog, setDialog] = useState<'league' | 'daily' | 'save' | null>(null);
  const board = useRef<HTMLElement>(null);

  const draft: Bot = mode === 'code' ? { kind: 'code', source } : { kind: 'settings', settings };
  const result = played?.result ?? null;
  const tape = useMemo(() => (result ? readTape(result) : null), [result]);
  const shown = hover ?? Math.round(at);
  const changed = played && !sameBot(played.bot, draft);

  function showBoard() { board.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  async function run(nextSeed: number, bot: Bot, animate = true, nextEvents?: number[]) {
    setSeed(nextSeed);
    setEvents(nextEvents);
    setError('');
    setNote('');
    setBusy(true);
    try {
      const result = await playInWorker(nextSeed, bot, nextEvents);
      setGhost(played?.seed === nextSeed && String(played.events) === String(nextEvents) && !sameBot(played.bot, bot)
        ? { label: 'Your last bot', curve: played.result.curves[0], points: played.result.points[0] } : null);
      setPlayed({ seed: nextSeed, bot, events: nextEvents, result });
      setRows(null);
      setSmall(null);
      setCauses(null);
      setHover(null);
      const still = !animate || matchMedia('(prefers-reduced-motion: reduce)').matches;
      setAt(still ? END : 0);
      setSpeed(still ? 0 : QUICK);
      if (animate) showBoard();
      if (bot.kind === 'settings') askWhatIf(nextSeed, bot.settings, nextEvents, setRows);
      askStudy(nextSeed, bot, nextEvents, { causes: setCauses, small: setSmall });
      setBusy(false);
      return result;
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  // The first match. A stranger's code waits until the visitor has read it and pressed Run match.
  useEffect(() => {
    let gone = false;
    const open = async () => {
      const link = start ?? fromHash(location.hash);
      if (link) {
        setSeed(link.seed);
        setEvents(link.events);
        setMode(link.bot.kind);
        if (link.bot.kind === 'settings') setSettings(link.bot.settings);
        else {
          setSource(link.bot.source);
          setBusy(false);
          setNote('This link contains code. Read it, then press Run match.');
          return;
        }
      }
      const result = await run(link?.seed ?? 17, link?.bot ?? { kind: 'settings', settings: START }, false, link?.events);
      if (gone || !link?.print || !result) return;
      setNote(result.fingerprint === link.print ? 'Replay confirmed. Every trade matches the shared match.'
        : 'This replay is different from the shared match.');
    };
    open();
    addEventListener('hashchange', open);
    return () => { gone = true; removeEventListener('hashchange', open); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a link is opened
  }, []);

  useEffect(() => {
    if (!speed) return;
    let last = 0, frame = 0; // the first frame only sets the clock
    const tick = (now: number) => {
      const moved = last ? (Math.max(0, now - last) / 1000) * speed : 0;
      last = now;
      setAt((a) => Math.min(END, a + moved));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [speed]);
  if (speed && at >= END) setSpeed(0);

  function goTo(step: number) { setSpeed(0); setHover(null); setAt(step); }
  function compare() {
    const w = causes?.worst;
    if (!w) return;
    setGhost({ label: `Without steps ${w.from}–${w.to}`, curve: w.curve, points: w.points });
    goTo(END);
    showBoard();
  }
  function replay() { if (at >= END) setAt(0); setHover(null); setSpeed(speed ? 0 : SLOW); }

  async function share() {
    if (!played) return;
    setNote('Making a link…');
    try {
      const { id } = await call<{ id: string }>('/api/replays', 'POST', { seed: played.seed, bot: played.bot, events: played.events });
      const link = `${location.origin}/r/${id}`;
      history.replaceState(null, '', `/r/${id}`);
      await navigator.clipboard.writeText(link).then(
        () => setNote('Link copied. It shows your race and replays it move for move.'),
        () => setNote(`Copy this link: ${link}`));
    } catch (e) {
      setNote((e as Error).message);
    }
  }
  async function playToday() {
    try {
      const { seed } = await call<{ seed: number }>('/api/daily');
      setToday(seed);
      await run(seed, draft);
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  const racing = speed === QUICK;
  return (
    <>
      <main className="board" ref={board}>
        <header className="headline">
          <div>
            <h1 aria-live="polite">
              {!result ? 'Build a trading bot and race it'
                : racing ? 'The match is running…'
                : <>You finished {NTH[result.place]} of 6 with <b>{signed(result.points[0]) || 0}</b> points</>}
            </h1>
            <p>Build a trading bot, race it against five others, and find out exactly why it won or lost.</p>
          </div>
          <div className="buttons">
            <button onClick={() => run((seed || 17) + 1, draft)} disabled={busy}>New market</button>
            <button onClick={playToday} disabled={busy}>Today’s market</button>
            <button onClick={share} disabled={!result}>Share</button>
            {accounts && <button onClick={() => setDialog('save')} disabled={!played}>Save bot</button>}
            <button onClick={() => setDialog('league')} disabled={!played}>Enter the league</button>
            {today !== null && played?.seed === today && !played.events && !racing &&
              <button className="go" onClick={() => setDialog('daily')}>Post today’s score</button>}
          </div>
        </header>
        {note && <p className="note" role="status">{note}</p>}

        <div className={`stage ${mode}`}>
          <section className="ticket" aria-label="Your bot">
            <div className="tabs" role="group" aria-label="How to build your bot">
              <button aria-pressed={mode === 'settings'} onClick={() => setMode('settings')}>Settings</button>
              <button aria-pressed={mode === 'code'}
                onClick={() => { setSource(source || asCode(settings)); setMode('code'); }}>Code</button>
            </div>
            {mode === 'settings'
              ? <SettingsPanel settings={settings} onChange={setSettings} />
              : <Suspense fallback={<p className="wait">Loading the editor…</p>}>
                  <CodeBot source={source} onChange={setSource} />
                </Suspense>}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="go" onClick={() => run(seed, draft, true, events)} disabled={busy}>{busy ? 'Playing…' : 'Run match'}</button>
            <p className="hint">{changed ? 'You changed your bot. Run the match to see what happens.' : events ? `A small market: ${events.length / 3} events${seed ? ` from market ${seed}` : ''}` : `Market ${seed}`}</p>
          </section>

          <section className="charts" aria-label="The match">
            {result && tape ? <>
              <h2>Points in the race</h2>
              <RaceChart result={result} at={shown} ghost={ghost} focus={focus} hideRest={racing}
                onHover={(s) => !speed && setHover(s)} onPick={goTo} />
              <div className="scrub">
                <button onClick={replay} aria-label={speed ? 'Pause' : 'Play the match'}>{speed ? 'Pause' : 'Play'}</button>
                <input type="range" min={0} max={END} value={shown} aria-label="Step in the match"
                  aria-valuetext={`Step ${shown} of ${END}`} onChange={(e) => goTo(Number(e.target.value))} />
                <output>{shown}<small> / {END}</small></output>
              </div>
              <div className="readout">
                <h2>Close-up</h2>
                <span><i className="key fair" />Fair price <b>{tape.fair[shown].toFixed(1)}</b></span>
                <span><i className="key sell" />You sell at <b>{tape.ask[shown] ?? 'none'}</b></span>
                <span><i className="key buy" />You buy at <b>{tape.bid[shown] ?? 'none'}</b></span>
                <span>{tape.held[shown] < 0 ? 'You owe' : 'You hold'} <b>{Math.abs(tape.held[shown])}</b> shares</span>
              </div>
              <CloseUp tape={tape} at={shown} />
            </> : <p className="wait">{busy ? 'Starting the exchange…' : 'Press Run match to start.'}</p>}
          </section>

          <aside>
            {result && tape && <>
              <Standings result={result} at={shown} ghost={ghost} focus={focus} onFocus={setFocus} />
              <Book tape={tape} at={shown} />
            </>}
          </aside>
        </div>
      </main>

      {played && result && <div className="desk">
        {played.events
          ? <InSmallMarket events={played.events} points={result.points[0]} seed={played.seed} onBack={() => run(played.seed || 17, draft)} />
          : <SmallMarket state={small} seed={played.seed} onPlay={(list, from) => run(from, played.bot, true, list)} />}
        {tape && <RealCost causes={causes} result={result} tape={tape} onCompare={compare}
          onPick={(step) => { goTo(step); showBoard(); }} />}
        <div className="duo">
          <div>
            <Why result={result} onWorst={() => { goTo(result.worst.step); showBoard(); }} />
            {coach && !played.events && <CoachPanel key={`${played.seed}:${botKey(played.bot)}`} seed={played.seed} bot={played.bot} />}
          </div>
          {played.bot.kind === 'settings'
            ? <WhatIf state={rows} settings={played.bot.settings}
                onTry={(s) => { setMode('settings'); setSettings(s); run(played.seed, { kind: 'settings', settings: s }, true, played.events); }} />
            : <section>
                <h2>Was it luck?</h2>
                <p>One match proves very little. In the league, the server plays your code in 100 markets nobody has seen and
                  tells you if you are really ahead of the next bot.</p>
                <button onClick={() => setDialog('league')}>Enter the league</button>
              </section>}
        </div>
      </div>}
      {dialog && played && <EnterDialog kind={dialog} bot={played.bot} onClose={() => setDialog(null)} />}
    </>
  );
}
