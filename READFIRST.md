# READFIRST.md — SkillAtlas (`ai-skills-index`) Project Handover

> **Purpose:** Primary onboarding and handover document for developers and autonomous AI agents working on **SkillAtlas**. Read this file before modifying code, running migrations, or deploying.

---

## 1. Inspection Evidence

This document was compiled by directly inspecting the workspace at `d:\ai-skills-index`:

- **Core Config & Rules:** [`AGENTS.md`](AGENTS.md), [`package.json`](package.json), [`website/package.json`](website/package.json), [`wrangler.jsonc`](wrangler.jsonc), [`README.md`](README.md), [`website/vite.config.ts`](website/vite.config.ts), [`website/src/index.css`](website/src/index.css)
- **Database & Migrations:** [`db/schema.sql`](db/schema.sql), [`db/migrations/0002_classification.sql`](db/migrations/0002_classification.sql)
- **Backend & Frontend Entry Points:** [`worker.js`](worker.js), [`website/src/App.tsx`](website/src/App.tsx), [`website/src/types/skill.ts`](website/src/types/skill.ts), [`website/src/lib/categories.ts`](website/src/lib/categories.ts)
- **Scripts & Tests:** [`scripts/test-classification.mjs`](scripts/test-classification.mjs), [`scripts/test-local-d1.mjs`](scripts/test-local-d1.mjs), plus directory listings of `scripts/`, `website/src/`, `data/`, `inbox/`, `templates/`, `.agents/skills/`
- **Git & Production State (`2026-12-03`):**
  - **Canonical Repository (`D:\ai-skills-index`):** Branch `feat/premium-ui-redesign` (integrated `feat/catalogue-remediation`, `0027`–`0031`, Batch 1A–1D scripts/tests, FTS backup/recovery tools, two-phase D1 search optimization + edge caching in `worker.js`, `test-search-equivalence.mjs`, and canonical snapshot `data/catalogue/skills.json` + Scout sync scripts). Temporary worktrees (`ai-skills-index-remediation`, `ai-skills-index-deploy`) removed after integration.
  - **Production Migration `0031_repair_stale_fts_targeted.sql`:** **EXECUTED AND VERIFIED** against `skillatlas-db` (`616` stale FTS IDs and `wshobson-agents` duplicate repaired; pre-0031 FTS backup and 10 recovery SQL chunks preserved in `.wrangler/backups/`).
  - **Production Worker:** Version `0309f921-52d3-4f5f-aff7-64259dbc87fb` (from `9ac2a8f`) deployed at `https://skillatlas.apondas007890.workers.dev`. Note: local `worker.js` also includes the `not_applicable` agent-compatibility filter not yet re-deployed.
  - **Scout Sync:** Canonical snapshot `data/catalogue/skills.json` (`skillatlas.catalogue.v1`, `4,541` skills) is synced to `D:\skillatlas-scout\data\catalogue\skills.json` with matching SHA-256 so Scout runs offline without querying D1.

---

## 2. AI Agents, Skills, and Tools Used

### Verified Usage (Observed in Git History, Artifacts, or Config)
| Name / Identifier | Location / Source | Verified Usage |
| --- | --- | --- |
| **Hallmark (`hallmark`)** | [`.agents/skills/hallmark/SKILL.md`](.agents/skills/hallmark/SKILL.md) | Used for UI/UX design floor (`website/src/index.css` tokens, editorial grid hero, `:focus-visible`, `prefers-reduced-motion`, `overflow-x: clip`) |
| **Ponytail (`ponytail`)** | [`.agents/skills/ponytail/skills/ponytail/SKILL.md`](.agents/skills/ponytail/skills/ponytail/SKILL.md) | Installed in `a1144a9`; used for minimal-change discipline and YAGNI |
| **Logo Design Skill (`logo-design-skill`)** | [`.agents/skills/logo-design-skill/skills/logo-design/SKILL.md`](.agents/skills/logo-design-skill/skills/logo-design/SKILL.md) | Installed in `a1144a9`; `svg_audit.py` used to audit and score the Compass-Node-A SVG logo (`98/100`) and Atlas Compass-Star (`99/100`) |
| **Browser Subagent** | Antigravity built-in `browser` subagent | Spawned across 5 verification sessions (`UI Verification Tester`, `UI Overhaul Verifier`, `Final UI Verifier`, `Modern UI Verifier`, `Live UI Reviewer`) |
| **Wrangler CLI (`npx wrangler`)** | Cloudflare Workers & D1 | Used for local/remote D1 execution (`skillatlas-db`) and Worker + static asset deployments |

