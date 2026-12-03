import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { ROOT_DIR } from './skill-parser.mjs';

export const SCHEMA_VERSION = 'skillatlas.catalogue.v1';
export const DEFAULT_SQL_EXPORT_PATH = path.join(ROOT_DIR, '.wrangler', 'backups', 'skillatlas-db-export.sql');
export const DEFAULT_SNAPSHOT_PATH = path.join(ROOT_DIR, 'data', 'catalogue', 'skills.json');

function safeParseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseAgentCompatibility(rawPairs) {
  if (!rawPairs) return [];
  const items = [];
  for (const entry of String(rawPairs).split('||')) {
    const [agent, evidence, relation] = entry.split('::');
    if (agent && agent.trim()) {
      items.push({
        agent: agent.trim(),
        evidence: (evidence || 'unknown').trim(),
        relation: (relation || 'unknown').trim(),
      });
    }
  }
  return items;
}

/**
 * Build the canonical catalogue snapshot object from an already-populated SQLite DB.
 */
export function buildCatalogueSnapshotFromDb(db, {
  generatedAt = new Date().toISOString(),
  source = 'cloudflare-d1:skillatlas-db',
  sourceRevision = 'local-sqlite',
  catalogueVersion = null,
} = {}) {
  const rows = db.prepare(`
    SELECT
      s.id,
      s.repo_id,
      s.name,
      s.clean_description,
      s.what_it_does,
      s.best_for,
      s.verdict,
      s.primary_category,
      s.categories,
      s.tags,
      s.skill_path,
      s.quality,
      s.status,
      s.tested_status,
      s.security_status,
      s.added,
      s.last_reviewed,
      s.primary_resource_type,
      s.resource_types,
      s.primary_capability,
      s.work_areas,
      s.environments,
      s.access_methods,
      s.usage_model,
      s.model_compatibility,
      s.limitations,
      r.url AS repo_url,
      r.author,
      r.stars,
      r.license,
      r.source_type,
      r.last_pushed,
      r.last_updated,
      (
        SELECT GROUP_CONCAT(
          sa.agent_name || '::' || COALESCE(sa.evidence_level, 'unknown') || '::' || COALESCE(sa.relation_type, 'unknown'),
          '||'
        )
        FROM skill_agents sa
        WHERE sa.skill_id = s.id
      ) AS agent_pairs
    FROM skills s
    JOIN repositories r ON r.id = s.repo_id
    ORDER BY s.quality DESC, COALESCE(r.stars, -1) DESC, s.id ASC
  `).all();

  const skills = rows.map((row) => {
    const agentCompatibility = parseAgentCompatibility(row.agent_pairs);
    const compatibleAgents = agentCompatibility
      .filter((a) => a.relation !== 'not_applicable' && a.evidence !== 'not_applicable')
      .map((a) => a.agent);

    return {
      id: row.id,
      repo_id: row.repo_id,
      name: row.name,
      source: row.repo_url,
      author: row.author,
      stars: row.stars === null || row.stars === undefined ? null : Number(row.stars),
      license: row.license || 'unknown',
      source_type: row.source_type || 'github',
      last_pushed: row.last_pushed ?? '',
      last_updated: row.last_updated ?? '',
      skill_path: row.skill_path || '',
      clean_description: row.clean_description || '',
      what_it_does: row.what_it_does || '',
      best_for: safeParseJsonArray(row.best_for),
      verdict: row.verdict || '',
      limitations: safeParseJsonArray(row.limitations),
      primary_category: row.primary_category || '',
      categories: safeParseJsonArray(row.categories),
      tags: safeParseJsonArray(row.tags),
      primary_resource_type: row.primary_resource_type || '',
      resource_types: safeParseJsonArray(row.resource_types),
      primary_capability: row.primary_capability || '',
      work_areas: safeParseJsonArray(row.work_areas),
      environments: safeParseJsonArray(row.environments),
      access_methods: safeParseJsonArray(row.access_methods),
      usage_model: row.usage_model || '',
      model_compatibility: row.model_compatibility || 'Unknown',
      compatible_agents: compatibleAgents,
      agent_compatibility: agentCompatibility,
      quality: Number(row.quality),
      status: row.status || '',
      tested_status: Number(row.tested_status ?? 0),
      tested: Boolean(row.tested_status),
      security_status: row.security_status || 'unverified',
      added: row.added || '',
      last_reviewed: row.last_reviewed || '',
    };
  });

  const datePrefix = generatedAt.slice(0, 10);
  return {
    schema_version: SCHEMA_VERSION,
    generated_at: generatedAt,
    source,
    catalogue_version: catalogueVersion || `${datePrefix}.1`,
    source_revision: sourceRevision,
    total_skills: skills.length,
    skills,
  };
}

