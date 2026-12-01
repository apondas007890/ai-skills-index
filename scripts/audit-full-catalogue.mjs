import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR } from './skill-parser.mjs';

const DB_NAME = process.env.D1_DATABASE_NAME || 'skillatlas-db';

const NON_ENGLISH_RE =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;

function queryRemoteReadOnly(sql) {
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

const rows = queryRemoteReadOnly(
  `SELECT s.id, s.name, s.clean_description, s.what_it_does, s.best_for, s.primary_category, r.url,
          GROUP_CONCAT(DISTINCT sa.agent_name) AS agents
   FROM skills s
   JOIN repositories r ON r.id = s.repo_id
   LEFT JOIN skill_agents sa ON sa.skill_id = s.id
   GROUP BY s.id;`
);

let mcpBoilerplate = 0;
let genericBestFor = 0;
let nonEnglish = 0;
let insufficientDocs = 0;
let suspiciousCompatibility = 0;

for (const row of rows) {
  const what = row.what_it_does || '';
  const desc = row.clean_description || '';
  const bestFor = row.best_for || '';

  if (/Provides Model Context Protocol \(MCP\) server integrations/i.test(what) && !/\bmcp\b/i.test(`${row.name} ${desc}`)) {
    mcpBoilerplate++;
  }
  if (/Developers working on .+ tasks/i.test(bestFor)) {
    genericBestFor++;
  }
  if (NON_ENGLISH_RE.test(`${desc} ${what} ${bestFor}`)) {
    nonEnglish++;
  }
  if (desc.length < 35 || /insufficiently documented/i.test(desc)) {
    insufficientDocs++;
  }
  if (/\b(awesome|curated list|library|sdk|scanner)\b/i.test(`${row.name} ${desc}`) && row.agents) {
    suspiciousCompatibility++;
  }
}

const report = {
  totalAudited: rows.length,
  mcpBoilerplateWithoutMcpSignal: mcpBoilerplate,
  genericBestForPlaceholders: genericBestFor,
  remainingNonEnglishProse: nonEnglish,
  insufficientOrShortDescriptions: insufficientDocs,
  suspiciousAgentCompatibilityClaims: suspiciousCompatibility,
};

console.log('=== Full Catalogue Read-Only Audit ===');
console.log(JSON.stringify(report, null, 2));
