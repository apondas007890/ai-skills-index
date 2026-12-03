import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { DatabaseSync } from 'node:sqlite';
import { ROOT_DIR } from './skill-parser.mjs';
import worker, { querySkillsFromD1, formatSkillRow } from '../worker.js';

function createLocalD1(db) {
  let queryCount = 0;
  return {
    getQueryCount: () => queryCount,
    resetQueryCount: () => {
      queryCount = 0;
    },
    prepare(sql) {
      let bound = [];
      const stmtApi = {
        bind(...args) {
          bound = args;
          return stmtApi;
        },
        async first() {
          queryCount += 1;
          const stmt = db.prepare(sql);
          return stmt.get(...bound) ?? null;
        },
        async all() {
          queryCount += 1;
          const stmt = db.prepare(sql);
          return { results: stmt.all(...bound), success: true };
        },
        async run() {
          queryCount += 1;
          const stmt = db.prepare(sql);
          const info = stmt.run(...bound);
          return { success: true, meta: { last_row_id: info.lastInsertRowid } };
        },
      };
      return stmtApi;
    },
  };
}

function createMockCache() {
  const store = new Map();
  let matchCount = 0;
  let putCount = 0;
  return {
    getStats: () => ({ matchCount, putCount, size: store.size }),
    async match(req) {
      matchCount += 1;
      const key = typeof req === 'string' ? req : req.url;
      const entry = store.get(key);
      if (!entry) return undefined;
      return new Response(entry.body, {
        status: entry.status,
        statusText: entry.statusText,
        headers: new Headers(entry.headers),
      });
    },
    async put(req, res) {
      putCount += 1;
      const key = typeof req === 'string' ? req : req.url;
      const body = await res.text();
      store.set(key, {
        body,
        status: res.status,
        statusText: res.statusText,
        headers: Array.from(res.headers.entries()),
      });
    },
  };
}

