export function Field({ label, hint, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-300">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border border-white/10 bg-navy-800/70 px-4 py-2.5 text-white placeholder-slate-500 outline-none transition focus:border-electric-500 focus:ring-2 focus:ring-electric-500/30"
      />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

const control =
  'w-full rounded-xl border border-white/10 bg-navy-800/70 px-4 py-2.5 text-white placeholder-slate-500 outline-none transition focus:border-electric-500 focus:ring-2 focus:ring-electric-500/30';

export function TextArea({ label, hint, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-300">{label}</span>
      <textarea {...props} className={control} />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Select({ label, hint, children, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-300">{label}</span>
      <select {...props} className={control}>{children}</select>
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function PrimaryButton({ busy, children, ...props }) {
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className="w-full rounded-xl bg-gradient-to-r from-electric-500 to-electric-600 px-4 py-2.5 font-semibold text-white shadow-lg shadow-electric-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {busy ? 'Please wait…' : children}
    </button>
  );
}

// Smaller button for toolbars. variant: primary | ghost | danger
export function Button({ variant = 'ghost', busy, children, className = '', ...props }) {
  const styles = {
    primary: 'bg-electric-500 text-white hover:bg-electric-600',
    ghost: 'border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10',
    danger: 'border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20',
  };
  return (
    <button
      type="button"
      {...props}
      disabled={busy || props.disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {busy ? 'Please wait…' : children}
    </button>
  );
}

export const ErrorBox = ({ children }) =>
  children ? <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{children}</div> : null;
