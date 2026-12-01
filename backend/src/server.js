require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const db = require('./db');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);
app.use(helmet());

const allowed = (process.env.FRONTEND_URL || '')
  .split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => (!origin || allowed.includes(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS'))),
  credentials: true,
}));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected', time: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'error', database: 'unreachable' });
  }
});

app.use('/api/auth', require('./routes/auth'));
const teams = require('./routes/teams');
app.use('/api/tournaments/:tournamentId/teams', teams.byTournament);
app.use('/api/tournaments/:tournamentId/bracket', require('./routes/bracket'));
app.use('/api/teams', teams.all);
app.use('/api/tournaments', require('./routes/tournaments'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/matches', require('./routes/matches'));
app.use('/api/results', require('./routes/results'));


app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.message === 'Not allowed by CORS' ? 403 : err.status || 500;
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`TourneyHub API listening on port ${PORT}`));
