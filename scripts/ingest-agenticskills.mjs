import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR } from './skill-parser.mjs';

const DB_NAME = process.env.D1_DATABASE_NAME || 'skillatlas-db';
const PATCH_FILE = path.join(ROOT_DIR, 'db', 'agenticskills-ingest.sql');

const CANDIDATES = [
  ['Find Skills', 'find-skills', 'S-rank'],
  ['Frontend Design', 'frontend-design', 'S-rank'],
  ['Taste Skill', 'taste-skill', 'S-rank'],
  ["Emil Kowalski's Design Skills", 'emilkowalski-skills', 'S-rank'],
  ['Impeccable', 'impeccable', 'S-rank'],
  ['Brainstorming', 'brainstorming', 'S-rank'],
  ['Marketing Skills', 'marketing-skills', 'S-rank'],
  ['UI/UX Pro Max', 'ui-ux-pro-max', 'A-rank'],
  ['Animate', 'animate', 'S-rank'],
  ['Skill Creator', 'skill-creator', 'S-rank'],
  ['Web Design Guidelines', 'web-design-guidelines', 'S-rank'],
  ['ImageGen', 'imagegen', 'A-rank'],
  ['REA', 'rea', 'A-rank'],
  ['Systematic Debugging', 'systematic-debugging', 'S-rank'],
  ['PDF', 'pdf', 'S-rank'],
  ['shadcn/ui', 'shadcn', 'S-rank'],
  ['Agent Skills', 'addy-agent-skills', 'S-rank'],
  ['Last 30 Days', 'last30days', 'A-rank'],
  ['Humanizer', 'humanizer', 'A-rank'],
  ['SEO Audit', 'seo-audit', 'A-rank'],
  ['Find Animation Opportunities', 'find-animation-opportunities', 'A-rank'],
  ['Scientific Skills', 'claude-scientific-skills', 'B-rank'],
  ['Tailwind Design System', 'tailwind-design-system', 'A-rank'],
  ['Anthropic Design Plugin', 'anthropic-design', 'A-rank'],
  ['React Best Practices', 'react-best-practices', 'S-rank'],
  ['Frontend Slides', 'frontend-slides', 'B-rank'],
  ['Claude SEO', 'claude-seo', 'S-rank'],
  ['OpenAI Docs', 'openai-docs', 'A-rank'],
  ['Planning With Files', 'planning-with-files', 'A-rank'],
  ['Landing Page Design', 'landing-page-design', 'A-rank'],
  ['Web Design Engineer', 'web-design-engineer', 'A-rank'],
  ['Skill Seekers', 'skill-seekers', 'B-rank'],
  ['AI Research Skills', 'ai-research-skills', 'B-rank'],
  ['Interface Review', 'interface-review', 'A-rank'],
  ['GEO SEO Skills', 'geo-seo-claude', 'B-rank'],
  ['Hugging Face CLI', 'hugging-face-cli', 'S-rank'],
  ['UI Skills', 'ui-skills', 'B-rank'],
  ['Kreuzberg', 'kreuzberg', 'A-rank'],
  ['Static Analysis', 'static-analysis', 'S-rank'],
  ['Build Awwwards-Quality Sites', 'build-awwwards-quality-sites', 'S-rank'],
  ['Remotion Best Practices', 'remotion-best-practices', 'A-rank'],
  ['.NET Core Skills', 'dotnet', 'A-rank'],
  ['Social Media Skills', 'social-media-skills', 'S-rank'],
  ['Three.js Skills', 'threejs-skills', 'B-rank'],
  ['Expo App Design', 'expo-app-design', 'A-rank'],
  ['SwiftUI Expert Skill', 'swiftui-expert-skill', 'B-rank'],
  ['Designer Skills Collection', 'designer-skills', 'B-rank'],
  ['Cloudflare Wrangler', 'cloudflare-wrangler', 'A-rank'],
  ['NanoBanana PPT Skills', 'nanobanana-ppt-skills', 'B-rank'],
  ['Playwright Skill', 'playwright-skill', 'B-rank'],
  ['Azure Developer CLI Deployment', 'azd-deployment', 'A-rank'],
  ['Supabase Postgres Best Practices', 'supabase-postgres', 'A-rank'],
  ['Terraform Skill', 'terraform-skill', 'B-rank'],
  ['React Native Best Practices', 'react-native-best-practices', 'S-rank'],
  ['GEO Optimizer', 'geo-optimizer', 'A-rank'],
  ['iOS Simulator Skill', 'ios-simulator-skill', 'B-rank'],
  ['Code Review', 'code-review', 'A-rank'],
  ['ClawSec', 'clawsec', 'A-rank'],
  ['Loki Mode', 'loki-mode', 'B-rank'],
  ['SEOmator SEO Audit', 'seomator-seo-audit', 'A-rank'],
  ['Terraform Code Generation', 'terraform-code-generation', 'A-rank'],
  ['X Article Publisher', 'x-article-publisher', 'B-rank'],
  ['Microsoft Foundry', 'microsoft-foundry', 'A-rank'],
  ['Firecrawl CLI', 'firecrawl-cli', 'A-rank'],
  ['Platform Design Skills', 'platform-design-skills', 'A-rank'],
  ['ClickHouse Agent Skills', 'clickhouse-agent-skills', 'A-rank'],
  ['Deep Research', 'deep-research', 'B-rank'],
  ['Postgres', 'postgres', 'B-rank'],
  ['Email Marketing Bible', 'email-marketing-bible', 'B-rank'],
  ['AWS Skills', 'aws-skills', 'B-rank'],
  ['D3.js Visualizations', 'claude-d3js-skill', 'B-rank'],
  ['Better Auth Best Practices', 'better-auth', 'A-rank'],
  ['Resend Agent Skills', 'resend-skills', 'A-rank'],
  ['WordPress Block Development', 'wordpress-block-development', 'A-rank'],
  ['Sanity Best Practices', 'sanity-best-practices', 'A-rank'],
  ['Using Neon', 'using-neon', 'A-rank'],
  ['Audit Website', 'audit-website', 'A-rank'],
  ['PyPICT Skill', 'pypict-skill', 'B-rank'],
  ['Beautiful Prose', 'beautiful-prose', 'B-rank'],
  ['Recursive Decomposition', 'recursive-decomposition', 'B-rank'],
  ['Varlock', 'varlock-claude-skill', 'B-rank'],
  ['Tinybird Best Practices', 'tinybird-best-practices', 'A-rank'],
  ['Nutrient Agent Skill', 'nutrient-agent-skill', 'A-rank'],
  ['Telegram Bot UI', 'telegram-bot-ui', 'B-rank'],
  ['GhostPaw Affinity', 'ghostpaw-affinity', 'B-rank'],
  ['SigmaStudioz Visualizer', 'visualizer', 'B-rank'],
  ['Generate LUT', 'generate-lut', 'B-rank'],
  ['agent-ready', 'agent-ready', 'B-rank'],
  ['Content Research Writer', 'content-research-writer', 'C-rank'],
  ['Test-Driven Development', 'test-driven-development', 'A-rank'],
  ['Web App Testing', 'webapp-testing', 'S-rank'],
  ['Copywriting', 'copywriting', 'A-rank'],
  ['Apple Design', 'apple-design', 'A-rank'],
  ['React Native Skills', 'react-native-skills', 'A-rank'],
  ['Cloudflare Deploy', 'cloudflare-deploy', 'A-rank'],
  ["Jakub Krehel's Interface Skills", 'jakub-krehel-skills', 'A-rank'],
  ['Hugging Face Datasets', 'hugging-face-datasets', 'A-rank'],
  ['Modern Python', 'modern-python', 'A-rank'],
  ['.NET AI', 'dotnet-ai', 'S-rank'],
  ['Expo Deployment', 'expo-deployment', 'A-rank'],
  ['Cloudflare Commands', 'cloudflare-commands', 'A-rank'],
  ['GitHub Actions for React Native', 'react-native-github-actions', 'A-rank'],
  ['Find Bugs', 'find-bugs', 'A-rank'],
  ['Terraform Module Generation', 'terraform-module-generation', 'A-rank'],
  ['Microsoft Foundry Classic', 'microsoft-foundry-classic', 'B-rank'],
  ['Create Auth', 'create-auth', 'A-rank'],
  ['WordPress Block Themes', 'wordpress-block-themes', 'A-rank'],
  ['SEO & AEO Best Practices', 'seo-aeo-best-practices', 'A-rank'],
  ['Requesting Code Review', 'requesting-code-review', 'A-rank'],
  ['MCP Builder', 'mcp-builder', 'S-rank'],
  ['Marketing Psychology', 'marketing-psychology', 'A-rank'],
  ['Emil Design Engineering', 'emil-design-eng', 'S-rank'],
  ['Deploy to Vercel', 'deploy-to-vercel', 'S-rank'],
  ['Netlify Deploy', 'netlify-deploy', 'A-rank'],
  ['Hugging Face TrackIO', 'hugging-face-trackio', 'A-rank'],
  ['Variant Analysis', 'variant-analysis', 'A-rank'],
  ['ASP.NET Core', 'dotnet-aspnet', 'A-rank'],
  ['Upgrading Expo', 'upgrading-expo', 'A-rank'],
  ['Cloudflare Durable Objects', 'cloudflare-durable-objects', 'A-rank'],
  ['Upgrading React Native', 'upgrading-react-native', 'A-rank'],
  ['Terraform Provider Development', 'terraform-provider-development', 'A-rank'],
  ['Microsoft Foundry Local', 'microsoft-foundry-local', 'B-rank'],
  ['Subagent-Driven Development', 'subagent-driven-development', 'A-rank'],
  ['Claude API', 'claude-api', 'S-rank'],
  ['Content Strategy', 'content-strategy', 'A-rank'],
  ['Composition Patterns', 'composition-patterns', 'A-rank'],
  ['Render Deploy', 'render-deploy', 'A-rank'],
  ['Semgrep Rule Creator', 'semgrep-rule-creator', 'A-rank'],
  ['.NET Data', 'dotnet-data', 'A-rank'],
  ['Cloudflare Web Perf', 'cloudflare-web-perf', 'A-rank'],
  ['React Native Brownfield Migration', 'react-native-brownfield-migration', 'A-rank'],
  ['Microsoft Foundry Tools', 'microsoft-foundry-tools', 'B-rank'],
  ['Verification Before Completion', 'verification-before-completion', 'A-rank'],
  ['Doc Co-Authoring', 'doc-coauthoring', 'A-rank'],
  ['Product Marketing Context', 'product-marketing-context', 'A-rank'],
  ['React View Transitions', 'react-view-transitions', 'A-rank'],
  ['GH Fix CI', 'gh-fix-ci', 'A-rank'],
  ['Building Secure Contracts', 'building-secure-contracts', 'A-rank'],
  ['.NET Diagnostics', 'dotnet-diag', 'A-rank'],
  ['Agents SDK', 'agents-sdk', 'A-rank'],
  ['Azure Functions', 'azure-functions', 'A-rank'],
  ['Receiving Code Review', 'receiving-code-review', 'A-rank'],
  ['Slack GIF Creator', 'slack-gif-creator', 'B-rank'],
  ['Marketing Ideas', 'marketing-ideas', 'A-rank'],
  ['Vercel CLI with Tokens', 'vercel-cli-with-tokens', 'A-rank'],
  ['GH Address Comments', 'gh-address-comments', 'A-rank'],
  ['Differential Review', 'differential-review', 'A-rank'],
  ['.NET MAUI', 'dotnet-maui', 'A-rank'],
  ['Azure App Service', 'azure-app-service', 'A-rank'],
  ['Writing Plans', 'writing-plans', 'A-rank'],
  ['Web Artifacts Builder', 'web-artifacts-builder', 'A-rank'],
  ['Social Content', 'social-content', 'A-rank'],
  ['Security Best Practices', 'security-best-practices', 'A-rank'],
  ['Property-Based Testing', 'property-based-testing', 'A-rank'],
  ['.NET MSBuild', 'dotnet-msbuild', 'A-rank'],
  ['Azure Kubernetes Service', 'azure-kubernetes-service', 'A-rank'],
  ['Executing Plans', 'executing-plans', 'A-rank'],
  ['Internal Comms', 'internal-comms', 'A-rank'],
  ['Copy Editing', 'copy-editing', 'A-rank'],
  ['Security Threat Model', 'security-threat-model', 'A-rank'],
  ['.NET NuGet', 'dotnet-nuget', 'A-rank'],
  ['Azure Container Apps', 'azure-container-apps', 'A-rank'],
  ['Dispatching Parallel Agents', 'dispatching-parallel-agents', 'A-rank'],
  ['Canvas Design', 'canvas-design', 'A-rank'],
  ['Launch Strategy', 'launch-strategy', 'A-rank'],
  ['Sentry Skill', 'sentry-skill', 'A-rank'],
  ['.NET Template Engine', 'dotnet-template-engine', 'A-rank'],
  ['Azure Static Web Apps', 'azure-static-web-apps', 'A-rank'],
  ['Using Git Worktrees', 'using-git-worktrees', 'A-rank'],
  ['Algorithmic Art', 'algorithmic-art', 'A-rank'],
  ['Programmatic SEO', 'programmatic-seo', 'A-rank'],
  ['Figma Implement Design', 'figma-implement-design', 'A-rank'],
  ['.NET Test', 'dotnet-test', 'S-rank'],
  ['Azure DevOps', 'azure-devops', 'A-rank'],
  ['Using Superpowers', 'using-superpowers', 'A-rank'],
  ['Theme Factory', 'theme-factory', 'A-rank'],
  ['Pricing Strategy', 'pricing-strategy', 'A-rank'],
  ['Figma', 'figma', 'A-rank'],
  ['.NET Upgrade', 'dotnet-upgrade', 'A-rank'],
  ['Azure Pipelines', 'azure-pipelines', 'A-rank'],
  ['Brand Guidelines', 'brand-guidelines', 'A-rank'],
  ['Competitor Profiling', 'competitor-profiling', 'A-rank'],
  ['Jupyter Notebook', 'jupyter-notebook', 'A-rank'],
  ['Azure Cosmos DB', 'azure-cosmos-db', 'A-rank'],
  ['PPTX', 'pptx', 'S-rank'],
  ['Page CRO', 'page-cro', 'A-rank'],
  ['Linear', 'linear', 'A-rank'],
  ['Azure SQL Database', 'azure-sql-database', 'A-rank'],
  ['DOCX', 'docx', 'S-rank'],
  ['Analytics Tracking', 'analytics-tracking', 'A-rank'],
  ['Notion Knowledge Capture', 'notion-knowledge-capture', 'A-rank'],
  ['Azure Blob Storage', 'azure-blob-storage', 'A-rank'],
  ['XLSX', 'xlsx', 'S-rank'],
  ['Schema Markup', 'schema-markup', 'A-rank'],
  ['OpenAI PDF', 'openai-pdf', 'A-rank'],
  ['Azure Key Vault', 'azure-key-vault', 'A-rank'],
  ['Azure Machine Learning', 'azure-machine-learning', 'A-rank'],
  ['Azure Cognitive Search', 'azure-cognitive-search', 'A-rank'],
  ['Azure Databricks', 'azure-databricks', 'A-rank'],
  ['Azure Monitor', 'azure-monitor', 'A-rank'],
];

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

