// Stands in for GitHub and Google while testing on this computer. The code decides who signs in.
const real = globalThis.fetch;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const email = (who) => `${who.replace(/-.*/, '')}@example.test`;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input), json = (o) => Response.json(o);
  if (url.startsWith('https://github.com/login/oauth/access_token')) return json({ access_token: 'gh-' + new URLSearchParams(String(init.body)).get('code'), token_type: 'bearer', scope: 'user:email' });
  if (url.startsWith('https://api.github.com/user')) {
    const h = new Headers(init?.headers), who = h.get('authorization').replace('Bearer gh-', '');
    if (url.endsWith('/emails')) return json([{ email: email(who), primary: true, verified: !who.endsWith('-unverified') }]);
    return json({ id: [...who].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0, login: who, name: `Test ${who} <b>!`, email: null, avatar_url: 'https://example.test/a.png' });
  }
  if (url.startsWith('https://oauth2.googleapis.com/token')) {
    const who = new URLSearchParams(String(init.body)).get('code'), now = Math.floor(Date.now() / 1000);
    return json({ access_token: 'goo', token_type: 'Bearer', expires_in: 3600, id_token: `${b64({ alg: 'none' })}.${b64({ iss: 'https://accounts.google.com', aud: 'test-google', sub: 'g-' + who, email: email(who), email_verified: true, name: `Test ${who}`, iat: now, exp: now + 3600 })}.x` });
  }
  return real(input, init);
};
