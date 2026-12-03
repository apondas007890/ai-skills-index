const SITE_ORIGIN = 'https://skillatlas.apondas007890.workers.dev';
const CACHE_VERSION = 'v1';

function buildEdgeCacheKey(reqUrl, cacheVersion = CACHE_VERSION) {
  const cacheUrl = new URL(reqUrl.toString());
  cacheUrl.searchParams.set('__cv', cacheVersion);
  return new Request(cacheUrl.toString(), { method: 'GET' });
}

async function withEdgeCache(request, reqUrl, ctx, env, ttlSeconds, swrSeconds, handler) {
  const cache = env?.EDGE_CACHE || (typeof caches !== 'undefined' ? caches.default : null);
  const cacheVersion = env?.CACHE_VERSION || CACHE_VERSION;
  const cacheKey = cache ? buildEdgeCacheKey(reqUrl, cacheVersion) : null;

  if (cache && cacheKey && request.method === 'GET') {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return new Response(cached.body, cached);
    }
  }

  const res = await handler();
  if (res.status === 200) {
    const headers = new Headers(res.headers);
    headers.set('Cache-Control', `public, max-age=${ttlSeconds}, stale-while-revalidate=${swrSeconds}`);
    const cacheable = new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
    if (cache && cacheKey && request.method === 'GET') {
      const putPromise = cache.put(cacheKey, cacheable.clone());
      if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(putPromise);
      } else {
        await putPromise;
      }
    }
    return cacheable;
  }

  return res;
}

const CATEGORY_IDS = [
  'coding',
  'agents',
  'mcp',
  'security',
  'devops',
  'design',
  'automation',
  'research',
  'image-video',
  'youtube',
  'audio-music',
  'business',
  'productivity',
  'other',
];

function safeParseJson(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'of', 'in', 'on', 'at', 'for', 'to', 'with', 'and', 'or', 'is', 'are',
  'my', 'your', 'our', 'this', 'that', 'from', 'by', 'as', 'into', 'how', 'can', 'i',
  'me', 'want', 'work', 'mess', 'slow', 'unfamiliar', 'problems', 'issues', 'things', 'way',
  'help', 'find', 'fix', 'make', 'create', 'build', 'improve', 'generate', 'organize',
  'analyze', 'automate', 'good', 'best', 'large', 'tasks', 'application', 'applications',
  'app', 'project', 'code', 'need', 'using', 'looking', 'something', 'tool', 'tools',
  'skill', 'skills', 'resource', 'resources', 'ai', 'agent', 'agents',
]);

const INTENT_SYNONYMS = {
  sql: ['database', 'postgres', 'sqlite', 'query', 'analytics'],
  postgresql: ['postgres', 'sql', 'database'],
  databases: ['sql', 'postgres', 'sqlite', 'database', 'neon'],
  queries: ['sql', 'database', 'query', 'postgres'],
  meeting: ['notes', 'summary', 'transcript', 'obsidian'],
  notes: ['markdown', 'obsidian', 'notion', 'knowledge', 'docs'],
  security: ['audit', 'vulnerability', 'appsec', 'scanner', 'owasp'],
  review: ['code-review', 'audit', 'critique', 'lint'],
  react: ['frontend', 'nextjs', 'ui', 'component', 'typescript'],
  components: ['react', 'ui', 'design', 'tailwind'],
  accessibility: ['a11y', 'wcag', 'audit', 'ui', 'design'],
  presentations: ['pptx', 'slides', 'deck', 'marp'],
  plan: ['planning', 'workflow', 'roadmap', 'spec'],
  planning: ['plan', 'workflow', 'files', 'spec'],
  browser: ['playwright', 'puppeteer', 'automation', 'scrape'],
  test: ['testing', 'tdd', 'qa', 'playwright', 'e2e', 'jest', 'vitest'],
  testing: ['test', 'tdd', 'qa', 'playwright', 'e2e'],
  binaries: ['reverse', 'binary', 'native', 'disassemble', 'android'],
  api: ['rest', 'graphql', 'openapi', 'endpoint', 'docs'],
  rest: ['api', 'openapi', 'endpoint', 'backend'],
  documentation: ['docs', 'readme', 'markdown', 'openapi'],
  css: ['tailwind', 'ui', 'design', 'layout', 'styling'],
};