function inferCategory(text) {
  const t = text.toLowerCase();
  if (/\bmcp\b|model context protocol/.test(t)) return 'mcp';
  if (/security|audit|semgrep|threat|clawsec|auth|contract/.test(t)) return 'security';
  if (/ui|ux|design|figma|tailwind|shadcn|animate|canvas|apple|theme|brand|landing/.test(t)) return 'design';
  if (/azure|aws|cloudflare|vercel|netlify|render|terraform|kubernetes|devops|ci|sentry|wrangler/.test(t))
    return 'devops';
  if (/playwright|browser|firecrawl|scrape|automation|webapp-testing/.test(t)) return 'automation';
  if (/research|scientific|jupyter|clickhouse|postgres|sql|databricks|neon|tinybird|huggingface|hugging face/.test(t))
    return 'research';
  if (/remotion|video|imagegen|three\.js|lut|gif|art/.test(t)) return 'image-video';
  if (/seo|marketing|cro|copywriting|pricing|social|launch|competitor|analytics/.test(t)) return 'business';
  if (/pdf|docx|pptx|xlsx|notion|linear|prose|doc|writing|comms|planning/.test(t)) return 'productivity';
  if (/react|python|dotnet|\.net|swift|expo|wordpress|sanity|bug|debug|test|git|code/.test(t)) return 'coding';
  return 'agents';
}

