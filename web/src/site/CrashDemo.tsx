'use client';
import { useEffect, useRef, useState } from 'react';
import createChronos, { type CrashDemo as Demo } from '../engine/chronos.js';

const SENTENCE = 'Send some orders. Save them, or do not. Then pull the plug.';
export function CrashDemo() {
  const demo = useRef<Demo | null>(null);
  const [now, setNow] = useState({ on: false, sent: 0, saved: 0, buys: 0, sells: 0 });
  const [lost, setLost] = useState(0);
  const [story, setStory] = useState('Starting…');
  function look(text: string) {
    const d = demo.current!;
    setNow({ on: d.running(), sent: d.sent(), saved: d.saved(), buys: d.waiting(true), sells: d.waiting(false) });
    setStory(text);
  }
  useEffect(() => {
    let gone = false;
    createChronos().then((e) => {
      if (gone) return;
      demo.current = new e.CrashDemo();
      look(SENTENCE);
    });
    return () => { gone = true; demo.current?.delete(); demo.current = null; };
  }, []);
  const before = useRef({ sent: 0, saved: 0 });
  function send(d: Demo) {
    const buy = d.sent() % 2 === 0;
    d.send(buy, buy ? 99 : 101, 10);
    setLost(0);
    return 'Sent, but not confirmed. It is not on the disk yet.';
  }
  function save(d: Demo) { d.save(); return 'Saved and confirmed. These must survive.'; }
  function crash(d: Demo) {
    before.current = { sent: d.sent(), saved: d.saved() };
    d.lose_power();
    return 'No power. Everything in memory is gone.';
  }
  function restart(d: Demo) {
    d.restart();
    const { sent, saved } = before.current;
    setLost(sent - d.saved());
    return `Back on. All ${saved} confirmed ${saved === 1 ? 'order' : 'orders'} came back`
      + (d.saved() > saved ? `, and ${d.saved() - saved} more had reached the disk just in time.` : '.');
  }
  const act = (work: (d: Demo) => string) => { if (demo.current) look(work(demo.current)); };
  return (
    <div className="crash">
      <div className="buttons">
        <button onClick={() => act(send)} disabled={!now.on}>Send an order</button>
        <button onClick={() => act(save)} disabled={!now.on || now.sent === now.saved}>Save to disk</button>
        <button className="danger" onClick={() => act(crash)} disabled={!now.on || !now.sent}>Pull the plug</button>
        <button onClick={() => act(restart)} disabled={now.on || story === 'Starting…'}>Restart</button>
      </div>
      <div className={`blocks ${now.on ? '' : 'off'}`} aria-hidden="true">
        {Array.from({ length: now.sent }, (_, i) => <i key={i} className={i < now.saved ? 'saved' : ''} />)}
        {Array.from({ length: lost }, (_, i) => <i key={`lost${i}`} className="lost" />)}
        {!now.on && story !== 'Starting…' && <span>No power</span>}
      </div>
      <p role="status"><b>{story}</b></p>
      <p className="hint">{now.saved} confirmed, {now.sent - now.saved} not confirmed. In the book: {now.buys} buying, {now.sells} selling.
        Solid blocks are on the disk, dashed blocks are only in memory{lost > 0 && ', and crossed-out blocks were lost'}.</p>
    </div>
  );
}
