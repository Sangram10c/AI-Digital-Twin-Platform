'use client';

import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import {
  AdminSystemHealth,
  AdminQueuesTable,
  AdminProvidersGrid,
  AdminWorkspacesTable,
  AdminSkeleton,
} from '@/features/admin';

export default function AdminOverviewPage() {
  // Platform overview — admin-scoped, not workspace-scoped
  const { data: overview, isLoading: isOverviewLoading } = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => adminService.getOverview(),
    retry: 1,
  });

  // System health probes
  const { data: health, isLoading: isHealthLoading } = useQuery({
    queryKey: ['admin', 'health'],
    queryFn: () => adminService.getHealth(),
  });

  const { data: readiness, isLoading: isReadinessLoading } = useQuery({
    queryKey: ['admin', 'readiness'],
    queryFn: () => adminService.getReadiness(),
  });

  // Platform-wide job statistics (admin endpoint, not workspace-scoped)
  const { data: jobs, isLoading: isJobsLoading } = useQuery({
    queryKey: ['admin', 'jobs'],
    queryFn: () => adminService.getAdminJobStats(),
    retry: 1,
  });

  // Platform AI provider metrics (admin endpoint)
  const { data: providers, isLoading: isProvidersLoading } = useQuery({
    queryKey: ['admin', 'providers'],
    queryFn: () => adminService.getAdminProviders(),
    retry: 1,
  });

  // All workspaces (admin view — not filtered by current user)
  const { data: workspacesData, isLoading: isWorkspacesLoading } = useQuery({
    queryKey: ['admin', 'workspaces'],
    queryFn: () => adminService.getAdminWorkspaces(),
    retry: 1,
  });

  const isLoading =
    isHealthLoading &&
    isReadinessLoading &&
    isJobsLoading &&
    isOverviewLoading &&
    isProvidersLoading &&
    isWorkspacesLoading;

  if (isLoading) {
    return <AdminSkeleton />;
  }

  return (
    <div className="space-y-8 pb-16">
      {/* 1. Header */}
      <div className="space-y-1 pb-4 border-b border-slate-800/80">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          Platform Operations &amp; Telemetry
        </h1>
        <p className="text-xs text-slate-400">
          Infrastructure health, BullMQ background queues, pgvector embedding pipelines, and AI
          provider routing.
        </p>
      </div>

      {/* 2. Platform Overview KPIs */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: overview.totalUsers },
            { label: 'Workspaces', value: overview.totalWorkspaces },
            { label: 'Repositories', value: overview.totalRepositories },
            { label: 'Knowledge Chunks', value: overview.totalKnowledgeChunks },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-slate-800 bg-[#0b101f] p-4">
              <p className="text-xs text-slate-400">{kpi.label}</p>
              <p className="text-2xl font-bold text-white mt-1">
                {kpi.value?.toLocaleString() ?? '\u2014'}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 3. System Infrastructure Health */}
      <AdminSystemHealth health={health} readiness={readiness} />

      {/* 4. BullMQ Queues Status Table */}
      <AdminQueuesTable jobs={jobs} />

      {/* 5. AI Provider Abstraction Layer */}
      <AdminProvidersGrid ai={providers} />

      {/* 6. Registered Workspaces Overview */}
      <AdminWorkspacesTable workspaces={workspacesData?.data ?? []} />
    </div>
  );
}