const existingSkills = queryD1('SELECT id, LOWER(name) AS lname FROM skills;');
const existingIds = new Set(existingSkills.map((s) => s.id));
const existingNames = new Set(existingSkills.map((s) => s.lname));
const existingRepoUrls = new Set(
  queryD1('SELECT LOWER(url) AS url FROM repositories;').map((r) => r.url.replace(/\/+$/, ''))
);

const missing = CANDIDATES.filter(
  ([name, slug]) => !existingIds.has(slug) && !existingNames.has(name.toLowerCase())
);

console.log(`Checking ${missing.length} candidate(s) not matched by exact name/id (${CANDIDATES.length} total)...`);

const toInsert = [];
let idx = 0;

async function fetchPage(slug) {
  try {
    const res = await fetch(`https://agenticskills.io/skills/${slug}`, {
      headers: { 'User-Agent': 'SkillAtlas-Curator/1.0' },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const ghMatches = html.match(/https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/g) || [];
    const repoUrl = ghMatches
      .map((u) => u.replace(/\.git$/, '').replace(/\/+$/, ''))
      .find((u) => !u.toLowerCase().includes('agenticskills'));
    const descMatch =
      html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i) ||
      html.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i);
    const desc = descMatch ? descMatch[1].replace(/\s+/g, ' ').trim() : '';
    return { repoUrl, desc };
  } catch {
    return null;
  }
}

