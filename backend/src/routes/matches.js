const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { httpError, ownerId, idOf } = require('../utils/helpers');
const { recordResult, getMatch, decorate, MATCH_COLUMNS, MATCH_JOINS } = require('../services/bracket');

const router = express.Router();
router.use(authenticate);

// GET /api/matches?tournament_id=&status=upcoming|ongoing|completed   (BYE matches are left out)
router.get('/', async (req, res, next) => {
  try {
    const params = [ownerId(req.user)];
    let where = 'NOT m.is_bye AND ($1::int IS NULL OR tr.organiser_id = $1)';
    const tid = idOf(req.query.tournament_id);
    if (tid) { params.push(tid); where += ` AND m.tournament_id = $${params.length}`; }
    if (['upcoming', 'ongoing', 'completed'].includes(req.query.status)) {
      params.push(req.query.status); where += ` AND m.status = $${params.length}`;
    }
    const { rows } = await db.query(
      `SELECT ${MATCH_COLUMNS}, tr.name AS tournament_name ${MATCH_JOINS}
       JOIN tournaments tr ON tr.id = m.tournament_id
       WHERE ${where} ORDER BY m.tournament_id DESC, m.round_number, m.match_number`, params);
    res.json({ matches: rows.map(decorate) });
  } catch (err) { next(err); }
});

// Mark a match as started (ongoing)
router.patch('/:id/start', async (req, res, next) => {
  try {
    const id = idOf(req.params.id);
    await db.withTransaction(async (c) => {
      const m = id && (await c.query(
        `SELECT m.* FROM matches m JOIN tournaments t ON t.id = m.tournament_id
         WHERE m.id = $1 AND ($2::int IS NULL OR t.organiser_id = $2) FOR UPDATE OF m`,
        [id, ownerId(req.user)])).rows[0];
      if (!m) throw httpError(404, 'Match not found');
      if (m.status !== 'upcoming' || m.is_bye) throw httpError(409, 'Only an upcoming match can be started');
      if (!m.team1_id || !m.team2_id) throw httpError(409, 'This match is waiting for both teams to be decided');
      await c.query(`UPDATE matches SET status = 'ongoing' WHERE id = $1`, [id]);
    });
    res.json({ match: await getMatch(id) });
  } catch (err) { next(err); }
});

// Enter a final score. Completed matches can never be overwritten.
router.put('/:id/result', async (req, res, next) => {
  try {
    const id = idOf(req.params.id);
    if (!id) throw httpError(404, 'Match not found');
    await db.withTransaction((c) => recordResult(c, id, ownerId(req.user), req.body.score1, req.body.score2));
    res.json({ match: await getMatch(id) });
  } catch (err) { next(err); }
});

module.exports = router;
