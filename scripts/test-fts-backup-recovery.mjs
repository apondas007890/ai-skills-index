import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import {
  EXPECTED_DISTINCT_IDS,
  EXPECTED_DUPLICATE_ID,
  EXPECTED_TOTAL_ROWS,
  parseWranglerD1Json,
  validateFtsBackupFile,
  validateFtsBackupRows,
} from './validate-fts-backup.mjs';
import {
  generateFtsRecoveryFiles,
} from './restore-fts-backup.mjs';

function buildValid4542Rows() {
  const rows = [];
  // Generate 4542 rows with rowids 1..4542; wshobson-agents appears at 196 and 4541
  for (let rowid = 1; rowid <= EXPECTED_TOTAL_ROWS; rowid++) {
    if (rowid === 196) {
      rows.push({
        rowid: 196,
        id: EXPECTED_DUPLICATE_ID,
        name: "wshobson's Agents & Skills",
        clean_description: "Legacy description with 'apostrophe', ; semicolon & unicode — café",
        what_it_does: 'Line 1\nLine 2\r\nLine 3',
        tags: '["agents","skills"]',
      });
    } else if (rowid === 4541) {
      rows.push({
        rowid: 4541,
        id: EXPECTED_DUPLICATE_ID,
        name: 'Agents',
        clean_description: 'Current description',
        what_it_does: 'Provides agents and skills.',
        tags: '["agents"]',
      });
    } else if (rowid === 10) {
      rows.push({
        rowid: 10,
        id: 'skill-null-fields',
        name: null,
        clean_description: null,
        what_it_does: null,
        tags: null,
      });
    } else if (rowid === 11) {
      rows.push({
        rowid: 11,
        id: 'skill-special-chars',
        name: "O'Reilly's \"Quoted\" Skill",
        clean_description: "Handles 'single' & \"double\" quotes; DROP TABLE skills_fts;--",
        what_it_does: "Multi-line\nindented 'text'\nwith unicode: 日本語 🚀",
        tags: '["testing","sql"]',
      });
    } else {
      rows.push({
        rowid,
        id: `skill-${String(rowid).padStart(4, '0')}`,
        name: `Skill ${rowid}`,
        clean_description: `Description for skill ${rowid}`,
        what_it_does: `Does task ${rowid}`,
        tags: '["general"]',
      });
    }
  }
  return rows;
}

function wrapWranglerEnvelope(results, success = true) {
  return JSON.stringify([
    {
      results,
      success,
      meta: { duration: 12 },
    },
  ]);
}

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'skillatlas-fts-backup-test-'));

