import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT_DIR } from './skill-parser.mjs';

const IN_FILE = path.join(ROOT_DIR, 'data', 'pilot', 'upstream-70.json');
const OUT_20 = path.join(ROOT_DIR, 'data', 'pilot', 'remediated-sample-20.json');
const OUT_50 = path.join(ROOT_DIR, 'data', 'pilot', 'remediated-pilot-50.json');
const OUT_UNCERTAIN = path.join(ROOT_DIR, 'data', 'pilot', 'uncertain-records.json');
const OUT_SQL = path.join(ROOT_DIR, 'db', 'migrations', '0003_pilot_70_remediation.sql');

const NON_ENGLISH_RE =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;

function stripMarkup(raw) {
  return String(raw || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`{1,3}[^`]*`{1,3}/g, (m) => m.replace(/`/g, ''))
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*>|]+\s*/gm, '')
    .replace(/\*\*|__/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseFrontmatterDescription(skillMd) {
  const m = String(skillMd || '').match(/description:\s*(?:\|\s*\n([\s\S]*?)(?:\n[a-z_-]+:|\n---)|"([^"]+)"|'([^']+)'|([^\n]+))/i);
  if (!m) return '';
  return (m[1] || m[2] || m[3] || m[4] || '').replace(/\s+/g, ' ').trim();
}

function extractEnglishSentences(text, maxSentences = 3) {
  const clean = stripMarkup(text)
    .replace(/English\s*[·|]\s*[^.!?]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const candidates = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length >= 28 &&
        s.length <= 260 &&
        !NON_ENGLISH_RE.test(s) &&
        !/^(note|license|discord|twitter|follow|star|install|click|http)/i.test(s) &&
        !/shields\.io|badge|celebrating \d+k/i.test(s)
    );
  return candidates.slice(0, maxSentences);
}

function detectAgentsFromText(text) {
  const lower = text.toLowerCase();
  const checks = [
    ['claude-code', /\bclaude code\b|claude-code|\.claude\/skills/i],
    ['codex', /\bcodex\b|openai codex/i],
    ['cursor', /\bcursor\b/i],
    ['gemini-cli', /\bgemini cli\b|gemini-cli/i],
    ['github-copilot', /\bgithub copilot\b|copilot/i],
    ['windsurf', /\bwindsurf\b/i],
    ['cline', /\bcline\b/i],
    ['opencode', /\bopencode\b/i],
    ['kiro', /\bkiro\b/i],
    ['antigravity', /\bantigravity\b/i],
    ['roo-code', /\broo code\b|roo-code/i],
    ['aider', /\baider\b/i],
  ];
  const found = [];
  for (const [slug, re] of checks) {
    if (re.test(lower)) found.push(slug);
  }
  return found;
}

export function classifyRecord(entry) {
  const rawCombined = `${entry.skill_md_excerpt || ''}\n${entry.readme_excerpt || ''}`;
  const headText = stripMarkup(`${entry.name} ${entry.current_description || ''} ${rawCombined.slice(0, 500)}`).toLowerCase();
  const lower = `${entry.name} ${entry.id} ${rawCombined}`.toLowerCase();
  const hasSkillMd = Boolean(entry.skill_md_excerpt && entry.skill_md_excerpt.trim().length > 0);
  const hasNonEnglishUpstream =
    NON_ENGLISH_RE.test(parseFrontmatterDescription(entry.skill_md_excerpt)) ||
    (NON_ENGLISH_RE.test(stripMarkup(entry.readme_excerpt).slice(0, 600)) &&
      !/english\s*[·|]/i.test(entry.readme_excerpt));

  // Determine resource types accurately from title + head summary + SKILL.md
  const resourceTypes = [];
  if (
    /^awesome[- ]/i.test(entry.id) ||
    /\bawesome\b|curated list|directory of|collection of .*links/i.test(`${entry.name} ${headText}`)
  ) {
    resourceTypes.push('Directory');
  }
  if (
    hasSkillMd ||
    /\bskill\.md\b|coding[- ]agent skill|agent skills?\b|claude skills?\b|design skill|skills? for (?:your )?(?:coding )?agents?|for claude code/i.test(
      `${entry.name} ${headText}`
    ) ||
    /-skill$/i.test(entry.id) ||
    /-skills$/i.test(entry.id)
  ) {
    if (!resourceTypes.includes('Directory') || /\bskill\.md\b/i.test(headText)) {
      resourceTypes.push('Agent Skill');
    }
  }
  if (/\bmcp server\b|model context protocol server/i.test(headText)) {
    resourceTypes.push('MCP Server');
  }
  if (/\bsecurity scanner\b|\bcli tool\b|\bcommand-line tool\b/i.test(headText)) {
    resourceTypes.push('CLI Tool');
  }
  if (/\bide\b.*\bframework\b|\bplatform\b.*\bide\b/i.test(headText)) {
    resourceTypes.push('Framework');
  }
  if (/\bplatform\b|workspace|observability|manage ai agents|kubernetes|kubesphere|langfuse|paperclip/i.test(headText) && !resourceTypes.includes('Agent Skill')) {
    resourceTypes.push('Agent Platform');
  }
  if (/\b3d\b.*\beditor\b|browser-based|web app/i.test(headText) && resourceTypes.length === 0) {
    resourceTypes.push('Web Application');
  }
  if (/\btemplate/i.test(entry.name) && !resourceTypes.includes('Template')) {
    resourceTypes.push('Template');
  }
  if (resourceTypes.length === 0) {
    resourceTypes.push('Agent Skill');
  }

  let primaryType = resourceTypes[0];
  if (/^awesome[- ]/i.test(entry.id) || /awesome[- ]/i.test(entry.name)) {
    primaryType = 'Directory';
  }

  // Keep valid non-mcp categories; only fix misclassified 'mcp' when not an MCP Server
  let primaryCategory = entry.primary_category;
  if (primaryCategory === 'mcp' && !resourceTypes.includes('MCP Server')) {
    if (/security scanner|security audit|reverse engineer|vulnerab/i.test(headText)) primaryCategory = 'security';
    else if (/\bdesign\b|\bui\b|\bux\b/i.test(headText)) primaryCategory = 'design';
    else if (/\bseo\b|\bmarketing\b/i.test(headText)) primaryCategory = 'business';
    else if (/\bbrowser\b|playwright|scrape/i.test(headText)) primaryCategory = 'automation';
    else if (/\bkubernetes\b|observability|cloud/i.test(headText)) primaryCategory = 'devops';
    else if (/\bengineering\b|\bsoftware\b|\bide\b|\bcode\b|\brust\b/i.test(headText)) primaryCategory = 'coding';
    else primaryCategory = 'agents';
  }

  // Primary capability anchored to primaryCategory + headText (not incidental README words)
  let primaryCapability = 'Developer workflow support';
  if (primaryType === 'Directory') primaryCapability = 'Resource & skill discovery';
  else if (/reverse engineer|binary|disassembl/i.test(headText)) primaryCapability = 'Reverse engineering';
  else if (primaryCategory === 'security') primaryCapability = 'Security auditing & vetting';
  else if (primaryCategory === 'design') primaryCapability = 'UI/UX design & review';
  else if (primaryCategory === 'business' && /seo/i.test(headText)) primaryCapability = 'SEO auditing';
  else if (primaryCategory === 'business') primaryCapability = 'Marketing & growth workflows';
  else if (primaryCategory === 'automation') primaryCapability = 'Browser & workflow automation';
  else if (primaryCategory === 'image-video') primaryCapability = 'Visual & media generation';
  else if (primaryCategory === 'research') primaryCapability = 'Scientific & data research';
  else if (primaryCategory === 'youtube') primaryCapability = 'Topic & content research';
  else if (primaryCategory === 'productivity') primaryCapability = 'Writing & personal productivity';
  else if (primaryCategory === 'devops') primaryCapability = 'Cloud & DevOps workflows';
  else if (/observability|tracing|langfuse/i.test(headText)) primaryCapability = 'LLM observability & tracing';
  else if (/memory|rag|knowledge graph/i.test(headText)) primaryCapability = 'Agent memory & context';
  else if (primaryCategory === 'coding') primaryCapability = 'Software engineering workflows';
  else if (primaryType === 'Agent Platform') primaryCapability = 'Agent orchestration & management';
  else if (primaryCategory === 'agents') primaryCapability = 'Agent workflow skills';

  // Work areas
  const workAreas = [];
  if (/frontend|react|ui|ux|css|tailwind|html/i.test(lower)) workAreas.push('Frontend');
  if (/ui|ux|design|typography/i.test(lower)) workAreas.push('UI/UX Design');
  if (/backend|api|server|database|sql/i.test(lower)) workAreas.push('Backend');
  if (/security|audit|vulnerab|scanner/i.test(lower)) workAreas.push('Security');
  if (/test|tdd|qa|playwright/i.test(lower)) workAreas.push('Testing');
  if (/devops|kubernetes|docker|ci\/cd|observability/i.test(lower)) workAreas.push('DevOps');
  if (/research|scientific|arxiv|paper/i.test(lower)) workAreas.push('Research');
  if (/docs|documentation|writing|humaniz|readme/i.test(lower)) workAreas.push('Documentation');
  if (workAreas.length === 0) workAreas.push('General Productivity');

  // Environments
  const environments = [];
  if (resourceTypes.includes('Agent Skill') || resourceTypes.includes('Agent Platform')) {
    environments.push('AI coding agent');
  }
  if (resourceTypes.includes('MCP Server')) environments.push('MCP-compatible client');
  if (resourceTypes.includes('CLI Tool')) environments.push('Terminal');
  if (resourceTypes.includes('Web Application')) environments.push('Browser', 'Web application');
  if (resourceTypes.includes('Framework')) environments.push('IDE', 'Local development environment');
  if (environments.length === 0) environments.push('Local development environment');

  // Access methods & usage model
  const accessMethods = ['Source repository'];
  let usageModel = 'Other';
  if (primaryType === 'Agent Skill') {
    accessMethods.unshift('Agent skill repository');
    usageModel = 'Installable in an AI agent';
  } else if (primaryType === 'MCP Server') {
    accessMethods.unshift('MCP server source');
    usageModel = 'Connect through MCP';
  } else if (primaryType === 'CLI Tool') {
    usageModel = 'Install as a CLI tool';
  } else if (primaryType === 'Directory') {
    usageModel = 'Reference directory';
  } else if (primaryType === 'Web Application') {
    accessMethods.push('Hosted application');
    usageModel = 'Access through a website';
  } else if (primaryType === 'Framework' || primaryType === 'Library') {
    usageModel = 'Use as a library';
  }

  // Descriptions from upstream evidence
  const fmDesc = parseFrontmatterDescription(entry.skill_md_excerpt);
  const sentences = extractEnglishSentences(rawCombined, 4);
  const needsHumanReview = hasNonEnglishUpstream || sentences.length === 0;

  let shortDesc = entry.current_description || '';
  if (fmDesc && !NON_ENGLISH_RE.test(fmDesc) && fmDesc.length >= 35) {
    shortDesc = fmDesc.endsWith('.') ? fmDesc : `${fmDesc}.`;
  } else if (sentences.length > 0 && (/insufficiently/i.test(shortDesc) || shortDesc.length < 35 || NON_ENGLISH_RE.test(shortDesc))) {
    shortDesc = sentences[0];
  } else if (shortDesc.length < 35 || NON_ENGLISH_RE.test(shortDesc)) {
    shortDesc = `${primaryType} for ${primaryCapability.toLowerCase()} (upstream documentation requires manual review).`;
  }

  // Clean what_it_does (remove MCP boilerplate!)
  let whatItDoes = entry.current_what_it_does || '';
  const hasBoilerplate = /Provides Model Context Protocol \(MCP\) server integrations/i.test(whatItDoes);
  if (hasBoilerplate || NON_ENGLISH_RE.test(whatItDoes) || whatItDoes.length < 40) {
    if (sentences.length >= 2) {
      whatItDoes = sentences.slice(0, 3).join(' ');
    } else if (sentences.length === 1) {
      whatItDoes = `${sentences[0]} Upstream documentation is hosted in the ${entry.author} repository (${entry.evidence_url}).`;
    } else {
      whatItDoes = `Upstream documentation at ${entry.evidence_url} is primarily ${hasNonEnglishUpstream ? 'non-English' : 'visual/minimal'}; see the source repository for full technical specifications.`;
    }
  }

  // Clean best_for (remove placeholders!)
  let bestFor = (entry.current_best_for || []).filter(
    (b) => !/^Developers working on .+ tasks$/i.test(b) && !/^Primary goal:/i.test(b) && !NON_ENGLISH_RE.test(b)
  );
  if (bestFor.length < 2) {
    bestFor = [
      `Evaluating ${entry.name} for ${primaryCapability.toLowerCase()} workflows`,
      workAreas[0] !== 'General Productivity'
        ? `Supporting ${workAreas.slice(0, 2).join(' and ')} tasks`
        : `Reviewing ${primaryType.toLowerCase()} capabilities from ${entry.author}`,
    ];
  }

  // Agent compatibility with evidence & relation
  const detectedAgents = detectAgentsFromText(rawCombined);
  const agentCompatibility = [];
  if (primaryType === 'Directory' || primaryType === 'Web Application') {
    // Directories and standalone web apps don't "run inside" agents
  } else if (/skill-spector|scanner/i.test(entry.id)) {
    for (const ag of detectedAgents.slice(0, 4)) {
      agentCompatibility.push({
        agent: ag,
        relation: 'inspects_files_for',
        evidence: 'officially_supported',
      });
    }
  } else {
    const finalAgents = detectedAgents.length > 0 ? detectedAgents : (hasSkillMd ? ['claude-code'] : []);
    for (const ag of finalAgents) {
      agentCompatibility.push({
        agent: ag,
        relation: primaryType === 'MCP Server' ? 'connects_via_mcp' : hasSkillMd ? 'runs_inside' : 'unknown',
        evidence: detectedAgents.includes(ag) ? 'declared_by_author' : hasSkillMd ? 'format_compatible' : 'unknown',
      });
    }
  }

  const limitations = [];
  if (hasNonEnglishUpstream) limitations.push('Primary upstream documentation is non-English.');
  if (limitations.length === 0) limitations.push('Not sufficiently documented.');

  const verdict = `Evaluated from upstream repository signals (${entry.stars ? `${entry.stars.toLocaleString()} stars, ` : ''}${entry.license || 'unknown'} license) and ${entry.evidence_url}. Not independently hands-on tested.`;

  return {
    index: entry.index,
    batch: entry.batch,
    id: entry.id,
    name: entry.name,
    primary_category: primaryCategory,
    primary_resource_type: primaryType,
    resource_types: resourceTypes,
    primary_capability: primaryCapability,
    work_areas: workAreas,
    environments,
    access_methods: accessMethods,
    usage_model: usageModel,
    clean_description: shortDesc,
    what_it_does: whatItDoes,
    best_for: bestFor,
    limitations,
    verdict,
    agent_compatibility: agentCompatibility,
    evidence_url: entry.evidence_url,
    source_language: hasNonEnglishUpstream ? 'non-en' : 'en',
    needs_human_review: needsHumanReview,
    review_reason: hasNonEnglishUpstream
      ? 'Primary upstream README/SKILL.md contains non-English prose requiring human verification.'
      : sentences.length === 0
        ? 'Upstream README has minimal extractable English prose (image/HTML heavy).'
        : null,
  };
}

export function buildSqlStatements(records, headerComment) {
  const esc = (s) => `'${String(s ?? '').replace(/'/g, "''")}'`;
  const sqlLines = [
    headerComment,
    '-- DO NOT APPLY WITHOUT USER APPROVAL AND 0002_classification.sql',
  ];
  for (const r of records) {
    sqlLines.push(
      `UPDATE skills SET primary_category=${esc(r.primary_category)}, primary_resource_type=${esc(r.primary_resource_type)}, resource_types=${esc(JSON.stringify(r.resource_types))}, primary_capability=${esc(r.primary_capability)}, work_areas=${esc(JSON.stringify(r.work_areas))}, environments=${esc(JSON.stringify(r.environments))}, access_methods=${esc(JSON.stringify(r.access_methods))}, usage_model=${esc(r.usage_model)}, clean_description=${esc(r.clean_description)}, what_it_does=${esc(r.what_it_does)}, best_for=${esc(JSON.stringify(r.best_for))}, limitations=${esc(JSON.stringify(r.limitations))}, verdict=${esc(r.verdict)} WHERE id=${esc(r.id)};`
    );
    sqlLines.push(`DELETE FROM skill_agents WHERE skill_id=${esc(r.id)};`);
    for (const ac of r.agent_compatibility) {
      sqlLines.push(
        `INSERT INTO skill_agents (skill_id, agent_name, evidence_level, relation_type) VALUES (${esc(r.id)}, ${esc(ac.agent)}, ${esc(ac.evidence)}, ${esc(ac.relation)});`
      );
    }
  }
  return sqlLines.join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raw = JSON.parse(fs.readFileSync(IN_FILE, 'utf8'));
  const remediated = raw.map(classifyRecord);
  const sample20 = remediated.slice(0, 20);
  const pilot50 = remediated.slice(20, 70);
  const uncertain = remediated.filter((r) => r.needs_human_review);

  fs.writeFileSync(OUT_20, JSON.stringify(sample20, null, 2));
  fs.writeFileSync(OUT_50, JSON.stringify(pilot50, null, 2));
  fs.writeFileSync(OUT_UNCERTAIN, JSON.stringify(uncertain, null, 2));
  fs.writeFileSync(
    OUT_SQL,
    buildSqlStatements(remediated, '-- Staged Pilot Remediation (70 entries: 20-entry sample + 50-entry pilot)')
  );

  console.log(JSON.stringify({
    sample20Count: sample20.length,
    pilot50Count: pilot50.length,
    uncertainCount: uncertain.length,
    uncertainIds: uncertain.map((u) => u.id),
    typeCounts: remediated.reduce((acc, r) => {
      acc[r.primary_resource_type] = (acc[r.primary_resource_type] || 0) + 1;
      return acc;
    }, {}),
  }, null, 2));
}
