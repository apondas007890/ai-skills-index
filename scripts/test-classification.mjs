import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';

export const VALID_RESOURCE_TYPES = new Set([
  'Agent Skill',
  'MCP Server',
  'CLI Tool',
  'Web Application',
  'API',
  'Library',
  'Framework',
  'IDE Extension',
  'Workflow',
  'Template',
  'Agent Platform',
  'Directory',
  'Other',
]);

export const VALID_USAGE_MODELS = new Set([
  'Installable in an AI agent',
  'Connect through MCP',
  'Install as a CLI tool',
  'Use as a library',
  'Access through a website',
  'Use through an API',
  'Reference directory',
  'Other',
]);

export const VALID_EVIDENCE_LEVELS = new Set([
  'tested',
  'officially_supported',
  'declared_by_author',
  'format_compatible',
  'unknown',
  'not_applicable',
]);

export const VALID_RELATION_TYPES = new Set([
  'runs_inside',
  'connects_via_mcp',
  'format_compatible',
  'inspects_files_for',
  'unknown',
  'not_applicable',
]);

const NON_ENGLISH_PROSE_RE =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;

export function isPlaceholderBestFor(items) {
  return items.some((b) => /^Developers working on .+ tasks$/i.test(String(b || '').trim()));
}

export function isMcpBoilerplate(whatItDoes, resourceTypes) {
  return (
    /Provides Model Context Protocol \(MCP\) server integrations/i.test(whatItDoes || '') &&
    !resourceTypes.includes('MCP Server')
  );
}

export function hasNonEnglishProse(text) {
  // Strip URLs and inline code spans before checking natural-language prose
  const proseOnly = String(text || '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/`[^`]+`/g, '');
  return NON_ENGLISH_PROSE_RE.test(proseOnly);
}

// 1. Validate Resource Types & Usage Models
assert.ok(VALID_RESOURCE_TYPES.has('Agent Skill'));
assert.ok(VALID_RESOURCE_TYPES.has('CLI Tool'));
assert.ok(!VALID_RESOURCE_TYPES.has('RandomInvalidType'));
assert.ok(VALID_USAGE_MODELS.has('Use as a library'));

// 2. Validate Compatibility Evidence & Relation Types
assert.ok(VALID_EVIDENCE_LEVELS.has('unknown'));
assert.ok(VALID_EVIDENCE_LEVELS.has('officially_supported'));
assert.ok(VALID_RELATION_TYPES.has('inspects_files_for'));
assert.ok(VALID_RELATION_TYPES.has('not_applicable'));

// 3. Generic / MCP Boilerplate / Placeholder Best For Detection
assert.equal(isPlaceholderBestFor(['Developers working on agents tasks']), true);
assert.equal(isPlaceholderBestFor(['Auditing React components for accessibility']), false);
assert.equal(
  isMcpBoilerplate('Provides Model Context Protocol (MCP) server integrations...', ['CLI Tool']),
  true
);
assert.equal(
  isMcpBoilerplate('Provides Model Context Protocol (MCP) server integrations...', ['MCP Server']),
  false
);

// 4. English prose check preserves URLs and code identifiers
assert.equal(hasNonEnglishProse('Check `SKILL.md` at https://github.com/pbakaus/impeccable.'), false);
assert.equal(hasNonEnglishProse('Distills mental models into `SKILL.md`. 你想蒸馏'), true);

// 5. Verify 0002 migration defaults are safe ('unknown', not assumed)
const migrationSql = fs.readFileSync(
  path.join(ROOT_DIR, 'db', 'migrations', '0002_classification.sql'),
  'utf8'
);
assert.ok(migrationSql.includes("evidence_level TEXT NOT NULL DEFAULT 'unknown'"));
assert.ok(migrationSql.includes("relation_type TEXT NOT NULL DEFAULT 'unknown'"));
assert.ok(migrationSql.includes("model_compatibility TEXT NOT NULL DEFAULT 'Unknown'"));

// 6. Verify API backward compatibility in worker.js
const workerJs = fs.readFileSync(path.join(ROOT_DIR, 'worker.js'), 'utf8');
assert.ok(workerJs.includes('compatible_agents: compatibleAgents'));
assert.ok(workerJs.includes('agent_compatibility: parseAgentCompatibility'));
assert.ok(workerJs.includes("reqUrl.searchParams.get('resource_type')"));

console.log('All classification, compatibility, language, and API backward-compatibility tests passed.');
