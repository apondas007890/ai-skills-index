import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';
import {
  VALID_RESOURCE_TYPES,
  VALID_USAGE_MODELS,
  VALID_EVIDENCE_LEVELS,
  VALID_RELATION_TYPES,
  isPlaceholderBestFor,
  isMcpBoilerplate,
  hasNonEnglishProse,
} from './test-classification.mjs';

const sample20 = JSON.parse(
  fs.readFileSync(path.join(ROOT_DIR, 'data', 'pilot', 'remediated-sample-20.json'), 'utf8')
);
const pilot50 = JSON.parse(
  fs.readFileSync(path.join(ROOT_DIR, 'data', 'pilot', 'remediated-pilot-50.json'), 'utf8')
);
const batch1Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-1.json');
const batch1 = fs.existsSync(batch1Path) ? JSON.parse(fs.readFileSync(batch1Path, 'utf8')) : [];
const batch2Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-2.json');
const batch2 = fs.existsSync(batch2Path) ? JSON.parse(fs.readFileSync(batch2Path, 'utf8')) : [];
const batch3Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-3.json');
const batch3 = fs.existsSync(batch3Path) ? JSON.parse(fs.readFileSync(batch3Path, 'utf8')) : [];
const batch4Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-4.json');
const batch4 = fs.existsSync(batch4Path) ? JSON.parse(fs.readFileSync(batch4Path, 'utf8')) : [];
const batch5Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-5.json');
const batch5 = fs.existsSync(batch5Path) ? JSON.parse(fs.readFileSync(batch5Path, 'utf8')) : [];
const batch6Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-6.json');
const batch6 = fs.existsSync(batch6Path) ? JSON.parse(fs.readFileSync(batch6Path, 'utf8')) : [];
const batch7Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-7.json');
const batch7 = fs.existsSync(batch7Path) ? JSON.parse(fs.readFileSync(batch7Path, 'utf8')) : [];
const batch8Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-8.json');
const batch8 = fs.existsSync(batch8Path) ? JSON.parse(fs.readFileSync(batch8Path, 'utf8')) : [];
const batch9Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-9.json');
const batch9 = fs.existsSync(batch9Path) ? JSON.parse(fs.readFileSync(batch9Path, 'utf8')) : [];
const batch10Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-10.json');
const batch10 = fs.existsSync(batch10Path) ? JSON.parse(fs.readFileSync(batch10Path, 'utf8')) : [];
const batch11Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-11.json');
const batch11 = fs.existsSync(batch11Path) ? JSON.parse(fs.readFileSync(batch11Path, 'utf8')) : [];
const batch12Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-12.json');
const batch12 = fs.existsSync(batch12Path) ? JSON.parse(fs.readFileSync(batch12Path, 'utf8')) : [];
const batch13Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-13.json');
const batch13 = fs.existsSync(batch13Path) ? JSON.parse(fs.readFileSync(batch13Path, 'utf8')) : [];
const batch14Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-14.json');
const batch14 = fs.existsSync(batch14Path) ? JSON.parse(fs.readFileSync(batch14Path, 'utf8')) : [];
const batch15Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-15.json');
const batch15 = fs.existsSync(batch15Path) ? JSON.parse(fs.readFileSync(batch15Path, 'utf8')) : [];
const batch16Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-16.json');
const batch16 = fs.existsSync(batch16Path) ? JSON.parse(fs.readFileSync(batch16Path, 'utf8')) : [];
const batch17Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-17.json');
const batch17 = fs.existsSync(batch17Path) ? JSON.parse(fs.readFileSync(batch17Path, 'utf8')) : [];
const batch18Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-18.json');
const batch18 = fs.existsSync(batch18Path) ? JSON.parse(fs.readFileSync(batch18Path, 'utf8')) : [];
const batch19Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-19.json');
const batch19 = fs.existsSync(batch19Path) ? JSON.parse(fs.readFileSync(batch19Path, 'utf8')) : [];
const batch20Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-20.json');
const batch20 = fs.existsSync(batch20Path) ? JSON.parse(fs.readFileSync(batch20Path, 'utf8')) : [];
const batch21Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-21.json');
const batch21 = fs.existsSync(batch21Path) ? JSON.parse(fs.readFileSync(batch21Path, 'utf8')) : [];
const batch22Path = path.join(ROOT_DIR, 'data', 'remediation', 'batch-22.json');
const batch22 = fs.existsSync(batch22Path) ? JSON.parse(fs.readFileSync(batch22Path, 'utf8')) : [];
const allRecords = [...sample20, ...pilot50, ...batch1, ...batch2, ...batch3, ...batch4, ...batch5, ...batch6, ...batch7, ...batch8, ...batch9, ...batch10, ...batch11, ...batch12, ...batch13, ...batch14, ...batch15, ...batch16, ...batch17, ...batch18, ...batch19, ...batch20, ...batch21, ...batch22];

