CREATE TABLE IF NOT EXISTS portfolio_content (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  content JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_profile (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  availability TEXT NOT NULL DEFAULT '',
  headline TEXT NOT NULL,
  intro TEXT NOT NULL DEFAULT '',
  about TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  linkedin TEXT NOT NULL DEFAULT '',
  github TEXT NOT NULL DEFAULT '',
  profile_image TEXT NOT NULL DEFAULT '',
  resume TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consultancy_profile (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  role TEXT NOT NULL DEFAULT '',
  experience TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  intro TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  about TEXT NOT NULL DEFAULT '',
  approach TEXT NOT NULL DEFAULT '',
  mission TEXT NOT NULL DEFAULT '',
  vision TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT '',
  reasons TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS skills (
  id SERIAL PRIMARY KEY,
  position INTEGER NOT NULL,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS social_links (
  id SERIAL PRIMARY KEY,
  position INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('email', 'phone', 'linkedin', 'github', 'twitter', 'instagram', 'facebook', 'website', 'other')),
  label TEXT NOT NULL,
  value TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  year TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  video TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS experience (
  id SERIAL PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  organization TEXT NOT NULL DEFAULT '',
  period TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('Experience', 'Education'))
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS tools (
  id SERIAL PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS resources (
  id SERIAL PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media_files (
  filename CHAR(64) PRIMARY KEY,
  extension TEXT NOT NULL CHECK (extension IN ('jpg', 'png', 'webp', 'mp4', 'webm', 'pdf')),
  content_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

CREATE TABLE IF NOT EXISTS password_resets (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  code_hash CHAR(64) NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS login_attempts (
  client_hash CHAR(64) PRIMARY KEY,
  attempts INTEGER NOT NULL CHECK (attempts >= 0),
  window_expires_at TIMESTAMPTZ NOT NULL
);