function tokenizeQuery(raw) {
  const all = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const meaningful = all.filter((t) => !STOP_WORDS.has(t));
  return meaningful.length > 0 ? meaningful : all;
}

function computeMatchReason(skill, rawQuery) {
  const tokens = tokenizeQuery(rawQuery);
  if (tokens.length === 0) return undefined;

  const nameLower = skill.name.toLowerCase();
  const descLower = skill.clean_description.toLowerCase();
  const whatLower = (skill.what_it_does || '').toLowerCase();

  for (const token of tokens) {
    if (nameLower.includes(token)) {
      return `Matched in name: "${skill.name}"`;
    }
    if ((skill.primary_resource_type || '').toLowerCase().includes(token)) {
      return `Matched resource type: ${skill.primary_resource_type}`;
    }
    if ((skill.primary_capability || '').toLowerCase().includes(token)) {
      return `Matched capability: ${skill.primary_capability}`;
    }
    const matchedArea = (skill.work_areas || []).find((w) => w.toLowerCase().includes(token));
    if (matchedArea) {
      return `Matched work area: ${matchedArea}`;
    }
    const matchedTag = skill.tags.find((t) => t.toLowerCase().includes(token));
    if (matchedTag) {
      return `Matched tag #${matchedTag}`;
    }
    const descIdx = descLower.indexOf(token);
    if (descIdx !== -1) {
      const start = Math.max(0, descIdx - 24);
      const end = Math.min(skill.clean_description.length, descIdx + token.length + 40);
      const snippet = skill.clean_description.slice(start, end).trim();
      return `Matched in description: "...${snippet}..."`;
    }
    if (whatLower.includes(token)) {
      return `Matched in capabilities`;
    }
  }

  // Only claim intent match when an explicit synonym rule matched
  for (const token of tokens) {
    const syns = INTENT_SYNONYMS[token] || [];
    for (const syn of syns) {
      if (
        nameLower.includes(syn) ||
        descLower.includes(syn) ||
        whatLower.includes(syn) ||
        skill.tags.some((t) => t.toLowerCase().includes(syn))
      ) {
        return `Matched intent: "${token}" → "${syn}"`;
      }
    }
  }

  return `Matched via stemmed search for "${rawQuery.trim()}"`;
}

function parseAgentCompatibility(rawPairs, fallbackAgents) {
  if (rawPairs) {
    const items = [];
    for (const entry of String(rawPairs).split('||')) {
      const [agent, evidence, relation] = entry.split('::');
      if (agent) {
        items.push({
          agent: agent.trim(),
          evidence: (evidence || 'unknown').trim(),
          relation: (relation || 'unknown').trim(),
        });
      }
    }
    if (items.length > 0) return items;
  }
  return fallbackAgents.map((agent) => ({
    agent,
    evidence: 'unknown',
    relation: 'unknown',
  }));
}

