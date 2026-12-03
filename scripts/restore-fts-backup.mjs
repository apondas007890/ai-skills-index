import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  REQUIRED_FTS_FIELDS,
  validateFtsBackupFile,
} from './validate-fts-backup.mjs';

export const DEFAULT_CHUNK_SIZE = 500;
export const DEFAULT_MAX_BYTES = 400_000;

/**
 * Escape a SQLite literal value safely while preserving NULLs and keeping
 * every statement on a single physical line.
 */
export function escapeSqlLiteral(value, fieldName = 'value') {
  if (value === null) {
    return 'NULL';
  }
  if (typeof value !== 'string') {
    throw new Error(
      `Cannot serialize field "${fieldName}": expected string or null, got ${typeof value}.`
    );
  }
  if (value.includes('\0')) {
    throw new Error(`Cannot serialize field "${fieldName}": NUL byte is not supported.`);
  }

  // Fast path when no CR/LF characters are present
  if (!value.includes('\n') && !value.includes('\r')) {
    return `'${value.replace(/'/g, "''")}'`;
  }

  // Encode CR/LF via SQLite char() concatenation so each INSERT stays single-line
  const parts = [];
  let cursor = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\n' || ch === '\r') {
      if (i > cursor) {
        parts.push(`'${value.slice(cursor, i).replace(/'/g, "''")}'`);
      }
      parts.push(ch === '\n' ? 'char(10)' : 'char(13)');
      cursor = i + 1;
    }
  }
  if (cursor < value.length) {
    parts.push(`'${value.slice(cursor).replace(/'/g, "''")}'`);
  }
  return parts.length > 0 ? parts.join(' || ') : "''";
}

/**
 * Build deterministically ordered SQL statements to restore all backed-up FTS rows
 * with explicit rowids, preceded by a clearly labelled destructive full-table DELETE.
 */
export function buildRestoreSqlStatements(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Cannot build recovery SQL from an empty row list.');
  }

  const sortedRows = [...rows].sort((a, b) => a.rowid - b.rowid);
  const statements = [
    '-- DESTRUCTIVE: Deletes ALL rows from skills_fts before restoring explicit rowids from backup.',
    'DELETE FROM skills_fts;',
  ];

  for (let i = 0; i < sortedRows.length; i++) {
    const row = sortedRows[i];
    if (!row || typeof row !== 'object') {
      throw new Error(`Invalid row at index ${i}: expected object.`);
    }
    for (const field of REQUIRED_FTS_FIELDS) {
      if (!Object.hasOwn(row, field)) {
        throw new Error(`Row at index ${i} is missing required field "${field}".`);
      }
    }
    if (!Number.isInteger(row.rowid) || row.rowid <= 0) {
      throw new Error(`Row at index ${i} has invalid rowid: ${JSON.stringify(row.rowid)}.`);
    }

    const rowidSql = String(row.rowid);
    const idSql = escapeSqlLiteral(row.id, 'id');
    const nameSql = escapeSqlLiteral(row.name, 'name');
    const descSql = escapeSqlLiteral(row.clean_description, 'clean_description');
    const whatSql = escapeSqlLiteral(row.what_it_does, 'what_it_does');
    const tagsSql = escapeSqlLiteral(row.tags, 'tags');

    statements.push(
      `INSERT INTO skills_fts (rowid, id, name, clean_description, what_it_does, tags) VALUES (${rowidSql}, ${idSql}, ${nameSql}, ${descSql}, ${whatSql}, ${tagsSql});`
    );
  }

  return statements;
}

/**
 * Split restore SQL statements into deterministic chunks bounded by statement count and byte size.
 */
