import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useAuthReadiness } from './use-auth-readiness';

vi.mock('@/config/api.config', () => ({
  API_BASE_URL: 'https://example.onrender.com/api/v1',
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('reuses the successful startup check when the form is submitted', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ status: 'ok' }));
  vi.stubGlobal('fetch', fetch);
  const { result } = renderHook(useAuthReadiness);
  await act(async () => {
    expect(await result.current.waitForApi()).toBe(true);
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('waits through a cold start and only probes the public readiness route', async () => {
  vi.useFakeTimers();
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(new Response('Starting', { status: 502 }))
    .mockResolvedValueOnce(Response.json({ status: 'ok' }));
  vi.stubGlobal('fetch', fetch);
  const { result } = renderHook(useAuthReadiness);
  await act(async () => {
    const pending = result.current.waitForApi();
    await vi.advanceTimersByTimeAsync(4000);
    expect(await pending).toBe(true);
  });
  expect(fetch).toHaveBeenCalledTimes(3);
  for (const [url, options] of fetch.mock.calls) {
    expect(url.href).toBe('https://example.onrender.com/v1/ready');
    expect(options.credentials).toBe('omit');
    expect(options.body).toBeUndefined();
  }
});

it('stops a pending submission when the user leaves the form', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ status: 'ok' })));
  const { result, unmount } = renderHook(useAuthReadiness);
  const pending = result.current.waitForApi();
  unmount();
  expect(await pending).toBe(false);
});