// Legacy single-phase SQL implementation (pre-optimization baseline)
async function legacyQuerySkills(db, reqUrl) {
  const rawQuery = (reqUrl.searchParams.get('q') || '').trim();
  const splitParam = (v) =>
    v
      ? String(v)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  const categories = splitParam(reqUrl.searchParams.get('category'));
  const statuses = splitParam(reqUrl.searchParams.get('status'));
  const securityLevels = splitParam(reqUrl.searchParams.get('security'));
  const agents = splitParam(reqUrl.searchParams.get('agent'));
  const tags = splitParam(reqUrl.searchParams.get('tag'));
  const resourceTypes = splitParam(reqUrl.searchParams.get('resource_type'));
  const workAreas = splitParam(reqUrl.searchParams.get('work_area'));
  const sort = (reqUrl.searchParams.get('sort') || (rawQuery ? 'relevance' : 'quality')).trim();
  const limit = Math.min(Math.max(Number(reqUrl.searchParams.get('limit')) || 36, 1), 100);
  const offset = Math.max(Number(reqUrl.searchParams.get('offset')) || 0, 0);

  // Use worker's exact tokenization & FTS query string by extracting via a spy on prepare
  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'of', 'in', 'on', 'at', 'for', 'to', 'with', 'and', 'or', 'is', 'are',
    'my', 'your', 'our', 'this', 'that', 'from', 'by', 'as', 'into', 'how', 'can', 'i',
    'me', 'want', 'work', 'mess', 'slow', 'unfamiliar', 'problems', 'issues', 'things', 'way',
    'help', 'find', 'fix', 'make', 'create', 'build', 'improve', 'generate', 'organize',
    'analyze', 'automate', 'good', 'best', 'large', 'tasks', 'application', 'applications',
    'app', 'project', 'code', 'need', 'using', 'looking', 'something', 'tool', 'tools',
    'skill', 'skills', 'resource', 'resources', 'ai', 'agent', 'agents',
  ]);
  const INTENT_SYNONYMS = {
    sql: ['database', 'postgres', 'sqlite', 'query', 'analytics'],
    postgresql: ['postgres', 'sql', 'database'],
    databases: ['sql', 'postgres', 'sqlite', 'database', 'neon'],
    queries: ['sql', 'database', 'query', 'postgres'],
    meeting: ['notes', 'summary', 'transcript', 'obsidian'],
    notes: ['markdown', 'obsidian', 'notion', 'knowledge', 'docs'],
    security: ['audit', 'vulnerability', 'appsec', 'scanner', 'owasp'],
    review: ['code-review', 'audit', 'critique', 'lint'],
    react: ['frontend', 'nextjs', 'ui', 'component', 'typescript'],
    components: ['react', 'ui', 'design', 'tailwind'],
    accessibility: ['a11y', 'wcag', 'audit', 'ui', 'design'],
    presentations: ['pptx', 'slides', 'deck', 'marp'],
    plan: ['planning', 'workflow', 'roadmap', 'spec'],
    planning: ['plan', 'workflow', 'files', 'spec'],
    browser: ['playwright', 'puppeteer', 'automation', 'scrape'],
    test: ['testing', 'tdd', 'qa', 'playwright', 'e2e', 'jest', 'vitest'],
    testing: ['test', 'tdd', 'qa', 'playwright', 'e2e'],
    binaries: ['reverse', 'binary', 'native', 'disassemble', 'android'],
    api: ['rest', 'graphql', 'openapi', 'endpoint', 'docs'],
    rest: ['api', 'openapi', 'endpoint', 'backend'],
    documentation: ['docs', 'readme', 'markdown', 'openapi'],
    css: ['tailwind', 'ui', 'design', 'layout', 'styling'],
  };
  const tokenize = (raw) => {
    const all = String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s_-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const meaningful = all.filter((t) => !STOP_WORDS.has(t));
    return meaningful.length > 0 ? meaningful : all;
  };
  const buildFts = (raw) => {
    const tokens = tokenize(raw);
    if (tokens.length === 0) return '';
    return tokens
      .map((t) => {
        const syns = INTENT_SYNONYMS[t] || [];
        const group = [t, ...syns.slice(0, 3)].map((term) => `"${term}"*`);
        return group.length > 1 ? `(${group.join(' OR ')})` : group[0];
      })
      .join(' OR ');
  };

  const where = [];
  const params = [];
  let cteSql = '';
  let joinFts = '';
  const ftsQuery = rawQuery.length >= 2 ? buildFts(rawQuery) : '';
  if (ftsQuery) {
    cteSql = 'WITH fts AS MATERIALIZED (SELECT id, bm25(skills_fts) AS fts_rank FROM skills_fts WHERE skills_fts MATCH ?) ';
    joinFts = 'JOIN fts ON fts.id = s.id';
    params.push(ftsQuery);
  } else if (rawQuery) {
    const like = `%${rawQuery}%`;
    where.push('(s.name LIKE ? OR s.clean_description LIKE ? OR s.tags LIKE ?)');
    params.push(like, like, like);
  }
  if (categories.length > 0) {
    where.push(`(${categories.map(() => '(s.primary_category = ? OR s.categories LIKE ?)').join(' OR ')})`);
    for (const c of categories) params.push(c, `%"${c}"%`);
  }
  if (statuses.length > 0) {
    where.push(`s.status IN (${statuses.map(() => '?').join(',')})`);
    params.push(...statuses);
  }
  if (securityLevels.length > 0) {
    where.push(`s.security_status IN (${securityLevels.map(() => '?').join(',')})`);
    params.push(...securityLevels);
  }
  if (agents.length > 0) {
    where.push(
      `EXISTS (SELECT 1 FROM skill_agents sa2 WHERE sa2.skill_id = s.id AND sa2.agent_name IN (${agents
        .map(() => '?')
        .join(',')}) AND sa2.relation_type != 'not_applicable' AND sa2.evidence_level != 'not_applicable')`
    );
    params.push(...agents);
  }
  if (tags.length > 0) {
    where.push(`(${tags.map(() => 's.tags LIKE ?').join(' OR ')})`);
    for (const t of tags) params.push(`%"${t}"%`);
  }
  if (resourceTypes.length > 0) {
    where.push(`(${resourceTypes.map(() => '(s.primary_resource_type = ? OR s.resource_types LIKE ?)').join(' OR ')})`);
    for (const rt of resourceTypes) params.push(rt, `%"${rt}"%`);
  }
  if (workAreas.length > 0) {
    where.push(`(${workAreas.map(() => 's.work_areas LIKE ?').join(' OR ')})`);
    for (const wa of workAreas) params.push(`%"${wa}"%`);
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  let orderSql = 's.quality DESC, COALESCE(r.stars, 0) DESC';
  switch (sort) {
    case 'relevance':
      orderSql = ftsQuery ? 'MIN(fts.fts_rank) ASC, s.quality DESC' : 's.quality DESC, COALESCE(r.stars, 0) DESC';
      break;
    case 'stars':
      orderSql = 'COALESCE(r.stars, -1) DESC, s.quality DESC';
      break;
    case 'added':
      orderSql = 's.added DESC, s.quality DESC';
      break;
    case 'reviewed':
      orderSql = 's.last_reviewed DESC, s.quality DESC';
      break;
    case 'name':
      orderSql = 's.name COLLATE NOCASE ASC';
      break;
    case 'name_desc':
      orderSql = 's.name COLLATE NOCASE DESC';
      break;
  }

  const countSql = `${cteSql}SELECT COUNT(DISTINCT s.id) AS total FROM skills s JOIN repositories r ON r.id = s.repo_id ${joinFts} ${whereSql}`;
  const dataSql = `
    ${cteSql}
    SELECT
      s.*, r.url AS repo_url, r.author AS author, r.stars AS stars, r.license AS license,
      r.source_type AS source_type, r.last_pushed AS last_pushed,
      GROUP_CONCAT(DISTINCT sa.agent_name) AS agents,
      GROUP_CONCAT(sa.agent_name || '::' || sa.evidence_level || '::' || sa.relation_type, '||') AS agent_pairs
    FROM skills s
    JOIN repositories r ON r.id = s.repo_id
    LEFT JOIN skill_agents sa ON sa.skill_id = s.id
    ${joinFts}
    ${whereSql}
    GROUP BY s.id
    ORDER BY ${orderSql}
    LIMIT ? OFFSET ?
  `;
  const countRow = db.prepare(countSql).get(...params);
  const rows = db.prepare(dataSql).all(...params, limit, offset);
  return {
    total: Number(countRow?.total || 0),
    skills: rows.map((r) => formatSkillRow(r, rawQuery)),
  };
}