### Currently Installed in Workspace (Usage Unverified / Not Logged in Git)
| Name | Path | Notes |
| --- | --- | --- |
| **Addy Osmani Agent Skills** | [`.agents/skills/addyosmani-agent-skills/`](.agents/skills/addyosmani-agent-skills/) | 26 skills installed locally on disk (uncommitted) |
| **Gemini Skills** | [`.agents/skills/gemini-skills/`](.agents/skills/gemini-skills/) | Installed in commit `a1144a9`; active usage unverified |
| **Good README** | [`.agents/skills/good-readme/`](.agents/skills/good-readme/) | Installed in workspace; `README.md` has not yet been updated with it |

### Referenced / Recommended External Tools
- **NVIDIA/SkillSpector:** Referenced in `README.md` as a recommended pre-install inspection tool for third-party `SKILL.md` scripts and MCP servers.

---

## 3. Project Overview

**SkillAtlas** is a **discovery and evaluation platform** (not an installation platform) for AI agent skills, MCP servers, CLI tools, libraries, frameworks, APIs, web applications, and related developer resources.

- **Live Production URL:** `https://skillatlas.apondas007890.workers.dev`
- **Core Product Goals:**
  - Help visitors understand **what a resource actually is** (supporting multi-type classification, e.g., a CLI tool that also ships an Agent Skill), **what it does**, **which development work areas it helps with**, **where it operates**, **which AI agents/models it supports (with compatibility evidence levels)**, **how to access/use it**, and **its limitations**.
  - Maintain strict **Honesty & Security**: clearly separate source status, security status (`unverified` / `reviewed` — never an absolute "Verified Safe" claim), testing status (`Hands-on Tested` vs `Repo Signals Only`), and quality score (`1–10`).
  - **No Installation Commands:** Never display copy-paste installation commands in the UI.
  - **Machine-Readable API:** Exposes `GET /api/skills.json` (`skillatlas.v1` schema) for AI coding agents.

---

## 4. Technical Architecture

SkillAtlas uses a **D1-first Edge Architecture** served by a single Cloudflare Worker (`worker.js`) that handles both API endpoints and static SPA assets (`./website/dist`).

```mermaid
flowchart LR
    User["Visitor / AI Coding Agent"] --> CF["Cloudflare Worker (worker.js)"]
    CF -->|"GET /api/*, /sitemap.xml\nPOST /api/submit"| D1["Cloudflare D1 (skillatlas-db)\nrepositories, skills, skill_agents,\nskills_fts (FTS5), skill_submissions"]
    CF -->|"GET /* (SPA Fallback)"| Assets["Static Assets (website/dist)\nReact + Vite + Tailwind CSS 4"]
    Scripts["Node.js Maintenance Scripts\n(scripts/*.mjs)"] -->|"wrangler d1 execute"| D1
```

### Search & Data Flow
```mermaid
flowchart TD
    Q["User Search Query (/api/skills?q=...)"] --> Tok["tokenizeQuery()\n250ms frontend debounce, 2-char min"]
    Tok --> SW["Strip STOP_WORDS + Expand INTENT_SYNONYMS"]
    SW --> FTS["D1 Query: WITH fts AS MATERIALIZED (...)\nFTS5 porter unicode61 + BM25 Ranking"]
    FTS --> MR["computeMatchReason()\nName / Tag / Description / Capabilities / Intent"]
    MR --> UI["ExplorePage / SkillCard / SkillDetailPage"]
```

### Worker API Routes (`worker.js`)
- `GET /api/meta` — Catalog metadata, category counts (only categories with `count > 0` are rendered), and agent filters.
- `GET /api/skills` — Paginated, filtered, and FTS5-ranked skill search with `match_reason`.
- `GET /api/skills.json` — Public ranked `skillatlas.v1` JSON feed for AI coding agents.
- `GET /api/skills/:id` — Single skill detail record (matched in Worker routing).
- `GET /api/check-url` — Live URL/GitHub verification helper for the `/submit` flow.
- `POST /api/submit` — Stores new submissions directly in D1 `skill_submissions` with honeypot check, length caps, and IP-based D1 rate limiting (`submission_rate_limits`).
- `GET /sitemap.xml` — Dynamic XML sitemap generated from D1.

---

## 5. Technology Stack

