# SkillAtlas — Full Catalogue Quality Audit (Read-Only)

**Audit Date:** 2026-12-02  
**Repository:** `D:\ai-skills-index`  
**Live Site:** `https://skillatlas.apondas007890.workers.dev/`  
**Database:** Cloudflare D1 `skillatlas-db` (read-only inspection)

---

## 1. Executive Summary

SkillAtlas currently stores **4,541 skills** across **4,543 repositories**, **2,333 `skill_agents` compatibility rows**, and **4,542 `skills_fts` full-text index rows**. While the D1-first architecture, FTS5 search, and zero-install-command policy are sound, the catalogue data exhibits **major systemic quality and classification defects** caused by automated heuristic ingestion and partial remediation:

1. **Critical — Stale FTS5 Search Index (616 records, 13.6%):** `skills_fts` has no SQLite triggers; migrations `0003`–`0026` updated `skills` without refreshing `skills_fts`, leaving **616 FTS rows out of sync** with `skills.clean_description` / `skills.what_it_does` plus **1 orphan FTS row**.
2. **Critical — Severe `Agent Skill` Over-Classification (4,413 of 4,541 = 97.2%):** The classifier defaults unmatched repositories to `Agent Skill`, misclassifying frameworks, desktop apps, IDEs, visual analytics tools, and curated directories (44 heuristic candidates + 23 missed `Directory` records flagged across the snapshot; 6 confirmed via upstream sampling).
3. **Critical — Unresolved Agent Relationship Types (`unknown` = 1,761 of 2,333 rows, 75.5%):** `75.5%` of `skill_agents` rows claim `declared_by_author` (or other) compatibility with `relation_type = 'unknown'`, and `600` records have at least one `unknown` field. Bare-word README matching (`cursor`, `codex`, `copilot`) also attaches agent compatibility to non-agent frameworks, libraries, and scanners.
4. **High — Stale `best_for` Metadata (1,066 records, 23.5%):** `1,066` of the `1,092` records last reviewed on `2026-11-27` still contain raw pre-remediation metadata strings (`Works with: ...`, `Key topics: ...`) in `best_for`.
5. **High — Substring Work-Area Pollution (1,680+ false-positive assignments):** Missing regex word boundaries in the classifier (`/ui|ux|.../i`, `/backend|api|.../i`, `/test|.../i`) produced **687 `UI/UX Design`**, **532 `Backend`**, and **461 `Testing`** assignments with no matching domain terms in title/description (e.g., `AntiSlopUI` explicitly states *"Not for backend, API..."* yet is tagged `Backend` and `Security`).
6. **High — Unverified High Scores & Trust Labels:** **0 of 4,541** records are hands-on tested (`tested_status = 0`), yet **381 records** carry `quality >= 8` (including **76** at `quality = 9` / `status = 'excellent'`, even with `stars = null` and `license = 'unknown'`), and **3 records** carry `security_status = 'verified'` without recorded audit artifacts.
7. **High — Duplicate & Subpath Repositories:** **37 separate repository rows** point to `/tree/main/skills/...` subpaths of `DevelopersGlobal/ai-agent-skills`, and **confirmed GitHub 301 redirect duplicates** exist (e.g., `ai-research-skills` redirects to `orchestra-research-ai-research-skills`).
8. **Medium — Missing Requirements/Limitations & Unknown Licenses:** **4,109 records (90.5%)** have `limitations = ["Not sufficiently documented."]`, and **3,653 records (80.4%)** have `unknown` / `Unknown` license (including repositories whose GitHub API license is `MIT` or `ISC`).

---

## 2. Catalogue Size and Resource-Type Distribution

### Table Counts (Remote D1 `skillatlas-db`)
| Table / Index | Count | Integrity Notes |
| --- | ---: | --- |
| `repositories` | 4,543 | **2 orphan repository rows** with no linked skill |
| `skills` | 4,541 | Primary catalogue |
| `skill_agents` | 2,333 | `1,761` rows (`75.5%`) have `relation_type = 'unknown'` |
| `skills_fts` | 4,542 | **1 orphan FTS row**; **616 stale rows** (`clean_description` / `what_it_does` mismatch); `0` missing |

