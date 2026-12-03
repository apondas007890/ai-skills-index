import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const REQUIRED_FTS_FIELDS = [
  'rowid',
  'id',
  'name',
  'clean_description',
  'what_it_does',
  'tags',
];

export const EXPECTED_TOTAL_ROWS = 4542;
export const EXPECTED_DISTINCT_IDS = 4541;
export const EXPECTED_DUPLICATE_ID = 'wshobson-agents';
export const EXPECTED_DUPLICATE_ROWIDS = [196, 4541];

/**
 * Parse raw Wrangler `d1 execute --json` stdout into the single statement's result rows.
 * Preserves null values and rejects malformed envelopes or failed executions.
 */
export function parseWranglerD1Json(rawText) {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    throw new Error('Backup JSON input is empty.');
  }

  let payload;
  try {
    payload = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`Invalid JSON in backup file: ${err.message}`);
  }

  if (!Array.isArray(payload)) {
    throw new Error('Unexpected Wrangler D1 JSON structure: top-level value must be an array.');
  }
  if (payload.length !== 1) {
    throw new Error(
      `Unexpected Wrangler D1 JSON envelope: expected exactly 1 statement result, got ${payload.length}.`
    );
  }

  const statement = payload[0];
  if (!statement || typeof statement !== 'object' || Array.isArray(statement)) {
    throw new Error('Unexpected Wrangler D1 JSON envelope: statement entry must be an object.');
  }
  if (statement.success !== true) {
    throw new Error(
      `Wrangler D1 statement did not succeed (success=${JSON.stringify(statement.success)}).`
    );
  }
  if (!Array.isArray(statement.results)) {
    throw new Error('Unexpected Wrangler D1 JSON envelope: payload[0].results must be an array.');
  }

  return statement.results;
}

/**
 * Validate exported `skills_fts` rows against production baseline expectations.
 */
