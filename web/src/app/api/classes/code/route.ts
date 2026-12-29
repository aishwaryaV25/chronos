import { changeCode } from '@/server/classes';
import { route, signedIn } from '@/server/visitor';

export const POST = route(async ({ id }) => changeCode(await signedIn(), String(id)));
