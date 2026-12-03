import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  DEFAULT_SNAPSHOT_PATH,
  DEFAULT_SQL_EXPORT_PATH,
  exportSnapshotFromSqlFile,
  runRemoteD1Export,
} from './export-catalogue-snapshot.mjs';
import {
  EXPECTED_CATALOGUE_SKILLS,
  computeFileSha256,
  validateCatalogueSnapshotFile,
} from './validate-catalogue-snapshot.mjs';
import { ROOT_DIR } from './skill-parser.mjs';

export const DEFAULT_SCOUT_DIR = path.resolve(ROOT_DIR, '..', 'skillatlas-scout');

/**
 * Validate the canonical snapshot (optionally regenerating it first), copy it atomically
 * into Scout, and verify identical SHA-256 hashes on both copies.
 */
export function syncSnapshotToScout({
  snapshotPath = DEFAULT_SNAPSHOT_PATH,
  scoutDir = DEFAULT_SCOUT_DIR,
  sqlPath = DEFAULT_SQL_EXPORT_PATH,
  regenerateFromSql = false,
  exportRemote = false,
  expectedCount = EXPECTED_CATALOGUE_SKILLS,
} = {}) {
  if (exportRemote) {
    runRemoteD1Export(sqlPath);
    regenerateFromSql = true;
  }
  if (regenerateFromSql) {
    exportSnapshotFromSqlFile({ sqlPath, outPath: snapshotPath });
  }

  const validation = validateCatalogueSnapshotFile(snapshotPath, { expectedCount });
  if (!validation.valid) {
    throw new Error(
      `Canonical snapshot validation failed; refusing to sync:\n- ${validation.errors.join('\n- ')}`
    );
  }

  const resolvedScoutDir = path.resolve(scoutDir);
  if (!fs.existsSync(resolvedScoutDir)) {
    throw new Error(`Scout repository directory not found: ${resolvedScoutDir}`);
  }

  const scoutSnapshotPath = path.join(resolvedScoutDir, 'data', 'catalogue', 'skills.json');
  fs.mkdirSync(path.dirname(scoutSnapshotPath), { recursive: true });
  const tmpScoutPath = `${scoutSnapshotPath}.tmp`;
  fs.copyFileSync(validation.filePath, tmpScoutPath);
  fs.renameSync(tmpScoutPath, scoutSnapshotPath);

  const scoutDigest = computeFileSha256(scoutSnapshotPath);
  if (scoutDigest.sha256 !== validation.sha256 || scoutDigest.bytes !== validation.bytes) {
    throw new Error(
      `SHA-256 mismatch after sync! SkillAtlas=${validation.sha256}, Scout=${scoutDigest.sha256}`
    );
  }

  return {
    canonicalPath: validation.filePath,
    scoutPath: scoutSnapshotPath,
    totalSkills: validation.summary.totalSkills,
    generatedAt: validation.summary.generatedAt,
    schemaVersion: validation.summary.schemaVersion,
    bytes: validation.bytes,
    sha256: validation.sha256,
  };
}

function parseArgs(argv) {
  const opts = {
    snapshotPath: DEFAULT_SNAPSHOT_PATH,
    scoutDir: DEFAULT_SCOUT_DIR,
    sqlPath: DEFAULT_SQL_EXPORT_PATH,
    regenerateFromSql: false,
    exportRemote: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--from-sql') {
      opts.regenerateFromSql = true;
      if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
        opts.sqlPath = argv[++i];
      }
    } else if (a === '--export-remote') opts.exportRemote = true;
    else if (a === '--scout-dir' && i + 1 < argv.length) opts.scoutDir = argv[++i];
    else if (a === '--snapshot' && i + 1 < argv.length) opts.snapshotPath = argv[++i];
    else throw new Error(`Unknown or incomplete argument: ${a}`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      'Usage: node scripts/sync-scout-snapshot.mjs [--export-remote] [--from-sql [path]] [--scout-dir <dir>]'
    );
    return;
  }

  const result = syncSnapshotToScout(opts);
  console.log('SkillAtlas -> Scout snapshot sync SUCCEEDED:');
  console.log(`  Canonical: ${result.canonicalPath}`);
  console.log(`  Scout:     ${result.scoutPath}`);
  console.log(`  Schema:    ${result.schemaVersion}`);
  console.log(`  Skills:    ${result.totalSkills}`);
  console.log(`  Generated: ${result.generatedAt}`);
  console.log(`  Size:      ${result.bytes} bytes`);
  console.log(`  SHA-256:   ${result.sha256} (matched)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