// Build representative local SQLite database (500 skills, ~2,500 skill_agents rows)
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(fs.readFileSync(path.join(ROOT_DIR, 'db', 'schema.sql'), 'utf8'));
sqlite.exec(fs.readFileSync(path.join(ROOT_DIR, 'db', 'migrations', '0002_classification.sql'), 'utf8'));

const CATS = ['coding', 'agents', 'mcp', 'security', 'devops', 'design', 'automation', 'research'];
const STATUSES = ['excellent', 'good', 'promising'];
const SECURITY = ['verified', 'unverified'];
const AGENTS = ['claude-code', 'cursor', 'codex', 'antigravity', 'gemini-cli', 'windsurf'];
const TAG_POOL = ['accessibility', 'react', 'postgres', 'scanner', 'cli', 'testing', 'playwright', 'typescript', 'api', 'docs'];
const WORK_AREAS = ['Frontend', 'Backend', 'Security', 'DevOps', 'Testing', 'Documentation'];
const RES_TYPES = ['Agent Skill', 'CLI Tool', 'Library', 'MCP Server'];

const insertRepo = sqlite.prepare(
  'INSERT INTO repositories (id, url, author, stars, license, source_type, last_pushed, last_updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);
const insertSkill = sqlite.prepare(`
  INSERT INTO skills (
    id, repo_id, name, clean_description, what_it_does, best_for, verdict,
    primary_category, categories, tags, skill_path, quality, status, tested_status, security_status,
    added, last_reviewed, primary_resource_type, resource_types, primary_capability, work_areas,
    environments, access_methods, usage_model, model_compatibility, limitations
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const insertAgent = sqlite.prepare(
  'INSERT INTO skill_agents (skill_id, agent_name, evidence_level, relation_type) VALUES (?, ?, ?, ?)'
);

sqlite.exec('BEGIN');
for (let i = 0; i < 500; i += 1) {
  const repoId = `repo-${i}`;
  const stars = i % 15 === 0 ? null : ((i * 7919) % 50000);
  insertRepo.run(repoId, `https://github.com/org/${repoId}`, `author-${i % 25}`, stars, 'MIT', 'github', '2026-11-15', '2026-11-29');

  const cat = CATS[i % CATS.length];
  const cat2 = CATS[(i + 3) % CATS.length];
  const tag1 = TAG_POOL[i % TAG_POOL.length];
  const tag2 = TAG_POOL[(i + 2) % TAG_POOL.length];
  const wa1 = WORK_AREAS[i % WORK_AREAS.length];
  const rt1 = RES_TYPES[i % RES_TYPES.length];
  // Unique (quality, stars) or unique quality+stars so tie ordering is deterministic
  const quality = (i % 10) + 1;
  const day = String((i % 28) + 1).padStart(2, '0');
  const name = i === 0 ? 'Impeccable' : i === 1 ? 'Skill Scanner' : `Skill ${String(i).padStart(3, '0')} ${tag1}`;
  const desc = `Automates ${tag1} and ${tag2} workflows for ${wa1} teams with ${cat} checks (item ${i}).`;
  const what = `Provides ${rt1} commands for ${tag1}, ${tag2}, and postgresql or react auditing.`;

  insertSkill.run(
    `skill-${String(i).padStart(3, '0')}`,
    repoId,
    name,
    desc,
    what,
    '["Testing workflows"]',
    'Evaluated locally.',
    cat,
    JSON.stringify([cat, cat2]),
    JSON.stringify([tag1, tag2]),
    `skills/${cat}/skill-${i}.md`,
    quality,
    STATUSES[i % STATUSES.length],
    i % 4 === 0 ? 1 : 0,
    SECURITY[i % SECURITY.length],
    `2026-10-${day}`,
    `2026-11-${day}`,
    rt1,
    JSON.stringify([rt1]),
    `${wa1} tooling`,
    JSON.stringify([wa1]),
    '["AI coding agent"]',
    '["Source repository"]',
    'Installable in an AI agent',
    'Model-independent',
    '[]'
  );

  for (let a = 0; a < 5; a += 1) {
    const agent = AGENTS[(i + a) % AGENTS.length];
    const rel = a === 4 && i % 3 === 0 ? 'not_applicable' : 'runs_inside';
    const ev = a === 4 && i % 3 === 0 ? 'not_applicable' : 'officially_supported';
    insertAgent.run(`skill-${String(i).padStart(3, '0')}`, agent, ev, rel);
  }
}
sqlite.exec('INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags) SELECT id, name, clean_description, what_it_does, tags FROM skills;');
sqlite.exec('COMMIT');

const d1 = createLocalD1(sqlite);
const env = { DB: d1 };

// 1. Strict SQL Equivalence Tests
const testUrls = [
  'https://example.com/api/skills?q=&limit=36&offset=0',
  'https://example.com/api/skills?q=&limit=36&offset=36',
  'https://example.com/api/skills?q=Impeccable&limit=20',
  'https://example.com/api/skills?q=impecc&limit=20',
  'https://example.com/api/skills?q=Skill%20Scanner&limit=20',
  'https://example.com/api/skills?q=postgresql&limit=20',
  'https://example.com/api/skills?q=react%20testing&limit=36&offset=0',
  'https://example.com/api/skills?q=react%20testing&limit=10&offset=10',
  'https://example.com/api/skills?q=skills%20resources&limit=15',
  'https://example.com/api/skills?q=z&limit=20',
  'https://example.com/api/skills?q=xyznonexistent99999&limit=20',
  'https://example.com/api/skills?category=design&limit=25',
  'https://example.com/api/skills?tag=accessibility&limit=25',
  'https://example.com/api/skills?agent=claude-code&status=excellent&security=verified&limit=25',
  'https://example.com/api/skills?resource_type=CLI%20Tool&work_area=Security&limit=25',
  'https://example.com/api/skills?q=scanner&sort=relevance&limit=20',
  'https://example.com/api/skills?q=scanner&sort=quality&limit=20',
  'https://example.com/api/skills?q=scanner&sort=stars&limit=20',
  'https://example.com/api/skills?q=scanner&sort=added&limit=20',
  'https://example.com/api/skills?q=scanner&sort=reviewed&limit=20',
  'https://example.com/api/skills?q=scanner&sort=name&limit=20',
  'https://example.com/api/skills?q=scanner&sort=name_desc&limit=20',
  'https://example.com/api/skills?sort=stars&limit=36',
  'https://example.com/api/skills?sort=name&limit=36',
];

for (const u of testUrls) {
  const reqUrl = new URL(u);
  const expected = await legacyQuerySkills(sqlite, reqUrl);
  const actual = await querySkillsFromD1(env, reqUrl);

  assert.equal(actual.total, expected.total, `total mismatch for ${u}`);
  assert.deepEqual(
    actual.skills.map((s) => s.id),
    expected.skills.map((s) => s.id),
    `ordered IDs mismatch for ${u}`
  );
  for (let i = 0; i < actual.skills.length; i += 1) {
    assert.deepEqual(actual.skills[i].compatible_agents, expected.skills[i].compatible_agents, `compatible_agents mismatch for ${u} [${i}]`);
    assert.deepEqual(actual.skills[i].agent_compatibility, expected.skills[i].agent_compatibility, `agent_compatibility mismatch for ${u} [${i}]`);
    assert.equal(actual.skills[i].match_reason, expected.skills[i].match_reason, `match_reason mismatch for ${u} [${i}]`);
  }
}

// 2. Detail relatedRows equivalence test
for (const targetId of ['skill-000', 'skill-001', 'skill-005']) {
  const legacyMain = sqlite
    .prepare(
      `SELECT s.*, r.url AS repo_url, r.author AS author, r.stars AS stars, r.license AS license, r.source_type AS source_type, r.last_pushed AS last_pushed,
       GROUP_CONCAT(DISTINCT sa.agent_name) AS agents,
       GROUP_CONCAT(sa.agent_name || '::' || sa.evidence_level || '::' || sa.relation_type, '||') AS agent_pairs
       FROM skills s JOIN repositories r ON r.id = s.repo_id LEFT JOIN skill_agents sa ON sa.skill_id = s.id
       WHERE s.id = ? GROUP BY s.id`
    )
    .get(targetId);
  const legacyRelated = sqlite
    .prepare(
      `SELECT s.*, r.url AS repo_url, r.author AS author, r.stars AS stars, r.license AS license, r.source_type AS source_type, r.last_pushed AS last_pushed,
       GROUP_CONCAT(DISTINCT sa.agent_name) AS agents,
       GROUP_CONCAT(sa.agent_name || '::' || sa.evidence_level || '::' || sa.relation_type, '||') AS agent_pairs
       FROM skills s JOIN repositories r ON r.id = s.repo_id LEFT JOIN skill_agents sa ON sa.skill_id = s.id
       WHERE s.primary_category = ? AND s.id != ? GROUP BY s.id ORDER BY s.quality DESC, COALESCE(r.stars, 0) DESC LIMIT 3`
    )
    .all(legacyMain.primary_category, targetId);

  const res = await worker.fetch(new Request(`https://example.com/api/skills/${targetId}`), { DB: d1 }, {});
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.skill.id, targetId);
  assert.deepEqual(
    body.related.map((r) => r.id),
    legacyRelated.map((r) => r.id),
    `related IDs mismatch for ${targetId}`
  );
  for (let i = 0; i < body.related.length; i += 1) {
    const exp = formatSkillRow(legacyRelated[i]);
    assert.deepEqual(body.related[i].compatible_agents, exp.compatible_agents);
    assert.deepEqual(body.related[i].agent_compatibility, exp.agent_compatibility);
  }
}
console.log(`Equivalence tests passed (${testUrls.length} query scenarios + 3 detail-related checks).`);

