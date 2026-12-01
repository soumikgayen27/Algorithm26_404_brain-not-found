const STATE = {
  upcoming: { label: 'Upcoming', dot: 'bg-slate-400', ring: 'border-white/10' },
  ongoing: { label: 'Ongoing', dot: 'bg-amber-400 animate-pulse', ring: 'border-amber-400/50' },
  completed: { label: 'Completed', dot: 'bg-electric-400', ring: 'border-electric-500/40' },
};

function Row({ name, score, won, lost, empty }) {
  return (
    <div className={`flex items-center justify-between gap-3 px-3 py-2 ${won ? 'bg-electric-500/15' : ''}`}>
      <span className={`truncate text-sm ${empty ? 'italic text-slate-500' : won ? 'font-bold text-white' : lost ? 'text-slate-500' : 'text-slate-200'}`}>
        {won && '🏆 '}{name || 'To be decided'}
      </span>
      <span className={`min-w-6 text-right text-sm tabular-nums ${won ? 'font-bold text-white' : 'text-slate-400'}`}>{score ?? ''}</span>
    </div>
  );
}

// One match in the bracket. Winner is highlighted, BYEs are labelled, empty slots say "To be decided".
export default function MatchBox({ match: m }) {
  const s = STATE[m.status] || STATE.upcoming;
  const done = m.status === 'completed';
  return (
    <div className={`w-56 overflow-hidden rounded-xl border bg-navy-900 ${s.ring}`}>
      <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.03] px-3 py-1 text-[11px] text-slate-400">
        <span>Match {m.match_number}</span>
        {m.is_bye
          ? <span className="font-semibold text-slate-300">BYE</span>
          : <span className="flex items-center gap-1.5"><i className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />{s.label}</span>}
      </div>
      {m.is_bye ? (
        <>
          <Row name={m.winner_name} won />
          <div className="px-3 pb-2 text-[11px] text-slate-500">Advances automatically</div>
        </>
      ) : (
        <>
          <Row name={m.team1_name} score={m.score1} empty={!m.team1_id} won={done && m.winner_id === m.team1_id} lost={done && m.winner_id !== m.team1_id} />
          <div className="border-t border-white/5" />
          <Row name={m.team2_name} score={m.score2} empty={!m.team2_id} won={done && m.winner_id === m.team2_id} lost={done && m.winner_id !== m.team2_id} />
        </>
      )}
    </div>
  );
}
