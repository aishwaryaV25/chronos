'use client';
import { useRouter } from 'next/navigation';

const KEY = 'chronos-next';
const safe = (path: unknown): path is string => typeof path === 'string' && /^\/(?![/\\])/.test(path);
/** Opens the sign-in page, and remembers in this tab where to go after it. A link to a bot can be long. */
export function useSignIn() {
  const router = useRouter();
  return (next: string) => {
    try { if (safe(next)) sessionStorage.setItem(KEY, next); } catch { /* then they land on their own page */ }
    router.push('/sign-in');
  };
}
export function takeNext(): string | null {
  try {
    const next = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return safe(next) ? next : null;
  } catch { return null; }
}