async function worker() {
  while (idx < missing.length) {
    const [name, slug, rank] = missing[idx++];
    const info = await fetchPage(slug);
    const sourceUrl = info?.repoUrl || `https://agenticskills.io/skills/${slug}`;
    const normalizedSource = sourceUrl.toLowerCase().replace(/\/+$/, '');
    if (info?.repoUrl && existingRepoUrls.has(normalizedSource)) {
      continue; // Already indexed via its parent GitHub repo!
    }

    const author = info?.repoUrl
      ? info.repoUrl.split('/')[3] || 'community'
      : 'agenticskills';
    const quality = rank === 'S-rank' ? 9 : rank === 'A-rank' ? 8 : rank === 'B-rank' ? 7 : 6;
    const status = quality >= 9 ? 'excellent' : quality >= 7 ? 'good' : 'promising';
    const category = inferCategory(`${name} ${slug} ${info?.desc || ''}`);
    const cleanDesc =
      info?.desc && info.desc.length >= 20
        ? info.desc.slice(0, 260)
        : `${name} AI agent skill for ${category} workflows.`;

    const skillId = slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    if (existingIds.has(skillId)) continue;

    existingIds.add(skillId);
    if (info?.repoUrl) existingRepoUrls.add(normalizedSource);

    toInsert.push({
      id: skillId,
      repoId: `agenticskills-${skillId}`,
      url: sourceUrl,
      author,
      name,
      desc: cleanDesc,
      category,
      quality,
      status,
    });
  }
}

