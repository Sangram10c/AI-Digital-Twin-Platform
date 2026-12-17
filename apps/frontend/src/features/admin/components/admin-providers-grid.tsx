import { Card } from '@/components/ui/card';
import type { ProviderMetrics } from '@/services/admin.service';
export function AdminProvidersGrid({ ai }: { ai?: ProviderMetrics }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold text-white">Recorded AI usage</h2>
      <p className="text-xs text-slate-400">
        {ai
          ? ai.totalTokens.toLocaleString() + ' estimated tokens in the reporting period'
          : 'Usage unavailable'}
      </p>
      {ai && !ai.providers?.length && (
        <p className="text-xs text-slate-400">No model activity recorded for this period.</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {ai?.providers?.map((p) => (
          <Card
            key={JSON.stringify([p.provider, p.model])}
            className="p-4 border-slate-800 bg-[#0b101f] space-y-2 text-xs text-slate-300"
          >
            <h3 className="font-bold text-white">{p.provider}</h3>
            <p className="break-all">{p.model}</p>
            <p>{p.calls.toLocaleString()} requests</p>
            <p>{p.totalTokens.toLocaleString()} estimated tokens</p>
            <p>
              Average latency{' '}
              {p.averageLatencyMs == null ? 'unavailable' : p.averageLatencyMs + ' ms'}
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}
