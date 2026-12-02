import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT_DIR } from './skill-parser.mjs';

export function normalizeLicense(spdxId) {
  const val = String(spdxId ?? '').trim();
  if (!val || /^(?:NOASSERTION|NONE|UNKNOWN)$/i.test(val)) {
    return 'unknown';
  }
  return val;
}

export function classifySourceUrl(sourceUrl) {
  const raw = String(sourceUrl ?? '').trim();
  if (!raw) {
    return { kind: 'invalid_url', url: raw };
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return { kind: 'invalid_url', url: raw };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { kind: 'invalid_url', url: raw };
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    return { kind: 'non_github', url: raw };
  }
  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts.length === 0) {
    return { kind: 'invalid_url', url: raw };
  }
  if (parts.length === 1) {
    return { kind: 'github_owner_only', owner: parts[0], url: raw };
  }
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');
  if (!repo) {
    return { kind: 'github_owner_only', owner, url: raw };
  }
  return {
    kind: 'github_repo',
    owner,
    repo,
    apiTarget: `${owner}/${repo}`,
    canonicalRepoUrl: `https://github.com/${owner}/${repo}`,
    url: raw,
  };
}

function getHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return v;
  }
  return null;
}

function parseRateLimitMeta(res) {
  const remaining = getHeader(res.headers, 'x-ratelimit-remaining');
  const reset = getHeader(res.headers, 'x-ratelimit-reset');
  const retryAfter = getHeader(res.headers, 'retry-after');
  const parseNum = (v) => (v !== null && String(v).trim() !== '' ? Number(v) : null);
  return {
    remaining: parseNum(remaining),
    reset: parseNum(reset),
    retryAfter: parseNum(retryAfter),
  };
}

