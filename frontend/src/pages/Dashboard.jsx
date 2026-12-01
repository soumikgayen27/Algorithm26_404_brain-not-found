import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useFetch } from '../hooks';
import { Card, PageHeader, Spinner, LoadError, EmptyState, ProgressBar, StatusBadge } from '../components/common';
import StatusChart from '../components/StatusChart';
import { fmtDate } from '../utils';

const CARDS = [
  ['total_tournaments', 'Tournaments', '🏆'],
  ['registered_teams', 'Registered teams', '👥'],
  ['ongoing_matches', 'Matches in play', '⚡'],
  ['completed_tournaments', 'Completed tournaments', '✅'],
];

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch('/dashboard');

  if (loading && !data) return <Spinner />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  const { stats, recent_tournaments: recent, by_status } = data;

  return (
    <div>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} subtitle="Your tournaments and their progress at a glance.">
        <Link to="/tournaments/new" className="rounded-xl bg-electric-500 px-4 py-2 text-sm font-semibold text-white hover:bg-electric-600">+ New tournament</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {CARDS.map(([key, label, icon]) => (
          <Card key={key}>
            <div className="text-2xl">{icon}</div>
            <p className="mt-3 text-3xl font-extrabold text-white">{stats[key]}</p>
            <p className="text-sm text-slate-400">{label}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-white">Tournaments by status</h2>
          <StatusChart byStatus={by_status} />
        </Card>

        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recent tournaments</h2>
            <Link to="/tournaments" className="text-sm font-medium text-electric-400 hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="No tournaments yet" text="Create your first tournament to start registering teams." to="/tournaments/new" action="Create tournament" />
          ) : (
            <ul className="divide-y divide-white/5">
              {recent.map((t) => (
                <li key={t.id}>
                  <Link to={`/tournaments/${t.id}`} className="block rounded-lg py-3 transition hover:bg-white/5 sm:px-2">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate font-medium text-white">{t.name}</p>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{t.category} · {t.team_count}/{t.max_teams} teams · registration ends {fmtDate(t.reg_end)}</p>
                    {t.total_matches > 0 && (
                      <div className="mt-2 flex items-center gap-3">
                        <div className="flex-1"><ProgressBar value={t.completed_matches} max={t.total_matches} /></div>
                        <span className="text-xs text-slate-400">{t.completed_matches}/{t.total_matches} matches</span>
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
