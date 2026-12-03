import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROOT_DIR } from './skill-parser.mjs';
import {
  buildSqlStatements,
  classifyRecord,
  discoverNestedSkillPaths,
  isValidSkillMdContent,
  replaceSkillFtsRow,
} from './remediate-pilot-70.mjs';
import { buildBulkIngestSql, processItem } from './bulk-fetch-classify.mjs';

export const VALID_RESOURCE_TYPES = new Set([
  'Agent Skill',
  'MCP Server',
  'CLI Tool',
  'Web Application',
  'API',
  'Library',
  'Framework',
  'IDE Extension',
  'Workflow',
  'Template',
  'Agent Platform',
  'Directory',
  'Other',
]);

export const VALID_USAGE_MODELS = new Set([
  'Installable in an AI agent',
  'Connect through MCP',
  'Install as a CLI tool',
  'Use as a library',
  'Access through a website',
  'Use through an API',
  'Reference directory',
  'Other',
]);

export const VALID_EVIDENCE_LEVELS = new Set([
  'tested',
  'officially_supported',
  'declared_by_author',
  'format_compatible',
  'unknown',
  'not_applicable',
]);

export const VALID_RELATION_TYPES = new Set([
  'runs_inside',
  'connects_via_mcp',
  'format_compatible',
  'inspects_files_for',
  'unknown',
  'not_applicable',
]);

const NON_ENGLISH_PROSE_RE =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;

export function isPlaceholderBestFor(items) {
  return items.some((b) => /^Developers working on .+ tasks$/i.test(String(b || '').trim()));
}

export function hasStaleBestForMetadata(items) {
  return items.some((b) => /^(Works with|Key topics|Primary goal):/i.test(String(b || '').trim()));
}

export function isMcpBoilerplate(whatItDoes, resourceTypes) {
  return (
    /Provides Model Context Protocol \(MCP\) server integrations/i.test(whatItDoes || '') &&
    !resourceTypes.includes('MCP Server')
  );
}

