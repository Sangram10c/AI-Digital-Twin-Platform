import { expect, it, vi } from 'vitest';
import { api } from './api.service';
import { adminService } from './admin.service';
vi.mock('./api.service', () => ({ api: { get: vi.fn() } }));
it('reads the platform metrics envelope for provider usage', async () => {
  const metrics = {
    totalTokens: 132,
    providers: [
      { provider: 'google', model: 'example', totalTokens: 132, calls: 1, averageLatencyMs: 37 },
    ],
  };
  vi.mocked(api.get).mockResolvedValueOnce({ data: { metrics } });
  expect(await adminService.getAdminProviders()).toEqual(metrics);
});
