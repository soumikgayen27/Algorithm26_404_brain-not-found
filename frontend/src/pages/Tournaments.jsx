import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../hooks';
import { PageHeader, Spinner, LoadError, EmptyState } from '../components/common';
import TournamentCard from '../components/TournamentCard';
import { STATUS, STATUS_ORDER } from '../utils';

export default function Tournaments() {
  const { data, error, loading, reload } = useFetch('/tournaments');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');

  if (loading && !data) return <Spinner />;
  if (error) return <LoadError message={error} onRetry={reload} />;

  const all = data.tournaments;
  const shown = all.filter((t) => (filter === 'all' || t.status === filter) && `${t.name} ${t.category}`.toLowerCase().includes(q.trim().toLowerCase()));
  const count = (s) => all.filter((t) => t.status === s).length;

  return (
    <div>
      <PageHeader title="Tournaments" subtitle={`${all.length} in total`}>
        <Link to="/tournaments/new" className="rounded-xl bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-600">+ New tournament</Link>
      </PageHeader>

      {all.length === 0 ? (
        <EmptyState title="No tournaments yet" text="Create a tournament, register teams, then generate the bracket." to="/tournaments/new" action="Create your first tournament" />
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {[['all', `All (${all.length})`], ...STATUS_ORDER.map((s) => [s, `${STATUS[s].label} (${count(s)})`])].map(([key, label]) => (
                <button key={key} onClick={() => setFilter(key)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${filter === key ? 'bg-electric-500 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>
                  {label}
                </button>
              ))}
            </div>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or category"
              className="w-full rounded-xl border border-white/10 bg-navy-800/70 px-4 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-electric-500 lg:w-72" />
          </div>
          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-slate-400">No tournaments match your filter.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{shown.map((t) => <TournamentCard key={t.id} t={t} />)}</div>
          )}
        </>
      )}
    </div>
  );
}
