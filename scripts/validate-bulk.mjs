import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';

const SQL_FILE = path.join(ROOT_DIR, 'db', 'migrations', '0011_bulk_ingest.sql');
const JSON_FILE = path.join(ROOT_DIR, 'data', 'inbox', 'bulk-classified.json');

assert.ok(fs.existsSync(SQL_FILE), 'Missing db/migrations/0011_bulk_ingest.sql');
const sqlText = fs.readFileSync(SQL_FILE, 'utf8');
const lines = sqlText.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('--'));

assert.ok(lines.length > 0, '0011_bulk_ingest.sql contains no SQL statements');
assert.ok(!sqlText.includes('Verified Safe'), 'Bulk SQL must never contain "Verified Safe"');

let repoInserts = 0;
let skillInserts = 0;
let ftsInserts = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  assert.ok(line.endsWith(';'), `Line ${i + 1} missing trailing semicolon`);
  assert.ok(
    line.startsWith('INSERT OR IGNORE INTO '),
    `Line ${i + 1} unexpected SQL statement`
  );
  if (line.includes('INTO repositories ')) repoInserts++;
  if (line.includes('INTO skills ')) skillInserts++;
  if (line.includes('INTO skills_fts ')) ftsInserts++;
}

assert.equal(repoInserts, skillInserts, 'Repository and skill INSERT counts must match');
assert.equal(skillInserts, ftsInserts, 'Skill and skills_fts INSERT counts must match');

if (fs.existsSync(JSON_FILE)) {
  const records = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8'));
  assert.equal(records.length, skillInserts, 'JSON record count must match SQL skill INSERT count');
  for (const r of records) {
    assert.ok(r.clean_description && r.clean_description.trim().length >= 20, `${r.id}: empty/short clean_description`);
    assert.ok(r.what_it_does && r.what_it_does.trim().length >= 20, `${r.id}: empty/short what_it_does`);
    assert.ok(r.source && /^https?:\/\//.test(r.source), `${r.id}: missing/invalid source URL`);
  }
}

console.log(`Validated ${skillInserts} bulk-ingest records in 0011_bulk_ingest.sql (${lines.length} SQL statements) successfully.`);
