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

const AGENT_PATTERNS = [
  ['claude-code', /\bclaude code\b|claude-code|\.claude\/skills|claude_desktop_config/i, /\bclaude\s+code\b|claude-code/i],
  ['codex', /\bopenai codex\b|\bcodex\b/i, /\bcodex\b/i],
  ['cursor', /\bcursor\b|\.cursor\//i, /\bcursor\b/i],
  ['gemini-cli', /\bgemini cli\b|gemini-cli/i, /\bgemini\s+cli\b|gemini-cli/i],
  ['github-copilot', /\bgithub copilot\b|\.github\/copilot/i, /\bgithub\s+copilot\b|\bcopilot\b/i],
  ['windsurf', /\bwindsurf\b/i, /\bwindsurf\b/i],
  ['cline', /\bcline\b/i, /\bcline\b/i],
  ['opencode', /\bopencode\b/i, /\bopencode\b/i],
  ['kiro', /\bkiro\b/i, /\bkiro\b/i],
  ['antigravity', /\bantigravity\b/i, /\bantigravity\b/i],
  ['roo-code', /\broo code\b|roo-code/i, /\broo\s+code\b|roo-code/i],
  ['aider', /\baider\b/i, /\baider\b/i],
];

export function isValidSkillMdContent(raw) {
  const text = String(raw || '').trim();
  if (text.length < 20) return false;
  if (/^\s*<!doctype\s+html|^\s*<html/i.test(text)) return false;
  return (
    /(?:^|\n)---\s*\n[\s\S]*?\b(?:name|description)\s*:/i.test(text) ||
    /(?:^|\n)#+\s+\S+/m.test(text)
  );
}

export function discoverNestedSkillPaths(treeItems, subpathPrefix = '') {
  const prefix = subpathPrefix ? `${subpathPrefix.replace(/^\/+|\/+$/g, '')}/` : '';
  const paths = [];
  for (const item of treeItems || []) {
    const p = typeof item === 'string' ? item : item?.path;
    const type = typeof item === 'string' ? 'blob' : item?.type || 'blob';
    if (!p || type !== 'blob') continue;
    if (prefix && !p.startsWith(prefix)) continue;
    if (/(?:^|\/)(?:node_modules|\.git)\//i.test(p)) continue;
    if (/(?:^|\/)SKILL\.md$/i.test(p)) {
      paths.push(p);
    }
  }
  return Array.from(new Set(paths)).sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
}

function detectAgentsFromText(text) {
  const raw = String(text || '');
  const sentences = raw
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const incompatible = new Set();
  const supported = new Set();
  const runsInsideExplicit = new Set();

  const INCOMPAT_RE = /\b(?:not compatible with|incompatible with|does not support|do not support|not supported (?:on|in|for)|unsupported (?:on|in|for)|cannot run (?:in|on)|not for)\b/i;
  const CONTEXT_RE = /\b(?:works? with|compatible with|supports?|supported (?:by|on|in)|install(?:able)? (?:in|for|on)|add to|configure(?:s|d)? mcp|connect(?:s|ed)? via mcp|queries? in|runs? (?:inside|in)|plugin for|extension for|skills? for|for|in)\b|\.claude\/skills|\.cursor\/|\.github\/copilot|mcpservers|npx\s+skills\s+add/i;
  const RUNS_INSIDE_RE = /\b(?:runs? (?:inside|in)|install(?:able)? (?:in|for)|plugin for|skills? for)\b|\.claude\/skills|\.cursor\//i;

  for (const sentence of sentences) {
    for (const [slug, matchRe, bareRe] of AGENT_PATTERNS) {
      if (!matchRe.test(sentence) && !bareRe.test(sentence)) continue;
      if (INCOMPAT_RE.test(sentence)) {
        incompatible.add(slug);
        continue;
      }
      if (CONTEXT_RE.test(sentence) || /\.claude\/skills|\.github\/copilot|\.cursor\//i.test(sentence)) {
        supported.add(slug);
        if (RUNS_INSIDE_RE.test(sentence)) {
          runsInsideExplicit.add(slug);
        }
      }
    }
  }

  for (const slug of incompatible) {
    supported.delete(slug);
    runsInsideExplicit.delete(slug);
  }

  return {
    supported: Array.from(supported),
    incompatible: Array.from(incompatible),
    runsInsideExplicit,
  };
}

const VALID_PRIMARY_TYPES = new Set([
  'Agent Skill',
  'MCP Server',
  'CLI Tool',
  'Web Application',
  'API',
  'Library',
  'Framework',
  'IDE Extension',
  'Workflow',
  'Agent Platform',
  'Directory',
  'Other',
]);

export function classifyRecord(entry) {
  const validRootSkillMd = isValidSkillMdContent(entry.skill_md_excerpt);
  const validNestedSkills = Array.isArray(entry.nested_skills)
    ? entry.nested_skills.filter((ns) => isValidSkillMdContent(typeof ns === 'string' ? ns : ns?.content))
    : [];
  const nestedContent = validNestedSkills
    .map((ns) => (typeof ns === 'string' ? ns : ns?.content || ''))
    .join('\n');
  const repoRawCombined = `${validRootSkillMd ? entry.skill_md_excerpt : ''}\n${entry.readme_excerpt || ''}`;
  const rawCombined = `${repoRawCombined}\n${nestedContent}`;
  const evidenceText = stripMarkup(`${entry.current_description || ''} ${rawCombined.slice(0, 800)}`).toLowerCase();
  const headText = stripMarkup(`${entry.name} ${entry.current_description || ''} ${rawCombined.slice(0, 500)}`).toLowerCase();
  const lower = `${entry.name} ${entry.id} ${rawCombined}`.toLowerCase();
  const hasSkillMd = validRootSkillMd || validNestedSkills.length > 0;
  const hasNonEnglishUpstream =
    NON_ENGLISH_RE.test(parseFrontmatterDescription(entry.skill_md_excerpt)) ||
    (NON_ENGLISH_RE.test(stripMarkup(entry.readme_excerpt).slice(0, 600)) &&
      !/english\s*[·|]/i.test(entry.readme_excerpt));

  // Determine resource types from upstream/description evidence (never from name/id alone)
  const resourceTypes = [];
  if (
    /\b(curated list|awesome list|directory of|collection of .*links)\b/i.test(evidenceText) ||
    (/\bawesome\b/i.test(entry.name) && /\b(list|directory|collection|resources|links)\b/i.test(evidenceText))
  ) {
    resourceTypes.push('Directory');
  }
  if (/\b(guardrail framework|analytics framework|agent framework|web framework|framework for)\b/i.test(evidenceText)) {
    resourceTypes.push('Framework');
  }
  if (/\b(sdk|software development kit|python library|javascript library|typescript library|npm package|pip package|library for)\b/i.test(evidenceText)) {
    resourceTypes.push('Library');
  }
  if (/\bmcp server\b|model context protocol\s*(?:\([^)]+\)\s*)?server/i.test(evidenceText)) {
    resourceTypes.push('MCP Server');
  }
  if (/\b(security scanner|cli tool|command[- ]line tool|command[- ]line utility|cli utility)\b/i.test(evidenceText)) {
    resourceTypes.push('CLI Tool');
  }
  if (/\b(web app|web application|hosted web tool|saas web)\b/i.test(evidenceText)) {
    resourceTypes.push('Web Application');
  }
  if (
    /\b(agent platform|ai agent platform|platform for (?:building|managing|orchestrating) (?:ai )?agents|observability platform|manage ai agents|kubernetes|kubesphere|langfuse|paperclip)\b/i.test(evidenceText)
  ) {
    resourceTypes.push('Agent Platform');
  }
  if (
    hasSkillMd ||
    /\bskill\.md\b|coding[- ]agent skill|agent skills?\b|claude skills?\b|design skill|skills? for (?:your )?(?:coding )?agents?|for claude code/i.test(
      evidenceText
    )
  ) {
    if (!resourceTypes.includes('Directory') || /\bskill\.md\b/i.test(evidenceText) || hasSkillMd) {
      resourceTypes.push('Agent Skill');
    }
  }

  const existingValidType =
    entry.current_primary_resource_type && VALID_PRIMARY_TYPES.has(entry.current_primary_resource_type)
      ? entry.current_primary_resource_type
      : null;

  if (resourceTypes.length === 0) {
    resourceTypes.push(existingValidType || 'Other');
  }

  let primaryType = resourceTypes[0];
  if (existingValidType && resourceTypes.includes(existingValidType)) {
    primaryType = existingValidType;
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

  // Clean best_for (remove placeholders and stale pre-remediation metadata prefixes!)
  let bestFor = (entry.current_best_for || []).filter(
    (b) =>
      !/^Developers working on .+ tasks$/i.test(b) &&
      !/^Primary goal:/i.test(b) &&
      !/^(Works with|Key topics):/i.test(b) &&
      !NON_ENGLISH_RE.test(b)
  );
  if (bestFor.length < 2) {
    const WORK_AREA_TASKS = {
      Frontend: 'Building and refining frontend UI components',
      'UI/UX Design': 'Implementing UI/UX design patterns and visual polish',
      Backend: 'Developing and integrating backend APIs and services',
      Testing: 'Automating test execution and quality verification',
      Security: 'Auditing codebases and configurations for security issues',
      DevOps: 'Automating CI/CD, deployment, and infrastructure workflows',
      Research: 'Conducting technical research and structured analysis',
      Documentation: 'Authoring and maintaining technical documentation',
      'General Productivity': 'Streamlining developer and knowledge workflows',
    };
    const primaryTask = `Applying ${entry.name} for ${primaryCapability.toLowerCase()}`;
    const secondaryTask =
      WORK_AREA_TASKS[workAreas[0]] || `Automating ${workAreas[0].toLowerCase()} engineering workflows`;
    bestFor = [primaryTask, secondaryTask];
  }

  // Agent compatibility with evidence & relation:
  // Use repository-level evidence (root SKILL.md + README) only — never aggregate nested SKILL.md compatibility onto the repo record.
  const detected = detectAgentsFromText(repoRawCombined);
  const byAgent = new Map();
  const isScanner = /skill-spector|scanner/i.test(entry.id);

  if (primaryType === 'Directory' || primaryType === 'Web Application') {
    // Directories and standalone web apps don't "run inside" agents
  } else {
    // Preserve valid existing compatibility relationships unless contradicted
    if (Array.isArray(entry.current_agent_compatibility)) {
      for (const cur of entry.current_agent_compatibility) {
        if (
          cur &&
          cur.agent &&
          cur.relation &&
          cur.relation !== 'unknown' &&
          cur.evidence &&
          cur.evidence !== 'unknown'
        ) {
          byAgent.set(cur.agent, {
            agent: cur.agent,
            relation: cur.relation,
            evidence: cur.evidence,
          });
        }
      }
    }

    if (isScanner) {
      for (const ag of detected.supported.slice(0, 4)) {
        byAgent.set(ag, {
          agent: ag,
          relation: 'inspects_files_for',
          evidence: 'officially_supported',
        });
      }
    } else {
      const isMcpConnected =
        primaryType === 'MCP Server' ||
        resourceTypes.includes('MCP Server') ||
        /\bconfigure mcp\b|connect(?:s)? via mcp/i.test(repoRawCombined);

      for (const ag of detected.supported) {
        const relation = isMcpConnected
          ? 'connects_via_mcp'
          : validRootSkillMd || detected.runsInsideExplicit.has(ag)
            ? 'runs_inside'
            : null;
        if (!relation) continue; // Never create (declared_by_author, unknown)
        const existing = byAgent.get(ag);
        if (!existing || (existing.evidence !== 'tested' && existing.evidence !== 'officially_supported')) {
          byAgent.set(ag, {
            agent: ag,
            relation,
            evidence: 'declared_by_author',
          });
        }
      }

      if (byAgent.size === 0 && validRootSkillMd) {
        byAgent.set('claude-code', {
          agent: 'claude-code',
          relation: 'runs_inside',
          evidence: 'format_compatible',
        });
      }
    }

    // Explicit incompatibility always overrides or records not_applicable
    for (const ag of detected.incompatible) {
      byAgent.set(ag, {
        agent: ag,
        relation: 'not_applicable',
        evidence: 'declared_by_author',
      });
    }
  }
  const agentCompatibility = Array.from(byAgent.values());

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

export function buildFtsReplaceSql(skillId) {
  const escId = `'${String(skillId ?? '').replace(/'/g, "''")}'`;
  return [
    `INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags) SELECT id, COALESCE(name, ''), COALESCE(clean_description, ''), COALESCE(what_it_does, ''), COALESCE(tags, '[]') FROM skills WHERE id=${escId};`,
    `DELETE FROM skills_fts WHERE id=${escId} AND rowid < (SELECT MAX(rowid) FROM skills_fts WHERE id=${escId}) AND EXISTS (SELECT 1 FROM skills_fts f JOIN skills s ON s.id = f.id WHERE f.id=${escId} AND f.rowid = (SELECT MAX(rowid) FROM skills_fts WHERE id=${escId}) AND COALESCE(f.name, '') = COALESCE(s.name, '') AND COALESCE(f.clean_description, '') = COALESCE(s.clean_description, '') AND COALESCE(f.what_it_does, '') = COALESCE(s.what_it_does, '') AND COALESCE(f.tags, '[]') = COALESCE(s.tags, '[]'));`,
  ];
}

export function replaceSkillFtsRow(db, skillId) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags)
       SELECT id, COALESCE(name, ''), COALESCE(clean_description, ''), COALESCE(what_it_does, ''), COALESCE(tags, '[]')
       FROM skills
       WHERE id = ?`
    ).run(skillId);
    db.prepare(
      `DELETE FROM skills_fts
       WHERE id = ?
         AND rowid < (SELECT MAX(rowid) FROM skills_fts WHERE id = ?)
         AND EXISTS (
           SELECT 1
           FROM skills_fts f
           JOIN skills s ON s.id = f.id
           WHERE f.id = ?
             AND f.rowid = (SELECT MAX(rowid) FROM skills_fts WHERE id = ?)
             AND COALESCE(f.name, '') = COALESCE(s.name, '')
             AND COALESCE(f.clean_description, '') = COALESCE(s.clean_description, '')
             AND COALESCE(f.what_it_does, '') = COALESCE(s.what_it_does, '')
             AND COALESCE(f.tags, '[]') = COALESCE(s.tags, '[]')
         )`
    ).run(skillId, skillId, skillId, skillId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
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
    sqlLines.push(...buildFtsReplaceSql(r.id));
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
