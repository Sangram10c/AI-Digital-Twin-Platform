import { expect, it, vi } from 'vitest';
import { api } from './api.service';
import { analyticsService } from './analytics.service';
vi.mock('./api.service', () => ({ api: { get: vi.fn() } }));
it('does not report healthy services when the health probe fails', async () => {
  vi.mocked(api.get).mockRejectedValueOnce(new Error('offline'));
  expect(await analyticsService.getHealth('test')).toMatchObject({
    overallStatus: 'UNKNOWN',
    components: {},
  });
});
it('preserves zero cache hits and the requested reporting period', async () => {
  vi.mocked(api.get).mockResolvedValueOnce({
    data: { metrics: { totalQueries: 3, totalSearches: 20, cacheHitRate: 0, p95LatencyMs: 9 } },
  });
  expect(await analyticsService.getSearch('test')).toMatchObject({
    totalQueries: 3,
    cacheHitRate: 0,
    p95LatencyMs: 9,
  });
});
it('does not count pending jobs as successful', async () => {
  vi.mocked(api.get).mockResolvedValueOnce({
    data: { metrics: { completedJobs: 2, failedJobs: 2, pendingJobs: 10 } },
  });
  expect((await analyticsService.getJobs('test')).successRate).toBe(50);
});
