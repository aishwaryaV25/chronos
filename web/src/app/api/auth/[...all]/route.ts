import { auth, providers } from '@/server/auth';
import { allowed } from '@/server/visitor';

// The library can do much more. Only these addresses are open.
const OPEN = new Set(['POST /sign-in/social', 'POST /sign-out', 'GET /callback/google', 'GET /callback/github']);
async function handle(request: Request) {
  const path = new URL(request.url).pathname.replace('/api/auth', '');
  if (!OPEN.has(`${request.method} ${path}`) || !providers().length) return Response.json({ error: 'Not found.' }, { status: 404 });
  // High enough for a whole class behind one address.
  if (path !== '/sign-out' && !(await allowed('sign-in', 300, 600)))
    return Response.json({ error: 'Too many people are signing in from here. Try again in ten minutes.' }, { status: 429 });
  return auth().handler(request);
}
export { handle as GET, handle as POST };