| Layer | Technology | Verified Version / Config | Source |
| --- | --- | --- | --- |
| **Frontend Framework** | React & React DOM | `^18.3.1` *(Note: `AGENTS.md` states React 19, `website/package.json` specifies `^18.3.1`)* | [`website/package.json`](website/package.json) |
| **Routing** | React Router DOM | `^7.18.7` | [`website/package.json`](website/package.json) |
| **Language** | TypeScript | `~5.6.2` | [`website/package.json`](website/package.json) |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^6.0.5` (`^4.3.4`) | [`website/package.json`](website/package.json) |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `^4.1.0` (`^4.0.0`) | [`website/package.json`](website/package.json) |
| **Icons** | Lucide React | `^0.468.0` | [`website/package.json`](website/package.json) |
| **Motion** | Framer Motion | Installed in `website/package.json` | [`website/package.json`](website/package.json) |
| **Fonts** | Inter, Space Grotesk, JetBrains Mono | Defined in CSS `--font-*` tokens | [`website/src/index.css`](website/src/index.css) |
| **Edge Runtime** | Cloudflare Worker (`skillatlas`) | `compatibility_date: "2026-11-27"` | [`wrangler.jsonc`](wrangler.jsonc) |
| **Database** | Cloudflare D1 (`skillatlas-db`) | SQLite + FTS5 (`porter unicode61`), binding `DB` | [`wrangler.jsonc`](wrangler.jsonc), [`db/schema.sql`](db/schema.sql) |
| **Root Tooling** | Node.js ESM (`"type": "module"`) | `gray-matter: ^4.0.3` | [`package.json`](package.json) |
| **Node / Wrangler Runtime** | Node.js / Wrangler CLI | `NEEDS VERIFICATION` (not pinned in `package.json`) | — |

---

## 6. Project Structure

```text
d:\ai-skills-index\
├── AGENTS.md                        # Active AI agent rules & project conventions
├── READFIRST.md                     # This handover document
├── README.md                        # Public repo README (STALE — still describes old static skills/ setup)
├── package.json                     # Root scripts (validate, security, db:seed, db:migrate, sync:stars, build)
├── wrangler.jsonc                   # Cloudflare Worker & D1 ("skillatlas-db") configuration
├── worker.js                        # Cloudflare Worker API + dynamic sitemap + SPA asset server
├── db/
│   ├── schema.sql                   # Base D1 schema (repositories, skills, skill_agents, skills_fts, submissions)
│   └── migrations/
│       └── 0002_classification.sql  # Uncommitted migration adding resource_types, usage_model, evidence_level, etc.
├── scripts/
│   ├── audit-d1-descriptions.mjs    # Audits D1 descriptions
│   ├── audit-full-catalogue.mjs     # Read-only audit across all 1,148 remote D1 entries
│   ├── build-index.mjs              # Deprecated (retired static skills.json generator)
│   ├── fetch-batch-1.mjs            # Fetches 50 Batch 1 upstream README/SKILL.md sources
│   ├── fetch-pilot-sources.mjs      # Fetches 70 sample/pilot upstream README/SKILL.md sources
│   ├── fix-d1-all-english.mjs       # D1 English translation fix script
│   ├── fix-d1-english.mjs           # D1 English translation fix script
│   ├── ingest-agenticskills.mjs     # Ingests agenticskills entries into D1
│   ├── ingest-orgs-to-d1.mjs        # Ingests GitHub org skill candidates into D1
│   ├── migrate-to-d1.mjs            # Migration helper to D1
│   ├── remediate-batch-1.mjs        # Remediates Batch 1 (50 entries) & stages SQL 0004
│   ├── remediate-pilot-70.mjs       # Remediates 70-entry sample/pilot & stages SQL 0003
│   ├── security-check.mjs           # Dependency audit (npm audit) + D1-first deprecation notice
│   ├── skill-parser.mjs             # Shared path & schema constants (ROOT_DIR)
│   ├── sync-github-stats.mjs        # Refreshes GitHub stars/activity in D1
│   ├── test-classification.mjs      # Classification & quality validator
│   ├── test-local-d1.mjs            # Local D1 schema + 0002 migration + FTS5 test harness
│   ├── test-search.mjs              # Search, GROUP_CONCAT, and trust-label tests
│   ├── validate-pilot.mjs           # Validates 120 staged pilot + Batch 1 records
│   └── validate-skills.mjs          # Deprecated (retired static skills/*.md validator)
├── website/
│   ├── package.json                 # Frontend dependencies & build scripts
│   ├── vite.config.ts               # Vite + Tailwind 4 + manual chunks (vendor-react, vendor-icons)
│   └── src/
│       ├── App.tsx                  # React Router routes (/, /explore, /categories, /collections, /about, /submit, /category/:id, /skill/:id)
│       ├── index.css                # Hallmark v2.0 tokens (:root / :root.dark), typography, focus, motion rules
│       ├── components/              # AgentBadge, CategoryIcon, CompareModal, Layout, RichText, SkillCard, StatusBadge
│       ├── lib/                     # categories.ts, compare.tsx, constants.ts, data.ts, favorites.tsx, search.ts, seo.ts
│       ├── pages/                   # HomePage, ExplorePage, CategoriesPage, CategoryPage, CollectionsPage, AboutPage, SkillDetailPage, SubmitSkillPage, NotFoundPage
│       └── types/skill.ts           # TypeScript interfaces (Skill, ResourceType, CompatibilityEvidence, AgentRelation, etc.)
├── data/
│   ├── categories-config.json       # Category configuration data
│   ├── pilot/                       # 20-entry sample & 50-entry pilot JSON + uncertain records
│   └── remediation/                 # Batch 1 (50-entry) JSON + uncertain records
├── docs/
│   ├── api-reference.md             # Public API reference (skillatlas.v1, /api/skills, CORS, rate limits)
│   ├── audit/                       # Audit reports
│   ├── classification-and-writing-standard.md
│   └── deployment-playbook.md       # Ordered production D1 migration & deploy guide
├── archive/                         # Archived legacy files (inbox/, templates/, public/404.html)
└── .agents/skills/                  # Installed agent skills (hallmark, ponytail, logo-design-skill, good-readme, gemini-skills, addyosmani-agent-skills)
```

---

## 7. Implementation Progress

| Feature / Area | Status | Details |
| --- | --- | --- |
| **Cloudflare D1 Migration & Worker API** | `COMPLETED` | Base schema (`db/schema.sql`), `worker.js` endpoints, and 1,148 skills live in remote `skillatlas-db`. |
| **Hallmark UI Redesign & Brand Logo** | `COMPLETED` | Compass-Node-A / Atlas Compass-Star SVG logo, Space Grotesk + Inter + JetBrains Mono, light/dark themes, editorial grid hero, 14 categories. |
| **FTS5 Search + Stop-Words + Synonyms** | `COMPLETED` | `WITH fts AS MATERIALIZED (...)`, BM25 ranking, `STOP_WORDS`, `INTENT_SYNONYMS`, and `computeMatchReason()`. |
| **Trust, Honesty & `/submit` Security** | `COMPLETED` | `Hands-on Tested` vs `Repo Signals Only`, `Reviewed` instead of `Verified Safe`, no install commands, D1 `/api/submit` with honeypot & IP rate limits. |
| **Phase 2: Homepage & Global Navigation** | `COMPLETED (LOCAL)` | Updated `HomePage.tsx` (1-sentence hero clarity, prominent search, above-the-fold `Browse by Category` for `count > 0` only, evidence-based trust strip, no `0` flash) and `Layout.tsx` (`>= 44px` touch targets, no `768px`/`850px`/`375px` overflow). Verified locally via `npm run build` and browser automation; not yet deployed. |
| **Phase 3: Explore Page & Search Relevance** | `COMPLETED (LOCAL)` | Added `'skill'`, `'skills'`, `'resource'`, `'resources'`, `'ai'`, `'agent'`, `'agents'`, `'applications'` to `STOP_WORDS` (kept `'review'` as active intent), added `postgresql` & `review` synonyms in `worker.js`, improved zero-result empty state (`Reset all filters` + `Browse all categories`) in `ExplorePage.tsx`, and verified `Resource type` / `Work area` / `Agent` filters, Sort sync (`Sort: Relevance`), and `Escape`-closable `role="dialog"` drawer locally (`test-search.mjs`, `npm run build`, browser checks). Not yet deployed. |
| **Phase 4: Resource Detail Page** | `COMPLETED (LOCAL)` | Verified 11-part section order, hidden empty sections (including hiding `Agent compatibility & evidence` when empty or `not_applicable`), visibly distinct `Hands-on Tested` vs `Repo Signals Only` + `securityMeta.label` badges in the hero, zero `"Verified Safe"` claims, and zero installation commands in `SkillDetailPage.tsx`. Verified via `npm run build`, `test-search.mjs`, and local D1 API checks across 5 entries (`pbakaus-impeccable`, `cisco-ai-defense-skill-scanner`, `scrapegraph-ai`, `find-skills`, `alchaincyf-nuwa-skill`). |
| **Multi-Type Classification & Evidence Model** | `IN PROGRESS` | `db/migrations/0002_classification.sql`, `worker.js` (`GROUP_CONCAT` `'||'` fix, `work_area` filter, `run_worker_first` in `wrangler.jsonc`), `SkillCard.tsx`, `ExplorePage.tsx`, `SkillDetailPage.tsx`, `AboutPage.tsx`, `SubmitSkillPage.tsx`, `Layout.tsx`, and `test-local-d1.mjs` (with `skills_fts`) are implemented & verified locally against `wrangler dev`, and NOT yet applied to remote D1 or deployed. |
| **20-Entry Sample & 50-Entry Pilot Remediation** | `COMPLETED (STAGED)` | `70` entries verified against upstream README/SKILL.md (`data/pilot/remediated-sample-20.json`, `remediated-pilot-50.json`, `21` flagged in `uncertain-records.json`, SQL staged in `db/migrations/0003_pilot_70_remediation.sql`). Not applied to production D1. |
| **Catalogue Remediation Batch 1 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-pilot entries verified against upstream README/SKILL.md (`data/remediation/batch-1.json`, `14` flagged in `batch-1-uncertain.json`, SQL staged in `db/migrations/0004_remediation_batch_1.sql`). Patterns found: `50/50` had generic `best_for`, `17/50` had MCP boilerplate, desktop/web AI platforms (`thinkinaixyz-deepchat`, `refly-ai-refly`) and directories (`heilcheng-awesome-agent-skills`) were misclassified under `mcp`. Not applied to remote D1. |
| **Catalogue Remediation Batch 2 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-2.json`, `23` flagged in `batch-2-uncertain.json`, SQL staged in `db/migrations/0005_remediation_batch_2.sql`). Breakdown: `Agent Skill` (`42`), `Directory` (`4`), `MCP Server` (`3`), `Agent Platform` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 3 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-3.json`, `22` flagged in `batch-3-uncertain.json`, SQL staged in `db/migrations/0006_remediation_batch_3.sql`). Breakdown: `Agent Skill` (`42`), `Directory` (`4`), `Agent Platform` (`3`), `MCP Server` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 4 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-4.json`, `24` flagged in `batch-4-uncertain.json`, SQL staged in `db/migrations/0007_remediation_batch_4.sql`). Breakdown: `Agent Skill` (`47`), `Directory` (`2`), `MCP Server` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 5 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-5.json`, `19` flagged in `batch-5-uncertain.json`, SQL staged in `db/migrations/0008_remediation_batch_5.sql`). Breakdown: `Agent Skill` (`45`), `MCP Server` (`2`), `Directory` (`2`), `Agent Platform` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 6 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-6.json`, `15` flagged in `batch-6-uncertain.json`, SQL staged in `db/migrations/0009_remediation_batch_6.sql`). Breakdown: `Agent Skill` (`46`), `Directory` (`2`), `MCP Server` (`1`), `Agent Platform` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 7 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-7.json`, `17` flagged in `batch-7-uncertain.json`, SQL staged in `db/migrations/0010_remediation_batch_7.sql`). Breakdown: `Agent Skill` (`46`), `Agent Platform` (`2`), `Directory` (`1`), `MCP Server` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 8 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-8.json`, `24` flagged in `batch-8-uncertain.json`, SQL staged in `db/migrations/0012_remediation_batch_8.sql`). Breakdown: `Agent Skill` (`43`), `Directory` (`5`), `Agent Platform` (`1`), `MCP Server` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 9 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-9.json`, `17` flagged in `batch-9-uncertain.json`, SQL staged in `db/migrations/0013_remediation_batch_9.sql`). Breakdown: `Agent Skill` (`46`), `Directory` (`3`), `MCP Server` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 10 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-10.json`, `20` flagged in `batch-10-uncertain.json`, SQL staged in `db/migrations/0014_remediation_batch_10.sql`). Breakdown: `Agent Skill` (`49`), `Agent Platform` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 11 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-11.json`, `14` flagged in `batch-11-uncertain.json`, SQL staged in `db/migrations/0015_remediation_batch_11.sql`). Breakdown: `Agent Skill` (`47`), `MCP Server` (`2`), `Directory` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 12 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-12.json`, `16` flagged in `batch-12-uncertain.json`, SQL staged in `db/migrations/0016_remediation_batch_12.sql`). Breakdown: `Agent Skill` (`46`), `Directory` (`2`), `CLI Tool` (`1`), `Web Application` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 13 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-13.json`, `20` flagged in `batch-13-uncertain.json`, SQL staged in `db/migrations/0017_remediation_batch_13.sql`). Breakdown: `Agent Skill` (`47`), `Directory` (`2`), `MCP Server` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 14 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-14.json`, `25` flagged in `batch-14-uncertain.json`, SQL staged in `db/migrations/0018_remediation_batch_14.sql`). Breakdown: `Agent Skill` (`45`), `Directory` (`4`), `Agent Platform` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 15 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-15.json`, `15` flagged in `batch-15-uncertain.json`, SQL staged in `db/migrations/0019_remediation_batch_15.sql`). Breakdown: `Agent Skill` (`47`), `Directory` (`1`), `MCP Server` (`1`), `Agent Platform` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 16 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-16.json`, `20` flagged in `batch-16-uncertain.json`, SQL staged in `db/migrations/0020_remediation_batch_16.sql`). Breakdown: `Agent Skill` (`49`), `Directory` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 17 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-17.json`, `21` flagged in `batch-17-uncertain.json`, SQL staged in `db/migrations/0021_remediation_batch_17.sql`). Breakdown: `Agent Skill` (`45`), `Directory` (`3`), `MCP Server` (`2`). Not applied to remote D1. |
| **Catalogue Remediation Batch 18 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-18.json`, `12` flagged in `batch-18-uncertain.json`, SQL staged in `db/migrations/0022_remediation_batch_18.sql`). Breakdown: `Agent Skill` (`46`), `Agent Platform` (`3`), `MCP Server` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 19 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-19.json`, `19` flagged in `batch-19-uncertain.json`, SQL staged in `db/migrations/0023_remediation_batch_19.sql`). Breakdown: `Agent Skill` (`46`), `MCP Server` (`2`), `Directory` (`1`), `Agent Platform` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 20 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-20.json`, `22` flagged in `batch-20-uncertain.json`, SQL staged in `db/migrations/0024_remediation_batch_20.sql`). Breakdown: `Agent Skill` (`48`), `Agent Platform` (`1`), `MCP Server` (`1`). Not applied to remote D1. |
| **Catalogue Remediation Batch 21 (50 entries)** | `COMPLETED (STAGED)` | `50` additional non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-21.json`, `17` flagged in `batch-21-uncertain.json`, SQL staged in `db/migrations/0025_remediation_batch_21.sql`). Breakdown: `Agent Skill` (`45`), `Directory` (`3`), `MCP Server` (`1`), `Agent Platform` (`1`). Applied to remote D1. |
| **Catalogue Remediation Batch 22 (28 entries)** | `COMPLETED` | Final `28` non-remediated entries verified against upstream README/SKILL.md (`data/remediation/batch-22.json`, `13` flagged in `batch-22-uncertain.json`, SQL in `db/migrations/0026_remediation_batch_22.sql`). Breakdown: `Agent Skill` (`25`), `Agent Platform` (`2`), `MCP Server` (`1`). |
| **Original 1,148 Catalogue Remediation** | `100% COMPLETE` | All `1,148 / 1,148` original catalogue entries (`70` pilot + Batches `1–22`) are remediated and validated (`validate-pilot.mjs`). |
| **Phase 33–35: Premium Hallmark Overhaul (`feat/premium-ui-redesign`)** | `COMPLETED (LOCAL)` | Designed **Atlas Spark** SVG logo (`website/src/components/Logo.tsx`) in header & footer + matching `website/public/favicon.svg?v=3`, widened container (`max-w-[1400px]`) and Explore sidebar (`p-6`, `gap-8 lg:gap-10`), increased `SkillCard.tsx` breathing room (`p-6`, `leading-[1.65]`, reduced badge clutter), added `.bg-hero-atlas` + `.hero-ambient-glow`, staggered card entrance animations, `hover:-translate-y-1 hover:shadow-xl` card lift, `active:scale-95` button micro-interactions, and full Hallmark Floor compliance. Built & verified locally; not deployed. |
| **Phase 36: High-Fidelity Motion & Interactions (`feat/premium-ui-redesign`)** | `COMPLETED (LOCAL)` | Installed `framer-motion` in `website/`, added spring hero entrance (`HomePage.tsx`), `0.05s` staggered card cascade (`SkillCard.tsx` + `ExplorePage.tsx` filter-keyed grid), `whileHover` (`y: -8, scale: 1.01`) + glowing borders/shadow (`hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)]`), amplified `.hero-ambient-glow` (`0.15` light / `0.25` dark, `6s` loop), `layoutId` sliding active pills for tabs & category filters, and refined `prefers-reduced-motion` guardrail. Built & verified locally; not deployed. |
| **Documentation Alignment (`README.md`, `CONTRIBUTING.md`, `AGENTS.md`)** | `COMPLETED` | Rewritten to match D1-first Cloudflare Worker architecture, React `18.3.1`, multi-type classification, and honest trust rules. |
| **Legacy Root Scripts (`validate`, `build:index`, `security`)** | `NEEDS VERIFICATION` | Need verification against the D1-first architecture (since static `skills/*.md` files are no longer stored in GitHub). |

---

## 8. Important Development Decisions

1. **D1-First Architecture (No Static `skills/*.md` in GitHub):** All 1,148+ catalog entries live in Cloudflare D1 (`skillatlas-db`), not as Markdown files in git. Never reintroduce `skills/*.md` or static `skills.json` into the repository.
2. **Discovery & Evaluation Platform, Not an Installer:** SkillAtlas helps users evaluate what a resource is and whether to trust it. **Never display installation commands** in the UI.
3. **Honesty Over Absolute Claims:** Security status never claims `"Verified Safe"`; testing status explicitly distinguishes `"Hands-on Tested"` vs `"Repo Signals Only"`; agent compatibility includes `evidence_level` and `relation_type` (pending `0002_classification.sql` rollout).
4. **Multi-Type Resource Classification:** A project can have multiple `resource_types` (e.g., `CLI Tool` + `Agent Skill`) alongside `primary_resource_type`, `work_areas`, `environments`, `access_methods`, `usage_model`, `model_compatibility`, and `limitations`.
5. **Hallmark Floor Design System:** All colors and typography use `:root` / `:root.dark` tokens in [`website/src/index.css`](website/src/index.css), with `overflow-x: clip`, instant `:focus-visible`, and `prefers-reduced-motion` support.
6. **14 Fixed Categories:** Defined in [`website/src/lib/categories.ts`](website/src/lib/categories.ts) and [`worker.js`](worker.js); only categories with `count > 0` are rendered.

---

## 9. Setup and Execution Guide

### Prerequisites
- Node.js & npm
- Cloudflare account & Wrangler CLI (`npx wrangler`) authenticated locally (never commit or expose Cloudflare API tokens/credentials)

### Install & Local Development
```powershell
# 1. Install root dependencies
npm install

# 2. Install frontend dependencies
cd website
npm install
cd ..

# 3. Build frontend assets (tsc -b && vite build)
npm run build
```

### Local D1 & Worker Verification
```powershell
# Initialize/reset local D1 with base schema + 0002 migration + 20-entry sample & classification tests
node scripts/test-local-d1.mjs

# Start local Wrangler dev server (serves worker.js + website/dist)
npx wrangler dev
```

### Production Migration & Deployment (Run Only When Approved)
```powershell
# Apply schema or migration to remote D1
npx wrangler d1 execute skillatlas-db --remote --yes --file=db/migrations/0002_classification.sql

# Build frontend & deploy Worker + assets
npm run build
npx wrangler deploy
```

### Bulk Ingestion Pipeline (`5,000+` URLs)
To process URL lists from `data/inbox/new-skills-5k.txt` safely without touching remote D1:
```powershell
# 1. Normalize URLs and deduplicate against remote D1 (/api/skills.json)
node scripts/bulk-dedupe.mjs

# 2. Fetch upstream metadata/README/SKILL.md, classify via classifyRecord, and stage SQL
node scripts/bulk-fetch-classify.mjs

# 3. Validate staged SQL (0011_bulk_ingest.sql) and record fields
node scripts/validate-bulk.mjs
```
*(Note: `db/migrations/0011_bulk_ingest.sql` is staged locally and must not be applied to remote D1 without explicit approval.)*

---

## 10. Testing and Quality Assurance

| Check / Script | Command | Purpose |
| --- | --- | --- |
| **TypeScript & Vite Build** | `npm run build` | Runs `tsc -b && vite build` inside `website/` |
| **Local D1 + Classification Suite** | `node scripts/test-local-d1.mjs` | Resets `.wrangler/state/v3/d1`, applies `schema.sql` + `0002_classification.sql`, seeds 5 diverse entries + `skills_fts`, and asserts FTS5 & classification queries |
| **Classification Rules** | `node scripts/test-classification.mjs` | Validates `VALID_RESOURCE_TYPES`, `VALID_USAGE_MODELS`, `VALID_EVIDENCE_LEVELS`, `VALID_RELATION_TYPES`, and anti-boilerplate checks |
| **Pilot & Batch Remediation Check** | `node scripts/validate-pilot.mjs` | Validates all `120` staged records (`20` sample + `50` pilot + `50` Batch 1) for English prose, descriptions, placeholders, and valid compatibility |
| **Full Catalogue Audit (Read-Only)** | `node scripts/audit-full-catalogue.mjs` | Audits all 1,148 remote D1 entries for boilerplate, placeholders, non-English prose, and suspicious agent compatibility claims |
| **Search & Trust Label Tests** | `node scripts/test-search.mjs` | Verifies `STOP_WORDS`, `INTENT_SYNONYMS`, `GROUP_CONCAT` `'||'` separation, and absence of `"Verified Safe"` across `website/src/` |
| **Security Screening** | `npm run security` | Runs `npm audit --audit-level=moderate` on root & `website/` (static `skills/*.md` scan retired) |
| **Legacy Validators** | `validate-skills.mjs`, `build-index.mjs` | **Deprecated** — print deprecation notice pointing to `test-local-d1.mjs` and `test-classification.mjs` |

---

## 11. Known Issues and Technical Debt

1. **Uncommitted & Undeployed `0002_classification.sql` Work:** Local changes to `worker.js`, `website/src/*`, `db/migrations/0002_classification.sql`, and test scripts are not yet committed, pushed, migrated to remote D1, or deployed. Deploying `worker.js` before migrating remote D1 will break queries referencing the new `0002` columns.
2. **Remote D1 Catalogue Content Quality Gaps:** Read-only audit (`audit-full-catalogue.mjs`) of the 1,148 remote D1 skills recorded:
   - `484` entries with MCP boilerplate in `what_it_does` without MCP resource signals
   - `82` entries with suspicious agent compatibility claims
   - `55` entries with generic `best_for` placeholders (`"Developers working on ... tasks"`)
   - `31` entries with insufficient/short descriptions
   - `0` remaining non-English prose entries
3. **Legacy Root Scripts & Folders:** `inbox/`, `templates/`, and `scripts/validate-skills.mjs` still reflect the legacy `skills/*.md` workflow and need updating or archiving to match the D1-first workflow.
4. **Unpushed Local Commit:** Local `HEAD` (`452e517`) is ahead of `origin/main` (`d7eb7cb`), and live production is still on `bc265da`.
5. **Search Stop Words (`worker.js`):** Fixed locally (`'skill'`, `'skills'`, `'resource'`, `'resources'`, `'ai'`, `'agent'`, `'agents'` added to `STOP_WORDS`, `'review'` restored to active intent, `postgresql` synonym added), pending deployment to production.
6. **Read-API Rate Limiting & Caching Risk:** `POST /api/submit` has D1 IP rate limiting (`3/hour`), but `GET /api/skills` and `GET /api/skills.json` have no rate limiting (only `Cache-Control: public, max-age=120` on `/api/skills.json`). High-volume `skillatlas-recommender` traffic may require Cloudflare KV/edge caching or a Rate Limiting binding later.

---

## 12. Current State and Next Steps

- **Current State:** Local Phases 1–9 (audit, UI/UX, search, 120-entry remediation, legacy cleanup, [`docs/deployment-playbook.md`](docs/deployment-playbook.md), and [`docs/api-reference.md`](docs/api-reference.md)) are complete and verified locally. **API is documented and ready for recommender integration.** Waiting for human approval to execute the deployment playbook (`0002_classification.sql`, `0003_pilot_70_remediation.sql`, `0004_remediation_batch_1.sql`, and `npx wrangler deploy`).

### Prioritized Next Steps
- **HIGH PRIORITY (Awaiting Human Approval):**
  1. Review the `21` uncertain pilot records (`data/pilot/uncertain-records.json`) and `14` uncertain Batch 1 records (`data/remediation/batch-1-uncertain.json`).
  2. Approve and execute [`docs/deployment-playbook.md`](docs/deployment-playbook.md) (`0002_classification.sql`, `0003_pilot_70_remediation.sql`, `0004_remediation_batch_1.sql` → `npm run build` → `npx wrangler deploy`).
  3. Remediate the remaining `1,028` remote D1 entries in verified batches.
  4. Commit and push local changes (excluding `.wrangler/`).
- **MEDIUM PRIORITY:**
  1. Re-run browser visual verification of the 5 detail pages once browser subagent quota resets.
- **LOW PRIORITY:**
  1. Build the separate **SkillAtlas Recommender** agent skill (explicitly deferred from website work).
  2. Clean up or commit `.agents/skills/addyosmani-agent-skills/` per repo preferences.

---

## 13. Instructions for Future AI Agents

- **Read [`AGENTS.md`](AGENTS.md) and this `READFIRST.md` first.** Follow all rules in `AGENTS.md` without exception.
- **D1-First:** Never create static `skills/*.md` or `skills.json` files in git. All catalog data lives in Cloudflare D1 (`skillatlas-db`).
- **Migration Order:** Always execute D1 schema migrations on `--remote` **before** running `npx wrangler deploy` when `worker.js` queries new columns.
- **Discovery, Not Installation:** Never display installation commands in the UI. Always preserve `Hands-on Tested` vs `Repo Signals Only`, never label entries `"Verified Safe"`, and keep `/api/submit` honeypot, length caps, and D1 IP rate limiting intact.
- **Do Not Assume Every Entry Is an Agent Skill:** Respect multi-type `resource_types`, `usage_model`, `evidence_level`, and `relation_type`.
- **Hallmark Floor:** Keep all colors/fonts in `website/src/index.css` `:root` tokens, `overflow-x: clip`, `:focus-visible`, and `prefers-reduced-motion`.
- **Never Expose Secrets:** Never write Cloudflare API tokens, account keys, or `.wrangler` auth state into documentation or git.

---

## 14. Documentation Maintenance

Update `READFIRST.md` whenever:
- A D1 schema migration (`db/migrations/*.sql`) is applied to production.
- Major UI routes, Worker API endpoints, or build/test scripts are added or removed.
- Production deployments (`npx wrangler deploy`) ship significant architectural or data-model changes.
- Legacy documentation (`README.md`, `AGENTS.md`) is updated to resolve known drift.
