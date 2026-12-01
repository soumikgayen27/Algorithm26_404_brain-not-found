CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'organiser' CHECK (role IN ('organiser','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tournaments (
  id           SERIAL PRIMARY KEY,
  organiser_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         VARCHAR(150) NOT NULL,
  description  TEXT,
  category     VARCHAR(60) NOT NULL,
  reg_start    DATE NOT NULL,
  reg_end      DATE NOT NULL,
  max_teams    INTEGER NOT NULL CHECK (max_teams BETWEEN 2 AND 64),
  status       VARCHAR(20) NOT NULL DEFAULT 'upcoming'
               CHECK (status IN ('upcoming','registration_open','ongoing','completed')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (reg_end >= reg_start)
);
CREATE INDEX IF NOT EXISTS idx_tournaments_organiser ON tournaments(organiser_id);

CREATE TABLE IF NOT EXISTS teams (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  captain_name  VARCHAR(100) NOT NULL,
  captain_email VARCHAR(255),
  members       JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tournament_registrations (
  id            SERIAL PRIMARY KEY,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  team_id       INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  team_name_key VARCHAR(100) NOT NULL,            -- lower(trim(name)) for duplicate check
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tournament_id, team_id),
  UNIQUE (tournament_id, team_name_key)
);

CREATE TABLE IF NOT EXISTS matches (
  id            SERIAL PRIMARY KEY,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  round_number  INTEGER NOT NULL CHECK (round_number >= 1),
  match_number  INTEGER NOT NULL CHECK (match_number >= 1),
  team1_id      INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  team2_id      INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  score1        INTEGER CHECK (score1 >= 0),
  score2        INTEGER CHECK (score2 >= 0),
  winner_id     INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  is_bye        BOOLEAN NOT NULL DEFAULT FALSE,
  status        VARCHAR(20) NOT NULL DEFAULT 'upcoming'
                CHECK (status IN ('upcoming','ongoing','completed')),
  next_match_id INTEGER REFERENCES matches(id) ON DELETE SET NULL,
  next_slot     SMALLINT CHECK (next_slot IN (1,2)),
  scheduled_at  TIMESTAMPTZ,
  UNIQUE (tournament_id, round_number, match_number)
);
CREATE INDEX IF NOT EXISTS idx_matches_tournament ON matches(tournament_id);

CREATE TABLE IF NOT EXISTS tournament_results (
  id            SERIAL PRIMARY KEY,
  tournament_id INTEGER NOT NULL UNIQUE REFERENCES tournaments(id) ON DELETE CASCADE,
  champion_id   INTEGER NOT NULL REFERENCES teams(id),
  runner_up_id  INTEGER REFERENCES teams(id),
  completed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