function formatSkillRow(row, rawQuery = '') {
  const fallbackAgents = row.agents ? String(row.agents).split(',').filter(Boolean) : [];
  const agentCompatibility = parseAgentCompatibility(row.agent_pairs, fallbackAgents);
  const compatibleAgents = row.agent_pairs
    ? agentCompatibility
        .filter((a) => a.relation !== 'not_applicable' && a.evidence !== 'not_applicable')
        .map((a) => a.agent)
    : fallbackAgents;
  const skill = {
    id: row.id,
    name: row.name,
    source: row.repo_url,
    author: row.author,
    stars: row.stars ?? null,
    license: row.license || 'unknown',
    source_type: row.source_type || 'github',
    last_pushed: row.last_pushed || '',
    description: row.clean_description,
    clean_description: row.clean_description,
    what_it_does: row.what_it_does || '',
    best_for: safeParseJson(row.best_for, []),
    verdict: row.verdict || '',
    limitations: safeParseJson(row.limitations, []),
    risk: '',
    installation: '',
    notes: '',
    primary_category: row.primary_category,
    categories: safeParseJson(row.categories, []),
    tags: safeParseJson(row.tags, []),
    compatible_agents: compatibleAgents,
    agent_compatibility: parseAgentCompatibility(row.agent_pairs, compatibleAgents),
    primary_resource_type: row.primary_resource_type || '',
    resource_types: safeParseJson(row.resource_types, []),
    primary_capability: row.primary_capability || '',
    work_areas: safeParseJson(row.work_areas, []),
    environments: safeParseJson(row.environments, []),
    access_methods: safeParseJson(row.access_methods, []),
    usage_model: row.usage_model || '',
    model_compatibility: row.model_compatibility || 'Unknown',
    related_skills: [],
    quality: row.quality,
    status: row.status,
    tested: Boolean(row.tested_status),
    featured: false,
    security: row.security_status || 'unverified',
    security_status: row.security_status || 'unverified',
    skill_path: row.skill_path,
    added: row.added,
    last_reviewed: row.last_reviewed,
  };

  const matchReason = computeMatchReason(skill, rawQuery);
  if (matchReason) {
    skill.match_reason = matchReason;
  }
  return skill;
}

function buildFtsQuery(raw) {
  const tokens = tokenizeQuery(raw);
  if (tokens.length === 0) return '';
  const clauses = tokens.map((t) => {
    const syns = INTENT_SYNONYMS[t] || [];
    const group = [t, ...syns.slice(0, 3)].map((term) => `"${term}"*`);
    return group.length > 1 ? `(${group.join(' OR ')})` : group[0];
  });
  // Join multi-word clauses with OR so natural-language queries match relevant skills and BM25 ranks best matches first
  return clauses.join(' OR ');
}

