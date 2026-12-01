import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useFetch } from '../hooks';
import { Card, StatusBadge, Spinner, LoadError, EmptyState, ProgressBar, Notice } from '../components/common';
import { Button, ErrorBox } from '../components/ui';
import RegisterTeamForm from '../components/RegisterTeamForm';
import TeamCard from '../components/TeamCard';
import { fmtDate, registrationInfo } from '../utils';

const Stat = ({ label, children }) => (
  <Card className="!p-4">
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
    <div className="mt-1.5 text-sm font-semibold text-white">{children}</div>
  </Card>
);

export default function TournamentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const tq = useFetch(`/tournaments/${id}`);
  const teamsQ = useFetch(`/tournaments/${id}/teams`);
  const t = tq.data?.tournament;
  const bracketQ = useFetch(t?.status === 'completed' ? `/tournaments/${id}/bracket` : null);
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');

  if (tq.loading && !tq.data) return <Spinner />;
  if (tq.error) return <LoadError message={tq.error} onRetry={tq.reload} />;

  const teams = teamsQ.data?.teams || [];
  const info = registrationInfo(t);
  const editable = ['upcoming', 'registration_open'].includes(t.status);
  const champion = bracketQ.data?.champion;
  const refresh = () => { tq.reload(); teamsQ.reload(); };

  const run = async (key, fn) => {
    setActionError(''); setBusy(key);
    try { await fn(); } catch (err) { setActionError(err.message); } finally { setBusy(''); }
  };

  const openRegistration = () => run('open', async () => {
    await api(`/tournaments/${id}`, { method: 'PATCH', body: { status: 'registration_open' } });
    refresh();
  });

  const generate = () => {
    if (!window.confirm(`Generate the bracket for ${t.team_count} teams? Registration will close and teams can no longer be added or removed.`)) return;
    run('bracket', async () => {
      await api(`/tournaments/${id}/bracket`, { method: 'POST' });
      refresh();
    });
  };

  const removeTeam = (team) => {
    if (!window.confirm(`Remove "${team.name}" from this tournament?`)) return;
    run('remove', async () => {
      await api(`/tournaments/${id}/teams/${team.id}`, { method: 'DELETE' });
      refresh();
    });
  };

  const remove = () => {
    if (!window.confirm(`Delete "${t.name}"? Its teams, matches and results will be deleted too. This cannot be undone.`)) return;
    run('delete', async () => {
      await api(`/tournaments/${id}`, { method: 'DELETE' });
      navigate('/tournaments');
    });
  };

  return (
    <div>
      <Link to="/tournaments" className="text-sm text-slate-400 hover:text-white">← All tournaments</Link>

      <div className="mb-6 mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{t.name}</h1>
            <StatusBadge status={t.status} />
          </div>
          <p className="mt-1 text-sm text-slate-400">{t.category}</p>
          {t.description && <p className="mt-3 max-w-2xl text-sm text-slate-300">{t.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {t.status === 'upcoming' && <Button variant="primary" busy={busy === 'open'} onClick={openRegistration}>Open registration</Button>}
          {editable && <Link to={`/tournaments/${id}/edit`} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10">Edit</Link>}
          <Button variant="danger" busy={busy === 'delete'} onClick={remove}>Delete</Button>
        </div>
      </div>

      <div className="mb-5 space-y-3">
        <ErrorBox>{actionError}</ErrorBox>
        {t.status === 'completed' && (
          <Notice tone="blue" title={champion ? `🏆 Tournament complete. Champion: ${champion.name}` : '🏆 Tournament complete'}>
            All matches have been played. <Link to={`/results?tournament=${id}`} className="font-semibold underline">See the results</Link>
          </Notice>
        )}
        {t.status === 'ongoing' && (
          <Notice tone="amber" title={`Tournament in progress: ${t.completed_matches} of ${t.total_matches} matches played`}>
            <Link to={`/bracket?tournament=${id}`} className="font-semibold underline">View the bracket</Link>{' · '}
            <Link to={`/matches?tournament=${id}`} className="font-semibold underline">Enter match results</Link>
          </Notice>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Registration opens">{fmtDate(t.reg_start)}</Stat>
        <Stat label="Registration closes">{fmtDate(t.reg_end)}</Stat>
        <Stat label="Teams">
          {t.team_count} / {t.max_teams}
          <div className="mt-2"><ProgressBar value={t.team_count} max={t.max_teams} color={t.team_count >= t.max_teams ? 'bg-amber-400' : 'bg-electric-500'} /></div>
        </Stat>
        <Stat label="Matches played">
          {t.total_matches > 0 ? `${t.completed_matches} / ${t.total_matches}` : 'Bracket not generated'}
          {t.total_matches > 0 && <div className="mt-2"><ProgressBar value={t.completed_matches} max={t.total_matches} /></div>}
        </Stat>
      </div>

      {editable && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">Ready to start?</h2>
              <p className="mt-1 text-sm text-slate-400">
                {t.team_count < 2
                  ? 'Register at least 2 teams to generate the bracket.'
                  : `The draw is random. ${t.team_count} teams will be placed in the bracket${(t.team_count & (t.team_count - 1)) ? ', with BYEs added where needed' : ''}.`}
              </p>
            </div>
            <Button variant="primary" busy={busy === 'bracket'} disabled={t.team_count < 2} onClick={generate}>Generate bracket</Button>
          </div>
        </Card>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <Notice tone={info.tone} title={info.title}>{info.detail}</Notice>
          {info.open && (
            <Card>
              <h2 className="mb-4 text-base font-semibold text-white">Register a team</h2>
              <RegisterTeamForm tournamentId={id} onDone={refresh} />
            </Card>
          )}
        </div>

        <div className="lg:col-span-3">
          <h2 className="mb-3 text-base font-semibold text-white">Registered teams ({teams.length})</h2>
          {teamsQ.loading && !teamsQ.data ? <Spinner /> : teamsQ.error ? <LoadError message={teamsQ.error} onRetry={teamsQ.reload} /> :
            teams.length === 0 ? <EmptyState title="No teams yet" text={info.open ? 'Use the form to register the first team.' : 'Teams will appear here once registered.'} /> : (
              <div className="grid gap-3 sm:grid-cols-2">
                {teams.map((tm) => <TeamCard key={tm.id} team={tm} onRemove={editable ? removeTeam : undefined} />)}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
