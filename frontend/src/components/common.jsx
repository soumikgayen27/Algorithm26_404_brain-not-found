import { Link } from 'react-router-dom';
import { STATUS } from '../utils';

export const Card = ({ className = '', children }) => (
  <div className={`rounded-2xl border border-white/10 bg-navy-900 p-5 ${className}`}>{children}</div>
);

export const StatusBadge = ({ status }) => {
  const s = STATUS[status] || STATUS.upcoming;
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.badge}`}>{s.label}</span>;
};

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export const Spinner = ({ label = 'Loading…' }) => (
  <div className="grid place-items-center gap-3 py-16 text-slate-400">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-electric-400" />
    <span className="text-sm">{label}</span>
  </div>
);

export function LoadError({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
      <p className="text-red-300">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 rounded-lg bg-white/10 px-4 py-1.5 text-sm font-medium text-white hover:bg-white/20">Try again</button>
      )}
    </div>
  );
}

export function EmptyState({ title, text, to, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 bg-navy-900/50 p-10 text-center">
      <p className="text-lg font-semibold text-white">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">{text}</p>}
      {to && (
        <Link to={to} className="mt-5 inline-block rounded-xl bg-electric-500 px-5 py-2 text-sm font-semibold text-white hover:bg-electric-600">{action}</Link>
      )}
    </div>
  );
}

export function ProgressBar({ value, max, color = 'bg-electric-500' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

const TONES = {
  green: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  red: 'border-red-500/30 bg-red-500/10 text-red-200',
  slate: 'border-white/10 bg-white/5 text-slate-300',
  blue: 'border-electric-500/30 bg-electric-500/10 text-blue-200',
};
export const Notice = ({ tone = 'slate', title, children }) => (
  <div className={`rounded-xl border px-4 py-3 text-sm ${TONES[tone]}`}>
    {title && <p className="font-semibold">{title}</p>}
    {children && <p className={title ? 'mt-0.5 opacity-90' : ''}>{children}</p>}
  </div>
);
