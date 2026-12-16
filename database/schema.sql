CREATE TABLE IF NOT EXISTS portfolio_content (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  content JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_account (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL UNIQUE,
  salt CHAR(32) NOT NULL,
  hash CHAR(128) NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  session_hash CHAR(64) PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  client_hash CHAR(64) PRIMARY KEY,
  attempts INTEGER NOT NULL CHECK (attempts >= 0),
  window_expires_at TIMESTAMPTZ NOT NULL
);
