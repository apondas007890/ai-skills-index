# SkillAtlas — Evidence-Backed Audit Report & Implementation Plan

**Date:** 2026-12-01  
**Target Repo:** `d:\ai-skills-index` (`HEAD` `452e517`, `origin/main` `d7eb7cb`, live Worker at `bc265da`)  
**Live URL:** `https://skillatlas.apondas007890.workers.dev`

---

## 1. Executive Summary

- **What Works:** Cloudflare Worker + D1 (`skillatlas-db`, `1,148` skills), Hallmark design tokens, light/dark themes, FTS5 search with stop-words/synonyms and `match_reason`, 0 console errors, 0 failed network requests on page routes, and **0 installation commands** displayed on skill detail pages.
- **What Is Broken / Risky:**
  1. **Critical (`worker.js`):** Uncommitted `parseAgentCompatibility` splits `agent_pairs` on `'||'`, but `GROUP_CONCAT(DISTINCT ...)` uses SQLite's default `','` separator — multi-agent compatibility pairs will break when deployed.
  2. **High (`worker.js` + `db/migrations/0002_classification.sql`):** Uncommitted `worker.js` queries `0002_classification.sql` columns (`evidence_level`, `relation_type`, `primary_resource_type`, etc.) that do not exist in remote D1 yet.
  3. **High (`AboutPage.tsx`):** Live `/about` still says `"Verified Safe"` and `"installable and actionable AI coding capabilities"`, contradicting the product's honesty and discovery-only rules.
  4. **High (`Layout.tsx`):** Narrow desktop/tablet header (`~768px–960px`) overflows horizontally, clipping `GitHub` and pushing the theme toggle off-screen.
  5. **High (`scripts/test-local-d1.mjs`, `validate-skills.mjs`, `security-check.mjs`):** `test-local-d1.mjs` fails offline because `wrangler` isn't installed in `devDependencies`; `validate-skills.mjs` fails because `skills/` was removed in the D1-first migration.
  6. **High (Remote D1 Data):** `audit-full-catalogue.mjs` previously recorded `484` MCP boilerplate descriptions without MCP signals, `82` suspicious agent compatibility claims, `55` generic `best_for` placeholders, and `31` short descriptions across `1,148` remote entries.

---

## 2. Verified Findings (with Severity, Location, Evidence & Fix)

