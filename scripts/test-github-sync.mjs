import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROOT_DIR } from './skill-parser.mjs';

// 1. Verify importing sync-github-stats.mjs and bulk-fetch-classify.mjs has zero live fetch side effects
let globalFetchCalledOnImport = false;
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => {
  globalFetchCalledOnImport = true;
  throw new Error('Import must not call fetch');
};
const {
  buildRepoSyncPlan,
  buildRepoSyncSql,
  classifySourceUrl,
  fetchGitHubRepoStats,
  normalizeLicense,
  syncRepositories,
} = await import('./sync-github-stats.mjs');
const { processItem } = await import('./bulk-fetch-classify.mjs');
globalThis.fetch = originalFetch;
assert.equal(globalFetchCalledOnImport, false, 'Importing sync helpers must not execute live requests');

const makeRes = (status, body, headers = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: new Headers(headers),
  json: async () => body,
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
});

// 2. URL classification & /tree/ normalization
assert.deepEqual(classifySourceUrl('https://github.com/owner/repo/tree/main/skills/foo'), {
  kind: 'github_repo',
  owner: 'owner',
  repo: 'repo',
  apiTarget: 'owner/repo',
  canonicalRepoUrl: 'https://github.com/owner/repo',
  url: 'https://github.com/owner/repo/tree/main/skills/foo',
});
assert.equal(classifySourceUrl('https://github.com/0x-Professor').kind, 'github_owner_only');
assert.equal(classifySourceUrl('https://mcpmarket.com/server/spicy-api-skills').kind, 'non_github');
assert.equal(classifySourceUrl('not-a-url').kind, 'invalid_url');

// 3. License normalization
assert.equal(normalizeLicense('MIT'), 'MIT');
assert.equal(normalizeLicense('NOASSERTION'), 'unknown');
assert.equal(normalizeLicense('NONE'), 'unknown');
assert.equal(normalizeLicense(null), 'unknown');

// 4. Successful 200 fetch + optional token authentication
let seenAuthHeader = null;
const okRes = await fetchGitHubRepoStats('https://github.com/owner/repo/tree/main/sub', {
  token: 'test-tok-123',
  fetchImpl: async (url, init) => {
    assert.equal(url, 'https://api.github.com/repos/owner/repo');
    seenAuthHeader = init.headers.Authorization;
    return makeRes(
      200,
      {
        stargazers_count: 1234,
        license: { spdx_id: 'Apache-2.0' },
        pushed_at: '2026-12-01T10:00:00Z',
        html_url: 'https://github.com/owner/repo',
      },
      { 'x-ratelimit-remaining': '4999' }
    );
  },
});
assert.equal(seenAuthHeader, 'Bearer test-tok-123');
assert.equal(okRes.sync_status, 'ok');
assert.equal(okRes.stars, 1234);
assert.equal(okRes.license, 'Apache-2.0');
assert.equal(okRes.pushed, '2026-12-01');

// 5. Missing license & NOASSERTION -> lowercase 'unknown', no auth header when token empty
let sawAuthWhenEmpty = true;
const noAssertRes = await fetchGitHubRepoStats('https://github.com/owner/noassert', {
  token: '',
  fetchImpl: async (_url, init) => {
    sawAuthWhenEmpty = 'Authorization' in init.headers;
    return makeRes(200, {
      stargazers_count: 5,
      license: { spdx_id: 'NOASSERTION' },
      pushed_at: '2026-11-01T00:00:00Z',
      html_url: 'https://github.com/owner/noassert',
    });
  },
});
assert.equal(sawAuthWhenEmpty, false);
assert.equal(noAssertRes.license, 'unknown');

// 6. Redirect detection -> sync_status: 'redirected' + canonical_url recorded
const redirectRes = await fetchGitHubRepoStats('https://github.com/OldOrg/OldRepo', {
  fetchImpl: async () =>
    makeRes(200, {
      stargazers_count: 59000,
      license: { spdx_id: 'MIT' },
      pushed_at: '2026-12-01T00:00:00Z',
      html_url: 'https://github.com/NewOrg/NewRepo',
    }),
});
assert.equal(redirectRes.sync_status, 'redirected');
assert.equal(redirectRes.canonical_url, 'https://github.com/NewOrg/NewRepo');

// 7. 404 and 410 -> 'not_found'
for (const code of [404, 410]) {
  const nf = await fetchGitHubRepoStats('https://github.com/owner/gone', {
    fetchImpl: async () => makeRes(code, { message: 'Not Found' }),
  });
  assert.equal(nf.sync_status, 'not_found');
  assert.equal(nf.rateLimited, false);
}

