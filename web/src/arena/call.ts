/** `status` 401 means that this needs an account. */
export class CallError extends Error {
  constructor(message: string, readonly status = 0) { super(message); }
}
/** One place for talking to our own server. Errors arrive as plain sentences. */
export async function call<T>(url: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (!response) throw new CallError('No connection. Check your internet and try again.');
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new CallError(data?.error ?? 'The server had a problem. Please try again.', response.status);
  return data as T;
}
