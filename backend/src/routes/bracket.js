const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { httpError, ownerId, idOf, TOURNAMENT_SQL } = require('../utils/helpers');
const { generateBracket, loadMatches } = require('../services/bracket');

const router = express.Router({ mergeParams: true });
router.use(authenticate);

router.post('/', async (req, res, next) => {
  try {
    const tid = idOf(req.params.tournamentId);
    const info = await db.withTransaction(async (c) => {
      const t = tid && (await c.query(
        'SELECT * FROM tournaments WHERE id = $1 AND ($2::int IS NULL OR organiser_id = $2) FOR UPDATE',
        [tid, ownerId(req.user)])).rows[0];
      if (!t) throw httpError(404, 'Tournament not found');
      if (!['upcoming', 'registration_open'].includes(t.status))
        throw httpError(409, 'The bracket has already been generated for this tournament');
      const teamIds = (await c.query(
        'SELECT team_id FROM tournament_registrations WHERE tournament_id = $1 ORDER BY registered_at', [tid]
      )).rows.map((r) => r.team_id);
      const result = await generateBracket(c, tid, teamIds);
      await c.query(`UPDATE tournaments SET status = 'ongoing' WHERE id = $1`, [tid]);
      return result;
    });
    res.status(201).json({ message: 'Bracket generated', ...info });
  } catch (err) { next(err); }
});

router.get('/', async (req, res, next) => {
  try {
    const tid = idOf(req.params.tournamentId);
    const t = tid && (await db.query(`${TOURNAMENT_SQL} AND t.id = $2`, [ownerId(req.user), tid])).rows[0];
    if (!t) throw httpError(404, 'Tournament not found');
    const rounds = [];
    for (const m of await loadMatches(tid)) {
      let r = rounds.find((x) => x.round_number === m.round_number);
      if (!r) rounds.push((r = { round_number: m.round_number, name: m.round_name, matches: [] }));
      r.matches.push(m);
    }
    const champion = (await db.query(
      `SELECT c.id, c.name FROM tournament_results r JOIN teams c ON c.id = r.champion_id
       WHERE r.tournament_id = $1`, [tid])).rows[0] || null;
    res.json({ tournament: t, generated: rounds.length > 0, rounds, champion });
  } catch (err) { next(err); }
});

module.exports = router;
