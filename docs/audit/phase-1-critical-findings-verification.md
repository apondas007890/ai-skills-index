# SkillAtlas — Critical Findings Verification (Phase 1, Read-Only)

**Verification Date:** 2026-12-02  
**Project:** `D:\ai-skills-index`  
**Baseline Report:** [full-catalogue-quality-audit.md](file:///d:/ai-skills-index/docs/audit/full-catalogue-quality-audit.md)  
**Database:** Cloudflare D1 `skillatlas-db` (read-only `SELECT` queries only)

---

## Executive Summary & Corrections to Initial Audit

Independent verification confirmed the core systemic issues in `skillatlas-db`, while **correcting two initial audit misstatements**:

1. **Correction — "1 orphan FTS row" was actually 1 duplicate FTS row (`wshobson-agents`):**
   - `skills` has **4,541** rows, `skills_fts` has **4,542** rows, and `COUNT(DISTINCT id)` in `skills_fts` is **4,541**.
   - `LEFT JOIN skills` returns **0 orphan FTS rows**. Instead, `wshobson-agents` appears **twice** (`cnt = 2`) because `scripts/bulk-fetch-classify.mjs` emitted `INSERT OR IGNORE INTO skills_fts (...)`, and SQLite FTS5 virtual tables do not enforce uniqueness on `id UNINDEXED`.
2. **Clarification — "381 records with `quality >= 8`":**
   - Confirmed exact count (`381`: `305` at `quality = 8` + `76` at `quality = 9`), with `tested_status = 0` on all `4,541` skills.
   - However, `website/src/lib/constants.ts` maps `security_status = 'verified'` to the UI label **`Reviewed`** (not `"Verified Safe"`), though `/api/skills.json` and `worker.js` still expose raw `"verified"` and there is no written scoring/security rubric in the repository.

---

## 1. FTS Integrity Verification

### Counts Comparison
| Metric | Initial Audit | Independently Verified | Status |
| --- | ---: | ---: | --- |
| `skills` row count | 4,541 | **4,541** | Confirmed |
| `skills_fts` row count | 4,542 | **4,542** | Confirmed |
| `skills_fts` distinct `id` count | Not checked | **4,541** | New finding |
| Orphan `skills_fts` rows (`s.id IS NULL`) | 1 | **0** | **Initial audit overstated / incorrect** |
| Duplicate `skills_fts` IDs (`cnt > 1`) | Not checked | **1** (`wshobson-agents`, `cnt = 2`) | **Root cause of 4,542 vs 4,541** |
| Stale `skills_fts` rows (`clean_description` / `what_it_does`) | 616 | **616** | Confirmed |
| Stale `skills_fts` rows (all 4 indexed columns incl. `name`, `tags`) | Not checked | **616** (`name`: 1, `desc`: 126, `what`: 551, `tags`: 1) | Confirmed with `COALESCE` |
| Missing `skills_fts` rows | 0 | **0** | Confirmed |

### Verification SQL Queries (Read-Only)
```sql
-- 1. Summary counts, duplicate ID check, NULL-safe staleness check
SELECT
  (SELECT COUNT(*) FROM skills) AS skills_count,
  (SELECT COUNT(*) FROM skills_fts) AS fts_count,
  (SELECT COUNT(DISTINCT id) FROM skills_fts) AS fts_distinct_id_count,
  (SELECT COUNT(*) FROM skills_fts f LEFT JOIN skills s ON s.id = f.id WHERE s.id IS NULL) AS orphan_fts_count,
  (SELECT COUNT(*) FROM skills s LEFT JOIN skills_fts f ON f.id = s.id WHERE f.id IS NULL) AS missing_fts_count,
  (SELECT COUNT(*) FROM skills s JOIN skills_fts f ON f.id = s.id
   WHERE COALESCE(f.name,'') != COALESCE(s.name,'')
      OR COALESCE(f.clean_description,'') != COALESCE(s.clean_description,'')
      OR COALESCE(f.what_it_does,'') != COALESCE(s.what_it_does,'')
      OR COALESCE(f.tags,'') != COALESCE(s.tags,'')) AS stale_fts_all_cols_count;

-- 2. Duplicate FTS IDs
SELECT id, COUNT(*) AS cnt FROM skills_fts GROUP BY id HAVING COUNT(*) > 1;
```

### Evidence & Affected Records
- **Duplicate FTS ID:** `wshobson-agents` (`cnt = 2`).
- **Stale FTS IDs (`616` records):** Stored in [phase-1-stale-fts-ids.json](file:///d:/ai-skills-index/docs/audit/phase-1-stale-fts-ids.json) (e.g., `aiscientists-dev-academic-humanizer`, `gabberflast-prose-revision-skill-ht-anthony-lee-zhang`, `internet-court-internet-court-skill`, `kgraph57-mckinsey-style-visualization-skill`, `komako-workshop-digital-oracle`).
- **Why `NULL` handling matters:** All 4 indexed text columns are `NOT NULL` in `db/schema.sql`, and `COALESCE(..., '')` confirmed the exact count remains `616`.
- **Does rebuilding `skills_fts` resolve all discrepancies?** **Yes.** A full rebuild (`DELETE FROM skills_fts; INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags) SELECT id, name, clean_description, what_it_does, tags FROM skills;`) eliminates the `1` duplicate row and all `616` stale rows (`4,541` rows, `0` stale, `0` duplicates).
- **Confidence:** **High**
- **Recommended Correction:** Execute an atomic FTS rebuild in a forward-only migration after any metadata remediation, and never use `INSERT OR IGNORE` alone on FTS5 virtual tables.
- **Risks:** Minimal if run in a single D1 migration; brief lock during `DELETE` + `INSERT ... SELECT` on 4,541 rows (~a few seconds).

---

## 2. Repository Integrity Verification

### Counts Comparison
| Finding | Initial Audit | Independently Verified |
| --- | ---: | ---: |
| Orphan `repositories` rows (`s.id IS NULL`) | 2 | **2** |
| Redirect duplicate (`zechenzhangAGI/AI-research-SKILLs` -> `Orchestra-Research/AI-Research-SKILLs`) | 1 pair (2 records) | **1 pair (2 records)** |
| `DevelopersGlobal/ai-agent-skills` subpath repo rows | 37 | **37** |

### Exact Orphan Repository Rows & Foreign Keys
```sql
SELECT r.id, r.url, r.author, r.stars, r.license, r.source_type, r.last_updated
FROM repositories r
LEFT JOIN skills s ON s.repo_id = r.id
WHERE s.id IS NULL;
```
1. `github-com-liyupi-ai-guide` (`https://github.com/liyupi/ai-guide`, `author: liyupi`, `stars: 22419`, `license: Unknown`, `last_updated: 2026-11-27`) — no `skills` row references `repo_id = 'github-com-liyupi-ai-guide'` or `liyupi/ai-guide`.
2. `wshobson-agents-repo` (`https://github.com/wshobson/agents/tree/main`, `author: wshobson`, `stars: null`, `license: unknown`, `last_updated: 2026-12-01`) — orphaned when `0011_bulk_ingest.sql` failed to insert duplicate skill `wshobson-agents` (`INSERT OR IGNORE`), which already links to `github-com-wshobson-agents` (`https://github.com/wshobson/agents`).
- **Safety:** Both orphan repository rows have zero `skills` FK references (`ON DELETE CASCADE` on `skills.repo_id`), so both are safe to delete (`wshobson-agents-repo` is strictly redundant; `github-com-liyupi-ai-guide` should either be deleted or re-ingested if desired).

### Redirect Duplicate: `ai-research-skills` vs `orchestra-research-ai-research-skills`
| Skill ID | Repo ID | URL | Category | Description | `skill_agents` |
| --- | --- | --- | --- | --- | ---: |
| `ai-research-skills` | `agenticskills-ai-research-skills` | `https://github.com/zechenzhangAGI/AI-research-SKILLs` | `research` | `"77 AI research skills across 20 categories covering training, inference, and MLOps workflows."` | 0 |
| `orchestra-research-ai-research-skills` | `orchestra-research-ai-research-skills-repo` | `https://github.com/Orchestra-Research/AI-Research-SKILLs` | `agents` | `"AI Research SKILLs resource from Orchestra-Research."` | 0 |

- **Evidence:** `HEAD https://github.com/zechenzhangAGI/AI-research-SKILLs` returns `301 https://github.com/Orchestra-Research/AI-Research-SKILLs`. Both have `0` `skill_agents` rows.
- **Safe Merge Plan:** Keep `ai-research-skills` (richer description & `research` category), update its `repositories.url` to `https://github.com/Orchestra-Research/AI-Research-SKILLs`, and delete `orchestra-research-ai-research-skills` + `orchestra-research-ai-research-skills-repo` + its `skills_fts` row.
- **Risk:** Any external bookmark or API consumer referencing `/skill/orchestra-research-ai-research-skills` will 404 unless a worker redirect is added.

### `DevelopersGlobal/ai-agent-skills` (37 Repository Rows)
- **Verified:** Exactly **37** `repositories` rows (`developersglobal-skills-agent-qa-run-review-repo` through `developersglobal-skills-workflow-composition-repo` etc.) each point to `https://github.com/DevelopersGlobal/ai-agent-skills/tree/main/skills/<slug>` and link 1:1 to 37 `skills` rows.
- **Risk of Merging:** Merging all 37 into 1 skill would remove 36 distinct skill entries; instead, they can share 1 canonical `repositories` row (`https://github.com/DevelopersGlobal/ai-agent-skills`) while keeping distinct `skill_path` values, or remain separate if monorepo skills are intentionally indexed individually.
- **Confidence:** **High**

---

## 3. Resource Classification Verification

### Distribution & Pipeline Root Cause
| `primary_resource_type` | Count | Share |
| --- | ---: | ---: |
| `Agent Skill` | 4,413 | 97.18% |
| `Directory` | 56 | 1.23% |
| `Agent Platform` | 40 | 0.88% |
| `MCP Server` | 25 | 0.55% |
| `Web Application` | 3 | 0.07% |
| `CLI Tool` | 2 | 0.04% |
| `Framework` | 1 | 0.02% |
| `Library` | 1 | 0.02% |

- **Root Cause Confirmed in Code:** `scripts/remediate-pilot-70.mjs` (`classifyRecord`, lines 125–127) is imported by **both** `scripts/remediate-batch-*.mjs` and `scripts/bulk-fetch-classify.mjs` (which generated `0011_bulk_ingest.sql` for 3,393 records):
  ```js
  if (resourceTypes.length === 0) {
    resourceTypes.push('Agent Skill');
  }
  ```
  Furthermore, `bulk-fetch-classify.mjs` hardcodes `primary_category: 'agents'` on every input record (line 124), and `classifyRecord` has no branch for `Library` or standalone `Framework` (only `\bide\b.*\bframework\b|\bplatform\b.*\bide\b`), causing almost every SDK, library, framework, and desktop app to fall through to `Agent Skill`.
- **Confirmed vs Heuristic Examples:**
  - **Confirmed upstream errors:** `agentdock-agentdock` (*Framework*, no `SKILL.md`), `ai45lab-agentdog` (*Framework*, no `SKILL.md`), `aipoch-open-science` (*Desktop App / Agent Platform*, no `SKILL.md`), `antvis-ava` (*Framework + Agent Skill*).
  - **Heuristic matches needing manual/scripted review:** `44` records typed `Agent Skill` whose name/description contains `framework`, `sdk`, `cli tool`, `desktop app`, `benchmark`, or `library`; `23` records containing `awesome` / `curated list` not typed `Directory`.
- **Confidence:** **High** (for root cause and confirmed examples); **Medium** (for the `44` / `23` heuristic totals).
- **Recommended Correction & Risk:** Fix `classifyRecord` to require explicit skill signals (`SKILL.md`, `.claude-plugin`, or skill-manifest structure) before assigning `Agent Skill`, add `Framework`/`Library`/`Desktop App` rules, and introduce an `Unknown` / `Other` fallback. Risk: reclassifying bulk records without `SKILL.md` checks could misclassify legitimate skill repos that store skills under non-standard paths.

---

## 4. Agent Compatibility Verification

### Distribution (`2,333` rows across `skill_agents`)
- **By `evidence_level`:** `declared_by_author` (`2,269`), `format_compatible` (`57`), `officially_supported` (`7`).
- **By `relation_type`:** `unknown` (`1,761`, **75.5%**), `runs_inside` (`525`), `connects_via_mcp` (`40`), `inspects_files_for` (`7`).
- **Top `(agent_name, evidence_level, relation_type)` combinations:**
  - `claude-code | declared_by_author | unknown`: `522`
  - `codex | declared_by_author | unknown`: `425`
  - `cursor | declared_by_author | unknown`: `291`
  - `claude-code | declared_by_author | runs_inside`: `148`
  - `github-copilot | declared_by_author | unknown`: `140`
  - `opencode | declared_by_author | unknown`: `121`
  - `gemini-cli | declared_by_author | unknown`: `99`
- **Missing compatibility on `Agent Skill` records:** **3,575 of 4,413 `Agent Skill` records** have `0` rows in `skill_agents` (including confirmed official/curated skill repos `anthropic-skills`, `antfu-skills`, and `claude-scientific-skills`), because `bulk-fetch-classify.mjs` only fetched root `SKILL.md` (not subdirectories like `skills/*/SKILL.md`) and `README.md` truncated to `2,400` chars.

### What `unknown` Means & Why the Generator Creates These Errors
- In `db/migrations/0002_classification.sql`, `relation_type` defaults to `'unknown'` (`runs_inside`, `connects_via_mcp`, `format_compatible`, `inspects_files_for`, `not_applicable`, `unknown`).
- In `scripts/remediate-pilot-70.mjs` (lines 54–75, 280–287):
  1. `detectAgentsFromText(rawCombined)` matches bare agent names (`\bcursor\b`, `\bwindsurf\b`, `\bcline\b`, `\bkiro\b`, `\bcopilot\b`) anywhere in the README and sets `evidence = 'declared_by_author'`.
  2. `relation` is set to `isMcpConnected ? 'connects_via_mcp' : hasSkillMd ? 'runs_inside' : 'unknown'`. Whenever root `SKILL.md` was absent (even on multi-skill repos or non-skill frameworks like `ai45lab-agentdog`), it emitted `(declared_by_author, unknown)`!
- **Distinguishing missing evidence from incompatibility:** Empty `skill_agents` on `anthropic-skills` or `antfu-skills` is **missing evidence** (skills live in `skills/<name>/SKILL.md`, not root `SKILL.md`), whereas `ai45lab-agentdog` having `codex::declared_by_author::unknown` is an **unsupported claim** on an academic guardrail framework.
- **Confidence:** **High**
- **Recommended Correction & Risk:** Require contextual install/MCP/plugin signals before creating `skill_agents` rows, scan `skills/*/SKILL.md` / `.claude-plugin/` for multi-skill repos, and disallow pairing `declared_by_author` with `relation_type = 'unknown'`. Risk: removing `unknown` rows without re-scanning subdirectories could temporarily reduce agent filter counts.

---

## 5. Scoring and Security Labels Verification

### Code & Policy Reality
- **`tested_status`:** `0` (`Repo Signals Only`) for **4,541 / 4,541 (100%)** of records.
- **`quality` (1–10) & `status`:**
  | `quality` | `status` | `tested_status` | `security_status` | Count |
  | ---: | --- | ---: | --- | ---: |
  | 9 | `excellent` | 0 | `unverified` | 74 |
  | 9 | `excellent` | 0 | `verified` | 2 |
  | 8 | `good` | 0 | `unverified` | 303 |
  | 8 | `good` | 0 | `verified` | 1 |
  | 8 | `promising` | 0 | `caution` | 1 |
  | 7 | `promising` | 0 | `unverified` | 3,396 |
  | 7 | `good` | 0 | `unverified` | 580 |
  | 6 | `promising` | 0 | `unverified` | 183 |
  | 5 | `neutral` | 0 | `caution` | 1 |
- **`security_status` UI vs API:**
  - `website/src/lib/constants.ts` (line 103–104) maps `security_status = 'verified'` to the UI label **`Reviewed`** (obeying the honesty rule against `"Verified Safe"`).
  - However, `worker.js` and `/api/skills.json` still return raw `security_status: "verified"`, and there is **no documented audit rubric** explaining why `anthropic-skills`, `nvidia-skills`, and `skill-spector` have `security_status = 'verified'` while `tested_status = 0`.
- **Policy Violations / Inconsistencies:**
  - No written rule in `docs/` forbids `quality >= 8` when `tested_status = 0`, so `381` records at `quality >= 8` are **policy gaps rather than formal rule violations** — except **33 records** with `quality >= 8` that have `stars = null` and `license = 'unknown'` (e.g., `build-awwwards-quality-sites` at `quality = 9` / `excellent`, `find-skills` at `quality = 9` / `excellent`, `anthropic-design` at `quality = 8`), which lack even basic repository signals to justify `8–9/10`.
  - `agent-reach` has `quality = 8`, `status = 'promising'`, `security_status = 'caution'`.
- **Confidence:** **High**
- **Recommended Correction & Risk:** Define a written scoring rubric capping `quality` (e.g., `<= 7` or `<= 8`) when `tested_status = 0` or `stars = null` / `license = 'unknown'`, and document explicit criteria (or rename DB enum `'verified'` -> `'reviewed'`) for `security_status`. Risk: lowering `quality` scores changes default `Sort: Quality Score` rankings across the site.
