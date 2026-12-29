'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { call, CallError } from '../arena/call';
import { adopt, forgetMissions, passedBy, usePassed, type Passed } from '../learn/progress';
import { MISSIONS } from '../missions';
import { takeNext, useSignIn } from './next';

export function SignInLink({ children }: { children: React.ReactNode }) {
  const signIn = useSignIn();
  return <button type="button" className="link" onClick={() => signIn(location.pathname + location.hash)}>{children}</button>;
}

/** After signing in, back to where the visitor came from. */
export function GoOn() {
  const router = useRouter();
  useEffect(() => {
    const next = takeNext();
    if (next && next !== '/me') router.replace(next);
  }, [router]);
  return null;
}

/** Both ways: missions from the account come here, and missions finished here go to the account. */
export function SyncMissions({ user, have }: { user: string; have: Passed }) {
  const router = useRouter(), passed = usePassed();
  const [state, setState] = useState<'' | 'saving' | 'saved'>('');
  const [error, setError] = useState('');
  const sent = useRef(new Set<string>());
  useEffect(() => adopt(user, have), [user, have]);
  useEffect(() => {
    const mine = passedBy(user);
    if (!mine) return;
    const missing = MISSIONS.filter((m) => mine[m.id] && !have[m.id] && !sent.current.has(m.id));
    if (!missing.length) return;
    missing.forEach((m) => sent.current.add(m.id));
    (async () => {
      setState('saving');
      for (const m of missing) {
        try {
          await call('/api/missions', 'POST', { mission: m.id, bot: mine[m.id] });
        } catch (e) {
          setError(`“${m.title}” is not in your account yet. ${(e as Error).message}`);
        }
      }
      setState('saved');
      router.refresh();
    })();
  }, [user, passed, have, router]);
  if (error) return <p className="error keep" role="alert">{error}</p>;
  return state ? <p className="hint keep" role="status">{state === 'saving' ? 'The server is checking your missions…' : '✓ Saved in your account'}</p> : null;
}

/** A button that asks once more before it does something for good. */
export function Sure({ label, sure, url, body, after }: { label: string; sure: string; url: string; body?: unknown; after?: string }) {
  const router = useRouter();
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    setBusy(true);
    setError('');
    try {
      await call(url, url.endsWith('/leave') ? 'POST' : 'DELETE', body);
      if (after) router.push(after);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
    setAsked(false);
  }
  return <>
    <button type="button" className="link" onClick={() => (asked ? go() : setAsked(true))} disabled={busy}>{asked ? sure : label}</button>
    {error && <span className="error" role="alert"> {error}</span>}
  </>;
}

async function signOut() {
  await call('/api/auth/sign-out', 'POST', {});
  forgetMissions(); // the next person on this computer starts fresh
  // A full load, because Next would keep the pages of this account in memory.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign('/');
}
export function SignOut() {
  const [error, setError] = useState('');
  return <>
    <button onClick={() => signOut().catch((e) => setError((e as Error).message))}>Sign out</button>
    {error && <p className="error" role="alert">{error}</p>}
  </>;
}
export function DeleteAccount() {
  const box = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    setBusy(true);
    try {
      await call('/api/me', 'DELETE', {});
      await signOut();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return <>
    <button onClick={() => box.current?.showModal()}>Delete my account</button>
    <dialog ref={box} aria-labelledby="delete-title">
      <h2 id="delete-title">Delete your account?</h2>
      <p>This removes your missions, saved bots, league bot, scores, traps and any classes you run. It cannot be undone.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="buttons">
        <button className="danger" onClick={go} disabled={busy}>{busy ? 'Deleting…' : 'Delete everything'}</button>
        <button onClick={() => box.current?.close()}>Keep my account</button>
      </div>
    </dialog>
  </>;
}

export function ProfileForm({ name, handle, open }: { name: string; handle: string | null; open: boolean }) {
  const router = useRouter();
  const [now, setNow] = useState({ name, handle: handle ?? '', open });
  const [state, setState] = useState<'' | 'busy' | 'saved'>('');
  const [error, setError] = useState('');
  async function save(e: FormEvent) {
    e.preventDefault();
    setState('busy');
    setError('');
    try {
      await call('/api/me', 'POST', now);
      setState('saved');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setState('');
    }
  }
  const change = (part: Partial<typeof now>) => { setNow({ ...now, ...part }); setState(''); };
  return (
    <form onSubmit={save} className="set">
      <label>Your name
        <input value={now.name} onChange={(e) => change({ name: e.target.value })} required minLength={2} maxLength={24} autoComplete="nickname" /></label>
      <label className="check"><input type="checkbox" checked={now.open} onChange={(e) => change({ open: e.target.checked })} />
        Show my public page to anyone</label>
      {now.open && <label>Address of your page
        <span className="address"><span>/u/</span><input value={now.handle} required minLength={3} maxLength={24} autoCapitalize="none" autoComplete="off"
          onChange={(e) => change({ handle: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} /></span></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="buttons">
        <button className="go" disabled={state === 'busy'}>{state === 'busy' ? 'Saving…' : 'Save'}</button>
        {state === 'saved' && <span role="status">✓ Saved</span>}
        {open && handle && <Link href={`/u/${handle}`}>See your public page</Link>}
      </div>
    </form>
  );
}

export function MakeClass() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function make(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { id } = await call<{ id: string }>('/api/classes', 'POST', { name });
      router.push(`/classes/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={make} className="set">
      <label>Name of the class or club
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={24} autoComplete="off" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="go" disabled={busy}>{busy ? 'Making it…' : 'Start a class'}</button>
    </form>
  );
}

/** Joining, with the code typed in or already known from a link. */
export function JoinClass({ code: known, name: first }: { code?: string; name: string }) {
  const router = useRouter(), signIn = useSignIn();
  const [code, setCode] = useState(known ?? '');
  const [name, setName] = useState(first);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { id } = await call<{ id: string }>('/api/classes/join', 'POST', { code, name });
      router.push(`/classes/${id}`);
    } catch (e) {
      if (e instanceof CallError && e.status === 401) return signIn(`/join/${code}`);
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={go} className="set">
      {!known && <label>Code from your teacher
        <input className="code-box" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required maxLength={12} autoCapitalize="characters" autoComplete="off" /></label>}
      <label>Your name in this class
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={24} autoComplete="name" /></label>
      <p className="hint">Everyone in the class sees this name, your finished missions and your league scores.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="go" disabled={busy}>{busy ? 'Joining…' : 'Join the class'}</button>
    </form>
  );
}

export function Invite({ id, code, site }: { id: string; code: string; site: string }) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  async function copy() {
    const link = `${location.origin}/join/${code}`;
    await navigator.clipboard.writeText(link).then(() => setNote('Link copied.'), () => setNote(link));
  }
  async function renew() {
    if (!sure) return setSure(true);
    setSure(false);
    try {
      await call('/api/classes/code', 'POST', { id });
      setNote('The old code no longer works.');
      router.refresh();
    } catch (e) { setNote((e as Error).message); }
  }
  return (
    <div className="invite">
      <p>Your students open <b>{site}/join</b> and type this code.</p>
      <strong>{code}</strong>
      <div className="buttons">
        <button onClick={copy}>Copy a link instead</button>
        <button className="link" onClick={renew}>{sure ? 'Replace the code?' : 'New code'}</button>
      </div>
      <p role="status" className="hint">{note}</p>
    </div>
  );
}
