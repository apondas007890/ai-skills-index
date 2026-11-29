import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';

const DB_NAME = process.env.D1_DATABASE_NAME || 'skillatlas-db';

function queryD1(sql) {
  const singleLine = sql.replace(/\s+/g, ' ').trim();
  const cmdArg = process.platform === 'win32' ? `"${singleLine}"` : singleLine;
  const out = execFileSync(
    'npx',
    ['wrangler', 'd1', 'execute', DB_NAME, '--remote', '--yes', '--json', '--command', cmdArg],
    {
      encoding: 'utf8',
      shell: process.platform === 'win32',
      maxBuffer: 20 * 1024 * 1024,
    }
  );
  const jsonStart = out.indexOf('[\n');
  const parsed = JSON.parse(jsonStart >= 0 ? out.slice(jsonStart) : out);
  return parsed[0]?.results || [];
}

// Non-English script detection (CJK, Hiragana/Katakana, Hangul, Cyrillic, Arabic, etc.)
const NON_ENGLISH_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;

const GENERIC_PATTERNS = [
  /open-source repository/i,
  /providing agent skills/i,
  /verified via github/i,
  /provides skills,?\s*workflows/i,
  /curated list of/i,
  /awesome list/i,
];

const rows = queryD1(
  `SELECT s.id, s.name, s.clean_description, s.what_it_does, s.quality, r.stars, r.url
   FROM skills s
   JOIN repositories r ON r.id = s.repo_id
   ORDER BY s.quality DESC, COALESCE(r.stars, 0) DESC;`
);

const nonEnglish = [];
const genericOrWeak = [];

for (const row of rows) {
  const text = `${row.name || ''} ${row.clean_description || ''}`;
  if (NON_ENGLISH_RE.test(text) || NON_ENGLISH_RE.test(row.what_it_does || '')) {
    nonEnglish.push(row);
    continue;
  }

  const desc = (row.clean_description || '').trim();
  const isGeneric = GENERIC_PATTERNS.some((re) => re.test(desc));
  const isDuplicateName = desc.toLowerCase() === (row.name || '').trim().toLowerCase();
  const isTooShort = desc.length < 45;

  if (isGeneric || isDuplicateName || isTooShort) {
    genericOrWeak.push({
      ...row,
      reason: isGeneric ? 'generic-boilerplate' : isDuplicateName ? 'duplicate-name' : 'too-short',
    });
  }
}

const reportPath = path.join(ROOT_DIR, 'db', 'description-audit.json');
fs.writeFileSync(
  reportPath,
  JSON.stringify(
    {
      total: rows.length,
      nonEnglishCount: nonEnglish.length,
      genericOrWeakCount: genericOrWeak.length,
      nonEnglish,
      top50GenericOrWeak: genericOrWeak.slice(0, 50),
    },
    null,
    2
  )
);

console.log(`Audited ${rows.length} skills in D1:`);
console.log(`- Non-English skills: ${nonEnglish.length}`);
console.log(`- Generic / duplicate / too-short descriptions: ${genericOrWeak.length}`);
console.log(`- Saved full report to ${reportPath}`);
