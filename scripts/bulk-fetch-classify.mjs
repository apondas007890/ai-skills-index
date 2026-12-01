import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';
import { classifyRecord } from './remediate-pilot-70.mjs';

const IN_FILE = path.join(ROOT_DIR, 'data', 'inbox', 'deduped-5k.json');
const OUT_SQL = path.join(ROOT_DIR, 'db', 'migrations', '0011_bulk_ingest.sql');
const OUT_JSON = path.join(ROOT_DIR, 'data', 'inbox', 'bulk-classified.json');

const limitArg = process.argv.find((a) => a.startsWith('--limit='));
const LIMIT = limitArg ? Number(limitArg.split('=')[1]) : Infinity;
const CONCURRENCY = 20;

const repoMetaCache = new Map();
let githubRateLimited = false;

async function fetchRepoMeta(owner, repo) {
  const key = `${owner}/${repo}`.toLowerCase();
  if (repoMetaCache.has(key)) return repoMetaCache.get(key);
  if (githubRateLimited) {
    const fallback = { stars: null, license: 'unknown', pushed: '' };
    repoMetaCache.set(key, fallback);
    return fallback;
  }

  const headers = { 'User-Agent': 'SkillAtlas-BulkIngest/1.0' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 403 || res.status === 429) {
      githubRateLimited = true;
      const fallback = { stars: null, license: 'unknown', pushed: '' };
      repoMetaCache.set(key, fallback);
      return fallback;
    }
    if (!res.ok) {
      const fallback = { stars: null, license: 'unknown', pushed: '' };
      repoMetaCache.set(key, fallback);
      return fallback;
    }
    const data = await res.json();
    const meta = {
      stars: typeof data.stargazers_count === 'number' ? data.stargazers_count : null,
      license: data.license?.spdx_id || 'unknown',
      pushed: data.pushed_at ? String(data.pushed_at).slice(0, 10) : '',
    };
    repoMetaCache.set(key, meta);
    return meta;
  } catch {
    const fallback = { stars: null, license: 'unknown', pushed: '' };
    repoMetaCache.set(key, fallback);
    return fallback;
  }
}

async function fetchText(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SkillAtlas-BulkIngest/1.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  }
}

function makeSlug(item, usedIds) {
  const raw = `${item.owner || 'web'}-${item.subpath || item.repo || item.name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  let id = raw || 'skill-entry';
  let i = 2;
  while (usedIds.has(id)) {
    id = `${raw.slice(0, 66)}-${i++}`;
  }
  usedIds.add(id);
  return id;
}

async function processItem(item, index, id) {
  let readme = '';
  let skillMd = '';
  let stars = null;
  let license = 'unknown';
  let lastPushed = '';
  let evidenceUrl = item.url;

  if (item.owner && item.repo) {
    const meta = await fetchRepoMeta(item.owner, item.repo);
    stars = meta.stars;
    license = meta.license;
    lastPushed = meta.pushed;

    const baseRaw = `https://raw.githubusercontent.com/${item.owner}/${item.repo}/HEAD`;
    const subPrefix = item.subpath ? `${baseRaw}/${item.subpath}` : baseRaw;
    const [skillText, readmeText] = await Promise.all([
      fetchText(`${subPrefix}/SKILL.md`),
      fetchText(`${subPrefix}/README.md`),
    ]);
    skillMd = skillText.slice(0, 1800);
    readme = readmeText.slice(0, 2400);
    if (skillText) evidenceUrl = `${subPrefix}/SKILL.md`;
    else if (readmeText) evidenceUrl = `${subPrefix}/README.md`;
  }

  const classified = classifyRecord({
    index: index + 1,
    batch: 'bulk_5k',
    id,
    name: item.name,
    source: item.url,
    author: item.owner || 'community',
    stars,
    license,
    primary_category: 'agents',
    categories: ['agents'],
    tags: item.agentHint ? [item.agentHint] : [],
    compatible_agents: item.agentHint ? [item.agentHint] : [],
    current_description: `${item.name} resource from ${item.owner || 'upstream repository'}.`,
    current_what_it_does: '',
    current_best_for: [],
    current_verdict: '',
    evidence_url: evidenceUrl,
    readme_excerpt: readme,
    skill_md_excerpt: skillMd,
  });

  return {
    ...classified,
    source: item.url,
    author: item.owner || 'community',
    stars,
    license,
    last_pushed: lastPushed,
    tags: Array.from(new Set([item.agentHint, classified.primary_category].filter(Boolean))),
  };
}

