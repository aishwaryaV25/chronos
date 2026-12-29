/** One place for talking to our own server. Errors arrive as plain sentences. */
export async function call<T>(url: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (!response) throw new Error('No connection. Check your internet and try again.');
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? 'The server had a problem. Please try again.');
  return data as T;
}
