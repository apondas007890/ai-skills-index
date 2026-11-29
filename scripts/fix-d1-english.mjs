import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR } from './skill-parser.mjs';

const DB_NAME = process.env.D1_DATABASE_NAME || 'skillatlas-db';
const AUDIT_FILE = path.join(ROOT_DIR, 'db', 'description-audit.json');
const PATCH_SQL = path.join(ROOT_DIR, 'db', 'english-patch.sql');

const NON_ENGLISH_RE =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;

// Curated factual English rewrites for top non-English skills (verified from their repo descriptions)
const MANUAL_ENGLISH_OVERRIDES = {
  'alchaincyf-nuwa-skill':
    'Distills a person’s mental models, decision heuristics, and communication patterns from public writings into reusable AI agent skills. Best for building persona-aligned reasoning workflows.',
  'freestylefly-awesome-gpt-image-2':
    'Prompt-as-code library for GPT Image 2 and 2.5 featuring 530+ examples, 20+ production templates, and reusable image-generation skills with side-by-side prompt comparisons.',
  'alchaincyf-huashu-design':
    'HTML-native design skill for Claude Code, Codex, and Cursor that generates web pages, app prototypes, App Store promo graphics, editable PPTX decks, animations, and infographics across 92 style presets.',
  'titanwings-distilly':
    'Distills individual thinking styles, workflows, and expertise into reusable SKILL.md modules for any coding agent or bot (formerly Colleague Skill).',
  'op7418-humanizer-zh':
    'Chinese-text adaptation of the Humanizer skill for Claude Code designed to detect and remove AI-generated writing patterns and clichés.',
  'kkkkhazix-khazix-skills':
    'Collection of modular agent skills for Claude Code and Codex including goal definition (leader), code cleanliness (neat-freak), analysis, and writing workflows.',
  'jnmetacode-agency-agents-zh':
    'Library of 277 plug-and-play AI specialist agent roles across 20 engineering, design, marketing, and finance domains with DAG-based multi-agent orchestration for Claude Code, Cursor, and Copilot.',
  'kangarooking-cangjie-skill':
    'Distills books, long-form videos, and podcasts into structured, executable Agent Skills for Claude Code, Codex, Cursor, Gemini CLI, and Roo Code.',
  'anbeime-skill':
    'Curated AI agent skill packs covering document processing, content creation, software development, machine learning, and automated workflows.',
  'emilkowalski-skills':
    'Design-engineering skills by Emil Kowalski focused on UI motion, micro-interactions, and front-end polish for designers and engineers.',
  'aden-hive-hive':
    'Multi-agent harness for production AI systems, providing structured orchestration, evaluation, and runtime coordination for coding and task agents.',
  'openclaw-clawhub':
    'Skill and plugin registry for OpenClaw agents, enabling discovery, packaging, and management of reusable agent capabilities.',
  'superdesigndev-superdesign':
    'Open-source AI product design agent that generates UI layouts, component iterations, and front-end prototypes directly inside coding workflows.',
  'cisco-ai-defense-skill-scanner':
    'Security scanner for AI agent skills that inspects SKILL.md files and bundled scripts for prompt injection, unsafe commands, and malicious patterns.',
  'k-dense-ai-claude-scientific-writer':
    'Scientific writing skill for Claude that assists with literature synthesis, structured research drafts, citations, and technical manuscripts.',
};

// Non-skill tutorial/guide repos found in audit to remove from catalog
const REMOVE_IDS = ['liyupi-ai-guide'];

function cleanText(text) {
  return String(text || '')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function translateToEnglish(text) {
  const cleaned = cleanText(text);
  if (!cleaned) return '';
  if (!NON_ENGLISH_RE.test(cleaned)) return cleaned;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(
      cleaned.slice(0, 800)
    )}`;
    const res = await fetch(url);
    if (!res.ok) return cleaned;
    const data = await res.json();
    const translated = Array.isArray(data?.[0])
      ? data[0].map((part) => part?.[0] || '').join('')
      : '';
    return cleanText(translated) || cleaned;
  } catch {
    return cleaned;
  }
}

function sqlStr(val) {
  return `'${String(val || '').replace(/'/g, "''")}'`;
}

const audit = JSON.parse(fs.readFileSync(AUDIT_FILE, 'utf8'));
const sqlLines = ['-- English cleanup and top description improvements', ''];

for (const id of REMOVE_IDS) {
  sqlLines.push(`DELETE FROM skill_agents WHERE skill_id = ${sqlStr(id)};`);
  sqlLines.push(`DELETE FROM skills WHERE id = ${sqlStr(id)};`);
}

let updatedCount = 0;

for (const item of audit.nonEnglish) {
  if (REMOVE_IDS.includes(item.id)) continue;

  let nextName = cleanText(item.name);
  if (NON_ENGLISH_RE.test(nextName)) {
    nextName = await translateToEnglish(nextName);
  }

  let nextDesc = MANUAL_ENGLISH_OVERRIDES[item.id];
  if (!nextDesc) {
    nextDesc = await translateToEnglish(item.clean_description);
  }
  // If translation still has non-English chars, strip non-ASCII fallback
  if (NON_ENGLISH_RE.test(nextDesc)) {
    nextDesc = nextDesc.replace(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]+/g, '').replace(/\s+/g, ' ').trim();
  }
  if (!nextDesc || nextDesc.length < 12) {
    nextDesc = `AI agent skill (${nextName}) providing reusable workflows and instructions.`;
  }

  let nextWhat = cleanText(item.what_it_does);
  if (NON_ENGLISH_RE.test(nextWhat)) {
    nextWhat = await translateToEnglish(nextWhat);
  }

  sqlLines.push(
    `UPDATE skills SET name = ${sqlStr(nextName)}, clean_description = ${sqlStr(nextDesc)}, what_it_does = ${sqlStr(nextWhat)} WHERE id = ${sqlStr(item.id)};`
  );
  updatedCount++;
}

for (const [id, desc] of Object.entries(MANUAL_ENGLISH_OVERRIDES)) {
  if (!audit.nonEnglish.some((x) => x.id === id)) {
    sqlLines.push(`UPDATE skills SET clean_description = ${sqlStr(desc)} WHERE id = ${sqlStr(id)};`);
    updatedCount++;
  }
}

sqlLines.push('');
sqlLines.push('DELETE FROM skills_fts;');
sqlLines.push(
  'INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags) SELECT id, name, clean_description, what_it_does, tags FROM skills;'
);
sqlLines.push('');

fs.writeFileSync(PATCH_SQL, sqlLines.join('\n'), 'utf8');
console.log(`Generated ${PATCH_SQL} with ${updatedCount} updates and ${REMOVE_IDS.length} removals.`);

execFileSync(
  'npx',
  ['wrangler', 'd1', 'execute', DB_NAME, '--remote', '--yes', '--file', PATCH_SQL],
  { stdio: 'inherit', shell: process.platform === 'win32' }
);
console.log('Applied English cleanup patch to remote D1 successfully.');