/**
 * Load a SQL dump into an in-memory SQLite DB and export the canonical JSON snapshot.
 */
export function exportSnapshotFromSqlFile({
  sqlPath = DEFAULT_SQL_EXPORT_PATH,
  outPath = DEFAULT_SNAPSHOT_PATH,
  generatedAt = new Date().toISOString(),
  source = 'cloudflare-d1:skillatlas-db',
} = {}) {
  const resolvedSql = path.resolve(sqlPath);
  if (!fs.existsSync(resolvedSql)) {
    throw new Error(`D1 SQL export file not found: ${resolvedSql}`);
  }

  const sqlText = fs.readFileSync(resolvedSql, 'utf8');
  const sqlDigest = crypto.createHash('sha256').update(sqlText, 'utf8').digest('hex').slice(0, 12);

  const db = new DatabaseSync(':memory:');
  try {
    db.exec(sqlText);
    const snapshot = buildCatalogueSnapshotFromDb(db, {
      generatedAt,
      source,
      sourceRevision: `d1-export:${sqlDigest}`,
    });

    const resolvedOut = path.resolve(outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    const jsonText = `${JSON.stringify(snapshot, null, 2)}\n`;
    const tmpPath = `${resolvedOut}.tmp`;
    fs.writeFileSync(tmpPath, jsonText, 'utf8');
    fs.renameSync(tmpPath, resolvedOut);

    const sha256 = crypto.createHash('sha256').update(jsonText, 'utf8').digest('hex');
    return {
      outPath: resolvedOut,
      sqlPath: resolvedSql,
      totalSkills: snapshot.total_skills,
      generatedAt: snapshot.generated_at,
      schemaVersion: snapshot.schema_version,
      sourceRevision: snapshot.source_revision,
      bytes: Buffer.byteLength(jsonText, 'utf8'),
      sha256,
    };
  } finally {
    db.close();
  }
}

export function runRemoteD1Export(sqlOutPath = DEFAULT_SQL_EXPORT_PATH) {
  const resolved = path.resolve(sqlOutPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const res = spawnSync(
    npxCmd,
    [
      'wrangler',
      'd1',
      'export',
      'skillatlas-db',
      '--remote',
      '--table',
      'repositories',
      '--table',
      'skills',
      '--table',
      'skill_agents',
      '--output',
      resolved,
    ],
    { cwd: ROOT_DIR, encoding: 'utf8', stdio: 'inherit', shell: process.platform === 'win32' }
  );
  if (res.status !== 0) {
    throw new Error(`wrangler d1 export failed with exit code ${res.status}`);
  }
  return resolved;
}

function parseArgs(argv) {
  const opts = {
    sqlPath: DEFAULT_SQL_EXPORT_PATH,
    outPath: DEFAULT_SNAPSHOT_PATH,
    exportRemote: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--export-remote') opts.exportRemote = true;
    else if (a === '--from-sql' && i + 1 < argv.length) opts.sqlPath = argv[++i];
    else if (a === '--out' && i + 1 < argv.length) opts.outPath = argv[++i];
    else throw new Error(`Unknown or incomplete argument: ${a}`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      'Usage: node scripts/export-catalogue-snapshot.mjs [--export-remote] [--from-sql <path>] [--out <path>]'
    );
    return;
  }

  if (opts.exportRemote) {
    runRemoteD1Export(opts.sqlPath);
  }

  const info = exportSnapshotFromSqlFile({
    sqlPath: opts.sqlPath,
    outPath: opts.outPath,
  });
  console.log(`Exported canonical catalogue snapshot: ${info.outPath}`);
  console.log(`  Schema:   ${info.schemaVersion}`);
  console.log(`  Skills:   ${info.totalSkills}`);
  console.log(`  Revision: ${info.sourceRevision}`);
  console.log(`  Size:     ${info.bytes} bytes`);
  console.log(`  SHA-256:  ${info.sha256}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
