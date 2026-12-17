import type { AdminJobStats } from '@/services/admin.service';
export function AdminQueuesTable({ jobs }: { jobs?: AdminJobStats }) {
  if (!jobs) return <p>Job statistics unavailable</p>;
  const counts = {
    Pending: jobs.pendingJobs,
    Queued: jobs.queuedJobs,
    Running: jobs.runningJobs,
    Completed: jobs.completedJobs,
    Failed: jobs.failedJobs,
    Retrying: jobs.retryingJobs,
    Cancelled: jobs.cancelledJobs,
  };
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold text-white">Background jobs ({jobs.totalJobs})</h2>
      <dl className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {Object.entries(counts).map(([label, count]) => (
          <div className="rounded-xl p-3 bg-[#0b101f] border border-slate-800" key={label}>
            <dt className="text-xs text-slate-400">{label}</dt>
            <dd className="font-mono text-white">{count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