### Primary Resource Type & Usage Model Distribution
| `primary_resource_type` | Count | Share | Stored `usage_model` |
| --- | ---: | ---: | --- |
| `Agent Skill` | 4,413 | 97.18% | `Installable in an AI agent` (4,413) |
| `Directory` | 56 | 1.23% | `Reference directory` (56) |
| `Agent Platform` | 40 | 0.88% | `Other` (40) |
| `MCP Server` | 25 | 0.55% | `Connect through MCP` (25) |
| `Web Application` | 3 | 0.07% | `Access through a website` (3) |
| `CLI Tool` | 2 | 0.04% | `Install as a CLI tool` (2) |
| `Framework` | 1 | 0.02% | `Use as a library` (1) |
| `Library` | 1 | 0.02% | `Use as a library` (1) |

### Primary Category, Quality, Status, and License Distribution
- **Categories (`skills.primary_category`):** `agents` (3,649 / 80.4%), `coding` (215), `image-video` (178), `design` (159), `research` (87), `productivity` (68), `business` (51), `devops` (33), `security` (27), `automation` (24), `mcp` (23), `youtube` (11), `audio-music` (15), `other` (1).
- **Quality & Status:** `quality=9` (`76`, all `excellent`), `quality=8` (`305`), `quality=7` (`3,976`), `quality=6` (`183`), `quality=5` (`1`). Status: `promising` (`3,580`), `good` (`884`), `excellent` (`76`), `neutral` (`1`).
- **Testing & Security:** `tested_status = 0` (`4,541` / 100%); `security_status`: `unverified` (`4,536`), `verified` (`3`), `caution` (`2`).
- **Licenses (`repositories.license`):** `unknown` (`3,449`) + `Unknown` (`204`) = **3,653 (80.4%)**; `MIT` (`684`), `Apache-2.0` (`147`), `AGPL-3.0` (`22`), `CC0-1.0` (`14`), `GPL-3.0` (`9`), `CC-BY-4.0` (`5`), `BSD-3-Clause` (`3`), `CC-BY-SA-4.0` (`2`), `MIT-0` (`1`), `EPL-2.0` (`1`).
- **Review Dates (`skills.last_reviewed`):** `2026-12-01` (`3,393`), `2026-11-27` (`1,092`), `2026-11-29` (`55`), `2026-12-02` (`1`).

---

## 3. Audit Methodology

1. **Code & Standard Inspection (Read-Only):** Reviewed `db/schema.sql`, `db/migrations/0002`–`0030`, `docs/classification-and-writing-standard.md`, `worker.js`, `scripts/remediate-pilot-70.mjs`, `scripts/audit-full-catalogue.mjs`, and prior audit notes in `docs/audit/`.
2. **Full Catalogue Snapshot Analysis (4,541 / 4,541 records):** Executed two read-only `SELECT` queries against remote D1 `skillatlas-db` via `npx wrangler d1 execute ... --remote --json` and analyzed all `4,541` skill records, `4,543` repository rows, `2,333` agent rows, and `4,542` FTS rows locally.
3. **Stratified Upstream Verification Sample (16 records):** Attempted live upstream HTTP checks on 16 high-signal records across misclassified types, MCP category mismatches, quality/trust outliers, duplicate/redirected repos, and stale metadata:
   - **12 GitHub repositories** returned HTTP 200 metadata + README + root tree via GitHub API (`api.github.com/repos/...`).
   - **1 GitHub repository** (`zechenzhangAGI/AI-research-SKILLs`) was verified via HTTP `HEAD` redirect (`301 -> Orchestra-Research/AI-Research-SKILLs`).
   - **1 non-GitHub URL** (`mcpmarket.com/server/spicy-api-skills`) returned HTTP 200.
   - **3 records** (`ai-research-skills`, `orchestra-research-ai-research-skills`, `0x0funky-agent-game-forge`) hit unauthenticated GitHub API `403` rate limits during API fetching (though `ai-research-skills` redirect was confirmed separately via `HEAD`).