async function main() {
  const deduped = JSON.parse(fs.readFileSync(IN_FILE, 'utf8'));
  const target = Number.isFinite(LIMIT) ? deduped.slice(0, LIMIT) : deduped;
  console.log(`Processing ${target.length} deduped URLs with concurrency ${CONCURRENCY}...`);

  const usedIds = new Set();
  const ids = target.map((item) => makeSlug(item, usedIds));
  const results = new Array(target.length);

  let cursor = 0;
  async function worker() {
    while (cursor < target.length) {
      const idx = cursor++;
      results[idx] = await processItem(target[idx], idx, ids[idx]);
      if ((idx + 1) % 250 === 0) {
        console.log(`Classified ${idx + 1}/${target.length}...`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const today = new Date().toISOString().slice(0, 10);
  const esc = (s) => `'${String(s ?? '').replace(/'/g, "''")}'`;
  const sql = [
    `-- Bulk Ingestion Migration (${results.length} net-new entries)`,
    '-- DO NOT APPLY WITHOUT USER APPROVAL',
  ];

  for (const r of results) {
    const repoId = `${r.id}-repo`;
    sql.push(
      `INSERT OR IGNORE INTO repositories (id, url, author, stars, license, source_type, last_pushed, last_updated) VALUES (${esc(repoId)}, ${esc(r.source)}, ${esc(r.author)}, ${r.stars === null ? 'NULL' : r.stars}, ${esc(r.license)}, 'github', ${esc(r.last_pushed)}, ${esc(today)});`
    );
    sql.push(
      `INSERT OR IGNORE INTO skills (id, repo_id, name, clean_description, what_it_does, best_for, verdict, primary_category, categories, tags, skill_path, quality, status, tested_status, security_status, added, last_reviewed, primary_resource_type, resource_types, primary_capability, work_areas, environments, access_methods, usage_model, model_compatibility, limitations) VALUES (${esc(r.id)}, ${esc(repoId)}, ${esc(r.name)}, ${esc(r.clean_description)}, ${esc(r.what_it_does)}, ${esc(JSON.stringify(r.best_for))}, ${esc(r.verdict)}, ${esc(r.primary_category)}, ${esc(JSON.stringify([r.primary_category]))}, ${esc(JSON.stringify(r.tags))}, ${esc(`d1/${r.id}`)}, 7, 'promising', 0, 'unverified', ${esc(today)}, ${esc(today)}, ${esc(r.primary_resource_type)}, ${esc(JSON.stringify(r.resource_types))}, ${esc(r.primary_capability)}, ${esc(JSON.stringify(r.work_areas))}, ${esc(JSON.stringify(r.environments))}, ${esc(JSON.stringify(r.access_methods))}, ${esc(r.usage_model)}, 'Unknown', ${esc(JSON.stringify(r.limitations))});`
    );
    for (const ac of r.agent_compatibility) {
      sql.push(
        `INSERT OR IGNORE INTO skill_agents (skill_id, agent_name, evidence_level, relation_type) VALUES (${esc(r.id)}, ${esc(ac.agent)}, ${esc(ac.evidence)}, ${esc(ac.relation)});`
      );
    }
    sql.push(
      `INSERT OR IGNORE INTO skills_fts (id, name, clean_description, what_it_does, tags) VALUES (${esc(r.id)}, ${esc(r.name)}, ${esc(r.clean_description)}, ${esc(r.what_it_does)}, ${esc(JSON.stringify(r.tags))});`
    );
  }

  fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
  fs.writeFileSync(OUT_SQL, sql.join('\n') + '\n');
  console.log(`Staged ${results.length} records to ${OUT_SQL} and ${OUT_JSON}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
