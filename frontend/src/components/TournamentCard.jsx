import { Link } from 'react-router-dom';
import { StatusBadge, ProgressBar } from './common';
import { fmtDate, STATUS } from '../utils';

export default function TournamentCard({ t }) {
  const full = t.team_count >= t.max_teams;
  return (
    <Link to={`/tournaments/${t.id}`} className="group flex flex-col gap-4 rounded-2xl border border-white/10 bg-navy-900 p-5 transition hover:-translate-y-0.5 hover:border-electric-500/50">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-white group-hover:text-electric-400">{t.name}</p>
          <p className="text-sm text-slate-400">{t.category}</p>
        </div>
        <StatusBadge status={t.status} />
      </div>
      <div>
        <div className="mb-1.5 flex justify-between text-xs text-slate-400">
          <span>Teams</span>
          <span className={full ? 'font-semibold text-amber-300' : ''}>{t.team_count} / {t.max_teams}{full ? ' · full' : ''}</span>
        </div>
        <ProgressBar value={t.team_count} max={t.max_teams} color={full ? 'bg-amber-400' : 'bg-electric-500'} />
      </div>
      {t.total_matches > 0 && (
        <div>
          <div className="mb-1.5 flex justify-between text-xs text-slate-400">
            <span>Match progress</span><span>{t.completed_matches} / {t.total_matches} played</span>
          </div>
          <ProgressBar value={t.completed_matches} max={t.total_matches} color={STATUS[t.status]?.bar} />
        </div>
      )}
      <p className="text-xs text-slate-500">Registration: {fmtDate(t.reg_start)} – {fmtDate(t.reg_end)}</p>
    </Link>
  );
}
