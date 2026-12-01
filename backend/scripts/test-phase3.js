// Run with the server running:  node scripts/test-phase3.js
const BASE = process.env.API_URL || 'http://localhost:5000/api';
let failed = 0;
async function call(method, path, body, token) {
  const res = await fetch(BASE + path, { method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const check = (ok, label, extra) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : '  -> ' + JSON.stringify(extra)}`); };

async function runOne(token, n, extra) {
  const today = new Date().toISOString().slice(0, 10), later = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  let r = await call('POST', '/tournaments', { name: `Cup of ${n}`, category: 'Test', reg_start: today, reg_end: later, max_teams: 16, status: 'registration_open' }, token);
  const tid = r.data.tournament.id;
  for (let i = 1; i <= n; i++) await call('POST', `/tournaments/${tid}/teams`, { name: `Team ${i}`, captain_name: `Captain ${i}` }, token);
  r = await call('POST', `/tournaments/${tid}/bracket`, null, token);
  check(r.status === 201, `${n} teams: bracket generated`, r);

  r = await call('GET', `/tournaments/${tid}/bracket`, null, token);
  const rounds = r.data.rounds || [];
  if (extra) check(rounds.map((x) => x.name).join() === 'Quarterfinal,Semifinal,Final', '5 teams: round names are Quarterfinal, Semifinal, Final', rounds.map((x) => x.name));
  if (extra) {
    r = await call('POST', `/tournaments/${tid}/bracket`, null, token);
    check(r.status === 409, 'bracket cannot be generated twice', r);
  }

  let played = 0, firstDone = null;
  for (let guard = 0; guard < 100; guard++) {
    r = await call('GET', `/matches?tournament_id=${tid}&status=upcoming`, null, token);
    const m = (r.data.matches || []).find((x) => x.ready);
    if (!m) break;
    if (extra && played === 0) {
      r = await call('PUT', `/matches/${m.id}/result`, { score1: 2, score2: 2 }, token);
      check(r.status === 400, 'draw is rejected', r);
      r = await call('PUT', `/matches/${m.id}/result`, { score1: -1, score2: 2 }, token);
      check(r.status === 400, 'negative score is rejected', r);
    }
    r = await call('PUT', `/matches/${m.id}/result`, { score1: 3, score2: 1 }, token);
    if (r.status !== 200) { check(false, 'enter score', r); break; }
    played++; firstDone = firstDone || m;
  }
  check(played === n - 1, `${n} teams: ${n - 1} real matches played (got ${played})`, played);
  if (extra && firstDone) {
    r = await call('PUT', `/matches/${firstDone.id}/result`, { score1: 0, score2: 9 }, token);
    check(r.status === 409, 'completed match cannot be overwritten', r);
  }
  r = await call('GET', `/results/${tid}`, null, token);
  check(r.data.champion && r.data.completed && r.data.matches.length === n - 1, `${n} teams: champion decided, tournament completed`, r.data.champion);
  if (extra) check(r.data.final && r.data.semifinals.length === 2, 'final and 2 semifinals shown in results', r.data.final);
  r = await call('DELETE', `/tournaments/${tid}`, null, token);
  check(r.status === 200, `${n} teams: completed tournament can be deleted`, r);
}

(async () => {
  const email = `t3${Date.now()}@example.com`;
  const r = await call('POST', '/auth/register', { name: 'Phase Three', email, password: 'password123' });
  for (const n of [2, 3, 5, 8, 13]) await runOne(r.data.token, n, n === 5);
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
})();
