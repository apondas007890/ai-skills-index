-- Forward-only migration: reclassify TestdriverAI as Library (SDK) with multi-type support,
-- documented requirements/limitations, and evidence-backed agent compatibility.
-- Note: skills has no separate requirements column; requirements and limitations are stored as
-- separate, explicitly labeled entries in skills.limitations without altering skills_fts.
UPDATE skills
SET primary_category = 'automation',
    primary_resource_type = 'Library',
    resource_types = '["Library","CLI Tool","MCP Server","Agent Skill"]',
    usage_model = 'Use as a library',
    access_methods = '["Package registry","Source repository","MCP server source","Agent skill repository"]',
    environments = '["Local development environment","Terminal","MCP-compatible client","AI coding agent"]',
    work_areas = '["Testing","Frontend","Backend"]',
    limitations = '["Requirement: Node.js >= 20.19","Requirement: Vitest >= 4.0.0","Requirement: TestDriver account","Requirement: TD_API_KEY","Limitation: Hosted TestDriver cloud sandbox or supported AWS EC2 self-hosted infrastructure is required.","Limitation: Not a purely local offline testing solution."]'
WHERE id = 'testdriverai-testdriverai';

INSERT INTO skill_agents (skill_id, agent_name, evidence_level, relation_type)
VALUES
  ('testdriverai-testdriverai', 'cursor', 'declared_by_author', 'connects_via_mcp'),
  ('testdriverai-testdriverai', 'claude-code', 'declared_by_author', 'runs_inside'),
  ('testdriverai-testdriverai', 'github-copilot', 'declared_by_author', 'connects_via_mcp')
ON CONFLICT(skill_id, agent_name) DO UPDATE SET
  evidence_level = excluded.evidence_level,
  relation_type = excluded.relation_type;