| ID | Severity | Location | Verified Evidence | Recommended Fix | Verification |
| --- | --- | --- | --- | --- | --- |
| **AUD-01** | **Critical** | `worker.js` (`parseAgentCompatibility` L118, `GROUP_CONCAT` L336, L589, L616) | `GROUP_CONCAT(DISTINCT ...)` emits `,`-delimited pairs; `parseAgentCompatibility` splits on `\|\|` | Use `GROUP_CONCAT(sa.agent_name \|\| '::' \|\| sa.evidence_level \|\| '::' \|\| sa.relation_type, '\|\|')` (safe because `(skill_id, agent_name)` is PK) | `node scripts/test-local-d1.mjs` with multi-agent skill |
| **AUD-02** | **High** | `worker.js` vs Remote D1 | Uncommitted `worker.js` selects `0002_classification.sql` columns not yet on remote D1 | Never deploy `worker.js` before migrating remote D1; document rollback & migration order | Local D1 test + pre-deploy checklist |
| **AUD-03** | **High** | `website/src/pages/AboutPage.tsx` L30, L55 | Live `/about` says `"Verified Safe"` and `"installable and actionable"` | Replace `"Verified Safe"` with `"Reviewed"`, clarify discovery-only multi-resource scope | `node scripts/test-search.mjs` + browser check |
| **AUD-04** | **High** | `website/src/components/Layout.tsx` L105-220 | Browser audit at `~847px–862px` showed header overflow clipping `GitHub` & theme toggle | Switch desktop nav breakpoint or compact spacing (`lg:flex` / responsive padding) so `768px–1024px` never clips | Browser check at `850px`, `1024px`, `1280px` |
| **AUD-05** | **High** | `README.md`, `CONTRIBUTING.md`, `AGENTS.md` | `README.md` & `CONTRIBUTING.md` describe deleted `skills/*.md` + GitHub Pages; `AGENTS.md` says React 19 (`package.json` is `^18.3.1`) | Rewrite `README.md` and `CONTRIBUTING.md` for D1-first; align `AGENTS.md` & `READFIRST.md` | Manual doc verification against codebase |
| **AUD-06** | **High** | `scripts/validate-skills.mjs`, `scripts/security-check.mjs`, `scripts/test-local-d1.mjs` | `validate-skills.mjs` exits 1 (`skills/` missing); `test-local-d1.mjs` fails offline (`npx wrangler` network lookup) | Update `validate-skills.mjs` / `security-check.mjs` to gracefully handle D1-first repo (validate code/schema/audit scripts); keep `test-local-d1.mjs` resilient | Run `npm run security`, `node scripts/test-classification.mjs`, `node scripts/test-search.mjs` |
| **AUD-07** | **Medium** | `website/src/pages/ExplorePage.tsx` L178 & drawer | Search triggers `sort=relevance` while Sort `<select>` displays `"Quality Score"`; Filters drawer lacks `role="dialog"` / `aria-modal="true"` | Add `'relevance'` option / sync Sort label; add `role="dialog"` and `aria-modal="true"` to Filters drawer | `npm run build` + browser check |
| **AUD-08** | **Medium** | `website/src/components/SkillCard.tsx` L73-81 | Non-GitHub links still display `"Git"` / `"GitHub"` and `aria-label="Open ... on GitHub"` | Use `source_type === 'github' ? 'GitHub' : 'Source'` dynamically | `npm run build` + code check |
| **AUD-09** | **Medium** | `website/src/pages/SubmitSkillPage.tsx` L65, L118-121 | Duplicate check doesn't link to `/skill/:id`; 1-char name / 5-char description allowed; no visible/accessible error feedback if min length fails | Enforce sensible min lengths (name `>= 2`, description `>= 15`) and link duplicate skill to `/skill/${dup.skillId}` | `npm run build` + browser check |
| **AUD-10** | **Medium** | `website/src/pages/HomePage.tsx` & `ExplorePage.tsx` | Pressing `/` focuses search input and inserts `"/"` on live site (`Layout.tsx` shortcut) | Inspect & ensure `e.preventDefault()` runs reliably before focus across all search inputs | Browser check on `/` and `/explore` |
| **AUD-11** | **Medium** | `website/index.html` L34-47, `website/public/404.html` | Legacy GitHub Pages SPA redirect script and `/api/skills.json` returning SPA HTML on live `bc265da` | Verify `/api/skills.json` route in `worker.js` (present in current `worker.js`!) and clean stale GitHub Pages comments | Inspect `worker.js` + `website/index.html` |
| **AUD-12** | **Low** | Remote D1 (`skillatlas-db`) | `484` MCP boilerplate, `82` suspicious agent claims, `55` generic `best_for`, `31` short descriptions | Batched D1 content remediation (requires user approval before touching production D1) | `node scripts/audit-full-catalogue.mjs` |

---

## 3. Prioritized Implementation Plan (Current Session)

1. **Batch 1 — Documentation Alignment (Safe, High Impact):**
   - Update `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, and refine `READFIRST.md` so all public & developer docs match the actual Cloudflare Worker + D1 + React 18.3.1 implementation, classification model, API schema (`skillatlas.v1`), and deployment safety/rollback rules.
2. **Batch 2 — Critical Worker & Test Fixes (Safe, Local Only):**
   - Fix `AUD-01` (`GROUP_CONCAT` separator in `worker.js`) and add a multi-agent test assertion in `scripts/test-classification.mjs` / `scripts/test-search.mjs`.
   - Fix `AUD-03` (`AboutPage.tsx` `"Verified Safe"` -> `"Reviewed"`, discovery-only copy) and extend `scripts/test-search.mjs` to assert no `"Verified Safe"` anywhere in `website/src/`.
3. **Batch 3 — UI/UX & Accessibility Improvements:**
   - Fix `AUD-04` (header tablet/narrow-desktop overflow in `Layout.tsx`), `AUD-07` (`ExplorePage.tsx` Sort sync + Filters `role="dialog"`/`aria-modal="true"`), `AUD-08` (`SkillCard.tsx` dynamic source label), and `AUD-09` (`SubmitSkillPage.tsx` duplicate link + validation).
4. **Batch 4 — Verification & Browser Check:**
   - Run `npm run build`, `node scripts/test-classification.mjs`, `node scripts/test-search.mjs`, and verify UI/UX changes via local preview or build inspection.
5. **Deferred (Requires Explicit User Approval):**
   - Applying `db/migrations/0002_classification.sql` to remote D1 (`skillatlas-db`), running batched D1 content remediation (`1,148` entries), and deploying via `npx wrangler deploy`.
