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
assert.ok(workerText.includes('INTENT_SYNONYMS'), 'worker.js should expand task-intent synonyms');
assert.ok(workerText.includes('Matched intent:'), 'worker.js should explain intent matches');

console.log('Trust label and search logic checks passed.');
