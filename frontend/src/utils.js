export const STATUS = {
  upcoming: { label: 'Upcoming', badge: 'bg-slate-500/15 text-slate-300 ring-slate-400/30', bar: 'bg-slate-400' },
  registration_open: { label: 'Registration open', badge: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30', bar: 'bg-emerald-400' },
  ongoing: { label: 'Ongoing', badge: 'bg-amber-500/15 text-amber-300 ring-amber-400/30', bar: 'bg-amber-400' },
  completed: { label: 'Completed', badge: 'bg-electric-500/15 text-electric-400 ring-electric-400/30', bar: 'bg-electric-400' },
};
export const STATUS_ORDER = ['upcoming', 'registration_open', 'ongoing', 'completed'];

const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => isoDate(new Date());
export const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDate(d); };

// '2026-12-01' -> '1 Dec 2026' (built from the parts, so time zones cannot shift the day)
export function fmtDate(s) {
  if (!s) return '—';
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const parseMembers = (text) => text.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);

// Plain-language registration state, shown on the detail page and the teams page.
// The backend still makes the final decision; this only explains it clearly.
export function registrationInfo(t) {
  const left = t.max_teams - t.team_count;
  const today = todayISO();
  if (t.status === 'completed')
    return { open: false, tone: 'slate', title: 'Tournament complete', detail: 'Registration is closed. This tournament has finished.' };
  if (t.status === 'ongoing')
    return { open: false, tone: 'slate', title: 'Registration closed', detail: 'The bracket has been generated, so no more teams can join.' };
  if (t.status === 'upcoming')
    return { open: false, tone: 'amber', title: 'Registration not open yet', detail: 'Set the tournament to "Registration open" to start accepting teams.' };
  if (left <= 0)
    return { open: false, tone: 'red', title: 'Registration full', detail: `All ${t.max_teams} places are taken.` };
  if (today < t.reg_start)
    return { open: false, tone: 'amber', title: `Registration opens on ${fmtDate(t.reg_start)}`, detail: 'Teams can be added from that date.' };
  if (today > t.reg_end)
    return { open: false, tone: 'red', title: 'Registration has ended', detail: `The registration period ended on ${fmtDate(t.reg_end)}.` };
  return { open: true, tone: 'green', title: 'Registration open', detail: `${left} of ${t.max_teams} places left. Closes on ${fmtDate(t.reg_end)}.` };
}