// 2b. Orphan repo_id regression test (COUNT(*) with JOIN repositories r must exclude orphan repo_id identically)
sqlite.exec('PRAGMA foreign_keys = OFF;');
sqlite
  .prepare(
    `INSERT INTO skills (
      id, repo_id, name, clean_description, what_it_does, best_for, verdict,
      primary_category, categories, tags, skill_path, quality, status, tested_status, security_status,
      added, last_reviewed, primary_resource_type, resource_types, primary_capability, work_areas,
      environments, access_methods, usage_model, model_compatibility, limitations
    ) VALUES (
      'orphan-skill', 'missing-repo-id', 'Orphan Skill', 'Should be excluded when repo_id is missing.',
      'Orphan test.', '[]', 'Orphan test.', 'coding', '["coding"]', '["orphan"]',
      'skills/coding/orphan.md', 10, 'excellent', 0, 'unverified', '2026-11-29', '2026-11-29',
      'Agent Skill', '["Agent Skill"]', 'Testing', '["Backend"]', '["Terminal"]',
      '["Source repository"]', 'Installable in an AI agent', 'Unknown', '[]'
    )`
  )
  .run();
sqlite.exec("INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags) VALUES ('orphan-skill', 'Orphan Skill', 'Should be excluded when repo_id is missing.', 'Orphan test.', 'orphan');");