// 8. 403 rate limit vs 403 permissions restriction
const rl403 = await fetchGitHubRepoStats('https://github.com/owner/repo', {
  fetchImpl: async () =>
    makeRes(
      403,
      { message: 'API rate limit exceeded' },
      { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1764680000' }
    ),
});
assert.equal(rl403.sync_status, 'rate_limited');
assert.equal(rl403.rateLimited, true);
assert.equal(rl403.rateLimit.remaining, 0);

const perm403 = await fetchGitHubRepoStats('https://github.com/owner/private-or-blocked', {
  fetchImpl: async () =>
    makeRes(
      403,
      { message: 'Repository access blocked' },
      { 'x-ratelimit-remaining': '45' }
    ),
});
assert.equal(perm403.sync_status, 'forbidden');
assert.equal(perm403.rateLimited, false);

// 9. 429 with rate-limit metadata
const rl429 = await fetchGitHubRepoStats('https://github.com/owner/repo', {
  fetchImpl: async () =>
    makeRes(
      429,
      { message: 'Too Many Requests' },
      { 'retry-after': '60', 'x-ratelimit-reset': '1764680100' }
    ),
});
assert.equal(rl429.sync_status, 'rate_limited');
assert.equal(rl429.rateLimited, true);
assert.equal(rl429.rateLimit.retryAfter, 60);
assert.equal(rl429.rateLimit.reset, 1764680100);

// 10. Owner-only and non-GitHub URLs never call fetchImpl
let nonRepoFetchCalled = false;
const ownerOnlyRes = await fetchGitHubRepoStats('https://github.com/0x-Professor', {
  fetchImpl: async () => {
    nonRepoFetchCalled = true;
    return makeRes(200, {});
  },
});
const nonGhRes = await fetchGitHubRepoStats('https://mcpmarket.com/server/spicy-api-skills', {
  fetchImpl: async () => {
    nonRepoFetchCalled = true;
    return makeRes(200, {});
  },
});
assert.equal(nonRepoFetchCalled, false);
assert.equal(ownerOnlyRes.sync_status, 'owner_only_url');
assert.equal(nonGhRes.sync_status, 'non_github');

// 11. Network error
const netErrRes = await fetchGitHubRepoStats('https://github.com/owner/repo', {
  fetchImpl: async () => {
    throw new Error('ECONNRESET');
  },
});
assert.equal(netErrRes.sync_status, 'network_error');

// 12. Metadata preservation, canonical URL collision detection, SQL quote escaping, and local SQLite execution
const repoRows = [
  { id: 'repo-existing-ok', url: 'https://github.com/NewOrg/NewRepo', stars: 42, license: 'MIT', last_pushed: '2026-10-01' },
  { id: 'repo-redirect-dup', url: 'https://github.com/OldOrg/OldRepo', stars: null, license: 'unknown', last_pushed: '' },
  { id: 'repo-redirect-safe', url: "https://github.com/O'Brien/OldTool", stars: null, license: 'unknown', last_pushed: '' },
  { id: 'repo-not-found', url: 'https://github.com/owner/gone', stars: 99, license: 'BSD-3-Clause', last_pushed: '2026-09-15' },
];
const syncResults = [
  // Missing incoming values must NOT overwrite existing valid stars/license/last_pushed
  { sync_status: 'network_error', stars: null, license: 'unknown', pushed: '', canonical_url: null },
  // Redirects to already-existing NewOrg/NewRepo -> collision!
  { sync_status: 'redirected', stars: 59000, license: 'MIT', pushed: '2026-12-01', canonical_url: 'https://github.com/NewOrg/NewRepo' },
  // Redirects safely to a non-colliding canonical URL with single quote
  { sync_status: 'redirected', stars: 15, license: 'Apache-2.0', pushed: '2026-12-02', canonical_url: "https://github.com/O'Brien/NewTool" },
  // 404 preserves existing metadata
  { sync_status: 'not_found', stars: null, license: 'unknown', pushed: '', canonical_url: null },
];

const plan = buildRepoSyncPlan(repoRows, syncResults, { today: '2026-12-02' });
assert.equal(plan[0].stars_after, 42);
assert.equal(plan[0].license_after, 'MIT');
assert.equal(plan[0].last_pushed_after, '2026-10-01');
assert.equal(plan[1].redirect_collision, true);
assert.equal(plan[1].collision_repo_id, 'repo-existing-ok');
assert.equal(plan[1].canonical_url_proposal, null);
assert.equal(plan[2].redirect_collision, false);
assert.equal(plan[2].canonical_url_proposal, "https://github.com/O'Brien/NewTool");
assert.equal(plan[3].stars_after, 99);
assert.equal(plan[3].license_after, 'BSD-3-Clause');

// Default dry-run SQL does not update URLs automatically
const defaultSql = buildRepoSyncSql(plan);
assert.equal(defaultSql.includes("SET url='https://github.com/O''Brien/NewTool'"), false);

// Explicit canonical update SQL escapes quotes and skips colliding URLs
const canonSql = buildRepoSyncSql(plan, { includeCanonicalUpdates: true });
assert.ok(canonSql.includes('-- SKIPPED canonical URL update for repo-redirect-dup: collision with repo-existing-ok'));
assert.ok(canonSql.includes("SET url='https://github.com/O''Brien/NewTool'"));

const db = new DatabaseSync(':memory:');
db.exec(fs.readFileSync(path.join(ROOT_DIR, 'db', 'schema.sql'), 'utf8'));
for (const r of repoRows) {
  db.prepare(
    'INSERT INTO repositories (id, url, author, stars, license, source_type, last_pushed, last_updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(r.id, r.url, 'author', r.stars, r.license, 'github', r.last_pushed, '2026-11-27');
}
db.exec(canonSql);
const updatedSafe = db.prepare('SELECT url, stars, license, last_pushed FROM repositories WHERE id = ?').get('repo-redirect-safe');
assert.equal(updatedSafe.url, "https://github.com/O'Brien/NewTool");
assert.equal(updatedSafe.stars, 15);
assert.equal(updatedSafe.license, 'Apache-2.0');

const preservedNotFound = db.prepare('SELECT stars, license, last_pushed FROM repositories WHERE id = ?').get('repo-not-found');
assert.equal(preservedNotFound.stars, 99);
assert.equal(preservedNotFound.license, 'BSD-3-Clause');
assert.equal(preservedNotFound.last_pushed, '2026-09-15');

// 13. Empty X-RateLimit-Remaining header must be treated as missing (null), not 0
const emptyHeader403 = await fetchGitHubRepoStats('https://github.com/owner/empty-hdr', {
  fetchImpl: async () =>
    makeRes(
      403,
      { message: 'Repository access blocked' },
      { 'x-ratelimit-remaining': '' }
    ),
});
assert.equal(emptyHeader403.rateLimit.remaining, null);
assert.equal(emptyHeader403.sync_status, 'forbidden');
assert.equal(emptyHeader403.rateLimited, false);

// 14. rate_limit and http_status survive buildRepoSyncPlan + JSON serialization
const rlPlan = buildRepoSyncPlan(
  [{ id: 'r1', url: 'https://github.com/org/r1', stars: null, license: 'unknown', last_pushed: '' }],
  [rl429],
  { today: '2026-12-02' }
);
const roundTripped = JSON.parse(JSON.stringify(rlPlan));
assert.equal(roundTripped[0].http_status, 429);
assert.deepEqual(roundTripped[0].rate_limit, { remaining: null, reset: 1764680100, retryAfter: 60 });

// 15. syncRepositories stops after rate limit, marks remaining as skipped_rate_limit,
//     and does NOT stop on ordinary 403 forbidden
const callOrder = [];
const batchRows = [
  { id: 'b1', url: 'https://github.com/org/ok-first' },
  { id: 'b2', url: 'https://github.com/org/forbidden-second' },
  { id: 'b3', url: 'https://github.com/org/ratelimited-third' },
  { id: 'b4', url: 'https://github.com/org/unattempted-fourth' },
];
const batchResults = await syncRepositories(batchRows, {
  fetchImpl: async (url) => {
    callOrder.push(url);
    if (url.endsWith('/ok-first')) {
      return makeRes(200, { stargazers_count: 11, license: { spdx_id: 'MIT' }, pushed_at: '2026-12-01T00:00:00Z', html_url: 'https://github.com/org/ok-first' });
    }
    if (url.endsWith('/forbidden-second')) {
      return makeRes(403, { message: 'Repository access blocked' }, { 'x-ratelimit-remaining': '40' });
    }
    if (url.endsWith('/ratelimited-third')) {
      return makeRes(429, { message: 'Too Many Requests' }, { 'retry-after': '30', 'x-ratelimit-reset': '1764680200' });
    }
    throw new Error(`Should not have fetched ${url}`);
  },
});
assert.equal(callOrder.length, 3, 'Must stop after rate limit and never call fetch for b4');
assert.equal(batchResults[0].sync_status, 'ok');
assert.equal(batchResults[0].stars, 11);
assert.equal(batchResults[1].sync_status, 'forbidden');
assert.equal(batchResults[2].sync_status, 'rate_limited');
assert.equal(batchResults[2].rateLimit.retryAfter, 30);
assert.equal(batchResults[3].sync_status, 'skipped_rate_limit');

// 16. bulk-fetch-classify processItem marks subsequent items as skipped_rate_limit when state.githubRateLimited is set
const bulkState = { githubRateLimited: false };
const bulkRl1 = await processItem(
  { name: 'RL1', url: 'https://github.com/org/rl1', owner: 'org', repo: 'rl1' },
  0,
  'org-rl1',
  {
    state: bulkState,
    fetchImpl: async (url) => {
      if (url.includes('api.github.com')) return makeRes(429, {}, { 'retry-after': '45' });
      return makeRes(404, '');
    },
  }
);
const bulkRl2 = await processItem(
  { name: 'RL2', url: 'https://github.com/org/rl2', owner: 'org', repo: 'rl2' },
  1,
  'org-rl2',
  {
    state: bulkState,
    fetchImpl: async (url) => {
      if (url.includes('api.github.com')) throw new Error('Must not call API when already rate-limited');
      return makeRes(404, '');
    },
  }
);
assert.equal(bulkRl1.discovery_status, 'rate_limited');
assert.equal(bulkRl2.discovery_status, 'skipped_rate_limit');

console.log('All GitHub metadata sync tests passed.');
