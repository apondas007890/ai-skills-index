function formatSkillRow(row) {
  return {
    id: row.id,
    name: row.name,
    source: row.repo_url,
    author: row.author,
    stars: row.stars,
    license: row.license,
    clean_description: row.clean_description,
    what_it_does: row.what_it_does,
    best_for: safeParseJson(row.best_for, []),
    verdict: row.verdict,
    primary_category: row.primary_category,
    categories: safeParseJson(row.categories, []),
    tags: safeParseJson(row.tags, []),
    compatible_agents: row.agents ? String(row.agents).split(',').filter(Boolean) : [],
    quality: row.quality,
    status: row.status,
    tested: Boolean(row.tested_status),
    security_status: row.security_status,
    skill_path: row.skill_path,
    added: row.added,
    last_reviewed: row.last_reviewed,
  };
}

function safeParseJson(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export default {
  async fetch(request, env) {
    const reqUrl = new URL(request.url);

    // D1-powered catalog API (no installation steps exposed)
    if (reqUrl.pathname === '/api/skills' && request.method === 'GET') {
      if (!env.DB) {
        return Response.json(
          { ok: false, error: 'D1 database binding (DB) is not configured.' },
          { status: 503 }
        );
      }

      const q = (reqUrl.searchParams.get('q') || '').trim();
      const category = (reqUrl.searchParams.get('category') || '').trim();
      const agent = (reqUrl.searchParams.get('agent') || '').trim();
      const limit = Math.min(Math.max(Number(reqUrl.searchParams.get('limit')) || 36, 1), 100);
      const offset = Math.max(Number(reqUrl.searchParams.get('offset')) || 0, 0);

      try {
        const where = [];
        const params = [];
        let joinFts = '';

        if (q) {
          joinFts = 'JOIN skills_fts fts ON fts.id = s.id';
          where.push('skills_fts MATCH ?');
          params.push(q.replace(/["'*]/g, ' ').trim());
        }
        if (category) {
          where.push('(s.primary_category = ? OR s.categories LIKE ?)');
          params.push(category, `%"${category}"%`);
        }
        if (agent) {
          where.push('EXISTS (SELECT 1 FROM skill_agents sa2 WHERE sa2.skill_id = s.id AND sa2.agent_name = ?)');
          params.push(agent);
        }

        const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
        const sql = `
          SELECT
            s.*,
            r.url AS repo_url,
            r.author AS author,
            r.stars AS stars,
            r.license AS license,
            GROUP_CONCAT(DISTINCT sa.agent_name) AS agents
          FROM skills s
          JOIN repositories r ON r.id = s.repo_id
          LEFT JOIN skill_agents sa ON sa.skill_id = s.id
          ${joinFts}
          ${whereSql}
          GROUP BY s.id
          ORDER BY s.quality DESC, COALESCE(r.stars, 0) DESC
          LIMIT ? OFFSET ?
        `;

        const { results } = await env.DB.prepare(sql)
          .bind(...params, limit, offset)
          .all();

        return Response.json({
          ok: true,
          count: results.length,
          skills: results.map(formatSkillRow),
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

        return Response.json({ ok: true, skill: formatSkillRow(row) });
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
