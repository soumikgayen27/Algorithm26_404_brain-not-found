import { Link } from 'react-router-dom';
import { useFetch, useSelectedTournament } from '../hooks';
import { PageHeader, Spinner, LoadError, EmptyState, Notice, ProgressBar, StatusBadge } from '../components/common';
import TournamentPicker from '../components/TournamentPicker';
import MatchBox from '../components/MatchBox';

// The first round that still has a real (non-BYE) match to play.
const currentRoundOf = (rounds) =>
  rounds.find((r) => r.matches.some((m) => !m.is_bye && m.status !== 'completed'))?.round_number ?? null;

export default function Bracket() {
  const tq = useFetch('/tournaments');
  const [id, setId] = useSelectedTournament(tq.data?.tournaments);
  const bq = useFetch(id ? `/tournaments/${id}/bracket` : null);

  if (tq.loading && !tq.data) return <Spinner />;
  if (tq.error) return <LoadError message={tq.error} onRetry={tq.reload} />;
  const tournaments = tq.data.tournaments;

  if (tournaments.length === 0)
    return (<div><PageHeader title="Bracket" /><EmptyState title="No tournaments yet" text="Create a tournament and register teams to see its bracket." to="/tournaments/new" action="Create tournament" /></div>);

  const b = bq.data;
  const t = b?.tournament;
  const current = b ? currentRoundOf(b.rounds) : null;

  return (
    <div>
      <PageHeader title="Bracket" subtitle="Knockout structure and match progression."><TournamentPicker tournaments={tournaments} value={id} onChange={setId} /></PageHeader>

      {!b && !bq.error ? <Spinner /> : bq.error ? <LoadError message={bq.error} onRetry={bq.reload} /> : !b.generated ? (
        <div className="space-y-4">
          <Notice tone="amber" title="The bracket has not been generated yet">
            {t.team_count} of {t.max_teams} teams are registered. Once registration is done, open the tournament and click "Generate bracket".
          </Notice>
          <Link to={`/tournaments/${t.id}`} className="inline-block rounded-xl bg-electric-500 px-5 py-2 text-sm font-semibold text-white hover:bg-electric-600">Open tournament</Link>
        </div>
      ) : (
        <>
          <div className="mb-5 space-y-3">
            {b.champion ? (
              <Notice tone="blue" title={`🏆 Tournament complete. Champion: ${b.champion.name}`}>
                <Link to={`/results?tournament=${t.id}`} className="font-semibold underline">See the full results</Link>
              </Notice>
            ) : (
              <Notice tone="amber" title={`Current round: ${b.rounds.find((r) => r.round_number === current)?.name}`}>
                {t.completed_matches} of {t.total_matches} matches played.{' '}
                <Link to={`/matches?tournament=${t.id}`} className="font-semibold underline">Enter match results</Link>
              </Notice>
            )}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <StatusBadge status={t.status} />
              <div className="w-40"><ProgressBar value={t.completed_matches} max={t.total_matches} /></div>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-slate-400" />Upcoming</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-amber-400" />Ongoing</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-electric-400" />Completed</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-4">
            <div className="flex min-w-max items-stretch gap-10">
              {b.rounds.map((r) => {
                const isCurrent = r.round_number === current;
                const allDone = r.matches.every((m) => m.status === 'completed');
                return (
                  <div key={r.round_number} className="flex flex-col">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold uppercase tracking-wide text-white">{r.name}</h2>
                      {isCurrent && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30">Current round</span>}
                      {!isCurrent && allDone && <span className="text-[11px] text-slate-500">Done</span>}
                    </div>
                    <div className="flex flex-1 flex-col justify-around gap-4">
                      {r.matches.map((m) => (
                        <div key={m.id} className="relative">
                          {r.round_number > 1 && <i className="absolute -left-5 top-1/2 h-px w-5 bg-white/15" />}
                          <MatchBox match={m} />
                          {r.round_number < b.rounds.length && <i className="absolute -right-5 top-1/2 h-px w-5 bg-white/15" />}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
