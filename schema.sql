-- SRS Matka: points-only game. Points have no cash value.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  guesses INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  jodi_wins INTEGER NOT NULL DEFAULT 0,
  panna_wins INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  claim_day INTEGER NOT NULL DEFAULT 0,
  blocked INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS users_points ON users(points DESC);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS rounds (id INTEGER PRIMARY KEY, p1 TEXT NOT NULL, p2 TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS guesses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  round INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('single','jodi','panna')),
  value TEXT NOT NULL,
  stake INTEGER NOT NULL CHECK (stake > 0),
  payout INTEGER NOT NULL DEFAULT 0,
  settled INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS guesses_user ON guesses(user_id, settled, round);
CREATE INDEX IF NOT EXISTS guesses_created ON guesses(created);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL);
-- Points only ever move through these two triggers and the equal daily bonus.
CREATE TRIGGER IF NOT EXISTS guess_placed AFTER INSERT ON guesses BEGIN
  UPDATE users SET points = points - NEW.stake, guesses = guesses + 1 WHERE id = NEW.user_id;
END;
CREATE TRIGGER IF NOT EXISTS guess_settled AFTER UPDATE OF settled ON guesses WHEN OLD.settled = 0 AND NEW.settled = 1 BEGIN
  UPDATE users SET points = points + NEW.payout,
    wins = wins + (NEW.payout > 0),
    jodi_wins = jodi_wins + (NEW.payout > 0 AND NEW.type = 'jodi'),
    panna_wins = panna_wins + (NEW.payout > 0 AND NEW.type = 'panna')
  WHERE id = NEW.user_id;
END;
