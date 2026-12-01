const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { httpError, ownerId, idOf } = require('../utils/helpers');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---- /api/tournaments/:tournamentId/teams ----
const byTournament = express.Router({ mergeParams: true });
byTournament.use(authenticate);

async function ownedTournament(tid, user) {
  const id = idOf(tid);
  const { rows } = id
    ? await db.query('SELECT id, status FROM tournaments WHERE id = $1 AND ($2::int IS NULL OR organiser_id = $2)', [id, ownerId(user)])
    : { rows: [] };
  if (!rows[0]) throw httpError(404, 'Tournament not found');
  return rows[0];
}

byTournament.get('/', async (req, res, next) => {
  try {
    const t = await ownedTournament(req.params.tournamentId, req.user);
    const { rows } = await db.query(
      `SELECT tm.id, tm.name, tm.captain_name, tm.captain_email, tm.members, r.registered_at
       FROM tournament_registrations r JOIN teams tm ON tm.id = r.team_id
       WHERE r.tournament_id = $1 ORDER BY r.registered_at`, [t.id]);
    res.json({ teams: rows });
  } catch (err) { next(err); }
});

byTournament.post('/', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const captain = String(req.body.captain_name || '').trim();
    const email = String(req.body.captain_email || '').trim();
    const members = Array.isArray(req.body.members)
      ? req.body.members.map((m) => String(m).trim()).filter(Boolean) : [];
    if (name.length < 2 || name.length > 100) throw httpError(400, 'Team name must be 2-100 characters');
    if (captain.length < 2 || captain.length > 100) throw httpError(400, 'Captain name must be 2-100 characters');
    if (email && !EMAIL_RE.test(email)) throw httpError(400, 'Captain email is invalid');
    if (members.length > 30 || members.some((m) => m.length > 100)) throw httpError(400, 'Too many members or a member name is too long');

    const tid = idOf(req.params.tournamentId);
    const team = await db.withTransaction(async (c) => {
      // Lock the tournament row so two simultaneous registrations cannot exceed capacity.
      const t = tid && (await c.query(
        `SELECT *, (CURRENT_DATE BETWEEN reg_start AND reg_end) AS in_window
         FROM tournaments WHERE id = $1 AND ($2::int IS NULL OR organiser_id = $2) FOR UPDATE`,
        [tid, ownerId(req.user)])).rows[0];
      if (!t) throw httpError(404, 'Tournament not found');
      if (t.status === 'upcoming') throw httpError(409, 'Registration has not opened yet for this tournament');
      if (t.status !== 'registration_open') throw httpError(409, 'Registration is closed for this tournament');
      if (!t.in_window) throw httpError(409, 'Today is outside the registration dates of this tournament');
      const { n } = (await c.query('SELECT COUNT(*)::int AS n FROM tournament_registrations WHERE tournament_id = $1', [tid])).rows[0];
      if (n >= t.max_teams) throw httpError(409, `Registration is full: this tournament allows ${t.max_teams} teams`);

      const tm = (await c.query(
        `INSERT INTO teams (name, captain_name, captain_email, members, created_by)
         VALUES ($1,$2,$3,$4::jsonb,$5) RETURNING *`,
        [name, captain, email || null, JSON.stringify(members), req.user.id])).rows[0];
      await c.query(
        `INSERT INTO tournament_registrations (tournament_id, team_id, team_name_key) VALUES ($1,$2,$3)`,
        [tid, tm.id, name.toLowerCase()]);
      return tm;
    });
    res.status(201).json({ team });
  } catch (err) {
    if (err.code === '23505') return next(httpError(409, 'A team with this name is already registered in this tournament'));
    next(err);
  }
});

byTournament.delete('/:teamId', async (req, res, next) => {
  try {
    const t = await ownedTournament(req.params.tournamentId, req.user);
    if (!['upcoming', 'registration_open'].includes(t.status))
      throw httpError(409, 'Teams cannot be removed after the tournament has started');
    const teamId = idOf(req.params.teamId);
    const r = teamId && await db.query(
      `DELETE FROM teams WHERE id = $1 AND id IN (SELECT team_id FROM tournament_registrations WHERE tournament_id = $2)`,
      [teamId, t.id]);
    if (!r || !r.rowCount) throw httpError(404, 'Team not found in this tournament');
    res.json({ message: 'Team removed' });
  } catch (err) { next(err); }
});

// ---- /api/teams (all teams across the user's tournaments) ----
const all = express.Router();
all.use(authenticate);
all.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT tm.id, tm.name, tm.captain_name, tm.captain_email, tm.members,
              tr.id AS tournament_id, tr.name AS tournament_name
       FROM teams tm
       JOIN tournament_registrations r ON r.team_id = tm.id
       JOIN tournaments tr ON tr.id = r.tournament_id
       WHERE ($1::int IS NULL OR tr.organiser_id = $1)
       ORDER BY tm.created_at DESC`, [ownerId(req.user)]);
    res.json({ teams: rows });
  } catch (err) { next(err); }
});

module.exports = { byTournament, all };
