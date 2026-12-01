import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';
import { classifyRecord, buildSqlStatements } from './remediate-pilot-70.mjs';

const IN_FILE = path.join(ROOT_DIR, 'data', 'remediation', 'batch-20-upstream.json');
const OUT_BATCH = path.join(ROOT_DIR, 'data', 'remediation', 'batch-20.json');
const OUT_UNCERTAIN = path.join(ROOT_DIR, 'data', 'remediation', 'batch-20-uncertain.json');
const OUT_SQL = path.join(ROOT_DIR, 'db', 'migrations', '0024_remediation_batch_20.sql');

const raw = JSON.parse(fs.readFileSync(IN_FILE, 'utf8'));
const remediated = raw.map(classifyRecord);
const uncertain = remediated.filter((r) => r.needs_human_review);

fs.writeFileSync(OUT_BATCH, JSON.stringify(remediated, null, 2));
fs.writeFileSync(OUT_UNCERTAIN, JSON.stringify(uncertain, null, 2));
fs.writeFileSync(
  OUT_SQL,
  buildSqlStatements(remediated, '-- Staged Remediation Batch 20 (50 entries beyond 70-entry pilot + Batches 1-19)')
);

console.log(
  JSON.stringify(
    {
      batch20Count: remediated.length,
      uncertainCount: uncertain.length,
      uncertainIds: uncertain.map((u) => u.id),
      typeCounts: remediated.reduce((acc, r) => {
        acc[r.primary_resource_type] = (acc[r.primary_resource_type] || 0) + 1;
        return acc;
      }, {}),
      categoryCounts: remediated.reduce((acc, r) => {
        acc[r.primary_category] = (acc[r.primary_category] || 0) + 1;
        return acc;
      }, {}),
    },
    null,
    2
  )
);
