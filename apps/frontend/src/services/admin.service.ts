/**
 * Admin Service
 *
 * Connects to the NestJS admin module at `/api/v1/admin/*`.
 * All endpoints require the authenticated user to have the ADMIN platform role.
 * The backend enforces this — frontend guards are UX-only.
 */
import { api } from './api.service';

// ===================================================
// System Probe types (health / readiness probes)
// ===================================================
export interface SystemProbeResponse {
  status: 'ok' | 'error' | 'degraded' | 'unhealthy';
  timestamp?: string;
  checks?: { database?: string; redis?: string };
  details?: {
    database?: { status: string; latency?: number };
    redis?: { status: string; latency?: number };
    memory?: { usedMb: number; totalMb: number };
  };
}

// ===================================================
// Platform Overview
// ===================================================
export interface AdminOverview {
  totalUsers: number;
  totalWorkspaces: number;
  totalRepositories: number;
  totalJobs: number;
  totalKnowledgeChunks: number;
  totalConversations: number;
  activeUsersLast30Days: number;
  generatedAt: string;
}

// ===================================================
// Admin Workspaces
// ===================================================
export interface ProviderMetrics {
  totalTokens: number;
  providers: {
    provider: string;
    model: string;
    calls: number;
    averageLatencyMs: number | null;
    totalTokens: number;
  }[];
}
export interface AdminWorkspaceItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  status: string;
  ownerId: string;
  role: string | null;
  ownerEmail?: string | null;
  memberCount: number;
  repositoryCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedAdminWorkspaces {
  data: AdminWorkspaceItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ===================================================
// Admin Job Stats
// ===================================================
export interface AdminJobStats {
  totalJobs: number;
  pendingJobs: number;
  queuedJobs: number;
  runningJobs: number;
  completedJobs: number;
  failedJobs: number;
  cancelledJobs: number;
  retryingJobs: number;
  generatedAt: string;
}

export interface AdminJobItem {
  id: string;
  name: string;
  status: string;
  workspaceId?: string | null;
  errorMessage?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export interface PaginatedAdminJobs {
  data: AdminJobItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ===================================================
// Admin Audit Logs
// ===================================================
export interface AdminAuditLogItem {
  id: string;
  userId?: string | null;
  userEmail?: string | null;
  workspaceId?: string | null;
  action: string;
  resourceType?: string | null;
  resourceId?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface PaginatedAuditLogs {
  data: AdminAuditLogItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ===================================================
// Admin Service
// ===================================================
export const adminService = {
  /**
   * Get application health summary (unauthenticated — public probe)
   */
  async getHealth(): Promise<SystemProbeResponse> {
    try {
      const { data } = await api.get<SystemProbeResponse>('/health', {
        baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000',
      });
      return data || { status: 'degraded' };
    } catch {
      return { status: 'degraded' };
    }
  },

  /**
   * Get readiness probe — database + Redis (unauthenticated — public probe)
   */
  async getReadiness(): Promise<SystemProbeResponse> {
    try {
      const { data } = await api.get<SystemProbeResponse>('/ready', {
        baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000',
      });
      return data || { status: 'degraded' };
    } catch {
      return { status: 'degraded' };
    }
  },

  /**
   * Get platform-wide overview KPIs (ADMIN only)
   */
  async getOverview(): Promise<AdminOverview> {
    const { data } = await api.get<AdminOverview>('/admin/overview');
    return data;
  },

  /**
   * Get all workspaces (ADMIN only — not user-scoped)
   */
  async getAdminWorkspaces(page = 1, limit = 20): Promise<PaginatedAdminWorkspaces> {
    const { data } = await api.get<PaginatedAdminWorkspaces>('/admin/workspaces', {
      params: { page, limit },
    });
    return data;
  },

  /**
   * Get platform-wide job statistics (ADMIN only)
   */
  async getAdminJobStats(): Promise<AdminJobStats> {
    const { data } = await api.get<AdminJobStats>('/admin/jobs');
    return data;
  },

  /**
   * Get paginated job list with optional filters (ADMIN only)
   */
  async getAdminJobsList(page = 1, limit = 20, status?: string): Promise<PaginatedAdminJobs> {
    const { data } = await api.get<PaginatedAdminJobs>('/admin/jobs/list', {
      params: { page, limit, ...(status ? { status } : {}) },
    });
    return data;
  },

  /**
   * Get AI provider metrics (ADMIN only — delegates to platform analytics)
   */
  async getAdminProviders(): Promise<ProviderMetrics> {
    const { data } = await api.get<{ metrics: ProviderMetrics }>('/admin/providers');
    return data.metrics;
  },

  /**
   * Get paginated audit logs (ADMIN only)
   */
  async getAuditLogs(
    page = 1,
    limit = 20,
    filters?: { userId?: string; workspaceId?: string; action?: string },
  ): Promise<PaginatedAuditLogs> {
    const { data } = await api.get<PaginatedAuditLogs>('/admin/audit-logs', {
      params: { page, limit, ...filters },
    });
    return data;
  },

  /**
   * Get system health via admin endpoint (ADMIN only)
   */
  async getAdminHealth(): Promise<unknown> {
    const { data } = await api.get('/admin/health');
    return data;
  },
};
