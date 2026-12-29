import { ImageResponse } from 'next/og';
import { NTH, seatOf, signed } from '../arena/bots';

export const size = { width: 1200, height: 630 };
type Race = { names: string[]; curves: number[][]; points: number; place: number; seed: number; events: number[] | null };
/** The preview picture of a shared link: the real race, drawn from the real points. */
export function picture(r: Race) {
  const all = r.curves.flat(), low = Math.min(0, ...all), high = Math.max(0, ...all);
  const W = 1080, H = 330, n = r.curves[0].length - 1;
  const y = (p: number) => 8 + ((high - p) / (high - low || 1)) * (H - 16);
  const path = (c: number[]) => 'M' + c.map((p, i) => `${((i / n) * W).toFixed(1)} ${y(p).toFixed(1)}`).join('L');
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      background: '#12312A', color: '#F6F7F0', padding: '48px 60px' }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 64, display: 'flex' }}>{`${NTH[r.place]} of 6 with ${signed(r.points) || 0} points`}</div>
        <div style={{ fontSize: 32, color: '#A9BFB4', display: 'flex' }}>{`${r.events ? `Only ${r.events.length / 3} things happen in this market.` : `Market ${r.seed}.`} Watch the replay, then beat it.`}</div>
      </div>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <path d={`M0 ${y(0)}H${W}`} stroke="#4A6B60" strokeWidth={2} />
        {r.names.map((name, i) => <path key={name} d={path(r.curves[i])} fill="none" stroke={seatOf(name).color}
          strokeWidth={name === 'You' ? 7 : 3} strokeLinejoin="round" />).reverse()}
      </svg>
      <div style={{ fontSize: 32, color: '#FFC72C', display: 'flex' }}>CHRONOS trading bot arena</div>
    </div>, size);
}
