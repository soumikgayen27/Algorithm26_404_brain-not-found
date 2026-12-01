const db = require('../db');
const { httpError } = require('../utils/helpers');

// Standard bracket order, e.g. size 8 -> [1,8,4,5,2,7,3,6]; spreads BYEs across the bracket.
function seedOrder(size) {
  let order = [1];
  while (order.length < size) {
    const len = order.length * 2;
    order = order.flatMap((s) => [s, len + 1 - s]);
  }
  return order;
}

function roundName(round, total) {
  const rem = total - round;
  if (rem === 0) return 'Final';
  if (rem === 1) return 'Semifinal';
  if (rem === 2) return 'Quarterfinal';
  return `Round of ${2 ** (rem + 1)}`;
}

const shuffle = (a) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

// Put the winner into the correct slot of the next-round match.
async function advance(c, match, winnerId) {
  if (!match.next_match_id) return;
  await c.query(
    `UPDATE matches SET
       team1_id = CASE WHEN $2::int = 1 THEN $3::int ELSE team1_id END,
       team2_id = CASE WHEN $2::int = 2 THEN $3::int ELSE team2_id END
     WHERE id = $1`,
    [match.next_match_id, match.next_slot, winnerId]
  );
}

// Creates every match of a single-elimination bracket (random draw, BYEs for non-powers of two).
async function generateBracket(c, tournamentId, teamIds) {
  const n = teamIds.length;
  if (n < 2) throw httpError(409, 'At least 2 teams are required to generate a bracket');
  const seeds = shuffle(teamIds);
  let size = 2;
  while (size < n) size *= 2;
  const rounds = Math.log2(size);
  const order = seedOrder(size);
  const ids = {};

  for (let r = rounds; r >= 1; r--) { // final first, so next_match_id is known
    ids[r] = {};
    for (let m = 1; m <= size / 2 ** r; m++) {
      let t1 = null, t2 = null;
      if (r === 1) {
        const s1 = order[2 * m - 2], s2 = order[2 * m - 1];
        t1 = s1 <= n ? seeds[s1 - 1] : null;
        t2 = s2 <= n ? seeds[s2 - 1] : null;
      }
      const isBye = r === 1 && (t1 === null || t2 === null);
      const { rows } = await c.query(
        `INSERT INTO matches (tournament_id, round_number, match_number, team1_id, team2_id,
                              winner_id, is_bye, status, next_match_id, next_slot)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
        [tournamentId, r, m, t1, t2, isBye ? (t1 ?? t2) : null, isBye,
         isBye ? 'completed' : 'upcoming',
         r < rounds ? ids[r + 1][Math.ceil(m / 2)] : null, r < rounds ? (m % 2 === 1 ? 1 : 2) : null]);
      ids[r][m] = rows[0].id;
    }
  }
  const byes = (await c.query(
    'SELECT next_match_id, next_slot, winner_id FROM matches WHERE tournament_id = $1 AND is_bye', [tournamentId])).rows;
  for (const b of byes) await advance(c, b, b.winner_id);
  return { teams: n, bracket_size: size, rounds, byes: byes.length };
}

const toScore = (v) => (v === null || v === undefined || String(v).trim() === '' ? NaN : Number(v));

// Validates and saves a result, advances the winner, and finishes the tournament after the final.
// Must run inside a transaction. ownerFilter = organiser id, or null for no ownership check.
async function recordResult(c, matchId, ownerFilter, rawScore1, rawScore2) {
  const m = (await c.query(
    `SELECT m.* FROM matches m JOIN tournaments t ON t.id = m.tournament_id
     WHERE m.id = $1 AND ($2::int IS NULL OR t.organiser_id = $2) FOR UPDATE OF m`,
    [matchId, ownerFilter])).rows[0];
  if (!m) throw httpError(404, 'Match not found');
  if (m.is_bye) throw httpError(409, 'BYE matches have no result');
  if (m.status === 'completed') throw httpError(409, 'This match is already completed and its result cannot be changed');
  if (!m.team1_id || !m.team2_id) throw httpError(409, 'This match is waiting for both teams to be decided');

  const s1 = toScore(rawScore1), s2 = toScore(rawScore2);
  if (![s1, s2].every((s) => Number.isInteger(s) && s >= 0 && s <= 999))
    throw httpError(400, 'Scores must be whole numbers between 0 and 999');
  if (s1 === s2) throw httpError(400, 'Knockout matches cannot end in a draw. Enter a winning score for one team');

  const winner = s1 > s2 ? m.team1_id : m.team2_id;
  const loser = s1 > s2 ? m.team2_id : m.team1_id;
  await c.query(`UPDATE matches SET score1=$2, score2=$3, winner_id=$4, status='completed' WHERE id=$1`,
    [m.id, s1, s2, winner]);
  if (m.next_match_id) {
    await advance(c, m, winner);
  } else { // this was the final
    await c.query(`INSERT INTO tournament_results (tournament_id, champion_id, runner_up_id) VALUES ($1,$2,$3)`,
      [m.tournament_id, winner, loser]);
    await c.query(`UPDATE tournaments SET status = 'completed' WHERE id = $1`, [m.tournament_id]);
  }
  return m.id;
}

const MATCH_COLUMNS = `m.id, m.tournament_id, m.round_number, m.match_number, m.team1_id, m.team2_id,
  m.score1, m.score2, m.winner_id, m.is_bye, m.status, m.next_match_id, m.next_slot,
  t1.name AS team1_name, t2.name AS team2_name, w.name AS winner_name,
  (SELECT MAX(x.round_number) FROM matches x WHERE x.tournament_id = m.tournament_id)::int AS total_rounds`;
const MATCH_JOINS = `FROM matches m LEFT JOIN teams t1 ON t1.id = m.team1_id
  LEFT JOIN teams t2 ON t2.id = m.team2_id LEFT JOIN teams w ON w.id = m.winner_id`;
const decorate = (r) => ({ ...r, round_name: roundName(r.round_number, r.total_rounds),
  ready: r.team1_id !== null && r.team2_id !== null });

const loadMatches = async (tid) => (await db.query(
  `SELECT ${MATCH_COLUMNS} ${MATCH_JOINS} WHERE m.tournament_id = $1 ORDER BY m.round_number, m.match_number`,
  [tid])).rows.map(decorate);
const getMatch = async (id) => {
  const r = (await db.query(`SELECT ${MATCH_COLUMNS} ${MATCH_JOINS} WHERE m.id = $1`, [id])).rows[0];
  return r && decorate(r);
};

module.exports = { generateBracket, recordResult, loadMatches, getMatch, decorate, roundName,
  MATCH_COLUMNS, MATCH_JOINS };
