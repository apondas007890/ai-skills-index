import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  SCHEMA_VERSION,
  buildCatalogueSnapshotFromDb,
  exportSnapshotFromSqlFile,
} from './export-catalogue-snapshot.mjs';
import {
  EXPECTED_CATALOGUE_SKILLS,
  computeFileSha256,
  validateCatalogueSnapshotFile,
  validateCatalogueSnapshotObject,
} from './validate-catalogue-snapshot.mjs';
import { syncSnapshotToScout } from './sync-scout-snapshot.mjs';
import { ROOT_DIR } from './skill-parser.mjs';

// 1. Unit test buildCatalogueSnapshotFromDb + null/not_applicable preservation
const db = new DatabaseSync(':memory:');
db.exec(`
  CREATE TABLE repositories (
    id TEXT PRIMARY KEY, url TEXT NOT NULL UNIQUE, author TEXT NOT NULL,
    stars INTEGER, license TEXT NOT NULL DEFAULT 'unknown',
    source_type TEXT NOT NULL DEFAULT 'github', last_pushed TEXT NOT NULL DEFAULT '',
    last_updated TEXT NOT NULL
  );
  CREATE TABLE skills (
    id TEXT PRIMARY KEY, repo_id TEXT NOT NULL, name TEXT NOT NULL,
    clean_description TEXT NOT NULL, what_it_does TEXT NOT NULL DEFAULT '',
    best_for TEXT NOT NULL DEFAULT '[]', verdict TEXT NOT NULL DEFAULT '',
    primary_category TEXT NOT NULL, categories TEXT NOT NULL DEFAULT '[]',
    tags TEXT NOT NULL DEFAULT '[]', skill_path TEXT NOT NULL,
    quality INTEGER NOT NULL, status TEXT NOT NULL,
    tested_status INTEGER NOT NULL DEFAULT 0, security_status TEXT NOT NULL DEFAULT 'unverified',
    added TEXT NOT NULL, last_reviewed TEXT NOT NULL,
    primary_resource_type TEXT NOT NULL DEFAULT '', resource_types TEXT NOT NULL DEFAULT '[]',
    primary_capability TEXT NOT NULL DEFAULT '', work_areas TEXT NOT NULL DEFAULT '[]',
    environments TEXT NOT NULL DEFAULT '[]', access_methods TEXT NOT NULL DEFAULT '[]',
    usage_model TEXT NOT NULL DEFAULT '', model_compatibility TEXT NOT NULL DEFAULT 'Unknown',
    limitations TEXT NOT NULL DEFAULT '[]'
  );
  CREATE TABLE skill_agents (
    skill_id TEXT NOT NULL, agent_name TEXT NOT NULL,
    evidence_level TEXT NOT NULL DEFAULT 'unknown', relation_type TEXT NOT NULL DEFAULT 'unknown',
    PRIMARY KEY (skill_id, agent_name)
  );
  INSERT INTO repositories VALUES ('r1', 'https://github.com/a/b', 'a', NULL, 'unknown', 'github', '', '2026-12-01');
  INSERT INTO skills VALUES (
    's1', 'r1', 'Sample Skill', 'Clean desc', 'Does work', '["QA"]', 'Repo signals only.',
    'testing', '["testing"]', '["vitest"]', 'SKILL.md', 8, 'good', 0, 'unverified',
    '2026-11-27', '2026-12-01', 'Agent Skill', '["Agent Skill"]', 'Testing', '["Testing"]',
    '["CLI"]', '["Local"]', 'Standalone', 'Unknown', '[]'
  );
  INSERT INTO skill_agents VALUES ('s1', 'cursor', 'verified_config', 'runs_inside');
  INSERT INTO skill_agents VALUES ('s1', 'codex', 'not_applicable', 'not_applicable');
`);

const snap = buildCatalogueSnapshotFromDb(db, { generatedAt: '2026-12-03T00:00:00Z' });
db.close();
assert.equal(snap.schema_version, SCHEMA_VERSION);
assert.equal(snap.total_skills, 1);
assert.equal(snap.skills[0].stars, null);
assert.equal(snap.skills[0].license, 'unknown');
assert.deepEqual(snap.skills[0].compatible_agents, ['cursor']);