assert.equal(sample20.length, 20, 'Sample must have 20 records');
assert.equal(pilot50.length, 50, 'Pilot must have 50 records');
if (fs.existsSync(batch1Path)) {
  assert.equal(batch1.length, 50, 'Batch 1 must have 50 records');
}
if (fs.existsSync(batch2Path)) {
  assert.equal(batch2.length, 50, 'Batch 2 must have 50 records');
}
if (fs.existsSync(batch3Path)) {
  assert.equal(batch3.length, 50, 'Batch 3 must have 50 records');
}
if (fs.existsSync(batch4Path)) {
  assert.equal(batch4.length, 50, 'Batch 4 must have 50 records');
}
if (fs.existsSync(batch5Path)) {
  assert.equal(batch5.length, 50, 'Batch 5 must have 50 records');
}
if (fs.existsSync(batch6Path)) {
  assert.equal(batch6.length, 50, 'Batch 6 must have 50 records');
}
if (fs.existsSync(batch7Path)) {
  assert.equal(batch7.length, 50, 'Batch 7 must have 50 records');
}
if (fs.existsSync(batch8Path)) {
  assert.equal(batch8.length, 50, 'Batch 8 must have 50 records');
}
if (fs.existsSync(batch9Path)) {
  assert.equal(batch9.length, 50, 'Batch 9 must have 50 records');
}
if (fs.existsSync(batch10Path)) {
  assert.equal(batch10.length, 50, 'Batch 10 must have 50 records');
}
if (fs.existsSync(batch11Path)) {
  assert.equal(batch11.length, 50, 'Batch 11 must have 50 records');
}
if (fs.existsSync(batch12Path)) {
  assert.equal(batch12.length, 50, 'Batch 12 must have 50 records');
}
if (fs.existsSync(batch13Path)) {
  assert.equal(batch13.length, 50, 'Batch 13 must have 50 records');
}
if (fs.existsSync(batch14Path)) {
  assert.equal(batch14.length, 50, 'Batch 14 must have 50 records');
}
if (fs.existsSync(batch15Path)) {
  assert.equal(batch15.length, 50, 'Batch 15 must have 50 records');
}
if (fs.existsSync(batch16Path)) {
  assert.equal(batch16.length, 50, 'Batch 16 must have 50 records');
}
if (fs.existsSync(batch17Path)) {
  assert.equal(batch17.length, 50, 'Batch 17 must have 50 records');
}
if (fs.existsSync(batch18Path)) {
  assert.equal(batch18.length, 50, 'Batch 18 must have 50 records');
}
if (fs.existsSync(batch19Path)) {
  assert.equal(batch19.length, 50, 'Batch 19 must have 50 records');
}
if (fs.existsSync(batch20Path)) {
  assert.equal(batch20.length, 50, 'Batch 20 must have 50 records');
}
if (fs.existsSync(batch21Path)) {
  assert.equal(batch21.length, 50, 'Batch 21 must have 50 records');
}
if (fs.existsSync(batch22Path)) {
  assert.equal(batch22.length, 28, 'Batch 22 must have 28 records');
}