export async function fetchGitHubRepoStats(sourceUrl, options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const token = options.token ?? (process.env.GITHUB_TOKEN || '');
  const timeoutMs = options.timeoutMs ?? 6000;

  const classified = classifySourceUrl(sourceUrl);
  if (classified.kind === 'non_github') {
    return {
      sync_status: 'non_github',
      url_kind: classified.kind,
      stars: null,
      license: 'unknown',
      pushed: '',
      canonical_url: null,
      rateLimited: false,
    };
  }
  if (classified.kind === 'github_owner_only') {
    return {
      sync_status: 'owner_only_url',
      url_kind: classified.kind,
      stars: null,
      license: 'unknown',
      pushed: '',
      canonical_url: null,
      rateLimited: false,
    };
  }
  if (classified.kind === 'invalid_url') {
    return {
      sync_status: 'invalid_url',
      url_kind: classified.kind,
      stars: null,
      license: 'unknown',
      pushed: '',
      canonical_url: null,
      rateLimited: false,
    };
  }

  const headers = {
    'User-Agent': 'SkillAtlas-Sync/1.0',
    Accept: 'application/vnd.github+json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetchImpl(`https://api.github.com/repos/${classified.apiTarget}`, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    return {
      sync_status: 'network_error',
      url_kind: classified.kind,
      apiTarget: classified.apiTarget,
      stars: null,
      license: 'unknown',
      pushed: '',
      canonical_url: null,
      rateLimited: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  const rateLimit = parseRateLimitMeta(res);

  if (res.status === 404 || res.status === 410) {
    return {
      sync_status: 'not_found',
      url_kind: classified.kind,
      apiTarget: classified.apiTarget,
      httpStatus: res.status,
      stars: null,
      license: 'unknown',
      pushed: '',
      canonical_url: null,
      rateLimited: false,
    };
  }

  if (res.status === 429) {
    return {
      sync_status: 'rate_limited',
      url_kind: classified.kind,
      apiTarget: classified.apiTarget,
      httpStatus: res.status,
      rateLimit,
      stars: null,
      license: 'unknown',
      pushed: '',
      canonical_url: null,
      rateLimited: true,
    };
  }

  if (res.status === 403) {
    let bodyText = '';
    try {
      bodyText = typeof res.text === 'function' ? await res.text() : '';
    } catch {}
    const isRateLimit =
      rateLimit.remaining === 0 ||
      rateLimit.retryAfter !== null ||
      /rate limit/i.test(bodyText);
    return {
      sync_status: isRateLimit ? 'rate_limited' : 'forbidden',
      url_kind: classified.kind,
      apiTarget: classified.apiTarget,
      httpStatus: res.status,
      rateLimit,
      stars: null,
      license: 'unknown',
      pushed: '',
      canonical_url: null,
      rateLimited: isRateLimit,
    };
  }

  if (!res.ok) {
    return {
      sync_status: 'http_error',
      url_kind: classified.kind,
      apiTarget: classified.apiTarget,
      httpStatus: res.status,
      stars: null,
      license: 'unknown',
      pushed: '',
      canonical_url: null,
      rateLimited: false,
    };
  }

  const data = await res.json();
  const stars = typeof data.stargazers_count === 'number' ? data.stargazers_count : null;
  const license = normalizeLicense(data.license?.spdx_id);
  const pushed = data.pushed_at ? String(data.pushed_at).slice(0, 10) : '';
  const canonicalHtml = data.html_url
    ? String(data.html_url).replace(/\/+$/, '')
    : data.full_name
      ? `https://github.com/${data.full_name}`
      : classified.canonicalRepoUrl;
  const isRedirected = canonicalHtml.toLowerCase() !== classified.canonicalRepoUrl.toLowerCase();

  return {
    sync_status: isRedirected ? 'redirected' : 'ok',
    url_kind: classified.kind,
    apiTarget: classified.apiTarget,
    rateLimit,
    stars,
    license,
    pushed,
    canonical_url: isRedirected ? canonicalHtml : null,
    rateLimited: false,
  };
}

export function loadRepoSnapshot(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const trimmed = raw.trim();
  const jsonStart = trimmed.indexOf('[');
  const parsed = JSON.parse(trimmed.startsWith('{') ? trimmed : jsonStart >= 0 ? trimmed.slice(jsonStart) : trimmed);

  let rows = [];
  if (Array.isArray(parsed) && parsed[0]?.results) {
    rows = parsed[0].results;
  } else if (Array.isArray(parsed)) {
    rows = parsed;
  } else if (Array.isArray(parsed?.repositories)) {
    rows = parsed.repositories;
  }

  const byRepoId = new Map();
  for (const r of rows) {
    const repoId = r.repo_id || r.id;
    const url = r.repo_url || r.url;
    if (!repoId || !url || byRepoId.has(repoId)) continue;
    byRepoId.set(repoId, {
      id: repoId,
      url: String(url).trim(),
      stars: r.repo_stars ?? r.stars ?? null,
      license: r.repo_license ?? r.license ?? 'unknown',
      last_pushed: r.repo_last_pushed ?? r.last_pushed ?? '',
    });
  }
  return Array.from(byRepoId.values());
}

export function buildRepoSyncPlan(repoRows, syncResults, options = {}) {
  const today = options.today || new Date().toISOString().slice(0, 10);
  const existingUrlToId = new Map();
  for (const row of repoRows) {
    existingUrlToId.set(String(row.url || '').trim().toLowerCase().replace(/\/+$/, ''), row.id);
  }
  const claimedCanonicalUrls = new Set();

  return repoRows.map((row, idx) => {
    const res = syncResults[idx] || { sync_status: 'network_error', stars: null, license: 'unknown', pushed: '', canonical_url: null };
    const nextStars = res.stars !== null && res.stars !== undefined ? res.stars : row.stars ?? null;
    const existingLicense = row.license || 'unknown';
    const nextLicense =
      res.license && res.license !== 'unknown' ? res.license : existingLicense;
    const nextPushed = res.pushed || row.last_pushed || '';

    let canonicalProposal = null;
    let redirectCollision = false;
    let collisionRepoId = null;

    if (res.sync_status === 'redirected' && res.canonical_url) {
      const normCanon = res.canonical_url.toLowerCase().replace(/\/+$/, '');
      const ownerId = existingUrlToId.get(normCanon);
      if ((ownerId && ownerId !== row.id) || claimedCanonicalUrls.has(normCanon)) {
        redirectCollision = true;
        collisionRepoId = ownerId || 'batch_duplicate';
      } else {
        canonicalProposal = res.canonical_url;
        claimedCanonicalUrls.add(normCanon);
      }
    }

    return {
      repo_id: row.id,
      current_url: row.url,
      sync_status: res.sync_status,
      stars_before: row.stars ?? null,
      stars_after: nextStars,
      license_before: existingLicense,
      license_after: nextLicense,
      last_pushed_before: row.last_pushed || '',
      last_pushed_after: nextPushed,
      canonical_url_proposal: canonicalProposal,
      redirect_collision: redirectCollision,
      collision_repo_id: collisionRepoId,
      rate_limit: res.rateLimit || null,
      http_status: res.httpStatus ?? null,
      last_updated: today,
    };
  });
}

export function buildRepoSyncSql(planItems, options = {}) {
  const esc = (s) => `'${String(s ?? '').replace(/'/g, "''")}'`;
  const includeCanonicalUpdates = Boolean(options.includeCanonicalUpdates);
  const lines = [
    '-- Dry-run GitHub Repository Metadata Sync SQL',
    '-- DO NOT APPLY WITHOUT USER APPROVAL',
  ];

  for (const item of planItems) {
    const hasMetaChange =
      item.stars_after !== item.stars_before ||
      item.license_after !== item.license_before ||
      item.last_pushed_after !== item.last_pushed_before;

    if (hasMetaChange) {
      const starsSql = item.stars_after === null ? 'NULL' : String(Math.trunc(Number(item.stars_after)));
      lines.push(
        `UPDATE repositories SET stars=COALESCE(${starsSql}, stars), license=CASE WHEN ${esc(item.license_after)} != 'unknown' THEN ${esc(item.license_after)} ELSE license END, last_pushed=CASE WHEN ${esc(item.last_pushed_after)} != '' THEN ${esc(item.last_pushed_after)} ELSE last_pushed END, last_updated=${esc(item.last_updated)} WHERE id=${esc(item.repo_id)};`
      );
    }

    if (item.redirect_collision) {
      lines.push(
        `-- SKIPPED canonical URL update for ${item.repo_id}: collision with ${item.collision_repo_id}`
      );
    } else if (includeCanonicalUpdates && item.canonical_url_proposal) {
      lines.push(
        `UPDATE repositories SET url=${esc(item.canonical_url_proposal)}, last_updated=${esc(item.last_updated)} WHERE id=${esc(item.repo_id)};`
      );
    }
  }

  return lines.join('\n') + '\n';
}

export async function syncRepositories(repoRows, options = {}) {
  const results = [];
  let rateLimited = false;
  for (const row of repoRows) {
    if (rateLimited) {
      results.push({
        sync_status: 'skipped_rate_limit',
        stars: null,
        license: 'unknown',
        pushed: '',
        canonical_url: null,
        rateLimit: null,
        rateLimited: false,
      });
      continue;
    }
    const res = await fetchGitHubRepoStats(row.url, options);
    results.push(res);
    if (res.rateLimited) {
      rateLimited = true;
    }
  }
  return results;
}

async function main() {
  const snapshotArg = process.argv.find((a) => a.startsWith('--snapshot='));
  const outSqlArg = process.argv.find((a) => a.startsWith('--out-sql='));
  const outJsonArg = process.argv.find((a) => a.startsWith('--out-json='));
  if (!snapshotArg) {
    console.error('Usage: node scripts/sync-github-stats.mjs --snapshot=<path.json> [--out-json=<preview.json>] [--out-sql=<preview.sql>] [--limit=N]');
    process.exit(1);
  }
  const limitArg = process.argv.find((a) => a.startsWith('--limit='));
  const limit = limitArg ? Number(limitArg.split('=')[1]) : Infinity;

  const repoRows = loadRepoSnapshot(path.resolve(ROOT_DIR, snapshotArg.split('=')[1])).slice(0, limit);
  const results = await syncRepositories(repoRows);
  const plan = buildRepoSyncPlan(repoRows, results);
  const sql = buildRepoSyncSql(plan);

  if (outJsonArg) {
    fs.writeFileSync(path.resolve(ROOT_DIR, outJsonArg.split('=')[1]), JSON.stringify(plan, null, 2) + '\n');
  }
  if (outSqlArg) {
    fs.writeFileSync(path.resolve(ROOT_DIR, outSqlArg.split('=')[1]), sql);
  }
  console.log(JSON.stringify({ processed: plan.length }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
