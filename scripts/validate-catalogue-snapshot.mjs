import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEFAULT_SNAPSHOT_PATH, SCHEMA_VERSION } from './export-catalogue-snapshot.mjs';

export const EXPECTED_CATALOGUE_SKILLS = 4541;

export const REQUIRED_SNAPSHOT_META = [
  'schema_version',
  'generated_at',
  'source',
  'catalogue_version',
  'source_revision',
  'total_skills',
  'skills',
];

export const REQUIRED_SKILL_FIELDS = [
  'id',
  'repo_id',
  'name',
  'source',
  'author',
  'stars',
  'license',
  'source_type',
  'last_pushed',
  'last_updated',
  'skill_path',
  'clean_description',
  'what_it_does',
  'best_for',
  'verdict',
  'limitations',
  'primary_category',
  'categories',
  'tags',
  'primary_resource_type',
  'resource_types',
  'primary_capability',
  'work_areas',
  'environments',
  'access_methods',
  'usage_model',
  'model_compatibility',
  'compatible_agents',
  'agent_compatibility',
  'quality',
  'status',
  'tested_status',
  'tested',
  'security_status',
  'added',
  'last_reviewed',
];

const ARRAY_FIELDS = [
  'best_for',
  'limitations',
  'categories',
  'tags',
  'resource_types',
  'work_areas',
  'environments',
  'access_methods',
  'compatible_agents',
  'agent_compatibility',
];

export function computeFileSha256(filePath) {
  const buf = fs.readFileSync(path.resolve(filePath));
  return {
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
}

export function validateCatalogueSnapshotObject(data, { expectedCount = EXPECTED_CATALOGUE_SKILLS } = {}) {
  const errors = [];

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, errors: ['Snapshot root must be a JSON object.'], summary: null };
  }

  for (const field of REQUIRED_SNAPSHOT_META) {
    if (!Object.hasOwn(data, field)) {
      errors.push(`Missing top-level metadata field "${field}".`);
    }
  }

  if (data.schema_version !== SCHEMA_VERSION) {
    errors.push(`Invalid schema_version: expected "${SCHEMA_VERSION}", got ${JSON.stringify(data.schema_version)}.`);
  }
  if (typeof data.generated_at !== 'string' || Number.isNaN(Date.parse(data.generated_at))) {
    errors.push(`Invalid generated_at timestamp: ${JSON.stringify(data.generated_at)}.`);
  }
  if (typeof data.source !== 'string' || data.source.trim().length === 0) {
    errors.push(`Invalid source: ${JSON.stringify(data.source)}.`);
  }
  if (!Array.isArray(data.skills)) {
    errors.push('Top-level "skills" must be an array.');
    return { valid: false, errors, summary: null };
  }

  if (data.total_skills !== data.skills.length) {
    errors.push(`total_skills (${data.total_skills}) does not match skills.length (${data.skills.length}).`);
  }
  if (expectedCount !== null && data.skills.length !== expectedCount) {
    errors.push(`Expected ${expectedCount} skills, found ${data.skills.length}.`);
  }

  const seenIds = new Set();
  const duplicateIds = [];
  let nullStarsCount = 0;

  for (let i = 0; i < data.skills.length; i++) {
    const skill = data.skills[i];
    if (!skill || typeof skill !== 'object' || Array.isArray(skill)) {
      errors.push(`Skill at index ${i} must be an object.`);
      continue;
    }

    for (const field of REQUIRED_SKILL_FIELDS) {
      if (!Object.hasOwn(skill, field)) {
        errors.push(`Skill ${skill.id ?? `#${i}`} missing required field "${field}".`);
      }
    }

    if (typeof skill.id !== 'string' || skill.id.trim().length === 0) {
      errors.push(`Skill at index ${i} has invalid id: ${JSON.stringify(skill.id)}.`);
    } else if (seenIds.has(skill.id)) {
      duplicateIds.push(skill.id);
    } else {
      seenIds.add(skill.id);
    }

    if (typeof skill.name !== 'string' || skill.name.trim().length === 0) {
      errors.push(`Skill ${skill.id ?? `#${i}`} has empty name.`);
    }

    if (skill.stars === null) {
      nullStarsCount += 1;
    } else if (!Number.isInteger(skill.stars) || skill.stars < 0) {
      errors.push(`Skill ${skill.id} has invalid stars: ${JSON.stringify(skill.stars)}.`);
    }

    if (!Number.isInteger(skill.quality) || skill.quality < 1 || skill.quality > 10) {
      errors.push(`Skill ${skill.id} has invalid quality: ${JSON.stringify(skill.quality)}.`);
    }

    if (typeof skill.tested !== 'boolean') {
      errors.push(`Skill ${skill.id} tested must be boolean.`);
    }

    for (const arrField of ARRAY_FIELDS) {
      if (!Array.isArray(skill[arrField])) {
        errors.push(`Skill ${skill.id} field "${arrField}" must be an array.`);
      }
    }

    if (Array.isArray(skill.agent_compatibility)) {
      for (const entry of skill.agent_compatibility) {
        if (!entry || typeof entry !== 'object' || !entry.agent || !entry.evidence || !entry.relation) {
          errors.push(`Skill ${skill.id} has malformed agent_compatibility entry.`);
          break;
        }
      }
    }
  }

  if (duplicateIds.length > 0) {
    errors.push(`Duplicate skill IDs found (${duplicateIds.length}): ${duplicateIds.slice(0, 10).join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    errors,
    summary: {
      schemaVersion: data.schema_version,
      generatedAt: data.generated_at,
      totalSkills: data.skills.length,
      distinctIds: seenIds.size,
      nullStarsCount,
    },
  };
}

export function validateCatalogueSnapshotFile(filePath = DEFAULT_SNAPSHOT_PATH, options = {}) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Catalogue snapshot not found: ${resolved}`);
  }
  const raw = fs.readFileSync(resolved, 'utf8');
  const data = JSON.parse(raw);
  const result = validateCatalogueSnapshotObject(data, options);
  const { bytes, sha256 } = computeFileSha256(resolved);
  return {
    filePath: resolved,
    bytes,
    sha256,
    ...result,
  };
}

function main() {
  const args = process.argv.slice(2);
  let target = DEFAULT_SNAPSHOT_PATH;
  let expectedCount = EXPECTED_CATALOGUE_SKILLS;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--expected-count' && i + 1 < args.length) {
      expectedCount = Number.parseInt(args[++i], 10);
    } else if (!args[i].startsWith('-')) {
      target = args[i];
    }
  }

  const res = validateCatalogueSnapshotFile(target, { expectedCount });
  if (!res.valid) {
    console.error(`Catalogue snapshot validation FAILED (${res.errors.length} error(s)):`);
    for (const err of res.errors.slice(0, 20)) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(`Catalogue snapshot validation PASSED: ${res.filePath}`);
  console.log(`  Schema:      ${res.summary.schemaVersion}`);
  console.log(`  Generated:   ${res.summary.generatedAt}`);
  console.log(`  Skills:      ${res.summary.totalSkills} (${res.summary.distinctIds} unique IDs)`);
  console.log(`  Null stars:  ${res.summary.nullStarsCount}`);
  console.log(`  Size:        ${res.bytes} bytes`);
  console.log(`  SHA-256:     ${res.sha256}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
