-- Forward-only migration: correct TestdriverAI best_for and Cursor MCP relation_type
-- Note: skills_fts indexes (id, name, clean_description, what_it_does, tags) only; best_for is not indexed in skills_fts.
UPDATE skills
SET best_for = '["Automating E2E QA tests for third-party web apps, desktop apps, and VS Code or Chrome extensions using vision-based LLMs.","Running Vitest Chrome browser E2E tests in ephemeral cloud sandboxes with video replay."]'
WHERE id = 'testdriverai-testdriverai';

INSERT INTO skill_agents (skill_id, agent_name, evidence_level, relation_type)
VALUES ('testdriverai-testdriverai', 'cursor', 'declared_by_author', 'connects_via_mcp')
ON CONFLICT(skill_id, agent_name) DO UPDATE SET
  evidence_level = excluded.evidence_level,
  relation_type = excluded.relation_type;
