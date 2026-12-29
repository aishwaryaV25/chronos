import { START } from '@/bot';
import { playMatch } from '@/runner';
import { engine } from '@/server/engine';
import { picture, size } from '@/server/picture';
export { size };
export const alt = 'Six trading bots racing in market 17';
export const contentType = 'image/png';
export default async function Image() {
  const r = await playMatch(await engine(), 17, { kind: 'settings', settings: START });
  return picture({ ...r, curves: r.curves.map((c) => c.filter((_, i) => i % 6 === 0)), points: r.points[0], seed: 17, events: null });
}
