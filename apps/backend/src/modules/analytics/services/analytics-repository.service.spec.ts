import { AnalyticsRepositoryService } from './analytics-repository.service';
import type { PrismaService } from '../../../database/prisma.service';

describe('Recorded analytics', () => {
  const table = {
    count: jest.fn().mockResolvedValue(0),
    groupBy: jest.fn().mockResolvedValue([]),
    aggregate: jest.fn().mockResolvedValue({}),
  };
  const raw = jest.fn();
  const repo = new AnalyticsRepositoryService({
    searchHistory: table,
    backgroundJob: table,
    $queryRaw: raw,
  } as unknown as PrismaService);
  it('distinguishes missing samples from measured cache misses', async () => {
    raw
      .mockResolvedValueOnce([{ hits: 0, misses: 0, p95: null }])
      .mockResolvedValueOnce([{ hits: 0, misses: 3, p95: 72 }]);
    expect(await repo.getSearchMetrics('ws')).toMatchObject({
      cacheHitRate: null,
      p95LatencyMs: null,
    });
    expect(await repo.getSearchMetrics('ws')).toMatchObject({
      cacheHitRate: 0,
      p95LatencyMs: 72,
    });
  });
  it('uses a percentage over recorded samples only', async () => {
    raw.mockResolvedValueOnce([{ hits: 1, misses: 3, p95: 3 }]);
    expect((await repo.getSearchMetrics('ws')).cacheHitRate).toBe(25);
  });
  it('does not invent job timings when no job finished', async () => {
    raw.mockResolvedValueOnce([{ kind: null, ms: null }]);
    expect((await repo.getJobMetrics('ws')).averageJobDurationMs).toBeNull();
  });
  it('uses the overall job duration independently of type averages', async () => {
    raw.mockResolvedValueOnce([
      { kind: 'SYNC', ms: 20 },
      { kind: null, ms: 14 },
    ]);
    expect((await repo.getJobMetrics('ws')).averageJobDurationMs).toBe(14);
  });
});
