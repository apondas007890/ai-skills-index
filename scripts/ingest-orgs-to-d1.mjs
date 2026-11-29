import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR } from './skill-parser.mjs';

const DB_NAME = process.env.D1_DATABASE_NAME || 'skillatlas-db';
const ORGS_FILE = path.join(ROOT_DIR, 'scripts', 'org-candidates.txt');
const PATCH_FILE = path.join(ROOT_DIR, 'db', 'org-ingest.sql');

const NON_ENGLISH_RE =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;

const NON_SKILL_RE =
  /\b(course|tutorial|lessons?|handbook|roadmap|cheatsheet|cheat-sheet|study-guide|interview|book|awesome-list|curated-list|papers)\b/i;

const SKILL_SIGNAL_RE =
  /\b(skill|skills|skill\.md|claude-code|codex|cursor|gemini-cli|mcp|agent-skill|agent-workflow|opencode|antigravity|cline)\b/i;

function queryD1(sql) {
  const singleLine = sql.replace(/\s+/g, ' ').trim();
  const cmdArg = process.platform === 'win32' ? `"${singleLine}"` : singleLine;
  const out = execFileSync(
    'npx',
    ['wrangler', 'd1', 'execute', DB_NAME, '--remote', '--yes', '--json', '--command', cmdArg],
    { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 20 * 1024 * 1024 }
  );
  const jsonStart = out.indexOf('[\n');
  const parsed = JSON.parse(jsonStart >= 0 ? out.slice(jsonStart) : out);
  return parsed[0]?.results || [];
}

function sqlStr(v) {
  return `'${String(v ?? '').replace(/'/g, "''")}'`;
}

function decodeHtml(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function translateIfNeeded(text) {
  const cleaned = String(text || '')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || !NON_ENGLISH_RE.test(cleaned)) return cleaned;
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(
        cleaned.slice(0, 600)
      )}`
    );
    if (!res.ok) return '';
    const data = await res.json();
    const out = Array.isArray(data?.[0]) ? data[0].map((p) => p?.[0] || '').join('') : '';
    return out.replace(/\s+/g, ' ').trim();
  } catch {
    return '';
  }
}

function inferCategory(text) {
  const t = text.toLowerCase();
  if (/\bmcp\b|model context protocol/.test(t)) return 'mcp';
  if (/security|audit|vulnerab|pentest|osint/.test(t)) return 'security';
  if (/ui|ux|design|figma|tailwind|css/.test(t)) return 'design';
  if (/docker|kubernetes|terraform|devops|ci\/cd/.test(t)) return 'devops';
  if (/scrape|browser|playwright|puppeteer|crawl|automation/.test(t)) return 'automation';
  if (/research|science|paper|data|sql|analytics/.test(t)) return 'research';
  if (/video|image|remotion|3d|animation/.test(t)) return 'image-video';
  if (/youtube/.test(t)) return 'youtube';
  if (/audio|music|voice|speech/.test(t)) return 'audio-music';
  if (/seo|marketing|finance|business|sales/.test(t)) return 'business';
  if (/note|obsidian|docs|writing|productivity/.test(t)) return 'productivity';
  if (/react|typescript|python|code|debug|test|git|review/.test(t)) return 'coding';
  return 'agents';
}

async function checkSkillMdExists(owner, repo) {
  for (const branch of ['main', 'master']) {
    for (const file of ['SKILL.md', 'skills/SKILL.md']) {
      try {
        const res = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${file}`, {
          method: 'HEAD',
        });
        if (res.ok) return true;
      } catch {
        // continue
      }
    }
  }
  return false;
}