const orphanCheckUrls = [
  'https://example.com/api/skills?q=&limit=36&offset=0',
  'https://example.com/api/skills?q=Orphan&limit=20',
];
for (const u of orphanCheckUrls) {
  const reqUrl = new URL(u);
  const expected = await legacyQuerySkills(sqlite, reqUrl);
  const actual = await querySkillsFromD1(env, reqUrl);
  assert.equal(actual.total, expected.total, `orphan repo_id total mismatch for ${u}`);
  assert.ok(!actual.skills.some((s) => s.id === 'orphan-skill'), 'orphan skill must be excluded');
}
sqlite.exec("DELETE FROM skills_fts WHERE id = 'orphan-skill'; DELETE FROM skills WHERE id = 'orphan-skill'; PRAGMA foreign_keys = ON;");
console.log('Orphan repo_id COUNT(*) equivalence check passed.');

// 3. Edge Caching, CORS, Cache Version, and Error Non-Caching Tests
const mockCache = createMockCache();
const ctxWait = [];
const mockCtx = { waitUntil: (p) => ctxWait.push(p) };
const cacheEnv = { DB: d1, EDGE_CACHE: mockCache, CACHE_VERSION: 'v1' };

// /api/skills miss -> hit
d1.resetQueryCount();
const r1 = await worker.fetch(new Request('https://example.com/api/skills?q=postgresql&limit=10'), cacheEnv, mockCtx);
await Promise.all(ctxWait.splice(0));
assert.equal(r1.status, 200);
assert.equal(r1.headers.get('Access-Control-Allow-Origin'), '*');
assert.match(r1.headers.get('Cache-Control'), /max-age=120/);
assert.equal(d1.getQueryCount(), 2); // countSql + dataSql

