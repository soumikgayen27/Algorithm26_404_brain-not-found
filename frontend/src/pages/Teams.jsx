import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useFetch } from '../hooks';
import { Card, PageHeader, Spinner, LoadError, EmptyState, Notice } from '../components/common';
import { Select, ErrorBox } from '../components/ui';
import RegisterTeamForm from '../components/RegisterTeamForm';
import TeamCard from '../components/TeamCard';
import { registrationInfo } from '../utils';

export default function Teams() {
  const [params] = useSearchParams();
  const fromUrl = params.get('tournament') || '';
  const tq = useFetch('/tournaments');
  const teamsQ = useFetch('/teams');
  const [target, setTarget] = useState(fromUrl);
  const [filter, setFilter] = useState(fromUrl);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  if ((tq.loading && !tq.data) || (teamsQ.loading && !teamsQ.data)) return <Spinner />;
  if (tq.error || teamsQ.error) return <LoadError message={tq.error || teamsQ.error} onRetry={() => { tq.reload(); teamsQ.reload(); }} />;

  const tournaments = tq.data.tournaments;
  const byId = Object.fromEntries(tournaments.map((t) => [String(t.id), t]));
  const registrable = tournaments.filter((t) => ['upcoming', 'registration_open'].includes(t.status));
  const chosen = byId[target] && registrable.includes(byId[target]) ? byId[target] : registrable.find((t) => registrationInfo(t).open) || registrable[0];
  const info = chosen && registrationInfo(chosen);

  const refresh = () => { tq.reload(); teamsQ.reload(); };

  const teams = teamsQ.data.teams.filter((tm) =>
    (!filter || String(tm.tournament_id) === filter) &&
    `${tm.name} ${tm.captain_name}`.toLowerCase().includes(q.trim().toLowerCase()));

  const removeTeam = async (team) => {
    if (!window.confirm(`Remove "${team.name}" from ${team.tournament_name}?`)) return;
    setError('');
    try { await api(`/tournaments/${team.tournament_id}/teams/${team.id}`, { method: 'DELETE' }); refresh(); }
    catch (err) { setError(err.message); }
  };

  return (
    <div>
      <PageHeader title="Teams" subtitle="Register teams and see everyone who has joined." />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-white">Register a team</h2>
          {tournaments.length === 0 ? (
            <EmptyState title="Create a tournament first" text="Teams are registered inside a tournament." to="/tournaments/new" action="Create tournament" />
          ) : registrable.length === 0 ? (
            <Notice tone="slate" title="No tournament is accepting teams">Every tournament has already started. <Link to="/tournaments/new" className="font-semibold underline">Create a new one</Link>.</Notice>
          ) : (
            <div className="space-y-4">
              <Select label="Tournament" value={String(chosen.id)} onChange={(e) => setTarget(e.target.value)}>
                {registrable.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.team_count}/{t.max_teams})</option>)}
              </Select>
              <Notice tone={info.tone} title={info.title}>{info.detail}</Notice>
              {info.open
                ? <RegisterTeamForm key={chosen.id} tournamentId={chosen.id} onDone={refresh} />
                : <Link to={`/tournaments/${chosen.id}`} className="inline-block text-sm font-medium text-electric-400 hover:underline">Open this tournament →</Link>}
            </div>
          )}
        </Card>

        <div className="lg:col-span-3">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <select value={filter} onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-navy-800/70 px-3 py-2 text-sm text-white outline-none focus:border-electric-500">
              <option value="">All tournaments</option>
              {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search team or captain"
              className="flex-1 rounded-xl border border-white/10 bg-navy-800/70 px-4 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-electric-500" />
          </div>
          <div className="mb-3"><ErrorBox>{error}</ErrorBox></div>
          <h2 className="mb-3 text-base font-semibold text-white">Registered teams ({teams.length})</h2>
          {teams.length === 0 ? (
            <EmptyState title="No teams found" text="Register a team with the form, or change the filter." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((tm) => {
                const canRemove = ['upcoming', 'registration_open'].includes(byId[String(tm.tournament_id)]?.status);
                return <TeamCard key={`${tm.tournament_id}-${tm.id}`} team={tm} showTournament onRemove={canRemove ? removeTeam : undefined} />;
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
