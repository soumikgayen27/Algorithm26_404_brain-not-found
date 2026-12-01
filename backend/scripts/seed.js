// Demo data. Run: npm run seed   (safe to re-run: it recreates the demo account's data)
const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('../src/db');
const { generateBracket, recordResult } = require('../src/services/bracket');

const DEMO = { name: 'Demo Organiser', email: 'demo@tourneyhub.com', password: 'Demo@1234' };
const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const PLAYERS = ['Arjun', 'Rohan', 'Sourav', 'Imran', 'Debo', 'Kunal', 'Anik', 'Pritam', 'Rahul', 'Sayan', 'Tanmay', 'Vikram'];

async function createTournament(c, userId, t, teamNames) {
  const tid = (await c.query(
    `INSERT INTO tournaments (organiser_id,name,description,category,reg_start,reg_end,max_teams,status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [userId, t.name, t.description, t.category, day(t.start), day(t.end), t.max, t.status])).rows[0].id;
  for (const [i, name] of teamNames.entries()) {
    const members = [0, 1, 2, 3].map((k) => PLAYERS[(i * 3 + k) % PLAYERS.length]);
    const team = (await c.query(
      `INSERT INTO teams (name,captain_name,captain_email,members,created_by) VALUES ($1,$2,$3,$4::jsonb,$5) RETURNING id`,
      [name, members[0], `${members[0].toLowerCase()}${i}@example.com`, JSON.stringify(members), userId])).rows[0].id;
    await c.query(`INSERT INTO tournament_registrations (tournament_id,team_id,team_name_key) VALUES ($1,$2,$3)`,
      [tid, team, name.toLowerCase()]);
  }
  return tid;
}

async function startBracket(c, tid) {
  const ids = (await c.query('SELECT team_id FROM tournament_registrations WHERE tournament_id=$1', [tid])).rows.map((r) => r.team_id);
  await generateBracket(c, tid, ids);
  await c.query(`UPDATE tournaments SET status='ongoing' WHERE id=$1`, [tid]);
}

async function play(c, tid, onlyRound) {
  for (;;) {
    const { rows } = await c.query(
      `SELECT id FROM matches WHERE tournament_id=$1 AND NOT is_bye AND status<>'completed'
       AND team1_id IS NOT NULL AND team2_id IS NOT NULL ${onlyRound ? 'AND round_number=$2' : ''}
       ORDER BY round_number, match_number LIMIT 1`, onlyRound ? [tid, onlyRound] : [tid]);
    if (!rows[0]) return;
    const win = 2 + Math.floor(Math.random() * 3), lose = Math.floor(Math.random() * win);
    await recordResult(c, rows[0].id, null, ...(Math.random() < 0.5 ? [win, lose] : [lose, win]));
  }
}

(async () => {
  try {
    await withTransaction(async (c) => {
      await c.query('DELETE FROM users WHERE email = $1', [DEMO.email]);
      const userId = (await c.query(
        `INSERT INTO users (name,email,password_hash) VALUES ($1,$2,$3) RETURNING id`,
        [DEMO.name, DEMO.email, await bcrypt.hash(DEMO.password, 12)])).rows[0].id;

      const cup = await createTournament(c, userId, { name: 'Inter-College Football Cup', category: 'Football',
        description: 'Annual 8-team knockout football cup.', start: -50, end: -40, max: 8, status: 'registration_open' },
        ['Red Lions', 'Blue Hawks', 'Green Tigers', 'Golden Eagles', 'Silver Wolves', 'Black Panthers', 'White Sharks', 'Purple Dragons']);
      await startBracket(c, cup); await play(c, cup);

      const cricket = await createTournament(c, userId, { name: 'City Cricket Championship', category: 'Cricket',
        description: 'Six teams, BYEs in round one.', start: -20, end: -10, max: 8, status: 'registration_open' },
        ['Kolkata Knights', 'Howrah Hunters', 'Salt Lake Strikers', 'Park Street Panthers', 'Dum Dum Daredevils', 'Behala Blasters']);
      await startBracket(c, cricket); await play(c, cricket, 1);
      const next = (await c.query(`SELECT id FROM matches WHERE tournament_id=$1 AND status='upcoming' AND team1_id IS NOT NULL
        AND team2_id IS NOT NULL ORDER BY round_number, match_number LIMIT 1`, [cricket])).rows[0];
      if (next) await c.query(`UPDATE matches SET status='ongoing' WHERE id=$1`, [next.id]);

      await createTournament(c, userId, { name: 'Campus Chess Open', category: 'Chess',
        description: 'Registration is open: 5 teams so far.', start: -5, end: 15, max: 16, status: 'registration_open' },
        ["Rook Raiders", "Knight Riders", "Bishop Brigade", "Pawn Storm", "Queen's Gambit"]);
      await createTournament(c, userId, { name: 'Spring Badminton Cup', category: 'Badminton',
        description: 'Opens soon.', start: 10, end: 30, max: 16, status: 'upcoming' }, []);
    });
    console.log(`Demo data created.\nLogin: ${DEMO.email} / ${DEMO.password}`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally { await pool.end(); }
})();