const r2 = await worker.fetch(new Request('https://example.com/api/skills?q=postgresql&limit=10'), cacheEnv, mockCtx);
assert.equal(r2.status, 200);
assert.equal(r2.headers.get('Access-Control-Allow-Origin'), '*');
assert.equal(d1.getQueryCount(), 2); // cache hit -> 0 new D1 queries
assert.deepEqual(await r2.json(), await r1.json());

// /api/skills/:id miss -> hit
const d1Res1 = await worker.fetch(new Request('https://example.com/api/skills/skill-000'), cacheEnv, mockCtx);
await Promise.all(ctxWait.splice(0));
assert.equal(d1Res1.status, 200);
assert.equal(d1Res1.headers.get('Access-Control-Allow-Origin'), '*');
assert.equal(d1.getQueryCount(), 4);

const d1Res2 = await worker.fetch(new Request('https://example.com/api/skills/skill-000'), cacheEnv, mockCtx);
assert.equal(d1Res2.status, 200);
assert.equal(d1Res2.headers.get('Access-Control-Allow-Origin'), '*');
assert.equal(d1.getQueryCount(), 4);

// /api/meta miss -> hit
const m1 = await worker.fetch(new Request('https://example.com/api/meta'), cacheEnv, mockCtx);
await Promise.all(ctxWait.splice(0));
assert.equal(m1.status, 200);
assert.match(m1.headers.get('Cache-Control'), /max-age=600/);
assert.equal(d1.getQueryCount(), 6);

