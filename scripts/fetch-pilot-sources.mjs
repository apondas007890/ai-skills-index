import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';

const OUT_DIR = path.join(ROOT_DIR, 'data', 'pilot');
const OUT_FILE = path.join(OUT_DIR, 'upstream-70.json');
fs.mkdirSync(OUT_DIR, { recursive: true });

function parseGitHub(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.hostname !== 'github.com' && u.hostname !== 'www.github.com') return null;
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1].replace(/\.git$/, '') };
  } catch {
    return null;
  }
}

async function fetchText(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SkillAtlas-Audit/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, status: res.status, text: '' };
    const text = await res.text();
    return { ok: true, status: res.status, text };
  } catch (err) {
    return { ok: false, status: 0, text: '', error: err?.message || 'fetch failed' };
  }
}

async function main() {
  console.log('Fetching 70 entries from live SkillAtlas read-only API...');
  const apiRes = await fetch('https://skillatlas.apondas007890.workers.dev/api/skills?limit=70&offset=0&sort=quality');
  if (!apiRes.ok) {
    throw new Error(`API returned ${apiRes.status}`);
  }
  const data = await apiRes.json();
  const skills = data.skills || [];
  console.log(`Fetched ${skills.length} entries (total in D1: ${data.total}).`);

  const results = [];
  for (let i = 0; i < skills.length; i++) {
    const s = skills[i];
    const gh = parseGitHub(s.source);
    let readmeExcerpt = '';
    let skillMdExcerpt = '';
    let upstreamStatus = 'not_github';
    let resolvedUrl = s.source;

    if (gh) {
      const baseRaw = `https://raw.githubusercontent.com/${gh.owner}/${gh.repo}/HEAD`;
      const [readmeRes, skillRes] = await Promise.all([
        fetchText(`${baseRaw}/README.md`),
        fetchText(`${baseRaw}/SKILL.md`),
      ]);
      if (readmeRes.ok) {
        readmeExcerpt = readmeRes.text.slice(0, 2800);
        upstreamStatus = 'ok';
        resolvedUrl = `${baseRaw}/README.md`;
      } else if (skillRes.ok) {
        skillMdExcerpt = skillRes.text.slice(0, 2800);
        upstreamStatus = 'ok';
        resolvedUrl = `${baseRaw}/SKILL.md`;
      } else {
        // Fallback: check lowercase readme.md
        const lowerRes = await fetchText(`${baseRaw}/readme.md`);
        if (lowerRes.ok) {
          readmeExcerpt = lowerRes.text.slice(0, 2800);
          upstreamStatus = 'ok';
          resolvedUrl = `${baseRaw}/readme.md`;
        } else {
          upstreamStatus = `unreachable_${readmeRes.status}`;
        }
      }
      if (readmeRes.ok && skillRes.ok) {
        skillMdExcerpt = skillRes.text.slice(0, 1800);
      }
    } else {
      const webRes = await fetchText(s.source);
      upstreamStatus = webRes.ok ? 'ok_web' : `unreachable_${webRes.status}`;
      if (webRes.ok) {
        readmeExcerpt = webRes.text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1800);
      }
    }

    results.push({
      index: i + 1,
      batch: i < 20 ? 'sample_20' : 'pilot_50',
      id: s.id,
      name: s.name,
      source: s.source,
      author: s.author,
      stars: s.stars,
      license: s.license,
      primary_category: s.primary_category,
      categories: s.categories,
      tags: s.tags,
      compatible_agents: s.compatible_agents,
      current_description: s.clean_description || s.description,
      current_what_it_does: s.what_it_does,
      current_best_for: s.best_for,
      current_verdict: s.verdict,
      upstream_status: upstreamStatus,
      evidence_url: resolvedUrl,
      readme_excerpt: readmeExcerpt,
      skill_md_excerpt: skillMdExcerpt,
    });
    if ((i + 1) % 10 === 0) {
      console.log(`Processed ${i + 1}/${skills.length}...`);
    }
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(results, null, 2));
  console.log(`Saved ${results.length} upstream-inspected records to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
