import { getReplay } from '@/server/replays';
import { picture, size } from '@/server/picture';
export { size };
export const alt = 'The race of a shared match';
export const contentType = 'image/png';
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const r = await getReplay((await params).id);
  return r ? picture(r) : new Response('Not found', { status: 404 });
}
