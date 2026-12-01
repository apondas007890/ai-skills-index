import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR } from './skill-parser.mjs';

const DB_NAME = process.env.D1_DATABASE_NAME || 'skillatlas-db';
const SCHEMA_SQL = path.join(ROOT_DIR, 'db', 'schema.sql');
const MIGRATION_SQL = path.join(ROOT_DIR, 'db', 'migrations', '0002_classification.sql');
const LOCAL_SEED = path.join(ROOT_DIR, 'db', '.tmp-local-20.sql');

function execLocal(file) {
  execFileSync('npx', ['wrangler', 'd1', 'execute', DB_NAME, '--local', '--yes', '--file', file], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}

function queryLocal(sql) {
  const singleLine = sql.replace(/\s+/g, ' ').trim();
  const cmdArg = process.platform === 'win32' ? `"${singleLine}"` : singleLine;
  const out = execFileSync(
    'npx',
    ['wrangler', 'd1', 'execute', DB_NAME, '--local', '--yes', '--json', '--command', cmdArg],
    { encoding: 'utf8', shell: process.platform === 'win32' }
  );
  const jsonStart = out.indexOf('[\n');
  const parsed = JSON.parse(jsonStart >= 0 ? out.slice(jsonStart) : out);
  return parsed[0]?.results || [];
}

// Reset local D1 state cleanly and apply schema + 0002 migration
const localState = path.join(ROOT_DIR, '.wrangler', 'state', 'v3', 'd1');
fs.rmSync(localState, { recursive: true, force: true });

execLocal(SCHEMA_SQL);
execLocal(MIGRATION_SQL);

const seedSql = `
INSERT INTO repositories (id, url, author, stars, license, source_type, last_pushed, last_updated) VALUES
  ('pbakaus-impeccable', 'https://github.com/pbakaus/impeccable', 'pbakaus', 117527, 'MIT', 'github', '2026-11-01', '2026-11-29'),
  ('cisco-skill-scanner', 'https://github.com/cisco-ai-defense/skill-scanner', 'cisco-ai-defense', 2777, 'Apache-2.0', 'github', '2026-11-01', '2026-11-29'),
  ('scrapegraphai-scrapegraph-ai', 'https://github.com/scrapegraphai/scrapegraph-ai', 'scrapegraphai', 32958, 'MIT', 'github', '2026-11-01', '2026-11-29'),
  ('vercel-labs-skills', 'https://github.com/vercel-labs/skills', 'vercel-labs', NULL, 'MIT', 'github', '2026-11-01', '2026-11-29'),
  ('alchaincyf-nuwa-skill', 'https://github.com/alchaincyf/nuwa-skill', 'alchaincyf', 39099, 'MIT', 'github', '2026-11-01', '2026-11-29');

INSERT INTO skills (
  id, repo_id, name, clean_description, what_it_does, best_for, verdict,
  primary_category, categories, tags, skill_path, quality, status, tested_status, security_status,
  added, last_reviewed,
  primary_resource_type, resource_types, primary_capability, work_areas, environments,
  access_methods, usage_model, model_compatibility, limitations
) VALUES
  (
    'pbakaus-impeccable', 'pbakaus-impeccable', 'Impeccable',
    'Gives AI coding agents structured UI/UX design commands and 62 deterministic anti-slop checks to improve frontend layouts and accessibility.',
    'Equips coding agents with targeted UI/UX commands (critique, audit, polish, bolder, quieter) and DESIGN.md context templates.',
    '["Critiquing React and Tailwind pages before release","Auditing accessibility and responsive behavior"]',
    'High-signal frontend design skill backed by clear documentation.',
    'design', '["design","coding"]', '["ui","design","accessibility"]', 'skills/design/pbakaus-impeccable.md',
    9, 'excellent', 0, 'unverified', '2026-11-01', '2026-11-29',
    'Agent Skill', '["Agent Skill"]', 'UI design', '["Frontend","UI/UX Design"]', '["AI coding agent","Local development environment"]',
    '["Agent skill repository"]', 'Installable in an AI agent', 'Model-independent', '["Focused on frontend UI; not applicable to backend APIs."]'
  ),
  (
    'cisco-ai-defense-skill-scanner', 'cisco-skill-scanner', 'Skill Scanner',
    'Python static security scanner that inspects SKILL.md files and bundled scripts for prompt injection and unsafe shell commands.',
    'Runs deterministic rules over third-party skill repositories to flag hidden instructions and risky commands in CI or local terminals.',
    '["Vetting third-party SKILL.md repositories before enabling them","Running automated security checks in CI pipelines"]',
    'Practical static security tool for auditing agent skills.',
    'security', '["security"]', '["security","scanner","ci"]', 'skills/security/cisco-ai-defense-skill-scanner.md',
    8, 'good', 0, 'unverified', '2026-11-01', '2026-11-29',
    'CLI Tool', '["CLI Tool","Library"]', 'Security auditing', '["Security","DevOps"]', '["Terminal","Local development environment"]',
    '["Package registry","Source repository"]', 'Install as a CLI tool', 'Model-independent', '["Requires Python 3.11-3.14; static scan is not a runtime guarantee."]'
  ),
  (
    'scrapegraph-ai', 'scrapegraphai-scrapegraph-ai', 'ScrapeGraphAI',
    'Python web scraping library using LLM-powered graph pipelines to extract structured JSON from websites and documents without brittle selectors.',
    'Executes modular scraping graphs over HTML, XML, JSON, or Markdown files based on a natural-language schema prompt.',
    '["Extracting structured JSON from changing web pages","Building repeatable Python data-collection pipelines"]',
    'Well-adopted Python scraping library with hosted API option.',
    'automation', '["automation","research"]', '["python","scraping","data"]', 'skills/automation/scrapegraph-ai.md',
    8, 'good', 0, 'unverified', '2026-11-01', '2026-11-29',
    'Library', '["Library","API"]', 'Web scraping', '["Data Engineering","Backend","Research"]', '["Local development environment","API"]',
    '["Package registry","Hosted application","Source repository"]', 'Use as a library', 'Requires configured LLM provider', '["Requires an LLM API key or hosted account; not an agent SKILL.md module."]'
  ),
  (
    'find-skills', 'vercel-labs-skills', 'Find Skills',
    'Official Vercel Labs CLI and meta-skill for discovering and managing open agent skills across coding agents.',
    'Provides CLI commands and agent instructions to search skills.sh and add task-specific instruction modules.',
    '["Discovering existing skills for a framework","Managing skill packages across multiple coding agents"]',
    'Useful discovery CLI and meta-skill from Vercel Labs.',
    'agents', '["agents"]', '["agent-skills","cli","discovery"]', 'skills/agents/find-skills.md',
    9, 'excellent', 0, 'unverified', '2026-11-01', '2026-11-29',
    'CLI Tool', '["CLI Tool","Agent Skill"]', 'Skill discovery', '["General Productivity","Cross-functional"]', '["Terminal","AI coding agent"]',
    '["Source repository","Official website"]', 'Install as a CLI tool', 'Model-independent', '["Requires Node.js CLI; upstream skill quality varies."]'
  ),
  (
    'alchaincyf-nuwa-skill', 'alchaincyf-nuwa-skill', 'Nuwa Skill',
    'Agent skill that distills a person''s mental models, heuristics, and writing style from public works into reusable SKILL.md files.',
    'Guides coding agents to analyze public essays and interviews of a practitioner and extract structured decision rules.',
    '["Creating domain reasoning personas from public essays","Documenting repeatable decision frameworks as SKILL.md"]',
    'Creative persona-distillation skill; upstream docs are primarily in Chinese.',
    'agents', '["agents"]', '["agent-skills","personas","research"]', 'skills/agents/alchaincyf-nuwa-skill.md',
    8, 'good', 0, 'unverified', '2026-11-01', '2026-11-29',
    'Agent Skill', '["Agent Skill"]', 'Persona & reasoning synthesis', '["Research","General Productivity"]', '["AI coding agent"]',
    '["Agent skill repository"]', 'Installable in an AI agent', 'Unknown', '["Primary upstream documentation is in Chinese."]'
  );

INSERT INTO skill_agents (skill_id, agent_name, evidence_level, relation_type) VALUES
  ('pbakaus-impeccable', 'claude-code', 'officially_supported', 'runs_inside'),
  ('pbakaus-impeccable', 'cursor', 'officially_supported', 'runs_inside'),
  ('cisco-ai-defense-skill-scanner', 'claude-code', 'officially_supported', 'inspects_files_for'),
  ('find-skills', 'claude-code', 'officially_supported', 'runs_inside'),
  ('alchaincyf-nuwa-skill', 'claude-code', 'declared_by_author', 'runs_inside');

INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags)
SELECT id, name, clean_description, what_it_does, tags FROM skills;
`;

fs.writeFileSync(LOCAL_SEED, seedSql, 'utf8');
execLocal(LOCAL_SEED);
fs.rmSync(LOCAL_SEED, { force: true });

const check = queryLocal(
  "SELECT s.id, s.primary_resource_type, s.usage_model, sa.evidence_level, sa.relation_type FROM skills s LEFT JOIN skill_agents sa ON sa.skill_id = s.id AND sa.agent_name = 'claude-code';"
);
console.log('Local D1 migration & sample verification:', check);
const ftsCheck = queryLocal('SELECT id FROM skills_fts WHERE skills_fts MATCH \'design\';');
console.log('Local D1 FTS5 design match:', ftsCheck);