function splitParam(val) {
  if (!val) return [];
  return String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function querySkillsFromD1(env, reqUrl) {
  const rawQuery = (reqUrl.searchParams.get('q') || '').trim();
  const categories = splitParam(reqUrl.searchParams.get('category'));
  const statuses = splitParam(reqUrl.searchParams.get('status'));
  const securityLevels = splitParam(reqUrl.searchParams.get('security'));
  const agents = splitParam(reqUrl.searchParams.get('agent'));
  const tags = splitParam(reqUrl.searchParams.get('tag'));
  const resourceTypes = splitParam(reqUrl.searchParams.get('resource_type'));
  const workAreas = splitParam(reqUrl.searchParams.get('work_area'));
  const sort = (reqUrl.searchParams.get('sort') || (rawQuery ? 'relevance' : 'quality')).trim();
  const limit = Math.min(Math.max(Number(reqUrl.searchParams.get('limit')) || 36, 1), 100);
  const offset = Math.max(Number(reqUrl.searchParams.get('offset')) || 0, 0);

  const where = [];
  const params = [];
  let cteSql = '';
  let joinFts = '';

  const ftsQuery = rawQuery.length >= 2 ? buildFtsQuery(rawQuery) : '';
  if (ftsQuery) {
    cteSql =
      'WITH fts AS MATERIALIZED (SELECT id, bm25(skills_fts) AS fts_rank FROM skills_fts WHERE skills_fts MATCH ?) ';
    joinFts = 'JOIN fts ON fts.id = s.id';
    params.push(ftsQuery);
  } else if (rawQuery) {
    const like = `%${rawQuery}%`;
    where.push('(s.name LIKE ? OR s.clean_description LIKE ? OR s.tags LIKE ?)');
    params.push(like, like, like);
  }

  if (categories.length > 0) {
    const catClauses = categories.map(() => '(s.primary_category = ? OR s.categories LIKE ?)');
    where.push(`(${catClauses.join(' OR ')})`);
    for (const c of categories) {
      params.push(c, `%"${c}"%`);
    }
  }

  if (statuses.length > 0) {
    where.push(`s.status IN (${statuses.map(() => '?').join(',')})`);
    params.push(...statuses);
  }

  if (securityLevels.length > 0) {
    where.push(`s.security_status IN (${securityLevels.map(() => '?').join(',')})`);
    params.push(...securityLevels);
  }

  if (agents.length > 0) {
    where.push(
      `EXISTS (SELECT 1 FROM skill_agents sa2 WHERE sa2.skill_id = s.id AND sa2.agent_name IN (${agents
        .map(() => '?')
        .join(',')}) AND sa2.relation_type != 'not_applicable' AND sa2.evidence_level != 'not_applicable')`
    );
    params.push(...agents);
  }

  if (tags.length > 0) {
    const tagClauses = tags.map(() => 's.tags LIKE ?');
    where.push(`(${tagClauses.join(' OR ')})`);
    for (const t of tags) {
      params.push(`%"${t}"%`);
    }
  }

  if (resourceTypes.length > 0) {
    const rtClauses = resourceTypes.map(() => '(s.primary_resource_type = ? OR s.resource_types LIKE ?)');
    where.push(`(${rtClauses.join(' OR ')})`);
    for (const rt of resourceTypes) {
      params.push(rt, `%"${rt}"%`);
    }
  }

  if (workAreas.length > 0) {
    const waClauses = workAreas.map(() => 's.work_areas LIKE ?');
    where.push(`(${waClauses.join(' OR ')})`);
    for (const wa of workAreas) {
      params.push(`%"${wa}"%`);
    }
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  let phase1OrderSql = 's.quality DESC, COALESCE(r.stars, 0) DESC';
  let outerOrderSql = 's.quality DESC, COALESCE(r.stars, 0) DESC';
  switch (sort) {
    case 'relevance':
      phase1OrderSql = ftsQuery ? 'MIN(fts.fts_rank) ASC, s.quality DESC' : 's.quality DESC, COALESCE(r.stars, 0) DESC';
      outerOrderSql = ftsQuery ? 'p.fts_rank ASC, s.quality DESC' : 's.quality DESC, COALESCE(r.stars, 0) DESC';
      break;
    case 'stars':
      phase1OrderSql = 'COALESCE(r.stars, -1) DESC, s.quality DESC';
      outerOrderSql = phase1OrderSql;
      break;
    case 'added':
      phase1OrderSql = 's.added DESC, s.quality DESC';
      outerOrderSql = phase1OrderSql;
      break;
    case 'reviewed':
      phase1OrderSql = 's.last_reviewed DESC, s.quality DESC';
      outerOrderSql = phase1OrderSql;
      break;
    case 'name':
      phase1OrderSql = 's.name COLLATE NOCASE ASC';
      outerOrderSql = phase1OrderSql;
      break;
    case 'name_desc':
      phase1OrderSql = 's.name COLLATE NOCASE DESC';
      outerOrderSql = phase1OrderSql;
      break;
    default:
      phase1OrderSql = 's.quality DESC, COALESCE(r.stars, 0) DESC';
      outerOrderSql = phase1OrderSql;
      break;
  }

  // Keep COUNT(DISTINCT s.id) when fts CTE is joined; COUNT(*) is proven equivalent when !ftsQuery (s.id is PK, r.id is PK)
  const countExpr = ftsQuery ? 'COUNT(DISTINCT s.id)' : 'COUNT(*)';
  const countSql = `
    ${cteSql}
    SELECT ${countExpr} AS total
    FROM skills s
    JOIN repositories r ON r.id = s.repo_id
    ${joinFts}
    ${whereSql}
  `;

  const pagedSelectCols = ftsQuery ? 's.id AS id, MIN(fts.fts_rank) AS fts_rank' : 's.id AS id';
  const pagedGroupBy = ftsQuery ? 'GROUP BY s.id' : '';
  const pagedCtePrefix = cteSql ? `${cteSql}, ` : 'WITH ';
  const dataSql = `
    ${pagedCtePrefix}paged AS (
      SELECT ${pagedSelectCols}
      FROM skills s
      JOIN repositories r ON r.id = s.repo_id
      ${joinFts}
      ${whereSql}
      ${pagedGroupBy}
      ORDER BY ${phase1OrderSql}
      LIMIT ? OFFSET ?
    )
    SELECT
      s.*,
      r.url AS repo_url,
      r.author AS author,
      r.stars AS stars,
      r.license AS license,
      r.source_type AS source_type,
      r.last_pushed AS last_pushed,
      GROUP_CONCAT(DISTINCT sa.agent_name) AS agents,
      GROUP_CONCAT(sa.agent_name || '::' || sa.evidence_level || '::' || sa.relation_type, '||') AS agent_pairs
    FROM paged p
    JOIN skills s ON s.id = p.id
    JOIN repositories r ON r.id = s.repo_id
    LEFT JOIN skill_agents sa ON sa.skill_id = s.id
    GROUP BY s.id
    ORDER BY ${outerOrderSql}
  `;

  const [countRow, dataRes] = await Promise.all([
    env.DB.prepare(countSql).bind(...params).first(),
    env.DB.prepare(dataSql).bind(...params, limit, offset).all(),
  ]);

  return {
    total: Number(countRow?.total || 0),
    skills: dataRes.results.map((r) => formatSkillRow(r, rawQuery)),
  };
}

const API_CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function withApiCors(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(API_CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function handleRoute(request, env, reqUrl, ctx) {

    // Dynamic sitemap.xml from D1
    if (reqUrl.pathname === '/sitemap.xml' && request.method === 'GET' && env.DB) {
      try {
        const { results } = await env.DB.prepare(
          'SELECT id, last_reviewed, added FROM skills ORDER BY quality DESC'
        ).all();

        const entries = [
          { loc: `${SITE_ORIGIN}/`, changefreq: 'daily', priority: '1.0' },
          { loc: `${SITE_ORIGIN}/explore`, changefreq: 'daily', priority: '0.9' },
          { loc: `${SITE_ORIGIN}/submit`, changefreq: 'monthly', priority: '0.5' },
          ...CATEGORY_IDS.map((id) => ({
            loc: `${SITE_ORIGIN}/category/${encodeURIComponent(id)}`,
            changefreq: 'weekly',
            priority: '0.8',
          })),
          ...results.map((r) => ({
            loc: `${SITE_ORIGIN}/skill/${encodeURIComponent(r.id)}`,
            lastmod: r.last_reviewed || r.added || undefined,
            changefreq: 'weekly',
            priority: '0.7',
          })),
        ];

        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries.map((e) =>
            [
              '  <url>',
              `    <loc>${escapeXml(e.loc)}</loc>`,
              e.lastmod ? `    <lastmod>${escapeXml(e.lastmod)}</lastmod>` : null,
              `    <changefreq>${e.changefreq}</changefreq>`,
              `    <priority>${e.priority}</priority>`,
              '  </url>',
            ]
              .filter(Boolean)
              .join('\n')
          ),
          '</urlset>',
        ].join('\n');

        return new Response(xml, {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      } catch {
        // Fall through to static asset if D1 query fails
      }
    }

    // Catalog metadata (counts, categories, agents, tags) from D1
    if (reqUrl.pathname === '/api/meta' && request.method === 'GET') {
      if (!env.DB) {
        return Response.json({ ok: false, error: 'D1 database binding (DB) is not configured.' }, { status: 503 });
      }
      return withEdgeCache(request, reqUrl, ctx, env, 600, 600, async () => {
        try {
          const [{ results: skillRows }, { results: agentRows }] = await Promise.all([
            env.DB.prepare('SELECT primary_category, categories, tags FROM skills').all(),
            env.DB.prepare('SELECT DISTINCT agent_name FROM skill_agents ORDER BY agent_name ASC').all(),
          ]);

          const primaryCounts = new Map();
          const catCounts = new Map();
          const tagCounts = new Map();

          for (const row of skillRows) {
            primaryCounts.set(row.primary_category, (primaryCounts.get(row.primary_category) || 0) + 1);
            for (const cat of safeParseJson(row.categories, [])) {
              catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
            }
            for (const tag of safeParseJson(row.tags, [])) {
              tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
            }
          }

          const categoryCounts = {};
          for (const id of CATEGORY_IDS) {
            categoryCounts[id] = {
              count: catCounts.get(id) || 0,
              primary_count: primaryCounts.get(id) || 0,
            };
          }

          const tags = Array.from(tagCounts.entries())
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
            .slice(0, 80);

          return Response.json({
            ok: true,
            totalSkills: skillRows.length,
            categoryCounts,
            agents: agentRows.map((r) => r.agent_name),
            tags,
          });
        } catch (err) {
          return Response.json(
            { ok: false, error: err instanceof Error ? err.message : 'Failed to load metadata.' },
            { status: 500 }
          );
        }
      });
    }

    // Check duplicate URL for /submit
    if (reqUrl.pathname === '/api/check-url' && request.method === 'GET') {
      if (!env.DB) {
        return Response.json({ ok: true, exists: false });
      }
      const targetUrl = (reqUrl.searchParams.get('url') || '').trim().replace(/\/+$/, '').toLowerCase();
      if (!targetUrl) {
        return Response.json({ ok: true, exists: false });
      }
      try {
        const row = await env.DB.prepare(
          `SELECT s.id, s.name FROM repositories r JOIN skills s ON s.repo_id = r.id WHERE LOWER(RTRIM(r.url, '/')) = ? LIMIT 1`
        )
          .bind(targetUrl)
          .first();
        return Response.json({
          ok: true,
          exists: Boolean(row),
          skillId: row?.id || null,
          skillName: row?.name || null,
        });
      } catch {
        return Response.json({ ok: true, exists: false });
      }
    }

    // Public machine-readable JSON API for AI coding agents
    if (reqUrl.pathname === '/api/skills.json' && request.method === 'GET') {
      if (!env.DB) {
        return Response.json({ ok: false, error: 'D1 database binding (DB) is not configured.' }, { status: 503 });
      }
      try {
        const { total, skills } = await querySkillsFromD1(env, reqUrl);
        return Response.json(
          {
            schema: 'skillatlas.v1',
            total,
            count: skills.length,
            skills: skills.map((s) => ({
              id: s.id,
              name: s.name,
              clean_description: s.clean_description,
              primary_category: s.primary_category,
              compatible_agents: s.compatible_agents,
              quality: s.quality,
              status: s.status,
              tested: s.tested,
              security_status: s.security_status,
              stars: s.stars,
              source: s.source,
              ...(s.match_reason ? { match_reason: s.match_reason } : {}),
            })),
          },
          {
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'public, max-age=120',
            },
          }
        );
      } catch (err) {
        return Response.json(
          { ok: false, error: err instanceof Error ? err.message : 'D1 query failed.' },
          { status: 500 }
        );
      }
    }

    // D1-powered catalog API (no installation steps exposed)
    if (reqUrl.pathname === '/api/skills' && request.method === 'GET') {
      if (!env.DB) {
        return Response.json(
          { ok: false, error: 'D1 database binding (DB) is not configured.' },
          { status: 503 }
        );
      }

      return withEdgeCache(request, reqUrl, ctx, env, 120, 300, async () => {
        try {
          const { total, skills } = await querySkillsFromD1(env, reqUrl);
          return Response.json({
            ok: true,
            total,
            count: skills.length,
            skills,
          });
        } catch (err) {
          return Response.json(
            { ok: false, error: err instanceof Error ? err.message : 'D1 query failed.' },
            { status: 500 }
          );
        }
      });
    }

    if (reqUrl.pathname.startsWith('/api/skills/') && request.method === 'GET') {
      if (!env.DB) {
        return Response.json(
          { ok: false, error: 'D1 database binding (DB) is not configured.' },
          { status: 503 }
        );
      }

      const id = decodeURIComponent(reqUrl.pathname.slice('/api/skills/'.length)).trim();
      if (!id) {
        return Response.json({ ok: false, error: 'Missing skill id.' }, { status: 400 });
      }

      return withEdgeCache(request, reqUrl, ctx, env, 120, 300, async () => {
        try {
          const row = await env.DB.prepare(
            `
          SELECT
            s.*,
            r.url AS repo_url,
            r.author AS author,
            r.stars AS stars,
            r.license AS license,
            r.source_type AS source_type,
            r.last_pushed AS last_pushed,
            GROUP_CONCAT(DISTINCT sa.agent_name) AS agents,
            GROUP_CONCAT(sa.agent_name || '::' || sa.evidence_level || '::' || sa.relation_type, '||') AS agent_pairs
          FROM skills s
          JOIN repositories r ON r.id = s.repo_id
          LEFT JOIN skill_agents sa ON sa.skill_id = s.id
          WHERE s.id = ?
          GROUP BY s.id
          `
          )
            .bind(id)
            .first();

          if (!row) {
            return Response.json({ ok: false, error: 'Skill not found.' }, { status: 404 });
          }

          const skill = formatSkillRow(row);
          const { results: relatedRows } = await env.DB.prepare(
            `
          WITH paged AS (
            SELECT s.id
            FROM skills s
            JOIN repositories r ON r.id = s.repo_id
            WHERE s.primary_category = ? AND s.id != ?
            ORDER BY s.quality DESC, COALESCE(r.stars, 0) DESC
            LIMIT 3
          )
          SELECT
            s.*,
            r.url AS repo_url,
            r.author AS author,
            r.stars AS stars,
            r.license AS license,
            r.source_type AS source_type,
            r.last_pushed AS last_pushed,
            GROUP_CONCAT(DISTINCT sa.agent_name) AS agents,
            GROUP_CONCAT(sa.agent_name || '::' || sa.evidence_level || '::' || sa.relation_type, '||') AS agent_pairs
          FROM paged p
          JOIN skills s ON s.id = p.id
          JOIN repositories r ON r.id = s.repo_id
          LEFT JOIN skill_agents sa ON sa.skill_id = s.id
          GROUP BY s.id
          ORDER BY s.quality DESC, COALESCE(r.stars, 0) DESC
          `
          )
            .bind(row.primary_category, id)
            .all();

        const CATEGORY_NAMES = {
          coding: 'Coding & Development',
          agents: 'AI & Agents',
          mcp: 'MCP Servers & Tools',
          security: 'Security & Auditing',
          devops: 'DevOps & Cloud',
          design: 'UI/UX & Design',
          automation: 'Automation & Scraping',
          research: 'Research & Science',
          'image-video': 'Image & Video',
          youtube: 'YouTube & Content',
          'audio-music': 'Audio & Music',
          business: 'Business & Marketing',
          productivity: 'Productivity & Docs',
          other: 'Other',
        };
        const catLabel = CATEGORY_NAMES[skill.primary_category] || skill.primary_category;

        const related = relatedRows.map((r) => {
          const rel = formatSkillRow(r);
          const sharedTags = rel.tags.filter((t) => skill.tags.includes(t)).slice(0, 2);
          const sharedAgents = rel.compatible_agents
            .filter((a) => skill.compatible_agents.includes(a))
            .slice(0, 2);
          const parts = [`Shared domain: ${catLabel}`];
          if (sharedTags.length > 0) {
            parts.push(sharedTags.map((t) => `#${t}`).join(', '));
          }
          if (sharedAgents.length > 0) {
            parts.push(`supports ${sharedAgents.join(', ')}`);
          }
          rel.related_reason = parts.join(' · ');
          return rel;
        });

        return Response.json({
          ok: true,
          skill,
          related,
        });
        } catch (err) {
          return Response.json(
            { ok: false, error: err instanceof Error ? err.message : 'D1 query failed.' },
            { status: 500 }
          );
        }
      });
    }

    if (reqUrl.pathname === '/api/submit' && request.method === 'POST') {
      try {
        const body = await request.json();

        // Honeypot trap — bots that fill hidden "website" field get a silent 200
        if (String(body?.website || '').trim()) {
          return Response.json({ ok: true, skipped: true });
        }

        const skillUrl = String(body?.url || '').trim();
        const name = String(body?.name || '').trim();
        const description = String(body?.description || '').trim();
        const verifiedInfo = String(body?.verifiedInfo || '').trim();

        if (skillUrl.length > 300 || name.length > 120 || description.length > 1000 || verifiedInfo.length > 200) {
          return Response.json(
            { ok: false, error: 'Input exceeds maximum allowed length.' },
            { status: 400 }
          );
        }

        let parsed;
        try {
          parsed = new URL(skillUrl);
        } catch {
          return Response.json({ ok: false, error: 'Invalid URL format.' }, { status: 400 });
        }
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          return Response.json({ ok: false, error: 'URL must start with http:// or https://.' }, { status: 400 });
        }
        if (!name || !description) {
          return Response.json({ ok: false, error: 'Name and description are required.' }, { status: 400 });
        }

        // Per-IP rate limit: max 3 submissions per hour via D1
        if (env.DB) {
          const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
          const oneHourAgo = Date.now() - 3600_000;
          try {
            await env.DB.prepare('DELETE FROM submission_rate_limits WHERE created_at < ?')
              .bind(oneHourAgo)
              .run();
            const countRow = await env.DB.prepare(
              'SELECT COUNT(*) AS cnt FROM submission_rate_limits WHERE ip = ? AND created_at >= ?'
            )
              .bind(clientIp, oneHourAgo)
              .first();
            if (Number(countRow?.cnt || 0) >= 3) {
              return Response.json(
                { ok: false, error: 'Rate limit exceeded (max 3 submissions per hour). Please try again later.' },
                { status: 429 }
              );
            }
            await env.DB.prepare('INSERT INTO submission_rate_limits (ip, created_at) VALUES (?, ?)')
              .bind(clientIp, Date.now())
              .run();
          } catch {
            // Do not block submission if rate-limit table check fails
          }
        }

        let submissionId = null;
        if (env.DB) {
          const inserted = await env.DB.prepare(
            'INSERT INTO skill_submissions (url, name, description, user_info, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
          )
            .bind(skillUrl, name, description, verifiedInfo, 'pending', new Date().toISOString())
            .run();
          submissionId = inserted?.meta?.last_row_id ?? null;
        }

        let issueUrl = null;
        if (env.GITHUB_TOKEN) {
          const issueBody = [
            '### Skill Submission',
            `- **URL:** ${skillUrl}`,
            `- **Name:** ${name}`,
            verifiedInfo ? `- **User-provided information:** ${verifiedInfo}` : '',
            '',
            '### Short Description',
            description,
          ]
            .filter(Boolean)
            .join('\n');

          try {
            const ghRes = await fetch('https://api.github.com/repos/apondas007890/ai-skills-index/issues', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${env.GITHUB_TOKEN}`,
                Accept: 'application/vnd.github+json',
                'User-Agent': 'SkillAtlas-Worker/1.0',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                title: `[Skill Submission] ${name}`,
                body: issueBody,
                labels: ['skill-submission'],
              }),
            });
            if (ghRes.ok) {
              const created = await ghRes.json();
              issueUrl = created.html_url || null;
            }
          } catch {
            // D1 storage already succeeded; ignore optional GitHub sync error
          }
        }

        if (!submissionId && !issueUrl) {
          return Response.json(
            { ok: false, fallback: true, error: 'Submission storage is not configured on this host.' },
            { status: 503 }
          );
        }

        return Response.json({
          ok: true,
          submissionId,
          issueUrl,
        });
      } catch {
        return Response.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
      }
    }

    return env.ASSETS.fetch(request);
}

export {
  CACHE_VERSION,
  buildEdgeCacheKey,
  querySkillsFromD1,
  formatSkillRow,
};

export default {
  async fetch(request, env, ctx) {
    const reqUrl = new URL(request.url);
    if (reqUrl.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: API_CORS_HEADERS });
      }
      const res = await handleRoute(request, env, reqUrl, ctx);
      return withApiCors(res);
    }
    return handleRoute(request, env, reqUrl, ctx);
  },
};
