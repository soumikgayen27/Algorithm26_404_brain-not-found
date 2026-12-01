import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import ErrorBoundary from './ErrorBoundary';

const ICONS = {
  dashboard: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  tournaments: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  create: 'M12 5v14M5 12h14',
  teams: 'M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 19v-1a3 3 0 0 0-2-2.8M16 5.2a3 3 0 0 1 0 5.6',
  bracket: 'M4 5h5v5H4zM4 14h5v5H4zM15 9.5h5v5h-5zM9 7.5h3v9H9M12 12h3',
  matches: 'M5 21V4M5 4h11l-2 4 2 4H5',
  results: 'M5 21V10M12 21V4M19 21v-7',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 21a7 7 0 0 1 14 0',
  logout: 'M9 21H5V3h4M16 17l5-5-5-5M21 12H9',
};

const NAV = [
  ['/dashboard', 'Dashboard', 'dashboard'],
  ['/tournaments', 'Tournaments', 'tournaments'],
  ['/tournaments/new', 'Create Tournament', 'create'],
  ['/teams', 'Teams', 'teams'],
  ['/bracket', 'Bracket', 'bracket'],
  ['/matches', 'Matches', 'matches'],
  ['/results', 'Results', 'results'],
  ['/profile', 'Profile', 'profile'],
];

const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={ICONS[name]} />
  </svg>
);

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const link = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-electric-500/15 text-white ring-1 ring-electric-500/40' : 'text-slate-400 hover:bg-white/5 hover:text-white'
    }`;

  return (
    <div className="min-h-screen lg:pl-64">
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/5 bg-navy-900 p-4 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 flex items-center gap-3 px-2 pt-2 text-xl font-extrabold text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-electric-400 to-electric-600">🏆</span> TourneyHub
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {NAV.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === '/tournaments'} className={link} onClick={() => setOpen(false)}>
              <Icon name={icon} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 border-t border-white/5 pt-4">
          <div className="mb-2 px-2">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <button onClick={() => { logout(); navigate('/login'); }}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-300">
            <Icon name="logout" /> Logout
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/5 bg-navy-950/80 px-4 py-3 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-slate-300 hover:bg-white/5">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <span className="font-bold text-white">TourneyHub</span>
      </header>

      <main className="fade-up mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
        <ErrorBoundary key={location.pathname + location.search}><Outlet /></ErrorBoundary>
      </main>
    </div>
  );
}
