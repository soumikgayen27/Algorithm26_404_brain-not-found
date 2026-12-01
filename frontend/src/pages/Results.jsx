import { Link } from 'react-router-dom';
import { useFetch, useSelectedTournament } from '../hooks';
import { PageHeader, Card, Spinner, LoadError, EmptyState, Notice, ProgressBar } from '../components/common';
import TournamentPicker from '../components/TournamentPicker';
import { fmtDate } from '../utils';

const Score = ({ m }) => (
  <p className="text-sm text-white">
    <span className={m.winner_id === m.team1_id ? 'font-bold' : 'text-slate-400'}>{m.team1_name}</span>
    <span className="mx-2 text-slate-500">{m.score1} – {m.score2}</span>
    <span className={m.winner_id === m.team2_id ? 'font-bold' : 'text-slate-400'}>{m.team2_name}</span>
  </p>
);

function HallOfChampions({ champions, onOpen }) {
  if (champions.length === 0)
    return <EmptyState title="No champions yet" text="Champions appear here once a tournament's final has been played." />;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {champions.map((c) => (
        <button key={c.tournament_id} onClick={() => onOpen(c.tournament_id)}
          className="rounded-2xl border border-white/10 bg-navy-900 p-5 text-left transition hover:-translate-y-0.5 hover:border-electric-500/50">
          <p className="text-xs text-slate-500">{c.tournament_name} · {c.category}</p>
          <p className="mt-2 text-xl font-extrabold text-white">🏆 {c.champion_name}</p>
          {c.runner_up_name && <p className="mt-1 text-sm text-slate-400">Runner-up: {c.runner_up_name}</p>}
          <p className="mt-3 text-xs text-slate-500">Finished {fmtDate(c.completed_at)}</p>
        </button>
      ))}
    </div>
  );
}

function TournamentResults({ id }) {
  const rq = useFetch(`/results/${id}`);
  if (!rq.data && !rq.error) return <Spinner />;
  if (rq.error) return <LoadError message={rq.error} onRetry={rq.reload} />;
  const { tournament: t, completed, champion, final, semifinals, matches } = rq.data;
  const rounds = [...new Set(matches.map((m) => m.round_number))];

  return (
    <div className="space-y-6">
      {completed && champion ? (
        <div className="rounded-2xl border border-electric-500/40 bg-gradient-to-br from-electric-500/20 to-navy-900 p-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-electric-400">Tournament complete</p>
          <p className="mt-3 text-4xl font-extrabold text-white">🏆 {champion.champion_name}</p>
          <p className="mt-2 text-sm text-slate-300">Captain: {champion.champion_captain}</p>
          {champion.runner_up_name && <p className="mt-1 text-sm text-slate-400">Runner-up: {champion.runner_up_name}</p>}
        </div>
      ) : (
        <Notice tone="amber" title="This tournament is not finished yet">
          {t.total_matches > 0
            ? `${t.completed_matches} of ${t.total_matches} matches played so far. The champion is shown after the final.`
            : 'The bracket has not been generated yet.'}{' '}
          <Link to={t.total_matches > 0 ? `/matches?tournament=${t.id}` : `/tournaments/${t.id}`} className="font-semibold underline">{t.total_matches > 0 ? 'Enter match results' : 'Open tournament'}</Link>
        </Notice>
      )}

      {t.total_matches > 0 && <ProgressBar value={t.completed_matches} max={t.total_matches} />}

      {final && (
        <Card>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-white">Final</h2>
          <Score m={final} />
        </Card>
      )}

      {semifinals.length > 0 && (
        <Card>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Semifinals</h2>
          <div className="space-y-2">{semifinals.map((m) => <Score key={m.id} m={m} />)}</div>
        </Card>
      )}

      <div>
        <h2 className="mb-3 text-base font-semibold text-white">All completed matches ({matches.length})</h2>
        {matches.length === 0 ? <p className="text-sm text-slate-400">No matches have been completed yet.</p> : (
          <div className="space-y-5">
            {rounds.map((r) => {
              const list = matches.filter((m) => m.round_number === r);
              return (
                <section key={r}>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">{list[0].round_name}</h3>
                  <div className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-navy-900 px-4">
                    {list.map((m) => <div key={m.id} className="py-3"><Score m={m} /></div>)}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Results() {
  const tq = useFetch('/tournaments');
  const cq = useFetch('/results');
  const [id, setId] = useSelectedTournament(tq.data?.tournaments, false);

  if ((tq.loading && !tq.data) || (cq.loading && !cq.data)) return <Spinner />;
  if (tq.error || cq.error) return <LoadError message={tq.error || cq.error} onRetry={() => { tq.reload(); cq.reload(); }} />;

  return (
    <div>
      <PageHeader title="Results" subtitle="Completed matches, finalists and champions.">
        <TournamentPicker tournaments={tq.data.tournaments} value={id} onChange={setId} allLabel="All champions" />
      </PageHeader>
      {id ? <TournamentResults key={id} id={id} /> : <HallOfChampions champions={cq.data.champions} onOpen={setId} />}
    </div>
  );
}
