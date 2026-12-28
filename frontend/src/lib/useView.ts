import { useEffect, useState } from 'react';

export type ViewStatus = 'connecting' | 'ok' | 'reconnecting' | 'invalid';

/**
 * Luistert naar `view`-events van de server (SSE). Herverbindt zelf na elke fout (ook als een proxy even een 5xx gaf,
 * waarna EventSource uit zichzelf zou stoppen). Een 404 betekent: deze link bestaat niet.
 */
export function useView<T extends { serverNow: number }>(url: string) {
  const [view, setView] = useState<T | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [status, setStatus] = useState<ViewStatus>('connecting');

  useEffect(() => {
    let es: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      es = new EventSource(url);
      es.addEventListener('view', (e) => {
        const v = JSON.parse((e as MessageEvent).data) as T;
        setView(v);
        setClockOffset(v.serverNow - Date.now());
        setStatus('ok');
      });
      es.onerror = () => {
        es?.close();
        setStatus((s) => (s === 'ok' ? 'reconnecting' : s));
        fetch(url)
          .then((r) => {
            if (r.status === 404) {
              stopped = true;
              setStatus('invalid');
            }
            r.body?.cancel().catch(() => {});
          })
          .catch(() => {})
          .finally(() => {
            if (!stopped) retry = setTimeout(connect, 1500);
          });
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      es?.close();
    };
  }, [url]);

  return { view, clockOffset, status };
}

export async function post(url: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    return res.ok ? { ok: true } : { ok: false, error: json.error ?? `http_${res.status}` };
  } catch {
    return { ok: false, error: 'network' };
  }
}