export function validateFtsBackupRows(rows, options = {}) {
  const expectedTotalRows = options.expectedTotalRows ?? EXPECTED_TOTAL_ROWS;
  const expectedDistinctIds = options.expectedDistinctIds ?? EXPECTED_DISTINCT_IDS;
  const expectedDuplicateId = options.expectedDuplicateId ?? EXPECTED_DUPLICATE_ID;
  const expectedDuplicateRowids = options.expectedDuplicateRowids ?? EXPECTED_DUPLICATE_ROWIDS;

  const errors = [];

  if (!Array.isArray(rows)) {
    return {
      valid: false,
      errors: ['Backup rows must be an array.'],
      summary: null,
    };
  }

  if (rows.length !== expectedTotalRows) {
    errors.push(`Row count mismatch: expected ${expectedTotalRows}, got ${rows.length}.`);
  }

  const rowidCounts = new Map();
  const idToRowids = new Map();
  const nullCounts = {
    name: 0,
    clean_description: 0,
    what_it_does: 0,
    tags: 0,
  };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      errors.push(`Row ${i}: expected plain object.`);
      continue;
    }

    let missingField = false;
    for (const field of REQUIRED_FTS_FIELDS) {
      if (!Object.hasOwn(row, field)) {
        errors.push(`Row ${i}: missing required field "${field}".`);
        missingField = true;
      }
    }
    if (missingField) continue;

    if (!Number.isInteger(row.rowid) || row.rowid <= 0) {
      errors.push(
        `Row ${i} (id=${JSON.stringify(row.id)}): invalid rowid ${JSON.stringify(row.rowid)}; expected positive integer.`
      );
    } else {
      const seen = rowidCounts.get(row.rowid) || [];
      seen.push(i);
      rowidCounts.set(row.rowid, seen);
    }

    if (typeof row.id !== 'string' || row.id.trim().length === 0) {
      errors.push(
        `Row ${i} (rowid=${JSON.stringify(row.rowid)}): invalid id ${JSON.stringify(row.id)}; expected non-empty string.`
      );
    } else {
      const list = idToRowids.get(row.id) || [];
      list.push(row.rowid);
      idToRowids.set(row.id, list);
    }

    for (const textField of ['name', 'clean_description', 'what_it_does', 'tags']) {
      const val = row[textField];
      if (val === null) {
        nullCounts[textField] += 1;
      } else if (typeof val !== 'string') {
        errors.push(
          `Row ${i} (rowid=${row.rowid}, id=${row.id}): field "${textField}" must be string or null, got ${typeof val}.`
        );
      }
    }
  }

  const duplicateRowids = [];
  for (const [rowid, indices] of rowidCounts.entries()) {
    if (indices.length > 1) {
      duplicateRowids.push({ rowid, count: indices.length, indices });
    }
  }
  if (duplicateRowids.length > 0) {
    const detail = duplicateRowids
      .slice(0, 10)
      .map((d) => `rowid ${d.rowid} (${d.count}x at indices ${d.indices.join(',')})`)
      .join('; ');
    errors.push(`Duplicate rowids found (${duplicateRowids.length}): ${detail}`);
  }

  const distinctIds = idToRowids.size;
  if (distinctIds !== expectedDistinctIds) {
    errors.push(`Distinct ID count mismatch: expected ${expectedDistinctIds}, got ${distinctIds}.`);
  }

  const duplicateIds = [];
  for (const [id, rowids] of idToRowids.entries()) {
    if (rowids.length > 1) {
      duplicateIds.push({ id, rowids: [...rowids].sort((a, b) => a - b) });
    }
  }

  if (expectedDuplicateId) {
    const targetRowids = idToRowids.get(expectedDuplicateId);
    if (!targetRowids) {
      errors.push(`Expected duplicate ID "${expectedDuplicateId}" is missing from backup.`);
    } else {
      const sorted = [...targetRowids].sort((a, b) => a - b);
      const expectedSorted = [...expectedDuplicateRowids].sort((a, b) => a - b);
      if (
        sorted.length !== expectedSorted.length ||
        sorted.some((v, idx) => v !== expectedSorted[idx])
      ) {
        errors.push(
          `Duplicate ID "${expectedDuplicateId}" rowids mismatch: expected [${expectedSorted.join(', ')}], got [${sorted.join(', ')}].`
        );
      }
    }

    const unexpectedDuplicates = duplicateIds.filter((d) => d.id !== expectedDuplicateId);
    if (unexpectedDuplicates.length > 0) {
      const detail = unexpectedDuplicates
        .slice(0, 10)
        .map((d) => `${d.id} (rowids: ${d.rowids.join(', ')})`)
        .join('; ');
      errors.push(`Unexpected duplicate IDs found (${unexpectedDuplicates.length}): ${detail}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    summary: {
      totalRows: rows.length,
      distinctIds,
      duplicateIds,
      duplicateRowids,
      nullCounts,
    },
  };
}

/**
 * Read, parse, and validate a Wrangler D1 JSON backup file on disk.
 */
export function validateFtsBackupFile(filePath, options = {}) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Backup file not found: ${resolved}`);
  }
  const stat = fs.statSync(resolved);
  if (!stat.isFile() || stat.size === 0) {
    throw new Error(`Backup file is empty or not a regular file: ${resolved}`);
  }

  const rawText = fs.readFileSync(resolved, 'utf8');
  const rows = parseWranglerD1Json(rawText);
  const validation = validateFtsBackupRows(rows, options);

  return {
    filePath: resolved,
    rows,
    ...validation,
  };
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.error('Usage: node scripts/validate-fts-backup.mjs <backup-json-path>');
    process.exit(args.length === 0 ? 1 : 0);
  }

  const backupPath = args[0];
  try {
    const result = validateFtsBackupFile(backupPath);
    if (!result.valid) {
      console.error(`FTS backup validation FAILED (${result.errors.length} error(s)):`);
      for (const err of result.errors) {
        console.error(`  - ${err}`);
      }
      process.exit(1);
    }

    const { summary } = result;
    console.log(`FTS backup validation PASSED: ${result.filePath}`);
    console.log(`  Total rows:   ${summary.totalRows}`);
    console.log(`  Distinct IDs: ${summary.distinctIds}`);
    console.log(
      `  Duplicate IDs: ${summary.duplicateIds.map((d) => `${d.id} [${d.rowids.join(', ')}]`).join('; ') || 'none'}`
    );
    console.log(`  Null counts:  ${JSON.stringify(summary.nullCounts)}`);
  } catch (err) {
    console.error(`FTS backup validation ERROR: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