try {
  const validRows = buildValid4542Rows();
  assert.equal(validRows.length, EXPECTED_TOTAL_ROWS);

  // 1. Valid backup (unit + file + CLI)
  const validBackupPath = path.join(tempRoot, 'valid-backup.json');
  fs.writeFileSync(validBackupPath, wrapWranglerEnvelope(validRows), 'utf8');

  const validRes = validateFtsBackupFile(validBackupPath);
  assert.equal(validRes.valid, true, `Expected valid backup, got: ${validRes.errors.join('; ')}`);
  assert.equal(validRes.summary.totalRows, EXPECTED_TOTAL_ROWS);
  assert.equal(validRes.summary.distinctIds, EXPECTED_DISTINCT_IDS);
  assert.deepEqual(validRes.summary.duplicateIds, [
    { id: 'wshobson-agents', rowids: [196, 4541] },
  ]);
  assert.deepEqual(validRes.summary.nullCounts, {
    name: 1,
    clean_description: 1,
    what_it_does: 1,
    tags: 1,
  });
  // Nulls must remain exact null, never coerced to ''
  const nullRow = validRes.rows.find((r) => r.rowid === 10);
  assert.equal(nullRow.name, null);
  assert.equal(nullRow.clean_description, null);
  assert.equal(nullRow.what_it_does, null);
  assert.equal(nullRow.tags, null);

  const cliValid = spawnSync(
    process.execPath,
    [path.resolve('scripts/validate-fts-backup.mjs'), validBackupPath],
    { encoding: 'utf8' }
  );
  assert.equal(cliValid.status, 0, `Expected CLI exit 0, got ${cliValid.status}: ${cliValid.stderr}`);

  // 2. Invalid JSON
  assert.throws(() => parseWranglerD1Json('{not valid json'), /Invalid JSON/);
  assert.throws(() => parseWranglerD1Json('   '), /empty/);

  const invalidJsonPath = path.join(tempRoot, 'invalid.json');
  fs.writeFileSync(invalidJsonPath, 'wrangler warning\n[{"results": []}]', 'utf8');
  const cliInvalid = spawnSync(
    process.execPath,
    [path.resolve('scripts/validate-fts-backup.mjs'), invalidJsonPath],
    { encoding: 'utf8' }
  );
  assert.notEqual(cliInvalid.status, 0);

  // 3. Failed Wrangler result envelope
  assert.throws(() => parseWranglerD1Json('{}'), /top-level value must be an array/);
  assert.throws(() => parseWranglerD1Json('[]'), /expected exactly 1 statement result/);
  assert.throws(
    () => parseWranglerD1Json(wrapWranglerEnvelope(validRows, false)),
    /did not succeed/
  );
  assert.throws(
    () => parseWranglerD1Json(JSON.stringify([{ success: true, results: 'bad' }])),
    /results must be an array/
  );

  // 4. Wrong row count
  const tooFew = validateFtsBackupRows(validRows.slice(0, 4541));
  assert.equal(tooFew.valid, false);
  assert.ok(tooFew.errors.some((e) => e.includes('Row count mismatch: expected 4542, got 4541')));

  // 5. Duplicate IDs (unexpected duplicate & missing expected duplicate)
  const extraDupRows = validRows.map((r) => ({ ...r }));
  extraDupRows[5] = { ...extraDupRows[5], id: 'skill-0001' };
  const extraDupRes = validateFtsBackupRows(extraDupRows);
  assert.equal(extraDupRes.valid, false);
  assert.ok(extraDupRes.errors.some((e) => e.includes('Distinct ID count mismatch')));
  assert.ok(extraDupRes.errors.some((e) => e.includes('Unexpected duplicate IDs found')));

  const missingDupRows = validRows.map((r) =>
    r.rowid === 196 ? { ...r, id: 'different-id-196' } : r
  );
  const missingDupRes = validateFtsBackupRows(missingDupRows);
  assert.equal(missingDupRes.valid, false);
  assert.ok(missingDupRes.errors.some((e) => e.includes('wshobson-agents') && e.includes('mismatch')));

  // 6. Duplicate rowids
  const dupRowidRows = validRows.map((r) => (r.rowid === 200 ? { ...r, rowid: 199 } : r));
  const dupRowidRes = validateFtsBackupRows(dupRowidRows);
  assert.equal(dupRowidRes.valid, false);
  assert.ok(dupRowidRes.errors.some((e) => e.includes('Duplicate rowids found')));

  // 7. Recovery SQL generation & overwrite protection & repeated generation
  const outDir = path.join(tempRoot, 'recovery-sql');
  const gen1 = generateFtsRecoveryFiles({
    backupPath: validBackupPath,
    outDir,
    chunkSize: 500,
  });
  assert.equal(gen1.totalRows, EXPECTED_TOTAL_ROWS);
  assert.equal(gen1.distinctIds, EXPECTED_DISTINCT_IDS);
  assert.equal(gen1.files.length, 10); // 1 DELETE + 4542 INSERTs = 4543 statements -> 10 chunks at 500/file

  const chunk1Sql = fs.readFileSync(gen1.files[0].filePath, 'utf8');
  assert.ok(chunk1Sql.includes('-- DESTRUCTIVE: Deletes ALL rows from skills_fts'));
  assert.ok(chunk1Sql.includes('DELETE FROM skills_fts;'));

  // Refuse overwrite without force
  assert.throws(
    () => generateFtsRecoveryFiles({ backupPath: validBackupPath, outDir, chunkSize: 500 }),
    /Refusing to overwrite/
  );

  // Repeated recovery generation with force: true must be deterministic
  const gen2 = generateFtsRecoveryFiles({
    backupPath: validBackupPath,
    outDir,
    chunkSize: 500,
    force: true,
  });
  assert.equal(gen2.files.length, gen1.files.length);
  for (let i = 0; i < gen1.files.length; i++) {
    assert.equal(gen2.files[i].fileName, gen1.files[i].fileName);
    assert.equal(gen2.files[i].statementCount, gen1.files[i].statementCount);
  }

  // 8. Local SQLite FTS5 reconstruction and exact row/column parity
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE VIRTUAL TABLE skills_fts USING fts5(
      id UNINDEXED,
      name,
      clean_description,
      what_it_does,
      tags,
      tokenize='porter unicode61'
    );
  `);
  // Seed dirty/partial state first to verify destructive DELETE + explicit rowid restore works
  db.exec(
    "INSERT INTO skills_fts (rowid, id, name, clean_description, what_it_does, tags) VALUES (196, 'stale', 'Stale', 'Stale', 'Stale', '[]'), (9999, 'extra', 'Extra', 'Extra', 'Extra', '[]');"
  );

  for (const file of gen2.files) {
    const sql = fs.readFileSync(file.filePath, 'utf8');
    db.exec(sql);
  }

  const reconstructed = db
    .prepare(
      'SELECT rowid, id, name, clean_description, what_it_does, tags FROM skills_fts ORDER BY rowid ASC'
    )
    .all();

  assert.equal(reconstructed.length, validRows.length);
  for (let i = 0; i < validRows.length; i++) {
    const expected = validRows[i];
    const actual = reconstructed[i];
    assert.equal(actual.rowid, expected.rowid, `rowid mismatch at index ${i}`);
    assert.equal(actual.id, expected.id, `id mismatch at rowid ${expected.rowid}`);
    assert.equal(actual.name, expected.name, `name mismatch at rowid ${expected.rowid}`);
    assert.equal(
      actual.clean_description,
      expected.clean_description,
      `clean_description mismatch at rowid ${expected.rowid}`
    );
    assert.equal(
      actual.what_it_does,
      expected.what_it_does,
      `what_it_does mismatch at rowid ${expected.rowid}`
    );
    assert.equal(actual.tags, expected.tags, `tags mismatch at rowid ${expected.rowid}`);
  }

  // Verify FTS5 MATCH works for both duplicate wshobson-agents rows and special-chars row
  const wshobsonMatches = db
    .prepare("SELECT rowid, id FROM skills_fts WHERE skills_fts MATCH 'Legacy' ORDER BY rowid")
    .all();
  assert.deepEqual(
    wshobsonMatches.map((r) => ({ rowid: r.rowid, id: r.id })),
    [{ rowid: 196, id: 'wshobson-agents' }]
  );

  const specialMatches = db
    .prepare("SELECT rowid, id FROM skills_fts WHERE skills_fts MATCH 'Quoted' ORDER BY rowid")
    .all();
  assert.deepEqual(
    specialMatches.map((r) => ({ rowid: r.rowid, id: r.id })),
    [{ rowid: 11, id: 'skill-special-chars' }]
  );

  db.close();
  console.log('All FTS backup validation and recovery SQL tests passed.');
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
