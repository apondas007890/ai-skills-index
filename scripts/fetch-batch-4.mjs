import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';

const PILOT_FILE = path.join(ROOT_DIR, 'data', 'pilot', 'upstream-70.json');
const BATCH_1_FILE = path.join(ROOT_DIR, 'data', 'remediation', 'batch-1.json');
const BATCH_2_FILE = path.join(ROOT_DIR, 'data', 'remediation', 'batch-2.json');
const BATCH_3_FILE = path.join(ROOT_DIR, 'data', 'remediation', 'batch-3.json');
const OUT_DIR = path.join(ROOT_DIR, 'data', 'remediation');
const OUT_UPSTREAM = path.join(OUT_DIR, 'batch-4-upstream.json');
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
  const pilot = JSON.parse(fs.readFileSync(PILOT_FILE, 'utf8'));
  const batch1 = JSON.parse(fs.readFileSync(BATCH_1_FILE, 'utf8'));
  const batch2 = JSON.parse(fs.readFileSync(BATCH_2_FILE, 'utf8'));
  const batch3 = JSON.parse(fs.readFileSync(BATCH_3_FILE, 'utf8'));
  const excludeIds = new Set([
    ...pilot.map((p) => p.id),
    ...batch1.map((b) => b.id),
    ...batch2.map((b) => b.id),
    ...batch3.map((b) => b.id),
  ]);

  console.log(`Excluding ${excludeIds.size} already-remediated entries. Fetching Batch 4 candidates...`);
  const pool = [];
  for (const offset of [220, 320, 420, 520]) {
    const res = await fetch(
      `https://skillatlas.apondas007890.workers.dev/api/skills?limit=100&offset=${offset}&sort=quality`
    );
    if (!res.ok) throw new Error(`API returned ${res.status} at offset ${offset}`);
    const data = await res.json();
    for (const s of data.skills || []) {
      if (!excludeIds.has(s.id)) {
        excludeIds.add(s.id);
        pool.push(s);
      }
    }
  }

  const prioritized = [
    ...pool.filter(
      (s) =>
        /Provides Model Context Protocol \(MCP\) server integrations/i.test(s.what_it_does || '') ||
        (s.best_for || []).some((b) => /Developers working on .+ tasks|Primary goal:/i.test(b))
    ),
    ...pool.filter(
      (s) =>
        !/Provides Model Context Protocol \(MCP\) server integrations/i.test(s.what_it_does || '') &&
        !(s.best_for || []).some((b) => /Developers working on .+ tasks|Primary goal:/i.test(b))
    ),
  ].slice(0, 50);

  console.log(`Selected ${prioritized.length} entries for Batch 4.`);

  const results = [];
  for (let i = 0; i < prioritized.length; i++) {
    const s = prioritized[i];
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
      batch: 'batch_4',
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
      console.log(`Processed ${i + 1}/${prioritized.length}...`);
    }
  }

  fs.writeFileSync(OUT_UPSTREAM, JSON.stringify(results, null, 2));
  console.log(`Saved ${results.length} upstream records to ${OUT_UPSTREAM}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
