import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '@/config/api.config';

// A sleeping Render service can return an HTML error without CORS headers.
// Retry only the public readiness probe, never a credential-bearing POST.
async function probe(url: URL, signal: AbortSignal) {
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    });
    return response.ok && (await response.json()).status === 'ok';
  } catch {
    return false;
  }
}

export function useAuthReadiness() {
  const [waiting, setWaiting] = useState(false);
  const service = useRef<{
    url: URL;
    signal: AbortSignal;
    started: number;
    initial: Promise<boolean>;
  } | null>(null);

  useEffect(() => {
    const api = new URL(API_BASE_URL, window.location.origin);
    if (!api.hostname.endsWith('.onrender.com')) return;
    const controller = new AbortController();
    const { signal } = controller;
    const url = new URL('/v1/ready', api);
    service.current = { url, signal, started: Date.now(), initial: probe(url, signal) };
    return () => controller.abort();
  }, []);

  async function waitForApi() {
    const current = service.current;
    if (!current) return true;
    const { signal, url, initial, started } = current;
    const deadline = Date.now() + 90000;
    setWaiting(true);
    try {
      if (Date.now() - started < 60000 && (await initial)) return !signal.aborted;
      while (!signal.aborted && Date.now() < deadline) {
        if (await probe(url, signal)) return !signal.aborted;
        await new Promise((resolve) => setTimeout(resolve, 4000));
      }
      return false;
    } finally {
      if (!signal.aborted) setWaiting(false);
    }
  }

  return { waiting, waitForApi };
}
