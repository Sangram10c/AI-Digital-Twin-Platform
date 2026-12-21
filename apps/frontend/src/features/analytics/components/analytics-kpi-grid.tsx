'use client';

import { Card } from '@/components/ui/card';
import {
  OverviewKPI,
  AiAnalytics,
  SearchAnalytics,
  JobAnalytics,
} from '@/services/analytics.service';

interface AnalyticsKpiGridProps {
  overview?: OverviewKPI;
  ai?: AiAnalytics;
  search?: SearchAnalytics;
  jobs?: JobAnalytics;
}

export function AnalyticsKpiGrid({ overview, ai, search, jobs }: AnalyticsKpiGridProps) {
  const cards = [
    {
      title: 'Repositories',
      value: (overview?.totalRepositories ?? 0).toString(),
      subtext: `${overview?.totalKnowledgeChunks?.toLocaleString() ?? 0} indexed chunks`,
    },
    {
      title: 'AI tokens',
      value: (ai?.totalTokens ?? overview?.totalTokensUsed ?? 0).toLocaleString(),
      subtext: `$${ai?.estimatedCostUsd?.toFixed(4) ?? '0.0000'} est. cost (${ai?.totalRequests ?? 0} calls)`,
    },
    {
      title: 'Average search latency',
      value: search?.totalQueries ? search.averageLatencyMs + 'ms' : '\u2014',
      subtext: `${search?.totalQueries ?? overview?.totalSearches ?? 0} queries • ${search?.cacheHitRate == null ? 'No cache sample' : search.cacheHitRate.toFixed(0) + '% cache'}`,
    },
    {
      title: 'Job success rate',
      value: jobs?.successRate == null ? '\u2014' : jobs.successRate + '%',
      subtext: `${jobs?.completedJobs ?? 0} completed • ${jobs?.failedJobs ?? 0} failed`,
    },
  ];

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((c) => (
        <Card
          key={c.title}
          className="p-3 sm:p-5 border border-slate-800/80 bg-[#0b101f] rounded-2xl shadow-xl space-y-2 hover:border-slate-700 transition-colors"
        >
          <p className="text-sm font-medium text-muted-foreground">{c.title}</p>
          <p className="text-2xl font-semibold tabular-nums text-foreground tracking-tight [overflow-wrap:anywhere]">
            {c.value}
          </p>
          <p className="text-xs text-muted-foreground">{c.subtext}</p>
        </Card>
      ))}
    </div>
  );
}
