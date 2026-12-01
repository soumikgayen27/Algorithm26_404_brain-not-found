// Shared helpers used by several route files.
const httpError = (status, message) => Object.assign(new Error(message), { status });

// Admins see everything (null = no filter); organisers only see their own data.
const ownerId = (user) => (user.role === 'admin' ? null : user.id);

// Returns a positive integer, or null when the value is not a valid id.
const idOf = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

// Tournament query with team count and match progress. Params: $1 = owner id (or null).
const TOURNAMENT_SQL = `
  SELECT t.*,
    (SELECT COUNT(*)::int FROM tournament_registrations r WHERE r.tournament_id = t.id) AS team_count,
    (SELECT COUNT(*)::int FROM matches m WHERE m.tournament_id = t.id AND NOT m.is_bye) AS total_matches,
    (SELECT COUNT(*)::int FROM matches m WHERE m.tournament_id = t.id AND NOT m.is_bye
       AND m.status = 'completed') AS completed_matches
  FROM tournaments t
  WHERE ($1::int IS NULL OR t.organiser_id = $1)`;

module.exports = { httpError, ownerId, idOf, TOURNAMENT_SQL };