async function fetchUserReposHtml(owner) {
  try {
    const res = await fetch(`https://github.com/${owner}?tab=repositories`, {
      headers: { 'User-Agent': 'SkillAtlas-Curator/1.0' },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const blocks = html.split('<li class="col-12 d-flex flex-justify-between width-full py-4 border-bottom color-border-muted');
    const repos = [];
    for (const block of blocks.slice(1, 25)) {
      const nameMatch = block.match(/itemprop="name codeRepository"[^>]*>\s*([^<\s]+)\s*</);
      if (!nameMatch) continue;
      const repoName = nameMatch[1].trim();
      if (/Forked from/i.test(block)) continue;
      const descMatch = block.match(/itemprop="description"[^>]*>([\s\S]*?)<\/p>/);
      const desc = descMatch ? decodeHtml(descMatch[1].replace(/<[^>]+>/g, '')) : '';
      const starsMatch = block.match(/aria-label="([0-9,]+)\s+users?\s+starred/i) || block.match(/octicon-star[\s\S]*?<\/svg>\s*([0-9,k.]+)/i);
      let stars = null;
      if (starsMatch) {
        const raw = starsMatch[1].replace(/,/g, '').toLowerCase();
        stars = raw.endsWith('k') ? Math.round(parseFloat(raw) * 1000) : parseInt(raw, 10) || 0;
      }
      repos.push({ owner, repo: repoName, desc, stars });
    }
    return repos;
  } catch {
    return [];
  }
}

const existingRepos = queryD1('SELECT LOWER(author) AS author, LOWER(url) AS url FROM repositories;');
const existingUrls = new Set(existingRepos.map((r) => r.url.replace(/\/+$/, '')));
const existingIds = new Set(queryD1('SELECT id FROM skills;').map((r) => r.id));

const owners = Array.from(
  new Set(
    fs
      .readFileSync(ORGS_FILE, 'utf8')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
  )
);

console.log(`Scanning ${owners.length} unique GitHub accounts (${existingUrls.size} existing repos in D1)...`);

const newSkills = [];
const CONCURRENCY = 6;
let idx = 0;

async function worker() {
  while (idx < owners.length) {
    const owner = owners[idx++];
    const repos = await fetchUserReposHtml(owner);
    for (const r of repos) {
      const url = `https://github.com/${r.owner}/${r.repo}`;
      if (existingUrls.has(url.toLowerCase())) continue;

      const combined = `${r.repo} ${r.desc}`;
      if (NON_SKILL_RE.test(combined)) continue;

      const hasKeywordSignal = SKILL_SIGNAL_RE.test(combined);
      if (!hasKeywordSignal) continue;

      const hasSkillMd = await checkSkillMdExists(r.owner, r.repo);
      if (!hasSkillMd && !/\bskill|mcp\b/i.test(r.repo)) continue;

      const id = `${r.owner}-${r.repo}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      if (!id || existingIds.has(id)) continue;

      let cleanDesc = await translateIfNeeded(r.desc);
      if (!cleanDesc || NON_ENGLISH_RE.test(cleanDesc) || cleanDesc.length < 15) {
        cleanDesc = `AI agent skill repository (${r.owner}/${r.repo}) providing reusable agent instructions and workflows.`;
      }

      const category = inferCategory(`${r.repo} ${cleanDesc}`);
      const quality = (r.stars || 0) >= 1000 ? 8 : (r.stars || 0) >= 100 ? 7 : 6;
      const status = quality >= 8 ? 'good' : 'promising';

      existingUrls.add(url.toLowerCase());
      existingIds.add(id);
      newSkills.push({
        id,
        repoId: `github-com-${r.owner}-${r.repo}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        url,
        owner: r.owner,
        repo: r.repo,
        name: r.repo.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        desc: cleanDesc,
        stars: r.stars,
        category,
        quality,
        status,
        hasSkillMd,
      });
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

console.log(`Discovered ${newSkills.length} new verified skill repo(s) not yet in D1.`);

if (newSkills.length > 0) {
  const today = new Date().toISOString().slice(0, 10);
  const lines = [`-- Auto-ingested ${newSkills.length} skill(s) on ${today}`, ''];

  for (const s of newSkills) {
    const what = `Provides reusable AI agent skills or MCP capabilities from ${s.owner}/${s.repo}${
      s.hasSkillMd ? ' (verified SKILL.md present)' : ''
    }.`;
    const bestFor = JSON.stringify([`Developers looking for ${s.category} workflows`]);
    const verdict = `${s.status === 'good' ? 'Good' : 'Promising'} community skill indexed from ${s.owner}/${s.repo}.`;
    const cats = JSON.stringify([s.category]);
    const tags = JSON.stringify(['agent-skills', s.category]);

    lines.push(
      `INSERT OR IGNORE INTO repositories (id, url, author, stars, license, source_type, last_pushed, last_updated) ` +
        `VALUES (${sqlStr(s.repoId)}, ${sqlStr(s.url)}, ${sqlStr(s.owner)}, ${s.stars ?? 'NULL'}, 'unknown', 'github', ${sqlStr(today)}, ${sqlStr(today)});`
    );
    lines.push(
      `INSERT OR IGNORE INTO skills (id, repo_id, name, clean_description, what_it_does, best_for, verdict, primary_category, categories, tags, skill_path, quality, status, tested_status, security_status, added, last_reviewed) ` +
        `VALUES (${sqlStr(s.id)}, ${sqlStr(s.repoId)}, ${sqlStr(s.name)}, ${sqlStr(s.desc)}, ${sqlStr(what)}, ${sqlStr(bestFor)}, ${sqlStr(verdict)}, ${sqlStr(s.category)}, ${sqlStr(cats)}, ${sqlStr(tags)}, ${sqlStr(`skills/${s.category}/${s.id}.md`)}, ${s.quality}, ${sqlStr(s.status)}, 0, 'unverified', ${sqlStr(today)}, ${sqlStr(today)});`
    );
    lines.push(`INSERT OR IGNORE INTO skill_agents (skill_id, agent_name) VALUES (${sqlStr(s.id)}, 'claude-code');`);
  }

  lines.push('');
  lines.push('DELETE FROM skills_fts;');
  lines.push(
    'INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags) SELECT id, name, clean_description, what_it_does, tags FROM skills;'
  );
  lines.push('');

  fs.writeFileSync(PATCH_FILE, lines.join('\n'), 'utf8');
  execFileSync('npx', ['wrangler', 'd1', 'execute', DB_NAME, '--remote', '--yes', '--file', PATCH_FILE], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  fs.rmSync(PATCH_FILE, { force: true });
  console.log(`Successfully ingested ${newSkills.length} new skill(s) into remote D1.`);
}
