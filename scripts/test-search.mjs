import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';

const constantsText = fs.readFileSync(
  path.join(ROOT_DIR, 'website', 'src', 'lib', 'constants.ts'),
  'utf8'
);
assert.ok(
  !constantsText.includes('Verified Safe'),
  'Trust label must never claim "Verified Safe"'
);
assert.ok(
  constantsText.includes("label: 'Reviewed'"),
  'Security level verified should use "Reviewed"'
);

const workerText = fs.readFileSync(path.join(ROOT_DIR, 'worker.js'), 'utf8');
assert.ok(workerText.includes('STOP_WORDS'), 'worker.js should filter stop words');
assert.ok(workerText.includes("'skills'"), 'worker.js STOP_WORDS should filter generic "skills"');
assert.ok(workerText.includes("'resources'"), 'worker.js STOP_WORDS should filter generic "resources"');
assert.ok(workerText.includes('postgresql:'), 'worker.js INTENT_SYNONYMS should map postgresql');
assert.ok(workerText.includes('INTENT_SYNONYMS'), 'worker.js should expand task-intent synonyms');
assert.ok(workerText.includes('Matched intent:'), 'worker.js should explain intent matches');
assert.ok(
  !workerText.includes("GROUP_CONCAT(DISTINCT sa.agent_name || '::'"),
  'worker.js must use || separator in GROUP_CONCAT for agent_pairs'
);

function walkTsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTsFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

for (const file of walkTsFiles(path.join(ROOT_DIR, 'website', 'src'))) {
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(
    !text.includes('Verified Safe'),
    `UI file ${path.relative(ROOT_DIR, file)} must never claim "Verified Safe"`
  );
}

console.log('Trust label, GROUP_CONCAT, and search logic checks passed.');