for (const r of allRecords) {
  assert.ok(r.clean_description && r.clean_description.length >= 25, `${r.id}: short description too short`);
  assert.ok(r.what_it_does && r.what_it_does.length >= 40, `${r.id}: detailed description too short`);
  assert.ok(Array.isArray(r.best_for) && r.best_for.length >= 2, `${r.id}: best_for must have >= 2 items`);
  assert.equal(isPlaceholderBestFor(r.best_for), false, `${r.id}: placeholder best_for detected`);
  assert.equal(
    r.best_for.some((b) => /^Primary goal:/i.test(b)),
    false,
    `${r.id}: duplicate Primary goal placeholder detected`
  );
  assert.equal(isMcpBoilerplate(r.what_it_does, r.resource_types), false, `${r.id}: MCP boilerplate detected`);
  assert.ok(VALID_RESOURCE_TYPES.has(r.primary_resource_type), `${r.id}: invalid primary_resource_type`);
  for (const rt of r.resource_types) {
    assert.ok(VALID_RESOURCE_TYPES.has(rt), `${r.id}: invalid resource_type ${rt}`);
  }
  assert.ok(VALID_USAGE_MODELS.has(r.usage_model), `${r.id}: invalid usage_model`);
  assert.ok(Array.isArray(r.work_areas) && r.work_areas.length > 0, `${r.id}: work_areas required`);
  assert.ok(Array.isArray(r.environments) && r.environments.length > 0, `${r.id}: environments required`);
  assert.ok(Array.isArray(r.access_methods) && r.access_methods.length > 0, `${r.id}: access_methods required`);
  assert.ok(Array.isArray(r.limitations) && r.limitations.length > 0, `${r.id}: limitations required`);
  assert.ok(r.evidence_url && r.evidence_url.startsWith('http'), `${r.id}: missing evidence_url`);

  assert.equal(hasNonEnglishProse(r.clean_description), false, `${r.id}: non-English in clean_description`);
  assert.equal(hasNonEnglishProse(r.what_it_does), false, `${r.id}: non-English in what_it_does`);
  for (const b of r.best_for) {
    assert.equal(hasNonEnglishProse(b), false, `${r.id}: non-English in best_for`);
  }

  if (r.id === 'testdriverai-testdriverai') {
    assert.equal(
      r.best_for.some((b) => /^(Works with|Key topics):/i.test(b)),
      false,
      'testdriverai-testdriverai: stale Works with / Key topics prefix must not exist in best_for'
    );
    assert.equal(r.primary_resource_type, 'Library');
    assert.deepEqual(r.resource_types, ['Library', 'CLI Tool', 'MCP Server', 'Agent Skill']);
    assert.equal(r.usage_model, 'Use as a library');
    assert.equal(r.primary_category, 'automation');
    assert.deepEqual(
      r.agent_compatibility.map((a) => ({ agent: a.agent, relation: a.relation, evidence: a.evidence })),
      [
        { agent: 'cursor', relation: 'connects_via_mcp', evidence: 'declared_by_author' },
        { agent: 'claude-code', relation: 'runs_inside', evidence: 'declared_by_author' },
        { agent: 'github-copilot', relation: 'connects_via_mcp', evidence: 'declared_by_author' },
      ],
      'testdriverai-testdriverai: must preserve cursor, claude-code, github-copilot without unverified codex'
    );
  }

  if (r.primary_resource_type === 'Directory' || r.primary_resource_type === 'Web Application') {
    assert.equal(
      r.agent_compatibility.some((a) => a.relation === 'runs_inside'),
      false,
      `${r.id}: Directory/Web App must not claim runs_inside`
    );
  }
  for (const ac of r.agent_compatibility) {
    assert.ok(VALID_EVIDENCE_LEVELS.has(ac.evidence), `${r.id}: invalid evidence ${ac.evidence}`);
    assert.ok(VALID_RELATION_TYPES.has(ac.relation), `${r.id}: invalid relation ${ac.relation}`);
  }
}

console.log(`Validated all ${allRecords.length} remediated records (20 sample + 50 pilot${batch1.length ? ` + ${batch1.length} batch-1` : ''}${batch2.length ? ` + ${batch2.length} batch-2` : ''}${batch3.length ? ` + ${batch3.length} batch-3` : ''}${batch4.length ? ` + ${batch4.length} batch-4` : ''}${batch5.length ? ` + ${batch5.length} batch-5` : ''}${batch6.length ? ` + ${batch6.length} batch-6` : ''}${batch7.length ? ` + ${batch7.length} batch-7` : ''}${batch8.length ? ` + ${batch8.length} batch-8` : ''}${batch9.length ? ` + ${batch9.length} batch-9` : ''}${batch10.length ? ` + ${batch10.length} batch-10` : ''}${batch11.length ? ` + ${batch11.length} batch-11` : ''}${batch12.length ? ` + ${batch12.length} batch-12` : ''}${batch13.length ? ` + ${batch13.length} batch-13` : ''}${batch14.length ? ` + ${batch14.length} batch-14` : ''}${batch15.length ? ` + ${batch15.length} batch-15` : ''}${batch16.length ? ` + ${batch16.length} batch-16` : ''}${batch17.length ? ` + ${batch17.length} batch-17` : ''}${batch18.length ? ` + ${batch18.length} batch-18` : ''}${batch19.length ? ` + ${batch19.length} batch-19` : ''}${batch20.length ? ` + ${batch20.length} batch-20` : ''}${batch21.length ? ` + ${batch21.length} batch-21` : ''}${batch22.length ? ` + ${batch22.length} batch-22` : ''}) successfully.`);
