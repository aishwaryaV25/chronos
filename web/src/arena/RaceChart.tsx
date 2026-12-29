import { memo, useId, useMemo, type PointerEvent } from 'react';
import type { Result } from '../engine/chronos.js';
import { NTH, seatOf, signed } from './bots';
import { useWidth } from './useWidth';

export const LEFT = 44, RIGHT = 12;
export type Ghost = { label: string; curve: number[]; points: number };
type Props = {
  result: Result; at: number; ghost: Ghost | null; focus: string | null; hideRest: boolean;
  onHover: (step: number | null) => void; onPick: (step: number) => void;
};

function niceTicks(low: number, high: number): number[] {
  const raw = (high - low) / 6, power = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  const list: number[] = [];
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) list.push(Math.round(v));
  return list;
}

// Drawn once for each match. Moving the playhead only moves the clip, never the lines.
const Lines = memo(function Lines({ result, ghost, focus, x, y }: {
  result: Result; ghost: Ghost | null; focus: string | null; x: (t: number) => number; y: (p: number) => number;
}) {
  const path = (c: number[]) => 'M' + c.map((p, t) => `${x(t).toFixed(1)} ${y(p).toFixed(1)}`).join('L');
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {ghost && <path d={path(ghost.curve)} className="line ghost" />}
      {result.names.map((name, i) => (
        <path key={name} d={path(result.curves[i])} stroke={seatOf(name).color}
          className={`line ${name === 'You' ? 'you' : ''} ${focus && focus !== name ? 'faded' : ''}`} />
      )).reverse()}
    </g>
  );
});

export function RaceChart({ result, at, ghost, focus, hideRest, onHover, onPick }: Props) {
  const [ref, W] = useWidth<HTMLDivElement>(700);
  const H = W < 520 ? 230 : 290, clip = useId();
  const steps = result.curves[0].length - 1;
  const { low, high } = useMemo(() => {
    let low = 0, high = 0;
    for (const c of [...result.curves, ...(ghost ? [ghost.curve] : [])])
      for (const p of c) { if (p < low) low = p; if (p > high) high = p; }
    return { low: low - 4, high: high + 4 };
  }, [result, ghost]);
  const x = useMemo(() => (t: number) => LEFT + (t / steps) * (W - LEFT - RIGHT), [steps, W]);
  const y = useMemo(() => (p: number) => 12 + ((high - p) / (high - low)) * (H - 40), [high, low, H]);
  const stepAt = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.round(Math.min(1, Math.max(0, (e.clientX - box.left - LEFT) / (W - LEFT - RIGHT))) * steps);
  };
  const { step, cost } = result.worst;
  return (
    <div ref={ref}>
      <svg className="race" width={W} height={H} role="img"
        aria-label={`Points over ${steps} steps. You finished ${NTH[result.place]} of 6 with ${signed(result.points[0])} points.`}
        onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && onHover(stepAt(e))}
        onPointerLeave={() => onHover(null)} onPointerDown={(e) => onPick(stepAt(e))}>
        <defs>
          <clipPath id={clip}><rect x={0} y={0} width={x(at)} height={H} /></clipPath>
        </defs>
        {niceTicks(low, high).map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} className={v === 0 ? 'zero' : 'grid'} />
            <text x={LEFT - 8} y={y(v) + 4} textAnchor="end">{signed(v) || 0}</text>
          </g>
        ))}
        {[0, 100, 200, 300, 400, 500, 600].filter((t) => W > 520 || t % 200 === 0).map((t) => (
          <text key={t} x={x(t)} y={H - 6} textAnchor={t === steps ? 'end' : 'middle'}>{t}</text>
        ))}
        {at < steps && !hideRest && <g opacity={0.16}><Lines {...{ result, ghost, focus, x, y }} /></g>}
        <g clipPath={`url(#${clip})`}><Lines {...{ result, ghost, focus, x, y }} /></g>
        <line x1={x(at)} x2={x(at)} y1={8} y2={H - 26} className="playhead" />
        {cost < -5 && at >= step && (
          <circle cx={x(step)} cy={y(result.curves[0][step])} r={8} className="worst"><title>Your worst moment</title></circle>
        )}
        {result.names.map((name, i) => (
          <circle key={name} cx={x(at)} cy={y(result.curves[i][at])} r={name === 'You' ? 5.5 : 4}
            fill={seatOf(name).color} className="dot" />
        )).reverse()}
      </svg>
    </div>
  );
}