export function hasNonEnglishProse(text) {
  // Strip URLs and inline code spans before checking natural-language prose
  const proseOnly = String(text || '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/`[^`]+`/g, '');
  return NON_ENGLISH_PROSE_RE.test(proseOnly);
}

// 1. Validate Resource Types & Usage Models
assert.ok(VALID_RESOURCE_TYPES.has('Agent Skill'));
assert.ok(VALID_RESOURCE_TYPES.has('CLI Tool'));
assert.ok(!VALID_RESOURCE_TYPES.has('RandomInvalidType'));
assert.ok(VALID_USAGE_MODELS.has('Use as a library'));

// 2. Validate Compatibility Evidence & Relation Types
assert.ok(VALID_EVIDENCE_LEVELS.has('unknown'));
assert.ok(VALID_EVIDENCE_LEVELS.has('officially_supported'));
assert.ok(VALID_RELATION_TYPES.has('inspects_files_for'));
assert.ok(VALID_RELATION_TYPES.has('not_applicable'));

// 3. Generic / MCP Boilerplate / Placeholder Best For Detection
assert.equal(isPlaceholderBestFor(['Developers working on agents tasks']), true);
assert.equal(isPlaceholderBestFor(['Auditing React components for accessibility']), false);
assert.equal(
  isMcpBoilerplate('Provides Model Context Protocol (MCP) server integrations...', ['CLI Tool']),
  true
);
assert.equal(
  isMcpBoilerplate('Provides Model Context Protocol (MCP) server integrations...', ['MCP Server']),
  false
);

// 4. English prose check preserves URLs and code identifiers
assert.equal(hasNonEnglishProse('Check `SKILL.md` at https://github.com/pbakaus/impeccable.'), false);
assert.equal(hasNonEnglishProse('Distills mental models into `SKILL.md`. 你想蒸馏'), true);

// 5. Verify 0002 migration defaults are safe ('unknown', not assumed)
const migrationSql = fs.readFileSync(
  path.join(ROOT_DIR, 'db', 'migrations', '0002_classification.sql'),
  'utf8'
);
assert.ok(migrationSql.includes("evidence_level TEXT NOT NULL DEFAULT 'unknown'"));
assert.ok(migrationSql.includes("relation_type TEXT NOT NULL DEFAULT 'unknown'"));
assert.ok(migrationSql.includes("model_compatibility TEXT NOT NULL DEFAULT 'Unknown'"));

// 6. Verify API backward compatibility in worker.js
const workerJs = fs.readFileSync(path.join(ROOT_DIR, 'worker.js'), 'utf8');
assert.ok(workerJs.includes('compatible_agents: compatibleAgents'));
assert.ok(workerJs.includes('agent_compatibility: parseAgentCompatibility'));
assert.ok(workerJs.includes("reqUrl.searchParams.get('resource_type')"));

// 7. Regression tests: stale Works with / Key topics filtering, task-oriented best_for, and evidence-backed agent compatibility
assert.equal(hasStaleBestForMetadata(['Works with: claude-code, codex']), true);
assert.equal(hasStaleBestForMetadata(['Key topics: agent, ai']), true);
assert.equal(hasStaleBestForMetadata(['Automating E2E QA tests using Vitest']), false);

const testdriverResult = classifyRecord({
  index: 19,
  batch: 'batch_12',
  id: 'testdriverai-testdriverai',
  name: 'Testdriverai',
  source: 'https://github.com/testdriverai/testdriverai',
  author: 'testdriverai',
  stars: 342,
  license: 'Unknown',
  primary_category: 'mcp',
  categories: ['automation', 'agents', 'mcp'],
  tags: ['agent', 'agent-skills', 'ai'],
  compatible_agents: ['claude-code', 'codex'],
  current_description: 'Computer-Use SDK for E2E QA Testing',
  current_what_it_does: 'Provides Model Context Protocol (MCP) server integrations or external tool connectors for AI agents.',
  current_best_for: [
    'Primary goal: Computer-Use SDK for E2E QA Testing',
    'Works with: claude-code, codex',
    'Key topics: agent, agent-skills, agentic-coding, ai, ai-agent',
  ],
  upstream_status: 'ok',
  evidence_url: 'https://raw.githubusercontent.com/testdriverai/testdriverai/HEAD/README.md',
  readme_excerpt:
    'Computer-Use SDK for E2E QA Testing. Configure MCP for your AI assistant (VS Code, Cursor, Claude Desktop, etc.) and run vitest run.',
  skill_md_excerpt: '',
});

assert.ok(testdriverResult.best_for.length >= 2, 'classifyRecord must generate >= 2 best_for tasks');
assert.equal(hasStaleBestForMetadata(testdriverResult.best_for), false, 'best_for must strip Works with / Key topics / Primary goal');
assert.equal(isPlaceholderBestFor(testdriverResult.best_for), false, 'best_for must not contain placeholders');
assert.equal(
  testdriverResult.best_for.some((b) => /\b(claude-code|codex)\b/i.test(b)),
  false,
  'best_for must contain task descriptions rather than agent compatibility metadata'
);
assert.deepEqual(
  testdriverResult.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
  [{ agent: 'cursor', relation: 'connects_via_mcp', evidence: 'declared_by_author' }],
  'valid cursor MCP compatibility and evidence must be preserved without inventing claude-code or codex'
);

// 8. Expanded regression tests: independent stale prefixes, empty/missing best_for, and 5 resource-type fixtures
const baseEntry = {
  index: 1,
  batch: 'test',
  id: 'example-tool',
  name: 'ExampleTool',
  source: 'https://github.com/example/example-tool',
  author: 'example',
  stars: 42,
  license: 'MIT',
  primary_category: 'coding',
  categories: ['coding'],
  tags: ['testing'],
  compatible_agents: [],
  current_description: 'Automated test helper for TypeScript projects.',
  current_what_it_does: 'Runs static checks and test suites across TypeScript packages.',
  upstream_status: 'ok',
  evidence_url: 'https://raw.githubusercontent.com/example/example-tool/HEAD/README.md',
  readme_excerpt: 'Automated test helper for TypeScript projects. Supports Vitest and backend API checks.',
  skill_md_excerpt: '',
};

for (const staleCase of [
  ['Works with: claude-code, codex'],
  ['Key topics: agent, ai, mcp'],
  ['Primary goal: Automated test helper'],
  ['Developers working on coding tasks'],
  [],
  undefined,
]) {
  const out = classifyRecord({ ...baseEntry, current_best_for: staleCase });
  assert.ok(out.best_for.length >= 2, 'fallback must generate >= 2 concrete best_for tasks');
  assert.equal(hasStaleBestForMetadata(out.best_for), false, `stale prefix leaked for ${JSON.stringify(staleCase)}`);
  assert.equal(isPlaceholderBestFor(out.best_for), false, `placeholder leaked for ${JSON.stringify(staleCase)}`);
  assert.equal(
    out.best_for.some((b) => /\b(claude-code|codex|cursor|gemini-cli)\b/i.test(b) || /^Evaluating\b/i.test(b)),
    false,
    'fallback best_for must describe engineering tasks rather than compatibility metadata'
  );
}

// Fixture A: MCP Server
const mcpServerRes = classifyRecord({
  ...baseEntry,
  id: 'example-mcp-server',
  name: 'Postgres MCP Server',
  primary_category: 'mcp',
  current_best_for: ['Works with: claude-code, codex'],
  readme_excerpt: 'A Model Context Protocol (MCP) server for PostgreSQL database queries in Cursor and Claude Code.',
});
assert.equal(mcpServerRes.primary_resource_type, 'MCP Server');
assert.deepEqual(
  mcpServerRes.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
  [
    { agent: 'claude-code', relation: 'connects_via_mcp', evidence: 'declared_by_author' },
    { agent: 'cursor', relation: 'connects_via_mcp', evidence: 'declared_by_author' },
  ]
);
assert.equal(hasStaleBestForMetadata(mcpServerRes.best_for), false);

// Fixture B: Agent Skill with SKILL.md (no explicit agent name -> format_compatible)
const agentSkillRes = classifyRecord({
  ...baseEntry,
  id: 'example-skill',
  name: 'Design Polish Skill',
  primary_category: 'design',
  current_best_for: [],
  readme_excerpt: 'Design rules and accessibility guidelines for frontend components.',
  skill_md_excerpt: '---\nname: design-polish\ndescription: Accessibility and UI polish instructions for frontend apps.\n---',
});
assert.equal(agentSkillRes.primary_resource_type, 'Agent Skill');
assert.deepEqual(
  agentSkillRes.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
  [{ agent: 'claude-code', relation: 'runs_inside', evidence: 'format_compatible' }]
);
assert.ok(agentSkillRes.best_for.length >= 2);

// Fixture C: Security scanner
const scannerRes = classifyRecord({
  ...baseEntry,
  id: 'cisco-ai-defense-skill-scanner',
  name: 'Skill Scanner',
  primary_category: 'security',
  current_best_for: ['Key topics: security, scanner'],
  readme_excerpt: 'Security scanner that inspects SKILL.md files for Claude Code and Cursor.',
});
assert.deepEqual(
  scannerRes.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
  [
    { agent: 'claude-code', relation: 'inspects_files_for', evidence: 'officially_supported' },
    { agent: 'cursor', relation: 'inspects_files_for', evidence: 'officially_supported' },
  ]
);

// Fixture D: Directory (must have empty agent_compatibility)
const directoryRes = classifyRecord({
  ...baseEntry,
  id: 'awesome-agent-skills',
  name: 'Awesome Agent Skills',
  current_best_for: ['Works with: claude-code, codex'],
  readme_excerpt: 'A curated list of AI agent skills for Claude Code, Codex, and Cursor.',
});
assert.equal(directoryRes.primary_resource_type, 'Directory');
assert.deepEqual(directoryRes.agent_compatibility, []);

// Fixture E: Web Application (must have empty agent_compatibility)
const webAppRes = classifyRecord({
  ...baseEntry,
  id: 'example-webapp',
  name: 'Skill Studio',
  current_best_for: ['Primary goal: Web studio'],
  readme_excerpt: 'A browser-based web app for previewing prompt templates. Mentioned Cursor.',
});
assert.equal(webAppRes.primary_resource_type, 'Web Application');
assert.deepEqual(webAppRes.agent_compatibility, []);

// 9. Regression tests for migration 0028_reclassify_testdriverai_sdk.sql (syntax, enums, JSON, idempotency, preservation)
const migration0028Sql = fs.readFileSync(
  path.join(ROOT_DIR, 'db', 'migrations', '0028_reclassify_testdriverai_sdk.sql'),
  'utf8'
);
assert.equal(/\bDELETE\b/i.test(migration0028Sql), false, '0028 must not contain DELETE statements');
assert.equal(/\bcodex\b/i.test(migration0028Sql), false, '0028 must not add Codex');

const schemaSql = fs.readFileSync(path.join(ROOT_DIR, 'db', 'schema.sql'), 'utf8');
const memDb = new DatabaseSync(':memory:');
memDb.exec(schemaSql);
memDb.exec(migrationSql);

const initialBestFor =
  '["Automating E2E QA tests for third-party web apps, desktop apps, and VS Code or Chrome extensions using vision-based LLMs.","Running Vitest Chrome browser E2E tests in ephemeral cloud sandboxes with video replay."]';
memDb
  .prepare(
    `INSERT INTO repositories (id, url, author, stars, license, source_type, last_pushed, last_updated)
     VALUES ('repo-td', 'https://github.com/testdriverai/testdriverai', 'testdriverai', 342, 'Unknown', 'github', '', '2026-12-01')`
  )
  .run();
memDb
  .prepare(
    `INSERT INTO skills (id, repo_id, name, clean_description, what_it_does, best_for, verdict, primary_category, categories, tags, skill_path, quality, status, tested_status, security_status, added, last_reviewed, primary_resource_type, resource_types, usage_model, limitations)
     VALUES ('testdriverai-testdriverai', 'repo-td', 'Testdriverai', 'Computer-Use SDK for E2E QA Testing', 'SDK', ?, 'Verdict', 'agents', '["agents"]', '["agent"]', 'd1/td', 8, 'good', 0, 'unverified', '2026-12-01', '2026-12-01', 'Agent Skill', '["Agent Skill"]', 'Installable in an AI agent', '["Not sufficiently documented."]')`
  )
  .run(initialBestFor);
memDb
  .prepare(
    `INSERT INTO skill_agents (skill_id, agent_name, evidence_level, relation_type)
     VALUES ('testdriverai-testdriverai', 'cursor', 'declared_by_author', 'connects_via_mcp'),
            ('testdriverai-testdriverai', 'windsurf', 'declared_by_author', 'unknown')`
  )
  .run();

// Execute 0028 twice to prove idempotency
memDb.exec(migration0028Sql);
memDb.exec(migration0028Sql);

const skillRow = memDb
  .prepare('SELECT * FROM skills WHERE id = ?')
  .get('testdriverai-testdriverai');
assert.equal(skillRow.primary_resource_type, 'Library');
assert.ok(VALID_RESOURCE_TYPES.has(skillRow.primary_resource_type));
const parsedTypes = JSON.parse(skillRow.resource_types);
assert.deepEqual(parsedTypes, ['Library', 'CLI Tool', 'MCP Server', 'Agent Skill']);
for (const rt of parsedTypes) assert.ok(VALID_RESOURCE_TYPES.has(rt));
assert.equal(skillRow.usage_model, 'Use as a library');
assert.ok(VALID_USAGE_MODELS.has(skillRow.usage_model));
assert.equal(skillRow.primary_category, 'automation');
assert.equal(skillRow.best_for, initialBestFor, '0028 must leave best_for unchanged');

const parsedLimits = JSON.parse(skillRow.limitations);
const reqItems = parsedLimits.filter((x) => x.startsWith('Requirement: '));
const limItems = parsedLimits.filter((x) => x.startsWith('Limitation: '));
assert.equal(reqItems.length, 4);
assert.equal(limItems.length, 2);
assert.ok(reqItems.some((x) => x.includes('Node.js >= 20.19')));
assert.ok(reqItems.some((x) => x.includes('Vitest >= 4.0.0')));
assert.ok(reqItems.some((x) => x.includes('TestDriver account')));
assert.ok(reqItems.some((x) => x.includes('TD_API_KEY')));
assert.ok(limItems.some((x) => x.includes('AWS EC2 self-hosted')));
assert.ok(limItems.some((x) => x.includes('Not a purely local offline testing solution')));

const agentRows = memDb
  .prepare(
    'SELECT agent_name, evidence_level, relation_type FROM skill_agents WHERE skill_id = ? ORDER BY agent_name'
  )
  .all('testdriverai-testdriverai')
  .map((r) => ({ agent_name: r.agent_name, evidence_level: r.evidence_level, relation_type: r.relation_type }));
assert.deepEqual(agentRows, [
  { agent_name: 'claude-code', evidence_level: 'declared_by_author', relation_type: 'runs_inside' },
  { agent_name: 'cursor', evidence_level: 'declared_by_author', relation_type: 'connects_via_mcp' },
  { agent_name: 'github-copilot', evidence_level: 'declared_by_author', relation_type: 'connects_via_mcp' },
  { agent_name: 'windsurf', evidence_level: 'declared_by_author', relation_type: 'unknown' },
]);

// 10. Regression tests for migration 0029_update_testdriverai_presentation.sql (targeted update + idempotent FTS sync)
const migration0029Sql = fs.readFileSync(
  path.join(ROOT_DIR, 'db', 'migrations', '0029_update_testdriverai_presentation.sql'),
  'utf8'
);
memDb
  .prepare(
    `INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags)
     SELECT id, name, clean_description, what_it_does, tags FROM skills WHERE id = 'testdriverai-testdriverai'`
  )
  .run();

// Execute 0029 twice to prove idempotency and zero duplicate FTS rows
memDb.exec(migration0029Sql);
memDb.exec(migration0029Sql);

const updatedRow = memDb
  .prepare('SELECT * FROM skills WHERE id = ?')
  .get('testdriverai-testdriverai');
assert.equal(updatedRow.primary_capability, 'JavaScript SDK & Vitest testing plugin');
assert.equal(
  updatedRow.clean_description,
  'A JavaScript SDK and Vitest plugin for end-to-end testing. It runs tests in hosted or self-hosted environments and uses vision-based AI to interact with applications and verify results.'
);
assert.equal(updatedRow.primary_resource_type, 'Library');
assert.equal(updatedRow.usage_model, 'Use as a library');
assert.equal(updatedRow.best_for, initialBestFor);

const ftsRows = memDb
  .prepare('SELECT id, clean_description FROM skills_fts WHERE id = ?')
  .all('testdriverai-testdriverai');
assert.equal(ftsRows.length, 1, '0029 must not create duplicate skills_fts rows');
assert.equal(ftsRows[0].clean_description, updatedRow.clean_description);
const ftsMatch = memDb
  .prepare("SELECT id FROM skills_fts WHERE skills_fts MATCH 'vision'")
  .all();
assert.deepEqual(
  ftsMatch.map((r) => r.id),
  ['testdriverai-testdriverai']
);

// 11. Regression tests for migration 0030_finish_testdriverai_record.sql
const migration0030Sql = fs.readFileSync(
  path.join(ROOT_DIR, 'db', 'migrations', '0030_finish_testdriverai_record.sql'),
  'utf8'
);
// Safe to execute twice (idempotent)
memDb.exec(migration0030Sql);
memDb.exec(migration0030Sql);

const finishedRow = memDb
  .prepare(
    `SELECT what_it_does, tags, work_areas, last_reviewed,
            primary_resource_type, resource_types, primary_capability,
            clean_description, usage_model, best_for, limitations
     FROM skills WHERE id = ?`
  )
  .get('testdriverai-testdriverai');
assert.equal(
  finishedRow.what_it_does,
  'TestDriver is a JavaScript SDK for end-to-end testing with Vitest. It launches applications in ephemeral environments, uses vision-based AI to interact with them, and checks application behavior. It supports web apps, desktop apps, and browser or VS Code extensions.'
);
assert.deepEqual(JSON.parse(finishedRow.tags), [
  'testing',
  'e2e-testing',
  'test-automation',
  'vitest',
  'browser-automation',
  'computer-use',
  'javascript',
]);
assert.deepEqual(JSON.parse(finishedRow.work_areas), ['Testing', 'Frontend']);
assert.equal(finishedRow.last_reviewed, '2026-12-02');
// Unchanged fields preserved
assert.equal(finishedRow.primary_resource_type, 'Library');
assert.equal(finishedRow.primary_capability, 'JavaScript SDK & Vitest testing plugin');
assert.equal(finishedRow.clean_description, updatedRow.clean_description);
assert.equal(finishedRow.usage_model, 'Use as a library');

const ftsRowsAfter0030 = memDb
  .prepare('SELECT id, what_it_does, tags FROM skills_fts WHERE id = ?')
  .all('testdriverai-testdriverai');
assert.equal(ftsRowsAfter0030.length, 1, '0030 must not create duplicate skills_fts rows');
assert.equal(ftsRowsAfter0030[0].what_it_does, finishedRow.what_it_does);
assert.equal(ftsRowsAfter0030[0].tags, finishedRow.tags);

const ftsMatchVitest = memDb
  .prepare("SELECT id FROM skills_fts WHERE skills_fts MATCH 'vitest'")
  .all();
assert.deepEqual(
  ftsMatchVitest.map((r) => r.id),
  ['testdriverai-testdriverai']
);
const ftsMatchEphemeral = memDb
  .prepare("SELECT id FROM skills_fts WHERE skills_fts MATCH 'ephemeral'")
  .all();
assert.deepEqual(
  ftsMatchEphemeral.map((r) => r.id),
  ['testdriverai-testdriverai']
);

// 12. Batch 1A: FTS write-integrity and duplicate-prevention tests
{
  const ftsDb = new DatabaseSync(':memory:');
  ftsDb.exec(schemaSql);
  ftsDb.exec(migrationSql);

  const sampleBulkRecords = [
    {
      id: 'wshobson-agents',
      name: 'Wshobson Agents',
      source: 'https://github.com/wshobson/agents',
      author: 'wshobson',
      stars: 100,
      license: 'MIT',
      last_pushed: '2026-12-01',
      primary_category: 'agents',
      primary_resource_type: 'Agent Skill',
      resource_types: ['Agent Skill'],
      primary_capability: 'Agent workflow skills',
      work_areas: ['Documentation'],
      environments: ['AI coding agent'],
      access_methods: ['Agent skill repository'],
      usage_model: 'Installable in an AI agent',
      clean_description: 'Initial alphaoldtoken description for wshobson agents.',
      what_it_does: 'Provides alphaoldtoken agent workflows.',
      best_for: ['Applying Wshobson Agents for workflow automation'],
      limitations: ['Not sufficiently documented.'],
      verdict: 'Evaluated from upstream repository signals.',
      agent_compatibility: [{ agent: 'claude-code', relation: 'runs_inside', evidence: 'declared_by_author' }],
      tags: ['agents', 'claude-code'],
    },
    {
      id: 'wshobson-agents-toolkit',
      name: 'Wshobson Agents',
      source: 'https://github.com/wshobson/agents-toolkit',
      author: 'wshobson',
      stars: 50,
      license: 'MIT',
      last_pushed: '2026-12-01',
      primary_category: 'agents',
      primary_resource_type: 'Agent Skill',
      resource_types: ['Agent Skill'],
      primary_capability: 'Agent workflow skills',
      work_areas: ['Documentation'],
      environments: ['AI coding agent'],
      access_methods: ['Agent skill repository'],
      usage_model: 'Installable in an AI agent',
      clean_description: 'Distinct toolkit entry with similar name.',
      what_it_does: 'Provides distincttoolkitonly capabilities.',
      best_for: ['Applying Wshobson Agents toolkit'],
      limitations: ['Not sufficiently documented.'],
      verdict: 'Evaluated from upstream repository signals.',
      agent_compatibility: [],
      tags: ['toolkit'],
    },
  ];

  // (a) First insert + (b) Repeated execution of bulk ingestion operation
  const ingestSql = buildBulkIngestSql(sampleBulkRecords, '2026-12-02');
  ftsDb.exec(ingestSql);
  ftsDb.exec(ingestSql);

  const countById = ftsDb
    .prepare('SELECT id, COUNT(*) AS cnt FROM skills_fts GROUP BY id ORDER BY id')
    .all()
    .map((r) => ({ id: r.id, cnt: r.cnt }));
  assert.deepEqual(countById, [
    { id: 'wshobson-agents', cnt: 1 },
    { id: 'wshobson-agents-toolkit', cnt: 1 },
  ]);

  // (c) Updating an existing skill via buildSqlStatements replaces old indexed content
  const updatedRecord = {
    ...sampleBulkRecords[0],
    clean_description: 'Updated betanewtoken description for wshobson agents.',
    what_it_does: 'Provides betanewtoken capabilities.',
  };
  ftsDb.exec(buildSqlStatements([updatedRecord], '-- Test update'));

  assert.equal(
    ftsDb.prepare("SELECT id FROM skills_fts WHERE skills_fts MATCH 'alphaoldtoken'").all().length,
    0,
    'Old indexed content must be removed on update'
  );
  assert.deepEqual(
    ftsDb.prepare("SELECT id FROM skills_fts WHERE skills_fts MATCH 'betanewtoken'").all().map((r) => r.id),
    ['wshobson-agents']
  );
  // (d) Similar-named second ID remains untouched with 1 row
  assert.deepEqual(
    ftsDb.prepare("SELECT id FROM skills_fts WHERE skills_fts MATCH 'distincttoolkitonly'").all().map((r) => r.id),
    ['wshobson-agents-toolkit']
  );
  assert.equal(
    ftsDb.prepare('SELECT COUNT(*) AS cnt FROM skills_fts WHERE id = ?').get('wshobson-agents').cnt,
    1
  );
  assert.equal(
    ftsDb.prepare('SELECT COUNT(*) AS cnt FROM skills_fts WHERE id = ?').get('wshobson-agents-toolkit').cnt,
    1
  );

  // (e) Insert failure & transaction safety: ROLLBACK preserves existing FTS row
  const failingDb = {
    exec: (sql) => ftsDb.exec(sql),
    prepare: (sql) => {
      if (sql.includes('INSERT INTO skills_fts')) {
        return {
          run: () => {
            throw new Error('Simulated FTS insert failure');
          },
        };
      }
      return ftsDb.prepare(sql);
    },
  };
  assert.throws(() => replaceSkillFtsRow(failingDb, 'wshobson-agents'), /Simulated FTS insert failure/);
  assert.equal(
    ftsDb.prepare('SELECT COUNT(*) AS cnt FROM skills_fts WHERE id = ?').get('wshobson-agents').cnt,
    1,
    'Transaction rollback must preserve existing FTS row on insert failure'
  );

  // (e2) Generated SQL statement-by-statement execution (no BEGIN/COMMIT, matching wrangler d1 execute --file):
  // If INSERT INTO skills_fts fails, the existing FTS row must remain intact (never deleted first).
  for (const genSql of [
    buildSqlStatements([updatedRecord], '-- Test update failure'),
    buildBulkIngestSql([updatedRecord], '2026-12-02'),
  ]) {
    const stmts = genSql
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('--'));
    assert.throws(() => {
      for (const stmt of stmts) {
        if (stmt.includes('INSERT INTO skills_fts')) {
          throw new Error('Simulated generated SQL FTS insert failure');
        }
        ftsDb.exec(stmt);
      }
    }, /Simulated generated SQL FTS insert failure/);
    assert.equal(
      ftsDb.prepare('SELECT COUNT(*) AS cnt FROM skills_fts WHERE id = ?').get('wshobson-agents').cnt,
      1,
      'Generated SQL must not leave FTS row missing when INSERT INTO skills_fts fails'
    );
  }

  // (e3) Retry after cleanup DELETE failure (both generated SQL paths):
  // Old + new rows remain if DELETE fails; retrying cleanup leaves 1 row with latest content.
  for (const mode of ['remediate', 'bulk']) {
    const retryDb = new DatabaseSync(':memory:');
    retryDb.exec(schemaSql);
    retryDb.exec(migrationSql);

    const retryBase = {
      ...sampleBulkRecords[0],
      id: 'retry-skill',
      source: 'https://github.com/wshobson/retry-skill',
      clean_description: 'Initial oldretrycontent description.',
      what_it_does: 'Initial oldretrycontent body.',
    };
    retryDb.exec(buildBulkIngestSql([retryBase], '2026-12-02'));
    assert.equal(
      retryDb.prepare('SELECT COUNT(*) AS cnt FROM skills_fts WHERE id = ?').get('retry-skill').cnt,
      1
    );

    const retryLatest = {
      ...retryBase,
      clean_description: 'Updated latestretrycontent description.',
      what_it_does: 'Updated latestretrycontent body.',
    };
    if (mode === 'bulk') {
      // Simulate skills table already updated to latest before bulk FTS replacement runs
      retryDb
        .prepare('UPDATE skills SET clean_description = ?, what_it_does = ? WHERE id = ?')
        .run(retryLatest.clean_description, retryLatest.what_it_does, 'retry-skill');
    }

    const retrySql =
      mode === 'remediate'
        ? buildSqlStatements([retryLatest], '-- Retry remediation')
        : buildBulkIngestSql([retryLatest], '2026-12-02');
    const stmts = retrySql
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('--'));

    // Execute INSERT successfully, then fail on cleanup DELETE
    assert.throws(() => {
      for (const stmt of stmts) {
        if (stmt.startsWith('DELETE FROM skills_fts')) {
          throw new Error('Simulated cleanup DELETE failure');
        }
        retryDb.exec(stmt);
      }
    }, /Simulated cleanup DELETE failure/);

    assert.equal(
      retryDb.prepare('SELECT COUNT(*) AS cnt FROM skills_fts WHERE id = ?').get('retry-skill').cnt,
      2,
      `${mode}: both old and new FTS rows must remain when cleanup DELETE fails`
    );

    // Retry the same generated replacement SQL without failure
    retryDb.exec(retrySql);

    const finalRows = retryDb
      .prepare('SELECT id, clean_description, what_it_does FROM skills_fts WHERE id = ?')
      .all('retry-skill');
    assert.equal(
      finalRows.length,
      1,
      `${mode}: retry must prune duplicates and retain exactly 1 FTS row`
    );
    assert.equal(finalRows[0].clean_description, 'Updated latestretrycontent description.');
    assert.equal(finalRows[0].what_it_does, 'Updated latestretrycontent body.');
    assert.equal(
      retryDb.prepare("SELECT id FROM skills_fts WHERE skills_fts MATCH 'oldretrycontent'").all().length,
      0
    );
    assert.deepEqual(
      retryDb.prepare("SELECT id FROM skills_fts WHERE skills_fts MATCH 'latestretrycontent'").all().map((r) => r.id),
      ['retry-skill']
    );
  }

  // (f) NULL values in indexed fields handled safely via COALESCE
  const nullDb = new DatabaseSync(':memory:');
  nullDb.exec(`
    CREATE TABLE skills (id TEXT PRIMARY KEY, name TEXT, clean_description TEXT, what_it_does TEXT, tags TEXT);
    CREATE VIRTUAL TABLE skills_fts USING fts5(id UNINDEXED, name, clean_description, what_it_does, tags, tokenize='porter unicode61');
    INSERT INTO skills (id, name, clean_description, what_it_does, tags) VALUES ('null-test', 'NullSafeSkill', NULL, NULL, NULL);
  `);
  replaceSkillFtsRow(nullDb, 'null-test');
  replaceSkillFtsRow(nullDb, 'null-test');
  const nullFtsRows = nullDb.prepare('SELECT id, name, clean_description, what_it_does, tags FROM skills_fts WHERE id = ?').all('null-test');
  assert.equal(nullFtsRows.length, 1);
  assert.equal(nullFtsRows[0].clean_description, '');
  assert.equal(nullFtsRows[0].what_it_does, '');
  assert.equal(nullFtsRows[0].tags, '[]');
}

