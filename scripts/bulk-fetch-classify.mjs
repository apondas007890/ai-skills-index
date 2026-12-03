import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT_DIR } from './skill-parser.mjs';
import { buildFtsReplaceSql, classifyRecord, discoverNestedSkillPaths, isValidSkillMdContent } from './remediate-pilot-70.mjs';
import { fetchGitHubRepoStats } from './sync-github-stats.mjs';

const IN_FILE = path.join(ROOT_DIR, 'data', 'inbox', 'deduped-5k.json');
const OUT_SQL = path.join(ROOT_DIR, 'db', 'migrations', '0011_bulk_ingest.sql');
const OUT_JSON = path.join(ROOT_DIR, 'data', 'inbox', 'bulk-classified.json');

const limitArg = process.argv.find((a) => a.startsWith('--limit='));
const LIMIT = limitArg ? Number(limitArg.split('=')[1]) : Infinity;
const CONCURRENCY = 20;
export const DEFAULT_MAX_NESTED_SKILLS = Number(process.env.MAX_NESTED_SKILLS || 5);

const repoMetaCache = new Map();
let githubRateLimited = false;

async function fetchRepoMeta(owner, repo, fetchImpl = fetch, state = { githubRateLimited }) {
  const key = `${owner}/${repo}`.toLowerCase();
  if (fetchImpl === fetch && repoMetaCache.has(key)) return repoMetaCache.get(key);
  if (state.githubRateLimited) {
    const fallback = { stars: null, license: 'unknown', pushed: '', rateLimited: false, sync_status: 'skipped_rate_limit' };
    if (fetchImpl === fetch) repoMetaCache.set(key, fallback);
    return fallback;
  }

  const stats = await fetchGitHubRepoStats(`https://github.com/${owner}/${repo}`, {
    fetchImpl,
    token: process.env.GITHUB_TOKEN || '',
    timeoutMs: 6000,
  });

  if (stats.rateLimited) {
    state.githubRateLimited = true;
    if (fetchImpl === fetch) githubRateLimited = true;
  }

  const meta = {
    stars: stats.stars,
    license: stats.license,
    pushed: stats.pushed,
    rateLimited: Boolean(stats.rateLimited),
    sync_status: stats.sync_status,
  };
  if (fetchImpl === fetch) repoMetaCache.set(key, meta);
  return meta;
}

