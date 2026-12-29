import type { Result } from '../engine/chronos.js';
import { signed } from './bots';

export function Why({ result, onWorst }: { result: Result; onWorst: () => void }) {
  const { edges, holding, total, worst } = result;
  const crowd = edges[0], racer = edges[6];
  const others = edges.slice(1, 6).reduce((a, b) => a + b, 0);
  const rows: [string, number][] = [
    ['Ordinary traders', crowd], ['Racer', racer], ['Other bots', others], ['Price moves while holding', holding],
  ];
  const biggest = Math.max(1, Math.abs(total), ...rows.map(([, n]) => Math.abs(n)));
  const title = result.place === 1 ? 'Why you won' : total < 0 ? 'Why you lost money' : 'Why you didn’t win';
  const abs = (n: number) => Math.abs(Math.round(n));
  let story = `You ${crowd >= 0 ? 'earned' : 'lost'} ${abs(crowd)} from ordinary traders`;
  story += racer < -3 ? `, but Racer took ${abs(racer)} by reaching your old prices first. ` : '. ';
  if (Math.abs(holding) > 5)
    story += `The price moving while you held shares ${holding < 0 ? 'cost' : 'made'} you ${abs(holding)}. `;
  if (worst.cost < -5)
    story += `Your worst moment was step ${worst.step}: you ${worst.position > 0 ? 'held' : 'owed'} `
      + `${Math.abs(worst.position)} shares when the price ${worst.move > 0 ? 'jumped' : 'fell'} ${abs(worst.move)} ticks. `
      + `That step cost ${abs(worst.cost)}.`;
  const bar = ([name, n]: [string, number], sum = false) => (
    <div className={`part ${sum ? 'sum' : ''}`} key={name}>
      <span>{name}</span>
      <i aria-hidden="true"><u className={n < 0 ? 'minus' : ''}
        style={{ width: `${(Math.abs(n) / biggest) * 50}%`, [n < 0 ? 'right' : 'left']: '50%' }} /></i>
      <b>{signed(n) || 0}</b>
    </div>
  );
  return (
    <section className="why">
      <h2>{title}</h2>
      <p>{story}</p>
      {rows.filter(([, n]) => Math.abs(n) >= 0.5).map((r) => bar(r))}
      {bar(['Your result', total], true)}
      {worst.cost < -5 && <button className="plain" onClick={onWorst}>Watch step {worst.step}</button>}
    </section>
  );
}