const m2 = await worker.fetch(new Request('https://example.com/api/meta'), cacheEnv, mockCtx);
assert.equal(m2.status, 200);
assert.equal(m2.headers.get('Access-Control-Allow-Origin'), '*');
assert.equal(d1.getQueryCount(), 6);

// /api/skills.json preserves Cache-Control: public, max-age=120
const j1 = await worker.fetch(new Request('https://example.com/api/skills.json?q=css&limit=5'), cacheEnv, mockCtx);
assert.equal(j1.status, 200);
assert.equal(j1.headers.get('Cache-Control'), 'public, max-age=120');
assert.equal(j1.headers.get('Access-Control-Allow-Origin'), '*');

// Cache version change busts cache
const v2Env = { DB: d1, EDGE_CACHE: mockCache, CACHE_VERSION: 'v2' };
const beforeV2 = d1.getQueryCount();
const rV2 = await worker.fetch(new Request('https://example.com/api/skills?q=postgresql&limit=10'), v2Env, mockCtx);
await Promise.all(ctxWait.splice(0));
assert.equal(rV2.status, 200);
assert.equal(d1.getQueryCount(), beforeV2 + 2);

// Error responses (404 & 503) must NOT be cached
const putsBeforeErr = mockCache.getStats().putCount;
const notFound = await worker.fetch(new Request('https://example.com/api/skills/does-not-exist'), cacheEnv, mockCtx);
await Promise.all(ctxWait.splice(0));
assert.equal(notFound.status, 404);
assert.equal(notFound.headers.get('Access-Control-Allow-Origin'), '*');
assert.equal(mockCache.getStats().putCount, putsBeforeErr);

const noDb = await worker.fetch(new Request('https://example.com/api/skills?q=test'), { EDGE_CACHE: mockCache }, mockCtx);
await Promise.all(ctxWait.splice(0));
assert.equal(noDb.status, 503);
assert.equal(mockCache.getStats().putCount, putsBeforeErr);
console.log('Cache hit/miss, CORS, CACHE_VERSION busting, and error non-caching tests passed.');

// 4. Before/After Local Benchmark (500 skills, 2,500 skill_agents)
const benchQueries = [
  { label: 'empty_browse', url: 'https://example.com/api/skills?q=&limit=36&offset=0' },
  { label: 'fts_broad_or', url: 'https://example.com/api/skills?q=react%20testing&limit=36&offset=0' },
  { label: 'fts_exact', url: 'https://example.com/api/skills?q=Impeccable&limit=20' },
  { label: 'like_1char', url: 'https://example.com/api/skills?q=z&limit=36' },
  { label: 'tag_filter', url: 'https://example.com/api/skills?tag=accessibility&limit=36' },
];

const ITERATIONS = 30;
const benchResults = [];
for (const b of benchQueries) {
  const reqUrl = new URL(b.url);
  const t0 = performance.now();
  for (let i = 0; i < ITERATIONS; i += 1) {
    await legacyQuerySkills(sqlite, reqUrl);
  }
  const beforeMs = performance.now() - t0;

  const t1 = performance.now();
  for (let i = 0; i < ITERATIONS; i += 1) {
    await querySkillsFromD1(env, reqUrl);
  }
  const afterMs = performance.now() - t1;

  benchResults.push({
    query: b.label,
    iterations: ITERATIONS,
    beforeTotalMs: Number(beforeMs.toFixed(2)),
    afterTotalMs: Number(afterMs.toFixed(2)),
    speedupPct: Number((((beforeMs - afterMs) / beforeMs) * 100).toFixed(1)),
  });
}
console.log('Local SQLite benchmark (500 skills, 2,500 skill_agents):');
console.table(benchResults);
