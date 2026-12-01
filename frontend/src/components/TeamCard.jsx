// One registered team. onRemove is only passed while removing is still allowed.
export default function TeamCard({ team, onRemove, showTournament }) {
  const members = Array.isArray(team.members) ? team.members : [];
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-navy-900 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-white">{team.name}</p>
          <p className="truncate text-sm text-slate-400">Captain: {team.captain_name}</p>
          {team.captain_email && <p className="truncate text-xs text-slate-500">{team.captain_email}</p>}
        </div>
        {onRemove && (
          <button onClick={() => onRemove(team)} className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/10">Remove</button>
        )}
      </div>
      {showTournament && <p className="text-xs font-medium text-electric-400">{team.tournament_name}</p>}
      {members.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {members.map((m, i) => <span key={i} className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-slate-300">{m}</span>)}
        </div>
      )}
    </div>
  );
}
