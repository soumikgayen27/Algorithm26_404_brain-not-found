const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { httpError, ownerId, idOf, TOURNAMENT_SQL } = require('../utils/helpers');
const { loadMatches } = require('../services/bracket');

const router = express.Router();
router.use(authenticate);

// All finished tournaments with their champions
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT t.id AS tournament_id, t.name AS tournament_name, t.category, r.completed_at,
              c.name AS champion_name, ru.name AS runner_up_name
       FROM tournament_results r
       JOIN tournaments t ON t.id = r.tournament_id
       JOIN teams c ON c.id = r.champion_id
       LEFT JOIN teams ru ON ru.id = r.runner_up_id
       WHERE ($1::int IS NULL OR t.organiser_id = $1)
       ORDER BY r.completed_at DESC`, [ownerId(req.user)]);
    res.json({ champions: rows });
  } catch (err) { next(err); }
});

// Results of one tournament: completed matches, semifinals, final and champion
router.get('/:tournamentId', async (req, res, next) => {
  try {
    const tid = idOf(req.params.tournamentId);
    const t = tid && (await db.query(`${TOURNAMENT_SQL} AND t.id = $2`, [ownerId(req.user), tid])).rows[0];
    if (!t) throw httpError(404, 'Tournament not found');
    const matches = (await loadMatches(tid)).filter((m) => !m.is_bye && m.status === 'completed');
    const champ = (await db.query(
      `SELECT r.completed_at, c.id AS champion_id, c.name AS champion_name, c.captain_name AS champion_captain,
              ru.id AS runner_up_id, ru.name AS runner_up_name
       FROM tournament_results r JOIN teams c ON c.id = r.champion_id LEFT JOIN teams ru ON ru.id = r.runner_up_id
       WHERE r.tournament_id = $1`, [tid])).rows[0] || null;
    res.json({
      tournament: t,
      completed: t.status === 'completed',
      champion: champ,
      final: matches.find((m) => m.round_name === 'Final') || null,
      semifinals: matches.filter((m) => m.round_name === 'Semifinal'),
      matches,
    });
  } catch (err) { next(err); }
});

module.exports = router;
