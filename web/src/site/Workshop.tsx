'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { signed } from '../arena/bots';
import { call } from '../arena/call';
import { TinyMarket } from '../arena/TinyMarket';
import { START, type Bot } from '../bot';
import { askHunt, playTrapInWorker } from '../client';
import { BUYS, cleanEvents, flat, inOrder, MAX_MOVE, MAX_SHARES, PRICE, SELLS, STEPS, TICK, unflat, type MarketEvent } from '../market';
import { toHash } from '../share';
import { fate, TRAP_COST, TRAP_EVENTS } from '../traps';

type Rival = { id: string; name: string; bot: Bot };
const FATE = { caught: 'Caught', made: '✓ Makes money', even: 'Gets away' } as const;

/** One line of the editor. It keeps what was typed, and passes on only what makes sense. */
function EventRow({ event, n, onChange, onRemove }: { event: MarketEvent; n: number; onChange: (e: MarketEvent) => void; onRemove: () => void }) {
  const { step, kind, value } = event;
  const what = kind === PRICE ? (value > 0 ? 'up' : 'down') : kind === BUYS ? 'buys' : 'sells';
  const size = Math.abs(value);
  function change(next: string) {
    const wasPrice = kind === PRICE, isPrice = next === 'up' || next === 'down';
    const amount = wasPrice === isPrice ? size : isPrice ? 10 * TICK : 30;
    onChange({ step, kind: isPrice ? PRICE : next === 'buys' ? BUYS : SELLS, value: next === 'down' ? -amount : amount });
  }
  return (
    <div className="event">
      <label><span className="hidden">Step of event {n}</span>
        <input type="number" min={1} max={STEPS} defaultValue={step + 1} onChange={(e) => {
          const s = Math.round(e.target.valueAsNumber);
          if (s >= 1 && s <= STEPS) onChange({ ...event, step: s - 1 });
        }} /></label>
      <label><span className="hidden">What happens in event {n}</span>
        <select value={what} onChange={(e) => change(e.target.value)}>
          <option value="up">Price goes up</option><option value="down">Price goes down</option>
          <option value="buys">Someone buys</option><option value="sells">Someone sells</option>
        </select></label>
      <label><span className="hidden">{kind === PRICE ? 'Ticks' : 'Shares'} in event {n}</span>
        {kind === PRICE
          ? <input key="price" type="number" min={0.1} max={MAX_MOVE / TICK} step={0.1} defaultValue={(size / TICK).toFixed(1)} onChange={(e) => {
              const ticks = Math.round(e.target.valueAsNumber * TICK);
              if (ticks >= 1 && ticks <= MAX_MOVE) onChange({ ...event, value: value > 0 ? ticks : -ticks });
            }} />
          : <select key="shares" value={size} onChange={(e) => onChange({ ...event, value: Number(e.target.value) })}>
              {Array.from({ length: MAX_SHARES / 10 }, (_, i) => (i + 1) * 10).map((q) => <option key={q}>{q}</option>)}
            </select>}</label>
      <small>{kind === PRICE ? 'ticks' : 'shares'}</small>
      <button type="button" className="link" onClick={onRemove} aria-label={`Remove event ${n}`}>remove</button>
    </div>
  );
}

let taken = '';
let made = 0; // gives every row its own key, so typing is never lost
type Row = { key: number; event: MarketEvent };
const rowsOf = (list: MarketEvent[]): Row[] => list.map((event) => ({ key: ++made, event }));

