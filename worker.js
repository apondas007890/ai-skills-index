const SITE_ORIGIN = 'https://skillatlas.apondas007890.workers.dev';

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

function formatSkillRow(row) {
  return {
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
    limitations: [],
    risk: '',
    installation: '',
    notes: '',
    primary_category: row.primary_category,
    categories: safeParseJson(row.categories, []),
    tags: safeParseJson(row.tags, []),
    compatible_agents: row.agents ? String(row.agents).split(',').filter(Boolean) : [],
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
}

function buildFtsQuery(raw) {
  const tokens = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return '';
  return tokens.map((t) => `"${t}"*`).join(' ');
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

export default {
  async fetch(request, env) {
    const reqUrl = new URL(request.url);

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

        return Response.json(
          {
            ok: true,
            totalSkills: skillRows.length,
            categoryCounts,
            agents: agentRows.map((r) => r.agent_name),
            tags,
          },
          { headers: { 'Cache-Control': 'public, max-age=120' } }
        );
      } catch (err) {
        return Response.json(
          { ok: false, error: err instanceof Error ? err.message : 'Failed to load metadata.' },
          { status: 500 }
        );
      }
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

    // D1-powered catalog API (no installation steps exposed)
    if (reqUrl.pathname === '/api/skills' && request.method === 'GET') {
      if (!env.DB) {
        return Response.json(
          { ok: false, error: 'D1 database binding (DB) is not configured.' },
          { status: 503 }
        );
      }

      const rawQuery = (reqUrl.searchParams.get('q') || '').trim();
      const categories = splitParam(reqUrl.searchParams.get('category'));
      const statuses = splitParam(reqUrl.searchParams.get('status'));
      const securityLevels = splitParam(reqUrl.searchParams.get('security'));
      const agents = splitParam(reqUrl.searchParams.get('agent'));
      const tags = splitParam(reqUrl.searchParams.get('tag'));
      const sort = (reqUrl.searchParams.get('sort') || (rawQuery ? 'relevance' : 'quality')).trim();
      const limit = Math.min(Math.max(Number(reqUrl.searchParams.get('limit')) || 36, 1), 100);
      const offset = Math.max(Number(reqUrl.searchParams.get('offset')) || 0, 0);

      try {
        const where = [];
        const params = [];
        let joinFts = '';

        const ftsQuery = rawQuery ? buildFtsQuery(rawQuery) : '';
        if (ftsQuery) {
          joinFts = 'JOIN skills_fts fts ON fts.id = s.id';
          where.push('skills_fts MATCH ?');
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
              .join(',')}))`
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

        const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

        let orderSql = 's.quality DESC, COALESCE(r.stars, 0) DESC';
        switch (sort) {
          case 'relevance':
            orderSql = ftsQuery ? 'bm25(skills_fts), s.quality DESC' : 's.quality DESC, COALESCE(r.stars, 0) DESC';
            break;
          case 'stars':
            orderSql = 'COALESCE(r.stars, -1) DESC, s.quality DESC';
            break;
          case 'added':
            orderSql = 's.added DESC, s.quality DESC';
            break;
          case 'reviewed':
            orderSql = 's.last_reviewed DESC, s.quality DESC';
            break;
          case 'name':
            orderSql = 's.name COLLATE NOCASE ASC';
            break;
          default:
            orderSql = 's.quality DESC, COALESCE(r.stars, 0) DESC';
            break;
        }

        const countSql = `
          SELECT COUNT(DISTINCT s.id) AS total
          FROM skills s
          JOIN repositories r ON r.id = s.repo_id
          ${joinFts}
          ${whereSql}
        `;

        const dataSql = `
          SELECT
            s.*,
            r.url AS repo_url,
            r.author AS author,
            r.stars AS stars,
            r.license AS license,
            r.source_type AS source_type,
            r.last_pushed AS last_pushed,
            GROUP_CONCAT(DISTINCT sa.agent_name) AS agents
          FROM skills s
          JOIN repositories r ON r.id = s.repo_id
          LEFT JOIN skill_agents sa ON sa.skill_id = s.id
          ${joinFts}
          ${whereSql}
          GROUP BY s.id
          ORDER BY ${orderSql}
          LIMIT ? OFFSET ?
        `;

        const [countRow, dataRes] = await Promise.all([
          env.DB.prepare(countSql).bind(...params).first(),
          env.DB.prepare(dataSql).bind(...params, limit, offset).all(),
        ]);

        return Response.json({
          ok: true,
          total: Number(countRow?.total || 0),
          count: dataRes.results.length,
          skills: dataRes.results.map(formatSkillRow),
        });
      } catch (err) {
        return Response.json(
          { ok: false, error: err instanceof Error ? err.message : 'D1 query failed.' },
          { status: 500 }
        );
      }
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
            GROUP_CONCAT(DISTINCT sa.agent_name) AS agents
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

        const { results: relatedRows } = await env.DB.prepare(
          `
          SELECT
            s.*,
            r.url AS repo_url,
            r.author AS author,
            r.stars AS stars,
            r.license AS license,
            r.source_type AS source_type,
            r.last_pushed AS last_pushed,
            GROUP_CONCAT(DISTINCT sa.agent_name) AS agents
          FROM skills s
          JOIN repositories r ON r.id = s.repo_id
          LEFT JOIN skill_agents sa ON sa.skill_id = s.id
          WHERE s.primary_category = ? AND s.id != ?
          GROUP BY s.id
          ORDER BY s.quality DESC, COALESCE(r.stars, 0) DESC
          LIMIT 3
          `
        )
          .bind(row.primary_category, id)
          .all();

        return Response.json({
          ok: true,
          skill: formatSkillRow(row),
          related: relatedRows.map(formatSkillRow),
        });
      } catch (err) {
        return Response.json(
          { ok: false, error: err instanceof Error ? err.message : 'D1 query failed.' },
          { status: 500 }
        );
      }
    }

    if (reqUrl.pathname === '/api/submit' && request.method === 'POST') {
      try {
        const body = await request.json();
        const skillUrl = String(body?.url || '').trim();
        const name = String(body?.name || '').trim();
        const description = String(body?.description || '').trim();
        const verifiedInfo = String(body?.verifiedInfo || '').trim();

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

        if (!env.GITHUB_TOKEN) {
          return Response.json(
            { ok: false, fallback: true, error: 'GITHUB_TOKEN secret is not configured on Worker.' },
            { status: 503 }
          );
        }

        const issueBody = [
          '### Skill Submission',
          `- **URL:** ${skillUrl}`,
          `- **Name:** ${name}`,
          verifiedInfo ? `- **Verification:** ${verifiedInfo}` : '',
          '',
          '### Short Description',
          description,
        ]
          .filter(Boolean)
          .join('\n');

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

        if (!ghRes.ok) {
          const errText = await ghRes.text();
          return Response.json(
            { ok: false, error: `GitHub API error (${ghRes.status}): ${errText.slice(0, 160)}` },
            { status: 502 }
          );
        }

        const created = await ghRes.json();
        return Response.json({
          ok: true,
          issueNumber: created.number,
          issueUrl: created.html_url,
        });
      } catch {
        return Response.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