// 13. Batch 1B: Resource classification & fallback tests
{
  // Confirmed Agent Skill (with SKILL.md)
  const confirmedSkill = classifyRecord({
    ...baseEntry,
    id: 'confirmed-skill',
    name: 'UI Review',
    readme_excerpt: 'Provides review rules for frontend components.',
    skill_md_excerpt: '---\nname: ui-review\ndescription: Structured UI review instructions.\n---',
  });
  assert.equal(confirmedSkill.primary_resource_type, 'Agent Skill');

  // Framework (must not fall back to Agent Skill)
  const frameworkRes = classifyRecord({
    ...baseEntry,
    id: 'agentdock-agentdock',
    name: 'AgentDock',
    current_description: 'AgentDock is a framework for building sophisticated AI agents.',
    readme_excerpt: 'Build anything with AI agents using configurable determinism.',
  });
  assert.equal(frameworkRes.primary_resource_type, 'Framework');
  assert.equal(frameworkRes.resource_types.includes('Agent Skill'), false);

  // Application (Web Application & desktop workbench)
  const appRes = classifyRecord({
    ...baseEntry,
    id: 'example-app',
    name: 'Visual Studio',
    current_description: 'A browser-based web application for inspecting agent traces.',
    readme_excerpt: 'Open in your browser to inspect execution graphs.',
  });
  assert.equal(appRes.primary_resource_type, 'Web Application');

  // Library / SDK
  const libRes = classifyRecord({
    ...baseEntry,
    id: 'example-sdk',
    name: 'TestDriver',
    current_description: 'A JavaScript SDK for end-to-end testing.',
    readme_excerpt: 'Install the npm package to run vision-based tests.',
  });
  assert.equal(libRes.primary_resource_type, 'Library');
  assert.equal(libRes.usage_model, 'Use as a library');

  // Directory
  const dirRes = classifyRecord({
    ...baseEntry,
    id: 'curated-links',
    name: 'Curated Links',
    current_description: 'A curated list of developer resources and links.',
    readme_excerpt: 'Directory of open-source repositories.',
  });
  assert.equal(dirRes.primary_resource_type, 'Directory');

  // Insufficient evidence -> Other (and name/id alone must NOT classify as Agent Skill or Template)
  const insufficientRes = classifyRecord({
    ...baseEntry,
    id: 'mystery-template-skill',
    name: 'Mystery Template Skill',
    current_description: 'Mystery resource from community author.',
    readme_excerpt: 'See repository for details.',
  });
  assert.equal(insufficientRes.primary_resource_type, 'Other');
  assert.equal(insufficientRes.resource_types.includes('Agent Skill'), false);
  assert.equal(insufficientRes.resource_types.includes('Template'), false);

  // Existing valid classification preservation when upstream excerpt is minimal
  const preservedRes = classifyRecord({
    ...baseEntry,
    id: 'existing-ide-ext',
    name: 'Helper Extension',
    current_primary_resource_type: 'IDE Extension',
    current_description: 'Helper extension from author.',
    readme_excerpt: 'Minimal README.',
  });
  assert.equal(preservedRes.primary_resource_type, 'IDE Extension');

  // ExplorePage filter includes 'Other' and does NOT introduce unsupported 'Template'
  const exploreSrc = fs.readFileSync(path.join(ROOT_DIR, 'website', 'src', 'pages', 'ExplorePage.tsx'), 'utf8');
  const rtBlockMatch = exploreSrc.match(/const RESOURCE_TYPE_OPTIONS = \[([\s\S]*?)\];/);
  assert.ok(rtBlockMatch, 'ExplorePage.tsx must define RESOURCE_TYPE_OPTIONS');
  assert.ok(rtBlockMatch[1].includes("'Other'"), "RESOURCE_TYPE_OPTIONS must include 'Other'");
  assert.equal(rtBlockMatch[1].includes("'Template'"), false, "RESOURCE_TYPE_OPTIONS must not include 'Template'");

  // Normal desktop application must NOT become Agent Platform (falls back to Other)
  const normalDesktopApp = classifyRecord({
    ...baseEntry,
    id: 'normal-desktop-app',
    name: 'Markdown Reader',
    current_description: 'A local-first desktop app for viewing and organizing markdown notes.',
    readme_excerpt: 'Runs offline on macOS, Windows, and Linux.',
  });
  assert.equal(normalDesktopApp.primary_resource_type, 'Other');
  assert.equal(normalDesktopApp.resource_types.includes('Agent Platform'), false);

  // Explicitly described agent platform still becomes Agent Platform
  const explicitAgentPlatform = classifyRecord({
    ...baseEntry,
    id: 'explicit-agent-platform',
    name: 'AgentControl',
    current_description: 'An agent platform for managing AI agents and monitoring runs.',
    readme_excerpt: 'Desktop app and observability platform for orchestrating workflows.',
  });
  assert.equal(explicitAgentPlatform.primary_resource_type, 'Agent Platform');

  // Browser-based library must NOT become Web Application
  const browserLibrary = classifyRecord({
    ...baseEntry,
    id: 'browser-dom-lib',
    name: 'DomHelper',
    current_description: 'A browser-based JavaScript library for lightweight DOM diffing.',
    readme_excerpt: 'Install via npm package and import into your frontend bundle.',
  });
  assert.equal(browserLibrary.primary_resource_type, 'Library');
  assert.equal(browserLibrary.resource_types.includes('Web Application'), false);

  // Explicitly described web application still becomes Web Application
  const explicitWebApp = classifyRecord({
    ...baseEntry,
    id: 'explicit-web-app',
    name: 'PromptStudio',
    current_description: 'A browser-based web application for testing prompt templates.',
    readme_excerpt: 'Hosted web app with shareable workspaces.',
  });
  assert.equal(explicitWebApp.primary_resource_type, 'Web Application');
}

