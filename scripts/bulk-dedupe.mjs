import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './skill-parser.mjs';

const INBOX_FILE = path.join(ROOT_DIR, 'data', 'inbox', 'new-skills-5k.txt');
const OUT_FILE = path.join(ROOT_DIR, 'data', 'inbox', 'deduped-5k.json');

export function normalizeUrl(raw) {
  let u = String(raw || '').trim().replace(/[),.;]+$/, '');
  u = u.replace(/\.git$/i, '').replace(/\/+$/, '');
  return u;
}

function parseInboxLine(line) {
  const urlMatch = line.match(/https?:\/\/[^\s)>]+/);
  if (!urlMatch) return null;
  const url = normalizeUrl(urlMatch[0]);

  let name = '';
  let agentHint = '';
  const mdMatch = line.match(/\*\*(?:\[([^\]]+)\]\s*)?([^*]+)\*\*/);
  if (mdMatch) {
    agentHint = (mdMatch[1] || '').trim().toLowerCase();
    name = (mdMatch[2] || '').trim();
  }

  let owner = '';
  let repo = '';
  let repoUrl = url;
  let subpath = '';
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'github.com' || parsed.hostname === 'www.github.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2) {
        owner = parts[0];
        repo = parts[1].replace(/\.git$/i, '');
        repoUrl = `https://github.com/${owner}/${repo}`;
        if (parts.length >= 4 && (parts[2] === 'tree' || parts[2] === 'blob')) {
          subpath = parts.slice(4).join('/');
        }
      }
    }
  } catch {
    return null;
  }

  if (!name) {
    name = (subpath.split('/').pop() || repo || url)
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  return { url, normalizedUrl: url.toLowerCase(), name, agentHint, repoUrl, owner, repo, subpath };
}

async function fetchExistingUrls() {
  const existing = new Set();
  let offset = 0;
  const limit = 100;
  let total = Infinity;

  while (offset < total) {
    const res = await fetch(
      `https://skillatlas.apondas007890.workers.dev/api/skills.json?limit=${limit}&offset=${offset}`
    );
    if (!res.ok) throw new Error(`Failed to fetch existing skills (HTTP ${res.status})`);
    const data = await res.json();
    total = Number(data.total || 0);
    const items = data.skills || [];
    if (items.length === 0) break;
    for (const s of items) {
      if (s.source) existing.add(normalizeUrl(s.source).toLowerCase());
    }
    offset += items.length;
  }
  return existing;
}

async function main() {
  const rawLines = fs.readFileSync(INBOX_FILE, 'utf8').split(/\r?\n/);
  const existingUrls = await fetchExistingUrls();
  console.log(`Loaded ${existingUrls.size} existing URLs from remote D1 API.`);

  const seen = new Set(existingUrls);
  const deduped = [];
  let rawCount = 0;
  let duplicateCount = 0;

  for (const line of rawLines) {
    const parsed = parseInboxLine(line);
    if (!parsed) continue;
    rawCount++;
    if (seen.has(parsed.normalizedUrl)) {
      duplicateCount++;
      continue;
    }
    seen.add(parsed.normalizedUrl);
    deduped.push(parsed);
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(deduped, null, 2));
  console.log(
    JSON.stringify(
      {
        rawUrlsParsed: rawCount,
        duplicatesSkipped: duplicateCount,
        netNewUrls: deduped.length,
        outputFile: OUT_FILE,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
