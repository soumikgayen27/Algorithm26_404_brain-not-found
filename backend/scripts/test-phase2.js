// Run with the server running:  node scripts/test-phase2.js
const BASE = process.env.API_URL || 'http://localhost:5000/api';
let failed = 0;

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
function check(ok, label, extra) {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : '  -> ' + JSON.stringify(extra)}`);
}

(async () => {
  const email = `test${Date.now()}@example.com`;
  let r = await call('POST', '/auth/register', { name: 'Test Organiser', email, password: 'password123' });
  check(r.status === 201, 'register organiser', r);
  const token = r.data.token;

  r = await call('GET', '/tournaments');
  check(r.status === 401, 'tournaments need a login token', r);

  const today = new Date().toISOString().slice(0, 10);
  const later = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  r = await call('POST', '/tournaments', { name: 'Test Cup', category: 'Football', reg_start: today, reg_end: later, max_teams: 2, status: 'registration_open' }, token);
  check(r.status === 201, 'create tournament', r);
  const tid = r.data.tournament?.id;

  r = await call('POST', '/tournaments', { name: 'x' }, token);
  check(r.status === 400, 'invalid tournament is rejected', r);

  r = await call('POST', `/tournaments/${tid}/teams`, { name: 'Red Lions', captain_name: 'Amit', members: ['A', 'B'] }, token);
  check(r.status === 201, 'register team 1', r);
  r = await call('POST', `/tournaments/${tid}/teams`, { name: ' red lions ', captain_name: 'Raj' }, token);
  check(r.status === 409, 'duplicate team name is blocked', r);
  r = await call('POST', `/tournaments/${tid}/teams`, { name: 'Blue Hawks', captain_name: 'Sam' }, token);
  check(r.status === 201, 'register team 2', r);
  r = await call('POST', `/tournaments/${tid}/teams`, { name: 'Green Tigers', captain_name: 'Dev' }, token);
  check(r.status === 409 && /full/i.test(r.data.error || ''), 'full tournament is blocked', r);

  r = await call('GET', `/tournaments/${tid}/teams`, null, token);
  check(r.data.teams?.length === 2, 'list shows 2 teams', r);
  r = await call('GET', '/teams', null, token);
  check(r.data.teams?.length === 2, 'all-teams list shows 2 teams', r);

  r = await call('PATCH', `/tournaments/${tid}`, { max_teams: 1 }, token);
  check(r.status === 400, 'capacity cannot go below registered teams', r);

  r = await call('GET', '/dashboard', null, token);
  check(r.data.stats?.total_tournaments === 1 && r.data.stats?.registered_teams === 2, 'dashboard counts are correct', r);

  r = await call('DELETE', `/tournaments/${tid}`, null, token);
  check(r.status === 200, 'delete tournament', r);

  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
})();
