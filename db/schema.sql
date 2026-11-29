-- Cloudflare D1 Schema for SkillAtlas
-- Run with: npx wrangler d1 execute skillatlas-db --local --file=db/schema.sql

CREATE TABLE IF NOT EXISTS repositories (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL UNIQUE,
  author TEXT NOT NULL,
  stars INTEGER,
  license TEXT NOT NULL DEFAULT 'unknown',
  source_type TEXT NOT NULL DEFAULT 'github',
  last_pushed TEXT NOT NULL DEFAULT '',
  last_updated TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  clean_description TEXT NOT NULL,
  what_it_does TEXT NOT NULL DEFAULT '',
  best_for TEXT NOT NULL DEFAULT '[]',
  verdict TEXT NOT NULL DEFAULT '',
  primary_category TEXT NOT NULL,
  categories TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  skill_path TEXT NOT NULL,
  quality INTEGER NOT NULL CHECK (quality >= 1 AND quality <= 10),
  status TEXT NOT NULL,
  tested_status INTEGER NOT NULL DEFAULT 0,
  security_status TEXT NOT NULL DEFAULT 'unverified',
  added TEXT NOT NULL,
  last_reviewed TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skill_agents (
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  PRIMARY KEY (skill_id, agent_name)
);

CREATE INDEX IF NOT EXISTS idx_skills_primary_category ON skills(primary_category);
CREATE INDEX IF NOT EXISTS idx_skills_quality ON skills(quality DESC);
CREATE INDEX IF NOT EXISTS idx_skills_security ON skills(security_status);
CREATE INDEX IF NOT EXISTS idx_skills_tested ON skills(tested_status);
CREATE INDEX IF NOT EXISTS idx_skill_agents_agent ON skill_agents(agent_name);

CREATE VIRTUAL TABLE IF NOT EXISTS skills_fts USING fts5(
  id UNINDEXED,
  name,
  clean_description,
  what_it_does,
  tags,
  tokenize='porter unicode61'
);

CREATE TABLE IF NOT EXISTS submission_rate_limits (
  ip TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_ip_time ON submission_rate_limits(ip, created_at);

CREATE TABLE IF NOT EXISTS skill_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  user_info TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);
