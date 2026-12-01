const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { httpError, ownerId, idOf, TOURNAMENT_SQL } = require('../utils/helpers');

const router = express.Router();
router.use(authenticate);

const MANUAL_STATUSES = ['upcoming', 'registration_open'];
const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

function validate(b) {
  const errors = [];
  const data = {
    name: String(b.name || '').trim(),
    description: String(b.description || '').trim(),
    category: String(b.category || '').trim(),
    reg_start: String(b.reg_start || '').slice(0, 10),
    reg_end: String(b.reg_end || '').slice(0, 10),
    max_teams: Number(b.max_teams),
    status: b.status,
  };
  if (data.name.length < 3 || data.name.length > 150) errors.push('Tournament name must be 3-150 characters');
  if (data.description.length > 2000) errors.push('Description must be at most 2000 characters');
  if (data.category.length < 2 || data.category.length > 60) errors.push('Category must be 2-60 characters');
  if (!validDate(data.reg_start)) errors.push('Registration start date is invalid (use YYYY-MM-DD)');
  if (!validDate(data.reg_end)) errors.push('Registration end date is invalid (use YYYY-MM-DD)');
  if (validDate(data.reg_start) && validDate(data.reg_end) && data.reg_end < data.reg_start)
    errors.push('Registration end date cannot be before the start date');
  if (!Number.isInteger(data.max_teams) || data.max_teams < 2 || data.max_teams > 64)
    errors.push('Maximum teams must be a whole number from 2 to 64');
  if (!MANUAL_STATUSES.includes(data.status))
    errors.push('Status can be set to Upcoming or Registration Open (Ongoing and Completed are set automatically)');
  return { data, errors };
}

const fetchOne = async (id, user) =>
  (await db.query(`${TOURNAMENT_SQL} AND t.id = $2`, [ownerId(user), id])).rows[0];

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(`${TOURNAMENT_SQL} ORDER BY t.created_at DESC`, [ownerId(req.user)]);
    const status = req.query.status;
    res.json({ tournaments: status ? rows.filter((t) => t.status === status) : rows });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { data, errors } = validate({ status: 'upcoming', ...req.body });
    if (errors.length) return res.status(400).json({ error: errors[0], errors });
    const { rows } = await db.query(
      `INSERT INTO tournaments (organiser_id, name, description, category, reg_start, reg_end, max_teams, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [req.user.id, data.name, data.description, data.category, data.reg_start, data.reg_end, data.max_teams, data.status]
    );
    res.status(201).json({ tournament: await fetchOne(rows[0].id, req.user) });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = idOf(req.params.id);
    const t = id && (await fetchOne(id, req.user));
    if (!t) throw httpError(404, 'Tournament not found');
    res.json({ tournament: t });
  } catch (err) { next(err); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const id = idOf(req.params.id);
    const existing = id && (await fetchOne(id, req.user));
    if (!existing) throw httpError(404, 'Tournament not found');
    if (!MANUAL_STATUSES.includes(existing.status))
      throw httpError(409, 'A tournament cannot be edited once it has started');

    const { data, errors } = validate({ ...existing, ...req.body });
    if (data.max_teams < existing.team_count)
      errors.push(`Maximum teams cannot be lower than the ${existing.team_count} teams already registered`);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });

    await db.query(
      `UPDATE tournaments SET name=$1, description=$2, category=$3, reg_start=$4, reg_end=$5, max_teams=$6, status=$7
       WHERE id=$8`,
      [data.name, data.description, data.category, data.reg_start, data.reg_end, data.max_teams, data.status, id]
    );
    res.json({ tournament: await fetchOne(id, req.user) });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = idOf(req.params.id);
    const existing = id && (await fetchOne(id, req.user));
    if (!existing) throw httpError(404, 'Tournament not found');
    // Teams are deleted too, because teams only exist inside a tournament here.
    await db.withTransaction(async (c) => {
      const ids = (await c.query('SELECT team_id FROM tournament_registrations WHERE tournament_id = $1', [id]))
        .rows.map((r) => r.team_id);
      await c.query('DELETE FROM tournaments WHERE id = $1', [id]); // matches, results, registrations cascade
      if (ids.length) await c.query('DELETE FROM teams WHERE id = ANY($1::int[])', [ids]);
    });
    res.json({ message: 'Tournament deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