async function fetchText(url, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(url, {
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

export async function processItem(item, index, id, options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const state = options.state || { githubRateLimited };
  const maxNestedSkills = options.maxNestedSkills ?? DEFAULT_MAX_NESTED_SKILLS;
  const maxFetchAttempts = options.maxFetchAttempts ?? Math.max(maxNestedSkills * 3, 15);
  let readme = '';
  let skillMd = '';
  let nestedSkills = [];
  let nestedSkillPaths = [];
  let nestedSkillTotalCandidates = 0;
  let nestedSkillUncheckedCandidates = 0;
  let discoveryStatus = 'ok';
  let stars = null;
  let license = 'unknown';
  let lastPushed = '';
  let evidenceUrl = item.url;

  if (item.owner && item.repo) {
    const meta = await fetchRepoMeta(item.owner, item.repo, fetchImpl, state);
    stars = meta.stars;
    license = meta.license;
    lastPushed = meta.pushed;
    if (meta.sync_status === 'skipped_rate_limit') discoveryStatus = 'skipped_rate_limit';
    else if (meta.rateLimited) discoveryStatus = 'rate_limited';

    const baseRaw = `https://raw.githubusercontent.com/${item.owner}/${item.repo}/HEAD`;
    const subPrefix = item.subpath ? `${baseRaw}/${item.subpath}` : baseRaw;
    const [skillText, readmeText] = await Promise.all([
      fetchText(`${subPrefix}/SKILL.md`, fetchImpl),
      fetchText(`${subPrefix}/README.md`, fetchImpl),
    ]);
    skillMd = isValidSkillMdContent(skillText) ? skillText.slice(0, 1800) : '';
    readme = readmeText.slice(0, 2400);
    if (skillMd) evidenceUrl = `${subPrefix}/SKILL.md`;
    else if (readmeText) evidenceUrl = `${subPrefix}/README.md`;

    // If no root SKILL.md, traverse repository tree for nested skills/*/SKILL.md
    if (!skillMd) {
      if (state.githubRateLimited) {
        if (discoveryStatus === 'ok') discoveryStatus = 'skipped_rate_limit';
      } else {
        try {
          const headers = { 'User-Agent': 'SkillAtlas-BulkIngest/1.0' };
          if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
          const treeRes = await fetchImpl(
            `https://api.github.com/repos/${item.owner}/${item.repo}/git/trees/HEAD?recursive=1`,
            { headers, signal: AbortSignal.timeout(6000) }
          );
          if (treeRes.status === 403 || treeRes.status === 429) {
            state.githubRateLimited = true;
            if (fetchImpl === fetch) githubRateLimited = true;
            discoveryStatus = 'rate_limited';
          } else if (treeRes.ok) {
            const treeJson = await treeRes.json();
            const allCandidatePaths = discoverNestedSkillPaths(treeJson.tree || [], item.subpath || '');
            nestedSkillTotalCandidates = allCandidatePaths.length;

            let fetchedCount = 0;
            for (const p of allCandidatePaths) {
              if (nestedSkills.length >= maxNestedSkills || fetchedCount >= maxFetchAttempts) {
                break;
              }
              fetchedCount++;
              const content = (await fetchText(`${baseRaw}/${p}`, fetchImpl)).slice(0, 1800);
              if (isValidSkillMdContent(content)) {
                nestedSkills.push({ path: p, content });
              }
            }
            nestedSkillUncheckedCandidates = allCandidatePaths.length - fetchedCount;
            nestedSkillPaths = nestedSkills.map((n) => n.path);

            if (treeJson.truncated) {
              discoveryStatus = 'tree_truncated';
            } else if (nestedSkillUncheckedCandidates > 0) {
              discoveryStatus = 'potentially_capped';
            }
            if (nestedSkills.length > 0) {
              evidenceUrl = `${baseRaw}/${nestedSkills[0].path}`;
            }
          }
        } catch {
          if (discoveryStatus === 'ok') discoveryStatus = 'fetch_error';
        }
      }
    }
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
    nested_skills: nestedSkills,
  });

  return {
    ...classified,
    source: item.url,
    author: item.owner || 'community',
    stars,
    license,
    last_pushed: lastPushed,
    nested_skill_paths: nestedSkillPaths,
    nested_skill_total_candidates: nestedSkillTotalCandidates,
    nested_skill_valid_fetched: nestedSkills.length,
    nested_skill_unchecked_candidates: nestedSkillUncheckedCandidates,
    discovery_status: discoveryStatus,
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
  const sqlText = buildBulkIngestSql(results, today);

  fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
  fs.writeFileSync(OUT_SQL, sqlText);
  console.log(`Staged ${results.length} records to ${OUT_SQL} and ${OUT_JSON}`);
}

export function buildBulkIngestSql(results, today = new Date().toISOString().slice(0, 10)) {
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
    const seenAgents = new Set();
    for (const ac of r.agent_compatibility) {
      if (!ac?.agent || seenAgents.has(ac.agent)) continue;
      seenAgents.add(ac.agent);
      sql.push(
        `INSERT INTO skill_agents (skill_id, agent_name, evidence_level, relation_type) VALUES (${esc(r.id)}, ${esc(ac.agent)}, ${esc(ac.evidence)}, ${esc(ac.relation)}) ON CONFLICT(skill_id, agent_name) DO UPDATE SET evidence_level=excluded.evidence_level, relation_type=excluded.relation_type WHERE (skill_agents.relation_type != 'not_applicable' OR excluded.evidence_level = 'tested') AND ((excluded.relation_type = 'not_applicable' AND skill_agents.evidence_level != 'tested' AND skill_agents.relation_type != 'not_applicable') OR (CASE excluded.evidence_level WHEN 'tested' THEN 4 WHEN 'officially_supported' THEN 3 WHEN 'declared_by_author' THEN 2 WHEN 'format_compatible' THEN 1 ELSE 0 END) > (CASE skill_agents.evidence_level WHEN 'tested' THEN 4 WHEN 'officially_supported' THEN 3 WHEN 'declared_by_author' THEN 2 WHEN 'format_compatible' THEN 1 ELSE 0 END));`
      );
    }
    sql.push(...buildFtsReplaceSql(r.id));
  }

  return sql.join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
