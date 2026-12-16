/**
 * Admin Service Unit Tests
 *
 * Tests the admin service API calls using mocked axios.
 * No backend required.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { adminService } from '@/services/admin.service';

// Mock the api module entirely
vi.mock('@/services/api.service', () => ({
  api: {
    get: vi.fn(),
  },
}));

import { api } from '@/services/api.service';
const mockGet = api.get as ReturnType<typeof vi.fn>;

describe('Admin Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getOverview()', () => {
    it('fetches platform overview from /admin/overview', async () => {
      const mockData = {
        totalUsers: 100,
        totalWorkspaces: 10,
        totalRepositories: 50,
        totalJobs: 200,
        totalKnowledgeChunks: 5000,
        totalConversations: 300,
        activeUsersLast30Days: 80,
        generatedAt: new Date().toISOString(),
      };
      mockGet.mockResolvedValueOnce({ data: mockData });

      const result = await adminService.getOverview();

      expect(mockGet).toHaveBeenCalledWith('/admin/overview');
      expect(result.totalUsers).toBe(100);
      expect(result.totalWorkspaces).toBe(10);
    });
  });

  describe('getAdminWorkspaces()', () => {
    it('fetches paginated workspaces from /admin/workspaces', async () => {
      const mockData = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };
      mockGet.mockResolvedValueOnce({ data: mockData });

      const result = await adminService.getAdminWorkspaces(1, 20);

      expect(mockGet).toHaveBeenCalledWith('/admin/workspaces', { params: { page: 1, limit: 20 } });
      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('getAdminJobStats()', () => {
    it('fetches job statistics from /admin/jobs', async () => {
      const mockData = {
        totalJobs: 150,
        pendingJobs: 5,
        queuedJobs: 2,
        runningJobs: 3,
        completedJobs: 130,
        failedJobs: 10,
        cancelledJobs: 0,
        retryingJobs: 0,
        generatedAt: new Date().toISOString(),
      };
      mockGet.mockResolvedValueOnce({ data: mockData });

      const result = await adminService.getAdminJobStats();

      expect(mockGet).toHaveBeenCalledWith('/admin/jobs');
      expect(result.totalJobs).toBe(150);
      expect(result.failedJobs).toBe(10);
    });
  });

  describe('getAuditLogs()', () => {
    it('fetches audit logs with pagination params', async () => {
      const mockData = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };
      mockGet.mockResolvedValueOnce({ data: mockData });

      const result = await adminService.getAuditLogs(1, 20);

      expect(mockGet).toHaveBeenCalledWith('/admin/audit-logs', {
        params: { page: 1, limit: 20 },
      });
      expect(result.data).toHaveLength(0);
    });

    it('passes optional filters as query params', async () => {
      mockGet.mockResolvedValueOnce({
        data: { data: [], total: 0, page: 1, limit: 20, totalPages: 0 },
      });

      await adminService.getAuditLogs(1, 10, { action: 'LOGIN', userId: 'user-1' });

      expect(mockGet).toHaveBeenCalledWith('/admin/audit-logs', {
        params: { page: 1, limit: 10, action: 'LOGIN', userId: 'user-1' },
      });
    });
  });

  describe('getHealth() / getReadiness()', () => {
    it('returns degraded status when request fails', async () => {
      mockGet.mockRejectedValueOnce(new Error('Network Error'));

      const result = await adminService.getHealth();
      expect(result.status).toBe('degraded');
    });

    it('returns ok status on success', async () => {
      mockGet.mockResolvedValueOnce({ data: { status: 'ok' } });

      const result = await adminService.getHealth();
      expect(result.status).toBe('ok');
    });
  });
});
