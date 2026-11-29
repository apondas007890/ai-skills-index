import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR } from './skill-parser.mjs';

const DB_NAME = process.env.D1_DATABASE_NAME || 'skillatlas-db';
const PATCH_SQL = path.join(ROOT_DIR, 'db', 'all-english-patch.sql');

const NON_ENGLISH_RE =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;

function queryD1(sql) {
  const singleLine = sql.replace(/\s+/g, ' ').trim();
  const cmdArg = process.platform === 'win32' ? `"${singleLine}"` : singleLine;
  const out = execFileSync(
    'npx',
    ['wrangler', 'd1', 'execute', DB_NAME, '--remote', '--yes', '--json', '--command', cmdArg],
    { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 25 * 1024 * 1024 }
  );
  const jsonStart = out.indexOf('[\n');
  const parsed = JSON.parse(jsonStart >= 0 ? out.slice(jsonStart) : out);
  return parsed[0]?.results || [];
}

async function translateToEnglish(text) {
  const cleaned = String(text || '')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || !NON_ENGLISH_RE.test(cleaned)) return cleaned;

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(
        cleaned.slice(0, 700)
      )}`
    );
    if (!res.ok) return cleaned;
    const data = await res.json();
    const out = Array.isArray(data?.[0]) ? data[0].map((p) => p?.[0] || '').join('') : '';
    const final = out
      .replace(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return final || cleaned;
  } catch {
    return cleaned;
  }
}

function sqlStr(v) {
  return `'${String(v ?? '').replace(/'/g, "''")}'`;
}

const rows = queryD1('SELECT id, name, clean_description, what_it_does, best_for, verdict FROM skills;');
const sqlLines = ['-- Fix remaining non-English best_for and verdict fields', ''];
let fixedCount = 0;

for (const row of rows) {
  const hasNonEn =
    NON_ENGLISH_RE.test(row.name || '') ||
    NON_ENGLISH_RE.test(row.clean_description || '') ||
    NON_ENGLISH_RE.test(row.what_it_does || '') ||
    NON_ENGLISH_RE.test(row.best_for || '') ||
    NON_ENGLISH_RE.test(row.verdict || '');

  if (!hasNonEn) continue;

  const nextName = await translateToEnglish(row.name);
  const nextDesc = await translateToEnglish(row.clean_description);
  const nextWhat = await translateToEnglish(row.what_it_does);
  const nextVerdict = await translateToEnglish(row.verdict);

  let bestForArr = [];
  try {
    bestForArr = JSON.parse(row.best_for || '[]');
  } catch {
    bestForArr = [];
  }
  const nextBestFor = [];
  for (const item of bestForArr) {
    const t = await translateToEnglish(item);
    if (t) nextBestFor.push(t);
  }

  sqlLines.push(
    `UPDATE skills SET name = ${sqlStr(nextName)}, clean_description = ${sqlStr(nextDesc)}, what_it_does = ${sqlStr(
      nextWhat
    )}, best_for = ${sqlStr(JSON.stringify(nextBestFor))}, verdict = ${sqlStr(nextVerdict)} WHERE id = ${sqlStr(
      row.id
    )};`
  );
  fixedCount++;
}

console.log(`Audited ${rows.length} skills: found ${fixedCount} with remaining non-English fields.`);

if (fixedCount > 0) {
  sqlLines.push('');
  sqlLines.push('DELETE FROM skills_fts;');
  sqlLines.push(
    'INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags) SELECT id, name, clean_description, what_it_does, tags FROM skills;'
  );
  fs.writeFileSync(PATCH_SQL, sqlLines.join('\n'), 'utf8');
  execFileSync('npx', ['wrangler', 'd1', 'execute', DB_NAME, '--remote', '--yes', '--file', PATCH_SQL], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  fs.rmSync(PATCH_SQL, { force: true });
  console.log(`Updated ${fixedCount} skills in D1.`);
}