// 14. Batch 1C: Agent compatibility & nested skill discovery tests
{
  // (a) Tree discovery: nested skills/example/SKILL.md & deeper nested paths, ignoring node_modules/.git
  const discovered = discoverNestedSkillPaths([
    { path: 'README.md', type: 'blob' },
    { path: 'skills/example/SKILL.md', type: 'blob' },
    { path: 'plugins/qa/skills/deep/SKILL.md', type: 'blob' },
    { path: 'node_modules/pkg/SKILL.md', type: 'blob' },
    { path: '.git/hooks/SKILL.md', type: 'blob' },
    { path: 'skills/example/SKILL.md', type: 'blob' },
  ]);
  assert.deepEqual(discovered, ['skills/example/SKILL.md', 'plugins/qa/skills/deep/SKILL.md']);

  // (b) Invalid or malformed SKILL.md rejected
  assert.equal(isValidSkillMdContent('<!doctype html><html><body>Not Found</body></html>'), false);
  assert.equal(isValidSkillMdContent('too short'), false);
  const malformedRes = classifyRecord({
    ...baseEntry,
    id: 'malformed-skill',
    name: 'Malformed',
    current_description: 'A Python library for parsing.',
    readme_excerpt: 'Install via pip package.',
    skill_md_excerpt: '<!doctype html><html><body>404</body></html>',
  });
  assert.equal(malformedRes.primary_resource_type, 'Library');
  assert.deepEqual(malformedRes.agent_compatibility, []);

  // (c) Root SKILL.md without explicit agent names -> format_compatible + runs_inside
  const rootSkillRes = classifyRecord({
    ...baseEntry,
    id: 'root-skill',
    name: 'RootSkill',
    current_description: 'Reusable coding skill.',
    readme_excerpt: 'See SKILL.md for instructions.',
    skill_md_excerpt: '---\nname: root-skill\ndescription: Reusable coding skill instructions.\n---',
  });
  assert.deepEqual(
    rootSkillRes.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
    [{ agent: 'claude-code', relation: 'runs_inside', evidence: 'format_compatible' }]
  );

  // (d) Multiple nested skills without root SKILL.md
  const nestedSkillRes = classifyRecord({
    ...baseEntry,
    id: 'nested-skills-repo',
    name: 'NestedSkills',
    current_description: 'Collection of modular skills.',
    readme_excerpt: 'See skills/example/SKILL.md and plugins/qa/skills/deep/SKILL.md.',
    skill_md_excerpt: '',
    nested_skills: [
      { path: 'skills/example/SKILL.md', content: '---\nname: example\ndescription: Example nested skill.\n---' },
      { path: 'plugins/qa/skills/deep/SKILL.md', content: '# Deep Skill\nInstructions for QA.' },
    ],
  });
  assert.equal(nestedSkillRes.primary_resource_type, 'Agent Skill');
  assert.deepEqual(
    nestedSkillRes.agent_compatibility,
    [],
    'Repository-level record with only nested skill evidence and no repo-level integration evidence must omit compatibility rows'
  );

  // (e) Explicit supported integration + explicit incompatibility
  const mixedCompatRes = classifyRecord({
    ...baseEntry,
    id: 'mixed-compat',
    name: 'MixedCompat',
    current_description: 'Coding skill for agents.',
    readme_excerpt: 'Works with Claude Code via .claude/skills. Does not support Codex or Windsurf.',
    skill_md_excerpt: '---\nname: mixed-compat\ndescription: Coding skill.\n---',
  });
  assert.deepEqual(
    mixedCompatRes.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
    [
      { agent: 'claude-code', relation: 'runs_inside', evidence: 'declared_by_author' },
      { agent: 'codex', relation: 'not_applicable', evidence: 'declared_by_author' },
      { agent: 'windsurf', relation: 'not_applicable', evidence: 'declared_by_author' },
    ]
  );

  // (f) Generic agent-name mention & insufficient evidence -> 0 compatibility rows (never unknown)
  const genericMentionRes = classifyRecord({
    ...baseEntry,
    id: 'generic-mention-lib',
    name: 'ParserLib',
    current_description: 'A Python library for AST parsing.',
    readme_excerpt: 'Inspired by Cursor and Codex workflows, this library parses TypeScript ASTs.',
    skill_md_excerpt: '',
  });
  assert.deepEqual(genericMentionRes.agent_compatibility, []);

  // (g) Existing relationship preservation unless contradicted
  const preservedCompatRes = classifyRecord({
    ...baseEntry,
    id: 'preserve-compat',
    name: 'PreserveCompat',
    current_description: 'A JavaScript SDK for UI testing.',
    readme_excerpt: 'Does not support Windsurf.',
    current_agent_compatibility: [
      { agent: 'cursor', relation: 'connects_via_mcp', evidence: 'tested' },
      { agent: 'windsurf', relation: 'runs_inside', evidence: 'declared_by_author' },
    ],
  });
  assert.deepEqual(
    preservedCompatRes.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
    [
      { agent: 'cursor', relation: 'connects_via_mcp', evidence: 'tested' },
      { agent: 'windsurf', relation: 'not_applicable', evidence: 'declared_by_author' },
    ]
  );

  // (h) Duplicate skill_agents prevention across repeated bulk ingestion SQL
  const dupAgentDb = new DatabaseSync(':memory:');
  dupAgentDb.exec(schemaSql);
  dupAgentDb.exec(migrationSql);
  const dupAgentRecord = {
    ...baseEntry,
    id: 'dup-agent-skill',
    name: 'DupAgentSkill',
    source: 'https://github.com/example/dup-agent-skill',
    primary_resource_type: 'Agent Skill',
    resource_types: ['Agent Skill'],
    primary_capability: 'Agent workflow skills',
    work_areas: ['Documentation'],
    environments: ['AI coding agent'],
    access_methods: ['Agent skill repository'],
    usage_model: 'Installable in an AI agent',
    clean_description: 'Skill with duplicate agent entries in input.',
    what_it_does: 'Provides skill instructions.',
    best_for: ['Applying DupAgentSkill'],
    limitations: ['Not sufficiently documented.'],
    verdict: 'Evaluated from upstream repository signals.',
    agent_compatibility: [
      { agent: 'claude-code', relation: 'runs_inside', evidence: 'declared_by_author' },
      { agent: 'claude-code', relation: 'runs_inside', evidence: 'declared_by_author' },
    ],
    tags: ['agents'],
  };
  const dupSql = buildBulkIngestSql([dupAgentRecord], '2026-12-02');
  dupAgentDb.exec(dupSql);
  dupAgentDb.exec(dupSql);
  const agentRows = dupAgentDb
    .prepare('SELECT agent_name, relation_type, evidence_level FROM skill_agents WHERE skill_id = ?')
    .all('dup-agent-skill');
  assert.equal(agentRows.length, 1);
  assert.equal(agentRows[0].agent_name, 'claude-code');

  // (i) Stronger existing evidence ('tested') must NOT be overwritten by weaker bulk 'declared_by_author'
  dupAgentDb
    .prepare("UPDATE skill_agents SET evidence_level = 'tested', relation_type = 'runs_inside' WHERE skill_id = ? AND agent_name = ?")
    .run('dup-agent-skill', 'claude-code');
  dupAgentDb.exec(dupSql);
  const preservedTested = dupAgentDb
    .prepare('SELECT evidence_level, relation_type FROM skill_agents WHERE skill_id = ? AND agent_name = ?')
    .get('dup-agent-skill', 'claude-code');
  assert.equal(preservedTested.evidence_level, 'tested');
  assert.equal(preservedTested.relation_type, 'runs_inside');
}