4. **Explicit Scope Boundary:** **14 records were directly verified upstream** (12 full GitHub API + 1 GitHub redirect + 1 non-GitHub HTTP check). The remaining **4,527 records were NOT individually fetched upstream**; systemic counts below reflect D1 database inspection and heuristic pattern matching, clearly separated from confirmed upstream errors.

---

## 4. Confirmed Issues (Upstream-Verified)

| Severity | Record ID & Name | Current Stored Value | What Is Wrong | Upstream Evidence & Source | Suggested Correction | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Critical** | `ai-research-skills` (*AI Research Skills*) & `orchestra-research-ai-research-skills` (*AI Research SKILLs*) | Two separate skills & repos (`zechenzhangAGI/AI-research-SKILLs` vs `Orchestra-Research/AI-Research-SKILLs`) | **Duplicate repository via GitHub transfer.** One points to the old owner URL (`301` redirect), the other to the new org URL with generic fallback text. | `HEAD https://github.com/zechenzhangAGI/AI-research-SKILLs` returned `301 https://github.com/Orchestra-Research/AI-Research-SKILLs`. | Merge into a single canonical record (`Orchestra-Research/AI-Research-SKILLs`), preserving the stronger description and removing the duplicate. | **High** |
| **High** | `agentdock-agentdock` (*AgentDock*) | `primary_resource_type`: `Agent Skill`; `work_areas`: `["Frontend","UI/UX Design","Backend","Documentation"]`; `best_for`: `["Works with: ...","Key topics: ..."]` | **Misclassified product type + stale `best_for` + false-positive `UI/UX Design`.** Upstream is an AI agent framework (`package.json`, no `SKILL.md`), not an `Agent Skill`. | GitHub API: `hasPackageJson: true`, `hasSkillMd: false`, `description: "Build Anything with AI Agents"`; DB `clean_description` calls it `"a framework for building sophisticated AI agents"`. ([GitHub](https://github.com/AgentDock/AgentDock)) | Change `primary_resource_type` to `Framework`, `usage_model` to `Use as a library`, rewrite `best_for` to engineering tasks, remove `UI/UX Design`. | **High** |
| **High** | `ai45lab-agentdog` (*AgentDoG*) | `primary_resource_type`: `Agent Skill`; `agent_pairs`: `codex::declared_by_author::unknown`; `license`: `Unknown`; `best_for`: stale `Works with:` | **Misclassified framework + unsupported `codex` claim.** It is an academic diagnostic guardrail framework with arXiv papers and HuggingFace models, no `SKILL.md` or `package.json`. | GitHub API: `hasSkillMd: false`, `hasPackageJson: false`, `description: "A Diagnostic Guardrail Framework for AI Agent Safety and Security"`, README links to arXiv technical reports. ([GitHub](https://github.com/AI45Lab/AgentDoG)) | Reclassify as `Framework` (or `Library`), remove unverified `codex` row unless Codex skill docs exist, clean `best_for` and `UI/UX Design`. | **High** |
| **High** | `aipoch-open-science` (*Open Science*) | `primary_resource_type`: `Agent Skill`; `work_areas`: includes `UI/UX Design`; `best_for`: stale `Works with:` / `Key topics:` | **Desktop app/workbench classified as `Agent Skill`.** It is a local-first desktop app with extensible skills and MCP connectors. | GitHub API: `hasSkillMd: false`, `hasPackageJson: true`, topics include `desktop-app`, `ai-workbench`, `description: "...desktop app with extensible skills, MCP tools and connectors..."`. ([GitHub](https://github.com/aipoch/open-science)) | Reclassify `primary_resource_type` to `Agent Platform` (or `Other` / desktop app), clean `best_for` and `UI/UX Design`. | **High** |
| **High** | `antvis-ava` (*AVA*) | `primary_resource_type`: `Agent Skill`; `work_areas`: includes `Backend`, `Testing`, `UI/UX Design`; `best_for`: stale `Works with:` | **Visual analytics JS framework classified solely as `Agent Skill`.** It is a JS framework (`package.json`) that also ships agent skills (`hasSkillMd: true`). | GitHub API: `description: "AI-native Visual Analytics framework build for agents."`, `hasPackageJson: true`, `hasSkillMd: true`, topic `data-visualizations`. ([GitHub](https://github.com/antvis/AVA)) | Set `primary_resource_type: "Framework"`, `resource_types: ["Framework", "Agent Skill"]`, `usage_model: "Use as a library"`, clean `best_for` and false-positive `Backend`/`Testing`. | **High** |
| **High** | `claude-scientific-skills` (*Scientific Skills*) | `primary_category`: `devops`; `stars`: `null`; `license`: `unknown`; `url`: `K-Dense-AI/claude-scientific-skills` | **Wrong category (`devops`), redirected URL, missing 59k stars & MIT license.** Biology/chemistry/medicine science skills placed in `devops` and `Security` work area. | GitHub API redirected to `K-Dense-AI/scientific-agent-skills` (`stars: 59,238`, `license: MIT`, `hasSkillMd: true`), `"177 ready-to-use validated skills plus 100+ scientific databases covering biology, chemistry, medicine, and drug discovery"`. ([GitHub](https://github.com/K-Dense-AI/scientific-agent-skills)) | Update URL to `K-Dense-AI/scientific-agent-skills`, `primary_category` to `research`, `stars` to `59238`, `license` to `MIT`, remove `Security`/`Backend`, add missing agents (`Cursor`, `Claude Code`, `Codex`, `Antigravity`). | **High** |
| **High** | `21st-dev-magic-mcp` (*Magic Mcp*) | `primary_category`: `agents`; `stars`: `null`; `license`: `unknown`; `clean_description`: `"Magic MCP → 21st MCP Magic MCP is now the 21st MCP."` | **MCP Server not in `mcp` category, missing stars/license, truncated description, deprecation not flagged.** | GitHub API: `stars: 6,714`, `license: ISC`, README: `"Magic MCP is now the 21st MCP... This package remains published as a thin compatibility proxy"`, supports `cursor`, `claude`, `vscode`, `windsurf`, `codex`. ([GitHub](https://github.com/21st-dev/magic-mcp)) | Move `primary_category` to `mcp` (or `design`), sync `stars: 6714`, `license: ISC`, rewrite `clean_description` clearly noting compatibility proxy status, add `claude-code` & `vscode` compatibility. | **High** |
| **High** | `squirrelscan-squirrelscan` (*Squirrelscan*) | `resource_types`: `["CLI Tool"]`; `agent_pairs`: `claude-code`, `codex`, `cursor`, `opencode` all with `relation_type = 'unknown'` | **Missing secondary types (`MCP Server`, `Agent Skill`) and `unknown` relation types.** | GitHub API + README: `hasSkillMd: true`, README states `"Run it from the CLI, inside your coding agent, in the cloud, or over MCP"`, includes MCP install badge for Cursor and `Add to Claude Code` / `Codex`. ([GitHub](https://github.com/squirrelscan/squirrelscan)) | Set `resource_types: ["CLI Tool", "MCP Server", "Agent Skill"]` and replace `unknown` relations with `connects_via_mcp` / `runs_inside` as documented. | **High** |
| **High** | `anti-slop-ui` (*AntiSlopUI*) | `work_areas`: `["Frontend","UI/UX Design","Backend","Security","Research","Documentation"]`; `quality`: `9` (`excellent`, `43` stars, `tested_status=0`) | **Contradictory `Backend` & `Security` work areas + missing agents + unverified `quality=9`.** Its own `clean_description` says *"Not for backend, API, data pipelines..."*. | GitHub API: `stars: 51`, `hasSkillMd: true`, description lists `Kiro, Claude Code, Cursor, Windsurf, Copilot, and more`. ([GitHub](https://github.com/Vanszs/AntiSlopUI)) | Remove `Backend` and `Security` from `work_areas`; add `cursor`, `windsurf`, `github-copilot`; review `quality=9` / `excellent` policy without tests. | **High** |
| **Medium** | `build-awwwards-quality-sites` (*Build Awwwards-Quality Sites*) | `quality`: `9` (`excellent`); `stars`: `null`; `license`: `unknown`; `agent_pairs`: `codex::...::unknown`, `cursor::...::unknown` | **Missing stars (8.8k) & MIT license, `unknown` agent relations, missing `claude-code`, `quality=9` without `tested_status`.** | GitHub API: `stars: 8,869`, `license: MIT`, README: `"using Codex, Claude, Cursor, and other AI coding agents"`. ([GitHub](https://github.com/MengTo/Skills)) | Sync `stars: 8869`, `license: MIT`, update `agent_pairs` (`runs_inside` / `claude-code`), calibrate `quality` ceiling when `tested_status=0`. | **High** |
| **Medium** | `artokun-comfyui-mcp` (*Comfyui Mcp*) | `primary_category`: `image-video`; `agent_pairs`: `null`; `work_areas`: includes `UI/UX Design`, `Backend` | **`MCP Server` missing `Agent Skill` secondary type & empty `agent_pairs` despite `claude-code` / `claude-plugin` topics.** | GitHub API: `hasSkillMd: true`, `description: "MCP server + sidebar agent... 38 MCP tools, 42 AI skills"`, topics `claude-code`, `claude-plugin`. ([GitHub](https://github.com/artokun/comfyui-mcp)) | Add `Agent Skill` to `resource_types`, populate `claude-code` compatibility, remove false-positive `Backend` / `UI/UX Design`. | **High** |
| **Medium** | `anthropic-skills` (*Anthropic Official Skills*) | `security_status`: `verified`; `tested_status`: `0`; `agent_pairs`: `null`; `work_areas`: includes `Backend`, `Testing` | **`security_status = 'verified'` without recorded audit evidence; missing `claude-code` compatibility.** | GitHub API: `hasSkillMd: true`, README: `"Anthropic's implementation of skills for Claude"`. ([GitHub](https://github.com/anthropics/skills)) | Add `claude-code` (`runs_inside`, `officially_supported`) and document explicit security-audit criteria before using `verified`. | **High** |

---

## 5. Suspected Issues (Catalogue-Wide Heuristic Scan, Not Individually Verified Upstream)

These counts reflect automated inspection across all **4,541** D1 records and require batched verification before remediation:

| Priority | Audit Area | Count | Detection Pattern / Root Cause | Confidence |
| --- | --- | ---: | --- | --- |
| **Critical** | Stale `skills_fts` search index | **616** (+1 orphan) | `skills_fts.clean_description != skills.clean_description` or `what_it_does` mismatch; `0003`–`0026` omitted FTS refresh. | **High** (DB-verified) |
| **Critical** | `unknown` `relation_type` in `skill_agents` | **1,761** rows (**600** skills) | Classifier sets `relation: 'unknown'` whenever `SKILL.md` excerpt was absent, even when `evidence_level = 'declared_by_author'`. | **High** (DB-verified) |
| **High** | Stale `best_for` metadata prefixes | **1,066** | `best_for` contains `Works with: ...`, `Key topics: ...`, or `Primary goal: ...` (all dated `2026-11-27`). | **High** (DB-verified) |
| **High** | False-positive `work_areas` (substring regex bug) | **687** `UI/UX Design`, **532** `Backend`, **461** `Testing` | Classifier regexes lacked `\b` boundaries (`ui` matched `build`/`guide`/`quick`; `api` matched `API key`; `test` matched `latest`). | **High** (Code + DB verified) |
| **High** | Unverified `quality >= 8` without tests | **381** (`76` at `quality=9`) | `quality >= 8` (`status = 'excellent'` / `'good'`) assigned purely from repo signals while `tested_status = 0`. | **High** (DB-verified) |
| **High** | Unknown / case-inconsistent license | **3,653** | `3,449` `unknown` + `204` `Unknown` (80.4%); many GitHub repos have `MIT`/`ISC` (confirmed on `MengTo/Skills`, `21st-dev/magic-mcp`, `K-Dense-AI/scientific-agent-skills`). | **Medium** |
| **High** | Likely misclassified `Agent Skill` (SDK/Framework/CLI/App) | **44** | `primary_resource_type = 'Agent Skill'` while name/description explicitly states `framework`, `sdk`, `cli tool`, `desktop app`, `benchmark`, or `library`. | **Medium** |
| **Medium** | Missed `Directory` classification | **23** | `primary_resource_type != 'Directory'` while name/description contains `awesome`, `curated list`, or `collection of`. | **Medium** |
| **Medium** | `MCP Server` outside `mcp` category | **12** | `primary_resource_type = 'MCP Server'` with `primary_category` in `agents`, `image-video`, `design`, etc. (valid if domain-first, but inconsistent with `mcp` category). | **Low** (Policy) |
| **Medium** | `what_it_does` promotional/emoji artifacts | **23** | Contains `🚀`, `📖`, `💬`, `celebrating`, `pricing`, `star us`, or `why ...?`. | **Medium** |
| **Medium** | Short / insufficient `clean_description` | **38** | `< 40` chars or contains `"requires manual review"` / `"insufficiently documented"`. | **High** (DB-verified) |
| **Medium** | Generic `"Not sufficiently documented."` limitations | **4,109** | `90.5%` of records have the placeholder because `remediate-pilot-70.mjs` never parsed prerequisites/API keys/runtime versions from READMEs. | **High** (DB-verified) |

---

## 6. Records Requiring Manual Review

1. **Non-GitHub URLs (4 records):**
   - `spicy-api-skills` (`https://mcpmarket.com/server/spicy-api-skills`, `security_status = 'caution'`, `quality = 5`) — third-party directory listing, no direct GitHub source repo linked.
   - `scrapling.readthedocs.io`, `magiclight.ai`, `www.genspark.ai` (3 remaining non-GitHub URLs) — verify whether official GitHub repositories exist or if `source_type` (`docs` / `website`) and `access_methods` are accurate.
2. **`security_status = 'verified'` Outliers (3 records):**
   - `anthropic-skills`, `nvidia-skills`, `skill-spector` — confirm whether documented, reproducible security audit evidence exists; if not, align with the `"Reviewed"` / `unverified` policy.
3. **`0x0funky-agent-game-forge` (*Agent Game Forge*):**
   - Stored as `Agent Skill`, but `clean_description` states `"The local-first, bring-your-own-agent 2D game IDE"`; upstream GitHub API check hit rate limit (`403`), so manual inspection is needed to confirm whether it is an `Agent Platform` / `IDE Extension` / desktop IDE rather than an `Agent Skill`.
4. **Generic `"Skills"` Name Collisions (21 duplicate names):**
   - Over 20 distinct repositories are all named `"Skills"` (`antfu/skills`, `langfuse/skills`, `mattpocock/skills`, `trailofbits/skills`, `vueuse/skills`, `qdrant/skills`, `ghostsecurity/skills`, etc.), degrading search and browse disambiguation.

---

## 7. Agent Compatibility Conflicts

- **1,761 of 2,333 `skill_agents` rows (`75.5%`) have `relation_type = 'unknown'`** while simultaneously claiming `evidence_level = 'declared_by_author'`.
- **1 `CLI Tool` (`squirrelscan-squirrelscan`)** has 4 `skill_agents` rows all marked `unknown` relation instead of `connects_via_mcp` / `runs_inside`.
- **6 security/SEO audit records** (`aleksandr-alhoff-seo-landing`, `beautiful-prose`, `dagoste-squadra`, `gbessoni-seobuild-onpage`, `leoyeai-openclaw-marketing-skills`, `seomator-seo-audit`) match `audit`/`scanner` keywords with `runs_inside`; verify which are genuine in-agent skills vs external CLI/audit tools (`inspects_files_for`).
- **False-negative compatibility on `Agent Skill` repos:** `anthropic-skills`, `antfu-skills`, and `claude-scientific-skills` all have `agent_pairs = null` despite explicit upstream Claude Code / Cursor / Codex support.

---

## 8. Duplicate and Malformed Repository Findings

1. **Confirmed Redirect Duplicate (High):** `ai-research-skills` (`zechenzhangAGI/AI-research-SKILLs`) returns HTTP `301` to `Orchestra-Research/AI-Research-SKILLs`, which also exists as `orchestra-research-ai-research-skills`.
2. **Subpath Monorepo Fragmentation (37 records):** `DevelopersGlobal/ai-agent-skills` is ingested as **37 separate `repositories` rows** (`.../tree/main/skills/...`) and **37 separate `skills` rows**, inflating repository counts and fragmenting stars/license sync.
3. **1 Other `/tree/` or `/blob/` GitHub Subpath URL:** `38` total GitHub subpath URLs (`37` from `DevelopersGlobal` + `1` additional).
4. **2 Orphan `repositories` Rows & 1 Orphan `skills_fts` Row:** `4,543` repositories vs `4,541` skills; `4,542` FTS rows vs `4,541` skills.

---

## 9. Description and Tag Quality Findings

- **`what_it_does`:** `23` records still contain README badge/promo artifacts (`🚀`, `📖`, `💬`, `celebrating`, `pricing`, `why ...?`).
- **`clean_description`:** `38` records are `< 40` chars or contain `"requires manual review"` / `"insufficiently documented"`; `21st-dev-magic-mcp` has a broken heading concat (`"Magic MCP → 21st MCP Magic MCP is now the 21st MCP."`).
- **`tags`:** All `4,541` records have `1`–`7` tags (`0` empty), though many rely on generic GitHub topics (`agent-skills`, `claude-code`) rather than capability tags, and tag updates are not reflected in `skills_fts` until FTS is rebuilt.
- **Non-English prose:** `0` non-English prose rows remain in `clean_description`, `what_it_does`, or `best_for`.

---

## 10. Scoring and Evidence Concerns

- **Popularity vs Quality:** `tested_status = 0` for **100% (4,541 / 4,541)** of the catalogue, yet **381 records** have `quality >= 8` and **76** are labeled `excellent` (`quality = 9`).
- **Unexplained `quality=9` Outliers:** `build-awwwards-quality-sites` has `quality = 9` (`excellent`) even with `stars = null` and `license = 'unknown'`; `anti-slop-ui` has `quality = 9` (`excellent`) with `43` stars and `tested_status = 0`.
- **Security Status:** `3` records (`anthropic-skills`, `nvidia-skills`, `skill-spector`) are marked `security_status = 'verified'` with no documented audit methodology or `tested_status` backing.

---

## 11. Prioritized Correction Plan

| Priority | Action | Scope | Target |
| --- | --- | --- | --- |
| **Critical** | Rebuild / sync `skills_fts` (`DELETE` + `INSERT ... SELECT`) and remove the 1 orphan FTS row | 616 stale + 1 orphan | D1 `skills_fts` |
| **Critical** | Fix generator rules (`remediate-pilot-70.mjs` / bulk classifier): remove `Agent Skill` default fallback, require `\b` word boundaries on `work_areas`, require contextual install/MCP evidence for `skill_agents`, and resolve `unknown` `relation_type` | Generator scripts | `scripts/` (future task) |
| **High** | Deduplicate `ai-research-skills` -> `orchestra-research-ai-research-skills`, consolidate/flag `DevelopersGlobal/ai-agent-skills` 37 subpath entries, and clean 2 orphan `repositories` rows | ~40 records | D1 `repositories` & `skills` |
| **High** | Remediate the 44 misclassified non-skill records (`AgentDock`, `AgentDoG`, `Open Science`, `AVA`, etc.) and 23 missed `Directory` records | ~67 records | D1 migration |
| **High** | Clean the 1,066 `2026-11-27` stale `best_for` records and strip false-positive `UI/UX Design` / `Backend` / `Testing` work areas | ~1,680+ records | D1 migration |
| **High** | Run GitHub stats/license sync (`sync-github-stats.mjs`) to backfill `unknown` licenses (`3,653`) and `null` stars, and follow HTTP 301 redirects (`K-Dense-AI/claude-scientific-skills`) | Up to 3,653 repos | D1 `repositories` |
| **Medium** | Calibrate `quality` / `status` rubric so `tested_status = 0` caps `excellent`/`verified` claims unless documented criteria are met; populate real requirements/limitations instead of `"Not sufficiently documented."` | 381+ / 4,109 records | Scoring rubric + D1 |
| **Low** | Disambiguate the 21 duplicate `"Skills"` titles (e.g., `antfu/skills` -> `antfu Skills`) and clean the 23 promotional `what_it_does` / 38 short `clean_description` entries | ~82 records | D1 migration |

---

## 12. Recommended Regression Tests

1. **FTS Sync Parity Test:** Assert `COUNT(skills_fts) == COUNT(skills)` and `0` rows where `skills_fts.clean_description != skills.clean_description` or `what_it_does` differs.
2. **Word-Boundary `work_areas` Test:** Assert words like `"build"`, `"guide"`, `"API key"`, and `"latest"` do **not** trigger `UI/UX Design`, `Backend`, or `Testing`.
3. **No Default `Agent Skill` Fallback Test:** Assert repositories described as `framework`, `sdk`, `desktop app`, or `library` without `SKILL.md` or explicit skill manifests never classify as `Agent Skill`.
4. **Compatibility Evidence & Relation Test:** Assert `declared_by_author` never pairs with `relation_type = 'unknown'` and bare README mentions without install/MCP context do not create `skill_agents` rows.
5. **No Stale `best_for` Prefixes Test:** Assert `best_for` entries never start with `Works with:`, `Key topics:`, or `Primary goal:`.
6. **URL Normalization & Redirect Test:** Assert GitHub `/tree/`/`/blob/` subpaths and `301` repo redirects are detected before creating duplicate `repositories` rows.

---

## 13. Risks and Limitations of the Audit

- **Sampling Coverage:** Only **14 records** were directly verified against live upstream sources (12 via GitHub API, 1 via GitHub `HEAD` redirect, 1 via non-GitHub HTTP); **3 additional sampled GitHub repos** hit unauthenticated GitHub API `403` rate limits. The remaining **4,527 records** were audited via D1 field values and heuristic rules, so per-record upstream accuracy outside the sample is not guaranteed.
- **Heuristic False Positives/Negatives:** Counts such as `44` misclassified `Agent Skill`s or `687` `UI/UX Design` false positives are heuristic estimates based on `name` + `clean_description` + `what_it_does`; some repositories may have valid secondary files (e.g., an undocumented `SKILL.md`) not visible in the D1 description.
- **Read-Only Snapshot:** All D1 counts reflect `skillatlas-db` at `2026-12-02` (`13:45 +06:00`); local unapplied migrations (e.g., `0030_finish_testdriverai_record.sql`) are not yet reflected in production.
