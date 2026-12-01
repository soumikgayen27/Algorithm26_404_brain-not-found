import { STATUS, STATUS_ORDER } from '../utils';

// Simple horizontal bar chart: how many tournaments are in each status.
export default function StatusChart({ byStatus = [] }) {
  const counts = Object.fromEntries(byStatus.map((r) => [r.status, r.count]));
  const total = STATUS_ORDER.reduce((n, s) => n + (counts[s] || 0), 0);
  const max = Math.max(1, ...STATUS_ORDER.map((s) => counts[s] || 0));

  if (total === 0) return <p className="py-8 text-center text-sm text-slate-500">No tournaments yet. The chart appears once you create one.</p>;

  return (
    <div className="space-y-4" role="img" aria-label="Tournaments by status">
      {STATUS_ORDER.map((s) => {
        const n = counts[s] || 0;
        return (
          <div key={s}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="text-slate-300">{STATUS[s].label}</span>
              <span className="font-semibold text-white">{n}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full transition-all duration-500 ${STATUS[s].bar}`} style={{ width: `${(n / max) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