export function chunkRestoreStatements(
  statements,
  { maxStatementsPerFile = DEFAULT_CHUNK_SIZE, maxBytesPerFile = DEFAULT_MAX_BYTES } = {}
) {
  if (!Number.isInteger(maxStatementsPerFile) || maxStatementsPerFile < 2) {
    throw new Error(`Invalid maxStatementsPerFile: ${maxStatementsPerFile}`);
  }
  if (!Number.isInteger(maxBytesPerFile) || maxBytesPerFile < 2048) {
    throw new Error(`Invalid maxBytesPerFile: ${maxBytesPerFile}`);
  }

  const chunks = [];
  let current = [];
  let currentBytes = 0;

  for (const stmt of statements) {
    const stmtBytes = Buffer.byteLength(`${stmt}\n`, 'utf8');
    const exceedsCount = current.length >= maxStatementsPerFile;
    const exceedsBytes = current.length > 0 && currentBytes + stmtBytes > maxBytesPerFile;

    if (exceedsCount || exceedsBytes) {
      chunks.push(current);
      current = [];
      currentBytes = 0;
    }

    current.push(stmt);
    currentBytes += stmtBytes;
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

function buildChunkHeader({ chunkIndex, totalChunks, totalRows, backupFileName }) {
  const lines = [
    `-- SkillAtlas FTS5 Recovery SQL — Chunk ${chunkIndex} of ${totalChunks}`,
    `-- Source backup: ${backupFileName} (${totalRows} backed-up rows, ordered by rowid ASC)`,
    '-- Procedure:',
    '--   1. Ensure explicit human approval before running any recovery SQL against D1.',
    '--   2. Execute chunks strictly in numerical order (001, 002, ...).',
    '--   3. Verify row count, distinct IDs, and FTS parity against skills after completion.',
    '-- Risks:',
    '--   - Chunk 001 executes a DESTRUCTIVE full-table DELETE FROM skills_fts.',
    '--   - D1 --file execution is not wrapped in a single multi-statement transaction.',
    '--   - If interrupted mid-restore, restart from Chunk 001 to avoid duplicate-rowid errors.',
    '',
  ];
  return lines.join('\n');
}

/**
 * Validate a backup JSON file and write chunked recovery SQL files without executing anything.
 */
export function generateFtsRecoveryFiles({
  backupPath,
  outDir,
  force = false,
  chunkSize = DEFAULT_CHUNK_SIZE,
  maxBytes = DEFAULT_MAX_BYTES,
  validationOptions = {},
}) {
  const validation = validateFtsBackupFile(backupPath, validationOptions);
  if (!validation.valid) {
    throw new Error(
      `Backup validation failed; refusing to generate recovery SQL:\n- ${validation.errors.join('\n- ')}`
    );
  }

  const statements = buildRestoreSqlStatements(validation.rows);
  const chunks = chunkRestoreStatements(statements, {
    maxStatementsPerFile: chunkSize,
    maxBytesPerFile: maxBytes,
  });

  const resolvedOutDir = path.resolve(outDir);
  const backupFileName = path.basename(validation.filePath);
  const plannedFiles = chunks.map((chunkStatements, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    const fileName = `restore-skills-fts-${num}.sql`;
    const filePath = path.join(resolvedOutDir, fileName);
    const header = buildChunkHeader({
      chunkIndex: idx + 1,
      totalChunks: chunks.length,
      totalRows: validation.rows.length,
      backupFileName,
    });
    const content = `${header}${chunkStatements.join('\n')}\n`;
    return {
      fileName,
      filePath,
      statementCount: chunkStatements.filter((s) => !s.startsWith('--')).length,
      bytes: Buffer.byteLength(content, 'utf8'),
      content,
    };
  });

  if (!force) {
    const existing = plannedFiles.filter((f) => fs.existsSync(f.filePath));
    if (existing.length > 0) {
      throw new Error(
        `Refusing to overwrite existing recovery file(s) without --force: ${existing
          .map((f) => f.fileName)
          .join(', ')}`
      );
    }
  }

  fs.mkdirSync(resolvedOutDir, { recursive: true });
  for (const file of plannedFiles) {
    fs.writeFileSync(file.filePath, file.content, 'utf8');
  }

  return {
    backupPath: validation.filePath,
    outDir: resolvedOutDir,
    totalRows: validation.rows.length,
    distinctIds: validation.summary.distinctIds,
    files: plannedFiles.map(({ content: _c, ...meta }) => meta),
  };
}

function parseCliArgs(argv) {
  const opts = {
    backupPath: null,
    outDir: null,
    force: false,
    chunkSize: DEFAULT_CHUNK_SIZE,
    maxBytes: DEFAULT_MAX_BYTES,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--force' || arg === '--overwrite') {
      opts.force = true;
    } else if (arg === '--out-dir' && i + 1 < argv.length) {
      opts.outDir = argv[++i];
    } else if (arg === '--chunk-size' && i + 1 < argv.length) {
      opts.chunkSize = Number.parseInt(argv[++i], 10);
    } else if (arg === '--max-bytes' && i + 1 < argv.length) {
      opts.maxBytes = Number.parseInt(argv[++i], 10);
    } else if (!arg.startsWith('-') && !opts.backupPath) {
      opts.backupPath = arg;
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  return opts;
}

function main() {
  let opts;
  try {
    opts = parseCliArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Argument error: ${err.message}`);
    process.exit(1);
  }

  if (opts.help || !opts.backupPath || !opts.outDir) {
    console.error(
      'Usage: node scripts/restore-fts-backup.mjs <backup-json-path> --out-dir <dir> [--force] [--chunk-size 500] [--max-bytes 400000]'
    );
    process.exit(opts.help ? 0 : 1);
  }

  try {
    const result = generateFtsRecoveryFiles(opts);
    console.log(
      `Generated ${result.files.length} recovery SQL file(s) in ${result.outDir} for ${result.totalRows} rows (${result.distinctIds} distinct IDs):`
    );
    for (const file of result.files) {
      console.log(`  - ${file.fileName} (${file.statementCount} statements, ${file.bytes} bytes)`);
    }
  } catch (err) {
    console.error(`Recovery SQL generation FAILED: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
