import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useFetch, useSelectedTournament } from '../hooks';
import { PageHeader, Card, Spinner, LoadError, EmptyState, Notice, ProgressBar } from '../components/common';
import { Button, ErrorBox } from '../components/ui';
import TournamentPicker from '../components/TournamentPicker';

const STATE = {
  upcoming: ['Upcoming', 'bg-slate-500/15 text-slate-300 ring-slate-400/30'],
  ongoing: ['Ongoing', 'bg-amber-500/15 text-amber-300 ring-amber-400/30'],
  completed: ['Completed', 'bg-electric-500/15 text-electric-400 ring-electric-400/30'],
};

function ResultForm({ match, onSaved, onCancel }) {
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const a = Number(s1), b = Number(s2);
    if (s1 === '' || s2 === '') return setError('Enter a score for both teams');
    if (![a, b].every((n) => Number.isInteger(n) && n >= 0 && n <= 999)) return setError('Scores must be whole numbers from 0 to 999');
    if (a === b) return setError('A knockout match cannot end in a draw. One team must have the higher score');
    const winner = a > b ? match.team1_name : match.team2_name;
    if (!window.confirm(`Save ${match.team1_name} ${a} – ${b} ${match.team2_name}?\n\n${winner} will advance. A saved result cannot be changed.`)) return;
    setBusy(true); setError('');
    try {
      const { match: saved } = await api(`/matches/${match.id}/result`, { method: 'PUT', body: { score1: a, score2: b } });
      onSaved(saved);
    } catch (err) { setError(err.message); setBusy(false); }
  };

  const box = 'w-20 rounded-lg border border-white/10 bg-navy-800/70 px-3 py-2 text-center text-white outline-none focus:border-electric-500';
  return (
    <form onSubmit={submit} className="mt-3 space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <ErrorBox>{error}</ErrorBox>
      <div className="flex flex-wrap items-center gap-3">
        <span className="min-w-24 flex-1 text-sm font-medium text-white">{match.team1_name}</span>
        <input aria-label={`${match.team1_name} score`} type="number" min="0" max="999" inputMode="numeric" value={s1} onChange={(e) => setS1(e.target.value)} className={box} />
        <span className="text-slate-500">–</span>
        <input aria-label={`${match.team2_name} score`} type="number" min="0" max="999" inputMode="numeric" value={s2} onChange={(e) => setS2(e.target.value)} className={box} />
        <span className="min-w-24 flex-1 text-right text-sm font-medium text-white">{match.team2_name}</span>
      </div>
      <div className="flex gap-2">
        <Button variant="primary" type="submit" busy={busy}>Save result</Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

function MatchCard({ m, editing, busy, onStart, onEdit, onSaved, onCancel }) {
  const [label, cls] = STATE[m.status];
  const done = m.status === 'completed';
  return (
    <Card className="!p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-500">{m.round_name} · Match {m.match_number}</p>
          <p className="mt-1 text-base text-white">
            <span className={done && m.winner_id === m.team1_id ? 'font-bold' : done ? 'text-slate-500' : ''}>{m.team1_name || 'To be decided'}</span>
            <span className="mx-2 text-slate-500">{done ? `${m.score1} – ${m.score2}` : 'vs'}</span>
            <span className={done && m.winner_id === m.team2_id ? 'font-bold' : done ? 'text-slate-500' : ''}>{m.team2_name || 'To be decided'}</span>
          </p>
          {done && <p className="mt-1 text-xs text-electric-400">🏆 {m.winner_name} advanced</p>}
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>{label}</span>
        {!done && !editing && (m.ready ? (
          <div className="flex gap-2">
            {m.status === 'upcoming' && <Button busy={busy} onClick={() => onStart(m)}>Start match</Button>}
            <Button variant="primary" onClick={() => onEdit(m.id)}>Enter result</Button>
          </div>
        ) : <span className="text-xs text-slate-500">Waiting for earlier matches</span>)}
      </div>
      {editing && <ResultForm match={m} onSaved={onSaved} onCancel={onCancel} />}
    </Card>
  );
}

export default function Matches() {
  const tq = useFetch('/tournaments');
  const [id, setId] = useSelectedTournament(tq.data?.tournaments);
  const mq = useFetch(id ? `/matches?tournament_id=${id}` : null);
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (tq.loading && !tq.data) return <Spinner />;
  if (tq.error) return <LoadError message={tq.error} onRetry={tq.reload} />;
  const tournaments = tq.data.tournaments;
  if (tournaments.length === 0)
    return (<div><PageHeader title="Matches" /><EmptyState title="No tournaments yet" text="Create a tournament first." to="/tournaments/new" action="Create tournament" /></div>);

  const t = tournaments.find((x) => String(x.id) === id);
  const all = mq.data?.matches || [];
  const count = (s) => all.filter((m) => m.status === s).length;
  const shown = all.filter((m) => filter === 'all' || m.status === filter);
  const currentRound = all.find((m) => m.status !== 'completed')?.round_number;
  const rounds = [...new Set(shown.map((m) => m.round_number))];

  const pick = (v) => { setId(v); setFilter('all'); setEditing(null); setNotice(''); setError(''); };

  const start = async (m) => {
    setError(''); setBusy(m.id);
    try { await api(`/matches/${m.id}/start`, { method: 'PATCH' }); mq.reload(); }
    catch (err) { setError(err.message); } finally { setBusy(null); }
  };

  const saved = async (m) => {
    setEditing(null); setError('');
    setNotice(`Result saved. ${m.winner_name} advances${m.round_name === 'Final' ? '' : ' to the next round'}.`);
    if (m.round_name === 'Final') {
      try { const b = await api(`/tournaments/${id}/bracket`); if (b.champion) setNotice(`🏆 Tournament complete! Champion: ${b.champion.name}`); } catch { /* the notice above is enough */ }
    }
    mq.reload(); tq.reload();
  };

  return (
    <div>
      <PageHeader title="Matches" subtitle="Start matches, enter scores and declare winners."><TournamentPicker tournaments={tournaments} value={id} onChange={pick} /></PageHeader>

      {t && t.total_matches > 0 && (
        <Card className="mb-5 !p-4">
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-slate-300">Tournament progress</span>
            <span className="font-semibold text-white">{t.completed_matches} / {t.total_matches} matches played</span>
          </div>
          <ProgressBar value={t.completed_matches} max={t.total_matches} />
        </Card>
      )}

      <div className="mb-4 space-y-3">
        <ErrorBox>{error}</ErrorBox>
        {notice && (
          <Notice tone={notice.startsWith('🏆') ? 'blue' : 'green'} title={notice}>
            {notice.startsWith('🏆') && <Link to={`/results?tournament=${id}`} className="font-semibold underline">See the results</Link>}
          </Notice>
        )}
      </div>

      {!mq.data && !mq.error ? <Spinner /> : mq.error ? <LoadError message={mq.error} onRetry={mq.reload} /> : t.total_matches === 0 ? (
        <div className="space-y-4">
          <Notice tone="amber" title="No matches yet">The bracket has not been generated for this tournament.</Notice>
          <Link to={`/tournaments/${id}`} className="inline-block rounded-xl bg-electric-500 px-5 py-2 text-sm font-semibold text-white hover:bg-electric-600">Open tournament</Link>
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            {[['all', `All (${all.length})`], ['upcoming', `Upcoming (${count('upcoming')})`], ['ongoing', `Ongoing (${count('ongoing')})`], ['completed', `Completed (${count('completed')})`]].map(([k, label]) => (
              <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${filter === k ? 'bg-electric-500 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{label}</button>
            ))}
          </div>
          {shown.length === 0 ? <p className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-slate-400">No {filter} matches.</p> : (
            <div className="space-y-6">
              {rounds.map((r) => {
                const list = shown.filter((m) => m.round_number === r);
                return (
                  <section key={r}>
                    <h2 className="mb-3 flex items-center gap-3 text-sm font-bold uppercase tracking-wide text-white">
                      {list[0].round_name}
                      {r === currentRound && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold normal-case text-amber-300 ring-1 ring-amber-400/30">Current round</span>}
                    </h2>
                    <div className="space-y-3">
                      {list.map((m) => (
                        <MatchCard key={m.id} m={m} editing={editing === m.id} busy={busy === m.id}
                          onStart={start} onEdit={setEditing} onSaved={saved} onCancel={() => setEditing(null)} />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