const objValidation = validateCatalogueSnapshotObject(snap, { expectedCount: 1 });
assert.equal(objValidation.valid, true, objValidation.errors.join('; '));

// 2. Test SQL export + syncSnapshotToScout into disposable Scout directory
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skillatlas-snap-test-'));
try {
  const sqlFile = path.join(tmp, 'dump.sql');
  fs.writeFileSync(
    sqlFile,
    `
    CREATE TABLE repositories (id TEXT PRIMARY KEY, url TEXT NOT NULL, author TEXT NOT NULL, stars INTEGER, license TEXT NOT NULL, source_type TEXT NOT NULL, last_pushed TEXT NOT NULL, last_updated TEXT NOT NULL);
    CREATE TABLE skills (id TEXT PRIMARY KEY, repo_id TEXT NOT NULL, name TEXT NOT NULL, clean_description TEXT NOT NULL, what_it_does TEXT NOT NULL, best_for TEXT NOT NULL, verdict TEXT NOT NULL, primary_category TEXT NOT NULL, categories TEXT NOT NULL, tags TEXT NOT NULL, skill_path TEXT NOT NULL, quality INTEGER NOT NULL, status TEXT NOT NULL, tested_status INTEGER NOT NULL, security_status TEXT NOT NULL, added TEXT NOT NULL, last_reviewed TEXT NOT NULL, primary_resource_type TEXT NOT NULL, resource_types TEXT NOT NULL, primary_capability TEXT NOT NULL, work_areas TEXT NOT NULL, environments TEXT NOT NULL, access_methods TEXT NOT NULL, usage_model TEXT NOT NULL, model_compatibility TEXT NOT NULL, limitations TEXT NOT NULL);
    CREATE TABLE skill_agents (skill_id TEXT NOT NULL, agent_name TEXT NOT NULL, evidence_level TEXT NOT NULL, relation_type TEXT NOT NULL);
    INSERT INTO repositories VALUES ('r1', 'https://github.com/a/b', 'a', 42, 'MIT', 'github', '2026-12-01', '2026-12-01');
    INSERT INTO skills VALUES ('s1', 'r1', 'Test', 'Desc', 'What', '[]', '', 'testing', '[]', '[]', 'SKILL.md', 7, 'promising', 0, 'unverified', '2026-11-27', '2026-12-01', 'Agent Skill', '[]', '', '[]', '[]', '[]', '', 'Unknown', '[]');
    `,
    'utf8'
  );
  const outSnap = path.join(tmp, 'canonical.json');
  const fakeScout = path.join(tmp, 'scout');
  fs.mkdirSync(fakeScout, { recursive: true });

  exportSnapshotFromSqlFile({ sqlPath: sqlFile, outPath: outSnap });
  const syncRes = syncSnapshotToScout({
    snapshotPath: outSnap,
    scoutDir: fakeScout,
    expectedCount: 1,
  });
  assert.equal(syncRes.totalSkills, 1);
  assert.equal(
    computeFileSha256(outSnap).sha256,
    computeFileSha256(path.join(fakeScout, 'data', 'catalogue', 'skills.json')).sha256
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

// 3. Validate the real canonical snapshot and Scout's synced copy
const canonicalPath = path.join(ROOT_DIR, 'data', 'catalogue', 'skills.json');
const scoutPath = path.resolve(ROOT_DIR, '..', 'skillatlas-scout', 'data', 'catalogue', 'skills.json');

const canonicalVal = validateCatalogueSnapshotFile(canonicalPath, {
  expectedCount: EXPECTED_CATALOGUE_SKILLS,
});
assert.equal(canonicalVal.valid, true, canonicalVal.errors.join('; '));
assert.equal(canonicalVal.summary.totalSkills, EXPECTED_CATALOGUE_SKILLS);
assert.equal(canonicalVal.summary.distinctIds, EXPECTED_CATALOGUE_SKILLS);

if (fs.existsSync(scoutPath)) {
  const scoutDigest = computeFileSha256(scoutPath);
  assert.equal(scoutDigest.sha256, canonicalVal.sha256, 'Scout snapshot SHA-256 must match canonical');
  assert.equal(scoutDigest.bytes, canonicalVal.bytes, 'Scout snapshot byte size must match canonical');
}

console.log('All canonical catalogue snapshot and Scout sync tests passed.');