await Promise.all(Array.from({ length: 8 }, () => worker()));

console.log(`Found ${toInsert.length} new unique skill(s) to add to D1.`);

if (toInsert.length > 0) {
  const today = new Date().toISOString().slice(0, 10);
  const lines = [`-- Ingested ${toInsert.length} unique skills from agenticskills list on ${today}`, ''];

  for (const s of toInsert) {
    const what = `${s.name} provides reusable agent instructions and workflows for ${s.category}.`;
    const bestFor = JSON.stringify([`Developers working on ${s.category} tasks`]);
    const verdict = `${s.status === 'excellent' ? 'Excellent' : 'Good'} curated skill (${s.quality}/10 from external directory signals).`;
    const cats = JSON.stringify([s.category]);
    const tags = JSON.stringify(['agent-skills', s.category]);

    lines.push(
      `INSERT OR IGNORE INTO repositories (id, url, author, stars, license, source_type, last_pushed, last_updated) ` +
        `VALUES (${sqlStr(s.repoId)}, ${sqlStr(s.url)}, ${sqlStr(s.author)}, NULL, 'unknown', ${sqlStr(
          s.url.includes('github.com') ? 'github' : 'directory'
        )}, ${sqlStr(today)}, ${sqlStr(today)});`
    );
    lines.push(
      `INSERT OR IGNORE INTO skills (id, repo_id, name, clean_description, what_it_does, best_for, verdict, primary_category, categories, tags, skill_path, quality, status, tested_status, security_status, added, last_reviewed) ` +
        `VALUES (${sqlStr(s.id)}, ${sqlStr(s.repoId)}, ${sqlStr(s.name)}, ${sqlStr(s.desc)}, ${sqlStr(what)}, ${sqlStr(
          bestFor
        )}, ${sqlStr(verdict)}, ${sqlStr(s.category)}, ${sqlStr(cats)}, ${sqlStr(tags)}, ${sqlStr(
          `skills/${s.category}/${s.id}.md`
        )}, ${s.quality}, ${sqlStr(s.status)}, 0, 'unverified', ${sqlStr(today)}, ${sqlStr(today)});`
    );
    lines.push(
      `INSERT OR IGNORE INTO skill_agents (skill_id, agent_name) VALUES (${sqlStr(s.id)}, 'claude-code');`
    );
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
  console.log(`Successfully ingested ${toInsert.length} new skill(s) into remote D1.`);
}
