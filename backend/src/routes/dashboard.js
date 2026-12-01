const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { ownerId, TOURNAMENT_SQL } = require('../utils/helpers');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const o = ownerId(req.user);
    const stats = (await db.query(
      `SELECT
        (SELECT COUNT(*)::int FROM tournaments WHERE ($1::int IS NULL OR organiser_id = $1)) AS total_tournaments,
        (SELECT COUNT(*)::int FROM tournament_registrations r JOIN tournaments t ON t.id = r.tournament_id
           WHERE ($1::int IS NULL OR t.organiser_id = $1)) AS registered_teams,
        (SELECT COUNT(*)::int FROM matches m JOIN tournaments t ON t.id = m.tournament_id
           WHERE m.status = 'ongoing' AND ($1::int IS NULL OR t.organiser_id = $1)) AS ongoing_matches,
        (SELECT COUNT(*)::int FROM tournaments
           WHERE status = 'completed' AND ($1::int IS NULL OR organiser_id = $1)) AS completed_tournaments`, [o])).rows[0];
    const recent = (await db.query(`${TOURNAMENT_SQL} ORDER BY t.created_at DESC LIMIT 5`, [o])).rows;
    const by_status = (await db.query(
      `SELECT status, COUNT(*)::int AS count FROM tournaments
       WHERE ($1::int IS NULL OR organiser_id = $1) GROUP BY status`, [o])).rows;
    res.json({ stats, recent_tournaments: recent, by_status });
  } catch (err) { next(err); }
});

module.exports = router;
