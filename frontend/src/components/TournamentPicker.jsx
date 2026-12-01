import { STATUS } from '../utils';

// Dropdown to choose a tournament. allLabel adds an empty "all" option at the top.
export default function TournamentPicker({ tournaments, value, onChange, allLabel }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Choose a tournament"
      className="w-full rounded-xl border border-white/10 bg-navy-800/70 px-4 py-2.5 text-sm font-medium text-white outline-none focus:border-electric-500 sm:w-80">
      {allLabel && <option value="">{allLabel}</option>}
      {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name} ({STATUS[t.status]?.label})</option>)}
    </select>
  );
}