export function Workshop({ league }: { league: Rival[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [points, setPoints] = useState<{ of: string; list: (number | null)[] } | null>(null);
  const [hunting, setHunting] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const leader = league[0];

  const events = rows.length ? cleanEvents(flat(rows.map((r) => r.event)), TRAP_EVENTS) : null;
  const key = String(events);

  // A market can arrive from the arena, behind the # of the address. Each one is taken once, so later edits stay.
  useEffect(() => {
    const open = () => {
      if (!location.hash.startsWith('#t=') || location.hash === taken) return;
      taken = location.hash;
      const sent = cleanEvents(location.hash.slice(3).split(',').map(Number), TRAP_EVENTS);
      if (!sent) return setNote('This link does not hold a market that fits here.');
      setRows(rowsOf(unflat(sent)));
      setNote('');
    };
    open();
    addEventListener('hashchange', open);
    return () => removeEventListener('hashchange', open);
  }, []);
  useEffect(() => {
    if (key === 'null') return;
    let gone = false;
    playTrapInWorker(league.map((b) => b.bot), key.split(',').map(Number))
      .then((list) => { if (!gone) setPoints({ of: key, list }); }, () => {});
    return () => { gone = true; };
  }, [key, league]);

  if (!leader) return <section><h2>Build a trap</h2><p>The league is still playing today’s markets. Come back in a minute.</p></section>;
  const fresh = points?.of === key ? points.list : null;
  const caught = !!fresh && fate(fresh[0]) === 'caught';
  const fair = !!fresh && fresh.slice(1).some((p) => fate(p) === 'made');

  function edit(next: Row[]) { setRows(next); setNote(''); setError(''); }
  function find() {
    setHunting(0);
    setError('');
    setNote('');
    askHunt(leader.bot, league.slice(1).map((b) => b.bot), (h) => {
      if (!h.done) return setHunting(h.tried);
      setHunting(null);
      if (h.events) edit(rowsOf(unflat(h.events)));
      else setNote('No luck this time. Try again, or build one by hand.');
    }, (message) => { setHunting(null); setError(message); });
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await call<{ caught: number; played: number }>('/api/traps', 'POST', { name, events, target: leader.id });
      setNote(`Your trap is set. It catches ${r.caught} of ${r.played} bots.`);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }
  return (
    <section>
      <h2>Build a trap for {leader.name}</h2>
      <p>{leader.name} leads the league today. Find a weak spot, then change it until it catches as many bots as you can.</p>
      <div className="buttons">
        <button className={rows.length ? '' : 'go'} onClick={find} disabled={hunting !== null}>
          {hunting !== null ? 'Searching…' : rows.length ? 'Find another weak spot' : 'Find a weak spot'}</button>
        <button onClick={() => edit([...rows, ...rowsOf([{ step: Math.min(STEPS - 1, (rows.at(-1)?.event.step ?? 50) + 50), kind: PRICE, value: 10 * TICK }])])}
          disabled={rows.length >= TRAP_EVENTS || hunting !== null}>Add an event</button>
      </div>
      {hunting !== null && <p className="hint" role="status">{hunting} small markets tried…</p>}
      {rows.length > 0 && <>
        {events && <TinyMarket events={events} list={false} />}
        <h3>What happens ({rows.length} of {TRAP_EVENTS})</h3>
        <div className="events">{rows.map((r, i) => (
          <EventRow key={r.key} n={i + 1} event={r.event}
            onChange={(event) => edit(rows.map((x) => (x.key === r.key ? { ...x, event } : x)))}
            onRemove={() => edit(rows.filter((x) => x.key !== r.key))} />))}
        </div>
        {rows.some((r, i) => i && r.event.step < rows[i - 1].event.step) &&
          <button className="link" onClick={() => edit(rowsOf(inOrder(rows.map((r) => r.event))))}>Sort by step</button>}
        {!events && <p className="error" role="alert">The price can move only once in a step, and only one trader can come.</p>}
        {events && <>
          <h3 className="space">Who walks in</h3>
          <table className="small-table"><thead><tr><th>Place</th><th>Bot</th><th>Points</th><th>What happens</th></tr></thead>
            <tbody>{league.map((b, i) => {
              const p = fresh?.[i], f = fresh ? fate(p ?? null) : null;
              return (
                <tr key={b.id}><td>{i + 1}</td><td>{b.name}</td><td>{!fresh ? '…' : p === null ? 'broke' : signed(p!) || 0}</td>
                  <td className={f ?? ''}>{f ? FATE[f] : ''}</td></tr>);
            })}</tbody></table>
          <ul className="rules">
            <li className={caught ? 'yes' : ''}>{caught ? '✓' : '○'} {leader.name} loses at least {TRAP_COST} points</li>
            <li className={fair ? 'yes' : ''}>{fair ? '✓' : '○'} Another bot makes money, so the trap is fair</li>
          </ul>
          <form onSubmit={send} className="set">
            <label>Name of your trap
              <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={24} autoComplete="off" /></label>
            <div className="buttons">
              <button className="go" disabled={busy || !caught || !fair}>{busy ? 'Setting it…' : 'Set the trap'}</button>
              <Link className="button" href={`/${toHash({ seed: 0, bot: { kind: 'settings', settings: START }, print: '', events })}`}>Play it in the arena</Link>
            </div>
          </form>
        </>}
      </>}
      {error && <p className="error" role="alert">{error}</p>}
      {note && <p className="done" role="status">{note}</p>}
    </section>
  );
}

export function RemoveTrap({ id }: { id: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    setError('');
    try {
      await call('/api/traps', 'DELETE', { id });
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return <>
    <button className="link" onClick={() => (sure ? remove() : setSure(true))}>{sure ? 'remove it for good?' : 'remove'}</button>
    {error && <span className="error" role="alert"> {error}</span>}
  </>;
}