// 15. Batch 1C Final Integration Review: End-to-end processItem -> classifyRecord -> SQL -> D1
{
  const makeJsonRes = (status, body) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
  const makeTextRes = (status, text) => ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
  });

  // (a) End-to-end nested discovery (404 root SKILL.md -> tree -> 2 nested SKILL.md files with actual content)
  const nestedFetch = async (url) => {
    if (url === 'https://api.github.com/repos/org/multi-skills') {
      return makeJsonRes(200, { stargazers_count: 120, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z' });
    }
    if (url.endsWith('/HEAD/SKILL.md')) return makeTextRes(404, 'Not Found');
    if (url.endsWith('/HEAD/README.md')) return makeTextRes(200, '# Multi Skills\nRepository hosting modular skills.');
    if (url.includes('/git/trees/HEAD?recursive=1')) {
      return makeJsonRes(200, {
        truncated: false,
        tree: [
          { path: 'skills/alpha/SKILL.md', type: 'blob' },
          { path: 'plugins/beta/skills/gamma/SKILL.md', type: 'blob' },
          { path: 'skills/bad/SKILL.md', type: 'blob' },
        ],
      });
    }
    if (url.endsWith('/skills/alpha/SKILL.md')) {
      return makeTextRes(200, '---\nname: alpha\ndescription: Alpha nested skill.\n---\n# Alpha');
    }
    if (url.endsWith('/plugins/beta/skills/gamma/SKILL.md')) {
      return makeTextRes(200, '---\nname: gamma\ndescription: Gamma nested skill.\n---\nWorks with Cursor via .cursor/ rules.');
    }
    if (url.endsWith('/skills/bad/SKILL.md')) {
      return makeTextRes(200, '<!doctype html><html>404</html>');
    }
    return makeTextRes(404, '');
  };

  const e2eNested = await processItem(
    { name: 'Multi Skills', url: 'https://github.com/org/multi-skills', owner: 'org', repo: 'multi-skills' },
    0,
    'org-multi-skills',
    { fetchImpl: nestedFetch, state: { githubRateLimited: false } }
  );
  assert.equal(e2eNested.discovery_status, 'ok');
  assert.deepEqual(e2eNested.nested_skill_paths, ['skills/alpha/SKILL.md', 'plugins/beta/skills/gamma/SKILL.md']);
  assert.equal(e2eNested.primary_resource_type, 'Agent Skill');
  assert.deepEqual(
    e2eNested.agent_compatibility,
    [],
    'Repository-level record must not claim Cursor solely from a nested SKILL.md without repo-level evidence'
  );

  // (b) Two independent nested subpath items stay two separate skills
  const subpathFetch = async (url) => {
    if (url.startsWith('https://api.github.com/repos/')) {
      return makeJsonRes(200, { stargazers_count: 10, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z' });
    }
    if (url.endsWith('/skills/one/SKILL.md')) {
      return makeTextRes(200, '---\nname: one\ndescription: First independent skill.\n---');
    }
    if (url.endsWith('/skills/two/SKILL.md')) {
      return makeTextRes(200, '---\nname: two\ndescription: Second independent skill.\n---');
    }
    return makeTextRes(404, '');
  };
  const itemOne = await processItem(
    { name: 'Skill One', url: 'https://github.com/org/mono/tree/main/skills/one', owner: 'org', repo: 'mono', subpath: 'skills/one' },
    0,
    'org-skill-one',
    { fetchImpl: subpathFetch, state: { githubRateLimited: false } }
  );
  const itemTwo = await processItem(
    { name: 'Skill Two', url: 'https://github.com/org/mono/tree/main/skills/two', owner: 'org', repo: 'mono', subpath: 'skills/two' },
    1,
    'org-skill-two',
    { fetchImpl: subpathFetch, state: { githubRateLimited: false } }
  );
  assert.notEqual(itemOne.id, itemTwo.id);
  assert.equal(itemOne.primary_resource_type, 'Agent Skill');
  assert.equal(itemTwo.primary_resource_type, 'Agent Skill');

  // (c) Truncated GitHub tree response is flagged explicitly
  const truncatedFetch = async (url) => {
    if (url.startsWith('https://api.github.com/repos/org/trunc?')) return makeJsonRes(200, {});
    if (url === 'https://api.github.com/repos/org/trunc') {
      return makeJsonRes(200, { stargazers_count: 5, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z' });
    }
    if (url.includes('/git/trees/HEAD?recursive=1')) {
      return makeJsonRes(200, { truncated: true, tree: [] });
    }
    return makeTextRes(404, '');
  };
  const truncItem = await processItem(
    { name: 'Truncated Repo', url: 'https://github.com/org/trunc', owner: 'org', repo: 'trunc' },
    0,
    'org-trunc',
    { fetchImpl: truncatedFetch, state: { githubRateLimited: false } }
  );
  assert.equal(truncItem.discovery_status, 'tree_truncated');

  // (d) Explicit rate-limit failure (403/429) is flagged explicitly
  const rateLimitedFetch = async (url) => {
    if (url.includes('api.github.com')) return makeJsonRes(403, { message: 'API rate limit exceeded' });
    return makeTextRes(404, '');
  };
  const rlItem = await processItem(
    { name: 'Rate Limited Repo', url: 'https://github.com/org/rl', owner: 'org', repo: 'rl' },
    0,
    'org-rl',
    { fetchImpl: rateLimitedFetch, state: { githubRateLimited: false } }
  );
  assert.equal(rlItem.discovery_status, 'rate_limited');

  // (e) not_applicable schema/API/UI compatibility check
  assert.ok(workerJs.includes("sa2.relation_type != 'not_applicable'"), 'worker.js ?agent= filter must exclude not_applicable');
  const detailPageSrc = fs.readFileSync(path.join(ROOT_DIR, 'website', 'src', 'pages', 'SkillDetailPage.tsx'), 'utf8');
  assert.ok(detailPageSrc.includes("not_applicable: 'Not applicable'"), 'SkillDetailPage.tsx must support not_applicable');

  // (f) Discovery cap accuracy:
  // (f1) 8 candidate paths with only 2 valid files -> 'ok' (never falsely flagged as capped)
  const eightWithTwoValidFetch = async (url) => {
    if (url === 'https://api.github.com/repos/org/eight-two-valid') {
      return makeJsonRes(200, { stargazers_count: 20, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z' });
    }
    if (url.includes('/git/trees/HEAD?recursive=1')) {
      return makeJsonRes(200, {
        truncated: false,
        tree: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ path: `skills/s${n}/SKILL.md`, type: 'blob' })),
      });
    }
    if (/\/skills\/s[12]\/SKILL\.md$/.test(url)) {
      return makeTextRes(200, '---\nname: valid\ndescription: Valid nested skill.\n---');
    }
    return makeTextRes(200, '<!doctype html><html>404</html>');
  };
  const twoValidItem = await processItem(
    { name: 'Eight Two Valid', url: 'https://github.com/org/eight-two-valid', owner: 'org', repo: 'eight-two-valid' },
    0,
    'org-eight-two-valid',
    { fetchImpl: eightWithTwoValidFetch, state: { githubRateLimited: false } }
  );
  assert.equal(twoValidItem.discovery_status, 'ok');
  assert.equal(twoValidItem.nested_skill_total_candidates, 8);
  assert.equal(twoValidItem.nested_skill_valid_fetched, 2);
  assert.equal(twoValidItem.nested_skill_unchecked_candidates, 0);

  // (f2) 8 valid files with limit 5 -> 'potentially_capped', and all 8 processed with limit 8 -> 'ok'
  const eightValidFetch = async (url) => {
    if (url === 'https://api.github.com/repos/org/eight-valid') {
      return makeJsonRes(200, { stargazers_count: 50, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z' });
    }
    if (url.includes('/git/trees/HEAD?recursive=1')) {
      return makeJsonRes(200, {
        truncated: false,
        tree: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ path: `skills/s${n}/SKILL.md`, type: 'blob' })),
      });
    }
    if (/\/skills\/s\d+\/SKILL\.md$/.test(url)) {
      return makeTextRes(200, '---\nname: subskill\ndescription: Valid nested skill.\n---');
    }
    return makeTextRes(404, '');
  };
  const cappedItem = await processItem(
    { name: 'Eight Valid', url: 'https://github.com/org/eight-valid', owner: 'org', repo: 'eight-valid' },
    0,
    'org-eight-valid',
    { fetchImpl: eightValidFetch, state: { githubRateLimited: false } }
  );
  assert.equal(cappedItem.discovery_status, 'potentially_capped');
  assert.equal(cappedItem.nested_skill_total_candidates, 8);
  assert.equal(cappedItem.nested_skill_valid_fetched, 5);
  assert.equal(cappedItem.nested_skill_unchecked_candidates, 3);
  assert.equal(cappedItem.nested_skill_paths.length, 5);

  const uncappedItem = await processItem(
    { name: 'Eight Valid', url: 'https://github.com/org/eight-valid', owner: 'org', repo: 'eight-valid' },
    0,
    'org-eight-valid',
    { fetchImpl: eightValidFetch, state: { githubRateLimited: false }, maxNestedSkills: 8 }
  );
  assert.equal(uncappedItem.discovery_status, 'ok');
  assert.equal(uncappedItem.nested_skill_valid_fetched, 8);
  assert.equal(uncappedItem.nested_skill_unchecked_candidates, 0);
  assert.equal(uncappedItem.nested_skill_paths.length, 8);

  // (f3) Two nested skills (Skill A -> Cursor, Skill B -> Codex):
  // Repo-level record must not claim both agents; independent subpath records retain their own evidence.
  const twoAgentNestedFetch = async (url) => {
    if (url === 'https://api.github.com/repos/org/two-agent-nested') {
      return makeJsonRes(200, { stargazers_count: 30, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z' });
    }
    if (url.endsWith('/HEAD/README.md')) {
      return makeTextRes(200, '# Collection\nModular skills repository.');
    }
    if (url.includes('/git/trees/HEAD?recursive=1')) {
      return makeJsonRes(200, {
        truncated: false,
        tree: [
          { path: 'skills/skill-a/SKILL.md', type: 'blob' },
          { path: 'skills/skill-b/SKILL.md', type: 'blob' },
        ],
      });
    }
    if (url.endsWith('/skills/skill-a/SKILL.md')) {
      return makeTextRes(200, '---\nname: skill-a\ndescription: Skill A.\n---\nWorks with Cursor via .cursor/ rules.');
    }
    if (url.endsWith('/skills/skill-b/SKILL.md')) {
      return makeTextRes(200, '---\nname: skill-b\ndescription: Skill B.\n---\nWorks with Codex.');
    }
    return makeTextRes(404, '');
  };
  const repoLevelTwoAgent = await processItem(
    { name: 'Two Agent Nested', url: 'https://github.com/org/two-agent-nested', owner: 'org', repo: 'two-agent-nested' },
    0,
    'org-two-agent-nested',
    { fetchImpl: twoAgentNestedFetch, state: { githubRateLimited: false } }
  );
  assert.deepEqual(
    repoLevelTwoAgent.agent_compatibility,
    [],
    'Repo-level record must not aggregate nested Cursor/Codex compatibility'
  );
  const subSkillA = await processItem(
    { name: 'Skill A', url: 'https://github.com/org/two-agent-nested/tree/main/skills/skill-a', owner: 'org', repo: 'two-agent-nested', subpath: 'skills/skill-a' },
    1,
    'org-two-agent-skill-a',
    { fetchImpl: twoAgentNestedFetch, state: { githubRateLimited: false } }
  );
  const subSkillB = await processItem(
    { name: 'Skill B', url: 'https://github.com/org/two-agent-nested/tree/main/skills/skill-b', owner: 'org', repo: 'two-agent-nested', subpath: 'skills/skill-b' },
    2,
    'org-two-agent-skill-b',
    { fetchImpl: twoAgentNestedFetch, state: { githubRateLimited: false } }
  );
  assert.deepEqual(
    subSkillA.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
    [{ agent: 'cursor', relation: 'runs_inside', evidence: 'declared_by_author' }]
  );
  assert.deepEqual(
    subSkillB.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
    [{ agent: 'codex', relation: 'runs_inside', evidence: 'declared_by_author' }]
  );

  // (g) ON CONFLICT: equal-ranked evidence & explicit not_applicable are not overwritten
  const conflictDb = new DatabaseSync(':memory:');
  conflictDb.exec(schemaSql);
  conflictDb.exec(migrationSql);
  const conflictRec = {
    ...baseEntry,
    id: 'conflict-skill',
    name: 'ConflictSkill',
    source: 'https://github.com/example/conflict-skill',
    primary_resource_type: 'Agent Skill',
    resource_types: ['Agent Skill'],
    primary_capability: 'Agent workflow skills',
    work_areas: ['Documentation'],
    environments: ['AI coding agent'],
    access_methods: ['Agent skill repository'],
    usage_model: 'Installable in an AI agent',
    clean_description: 'Conflict test skill.',
    what_it_does: 'Conflict test body.',
    best_for: ['Testing conflict guard'],
    limitations: ['Not sufficiently documented.'],
    verdict: 'Evaluated from upstream repository signals.',
    agent_compatibility: [
      { agent: 'cursor', relation: 'connects_via_mcp', evidence: 'declared_by_author' },
      { agent: 'codex', relation: 'not_applicable', evidence: 'declared_by_author' },
    ],
    tags: ['agents'],
  };
  conflictDb.exec(buildBulkIngestSql([conflictRec], '2026-12-02'));
  const incomingWeakerOrEqual = {
    ...conflictRec,
    agent_compatibility: [
      { agent: 'cursor', relation: 'runs_inside', evidence: 'declared_by_author' },
      { agent: 'codex', relation: 'runs_inside', evidence: 'declared_by_author' },
    ],
  };
  conflictDb.exec(buildBulkIngestSql([incomingWeakerOrEqual], '2026-12-02'));
  const afterConflict = conflictDb
    .prepare('SELECT agent_name, relation_type, evidence_level FROM skill_agents WHERE skill_id = ? ORDER BY agent_name')
    .all('conflict-skill')
    .map((r) => ({ agent: r.agent_name, relation: r.relation_type, evidence: r.evidence_level }));
  assert.deepEqual(afterConflict, [
    { agent: 'codex', relation: 'not_applicable', evidence: 'declared_by_author' },
    { agent: 'cursor', relation: 'connects_via_mcp', evidence: 'declared_by_author' },
  ]);
}

console.log('All classification, compatibility, language, and API backward-compatibility tests passed.');
