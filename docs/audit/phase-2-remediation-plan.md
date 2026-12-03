# SkillAtlas — Phase 2 Remediation Plan (Revised, Planning-Only)

**Plan Date:** 2026-12-02  
**Project:** `D:\ai-skills-index`  
**Inputs:** [full-catalogue-quality-audit.md](file:///d:/ai-skills-index/docs/audit/full-catalogue-quality-audit.md), [phase-1-critical-findings-verification.md](file:///d:/ai-skills-index/docs/audit/phase-1-critical-findings-verification.md), [phase-1-stale-fts-ids.json](file:///d:/ai-skills-index/docs/audit/phase-1-stale-fts-ids.json)  
**Scope:** Strictly planning-only. No production writes, migrations, source-code edits, or deployments have been executed.

---

## 1. Executive Summary & Mandatory 7-Stage Approval Gate

This revised plan breaks remediation into **narrow, independently testable batches** ordered by dependency.

### Mandatory Approval Gate (Applies to Every Batch)
No batch may proceed automatically to the next stage. Every batch must pass all 7 stages in order:
1. **Read-only discovery** (inspect affected records/files; zero writes).
2. **Proposed change preview** (exact diff, SQL preview, or JSON proposal of affected IDs).
3. **Local tests** (unit tests + `--local` D1 validation where applicable).
4. **Human approval** (explicit sign-off on preview & test output).
5. **Forward-only migration or approved script execution**.
6. **Production verification** (read-only `SELECT` parity + live API/UI checks).
7. **Recovery plan** (pre-captured JSON snapshot + reversible SQL verified before execution).

---

## 2. Verified Findings & Root Causes

| Workstream | Verified Finding | Count | Root Cause (File & Line) |
| --- | --- | ---: | --- |
| **FTS Integrity** | Stale FTS rows / duplicate `wshobson-agents` (`cnt=2`) / `0` orphans | 616 / 1 / 0 | [bulk-fetch-classify.mjs](file:///d:/ai-skills-index/scripts/bulk-fetch-classify.mjs#L190-L192) uses `INSERT OR IGNORE INTO skills_fts`; [remediate-pilot-70.mjs](file:///d:/ai-skills-index/scripts/remediate-pilot-70.mjs#L326-L344) omits FTS refresh; [schema.sql](file:///d:/ai-skills-index/db/schema.sql#L47-L54) has no triggers. |
| **Repo Integrity** | `2` orphan repos (`liyupi`, `wshobson-agents-repo`), `1` `301` duplicate pair, `37` `DevelopersGlobal` subpaths | 41 | Redirected repo (`zechenzhangAGI` -> `Orchestra-Research`), partial `INSERT OR IGNORE` on `wshobson-agents`, monorepo subpath ingestion. |
| **Classification** | `4,413` `Agent Skill` (`97.18%`); `9` confirmed misclassifications; `67` heuristic candidates | 9 / 67 | [remediate-pilot-70.mjs](file:///d:/ai-skills-index/scripts/remediate-pilot-70.mjs#L125-L127) defaults unmatched repos to `Agent Skill`; [bulk-fetch-classify.mjs](file:///d:/ai-skills-index/scripts/bulk-fetch-classify.mjs#L124) hardcodes `primary_category: 'agents'`. |
| **Work Areas** | Substring regex false positives (`UI/UX Design`, `Backend`, `Testing`) | 687 / 532 / 461 | [remediate-pilot-70.mjs](file:///d:/ai-skills-index/scripts/remediate-pilot-70.mjs#L168-L175) lacks `\b` word boundaries. |
| **Compatibility** | `1,761` `unknown` `relation_type` rows; `3,575` `Agent Skill`s with `0` agent rows | 1,761 / 3,575 | [remediate-pilot-70.mjs](file:///d:/ai-skills-index/scripts/remediate-pilot-70.mjs#L54-L75) & [L280-L287](file:///d:/ai-skills-index/scripts/remediate-pilot-70.mjs#L280-L287) match bare words and emit `unknown` when root `SKILL.md` is absent; [bulk-fetch-classify.mjs](file:///d:/ai-skills-index/scripts/bulk-fetch-classify.mjs#L105-L110) skips `skills/*/SKILL.md`. |
| **Metadata Sync** | `3,653` `unknown`/`Unknown` licenses; `null` stars | 3,653 | [bulk-fetch-classify.mjs](file:///d:/ai-skills-index/scripts/bulk-fetch-classify.mjs#L20-L40) permanently flips `githubRateLimited = true` on `403`/`429`; [sync-github-stats.mjs](file:///d:/ai-skills-index/scripts/sync-github-stats.mjs#L5) reads deleted `skills/*.md`. |
| **Scoring/Security** | `4,541` `tested_status=0`; `381` `quality>=8` (`33` `null` stars+`unknown` license); `3` `verified` (`Reviewed` in UI) | 381 / 3 | [bulk-fetch-classify.mjs](file:///d:/ai-skills-index/scripts/bulk-fetch-classify.mjs#L183) hardcodes `7, 'promising', 0, 'unverified'`; [constants.ts](file:///d:/ai-skills-index/website/src/lib/constants.ts#L103-L107) maps `verified` -> `Reviewed`, while [worker.js](file:///d:/ai-skills-index/worker.js#L190-L191) exposes raw `'verified'`. |

---

## 3. Batch 1 — Split Code-Only Workstreams (No D1 Migration)

Each workstream modifies only its scoped script(s) and tests, with independent review and acceptance criteria.

### Workstream 1A: FTS Write & Duplicate-Prevention Logic
- **Target Files:** `scripts/bulk-fetch-classify.mjs`, `scripts/remediate-pilot-70.mjs` (`buildSqlStatements`), `scripts/test-classification.mjs`.
- **Proposed Fix:** Replace `INSERT OR IGNORE INTO skills_fts` with `DELETE FROM skills_fts WHERE id = ...; INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags) SELECT id, name, clean_description, what_it_does, tags FROM skills WHERE id = ...;` in both ingestion and remediation SQL builders.
- **Tests:** Re-ingesting an existing ID (`wshobson-agents`) produces `COUNT(*) = 1` in `skills_fts`; `UPDATE` updates `skills_fts`; `DELETE` removes `skills_fts`; `NULL`/empty strings compare safely via `COALESCE`.
- **Acceptance Criteria:** Zero duplicate `skills_fts.id` possible under repeated SQL execution; all FTS unit tests pass locally.

### Workstream 1B: Resource Classification & Fallback Logic
- **`Other` Enum Verification Across Stack:**
  - *DB (`db/migrations/0002_classification.sql`):* `primary_resource_type TEXT NOT NULL DEFAULT ''` (no `CHECK` constraint; `'Other'` valid).
  - *API (`worker.js` L177, L298):* Returns/filters any string; `'Other'` valid.
  - *TypeScript (`website/src/types/skill.ts` L36):* `ResourceType` union includes `'Other'`.
  - *UI Cards/Detail (`SkillCard.tsx` L149, `SkillDetailPage.tsx` L196):* Renders `'Other'` badge cleanly.
  - *UI Filter Gap (`website/src/pages/ExplorePage.tsx` L27-39):* `RESOURCE_TYPE_OPTIONS` currently lists 11 types and **omits `'Other'` (and `'Template'`)**. Either add `'Other'` to `RESOURCE_TYPE_OPTIONS` or document that `'Other'` is discoverable via search/category only.
- **Target Files:** `scripts/remediate-pilot-70.mjs` (`classifyRecord`), `website/src/pages/ExplorePage.tsx` (if `'Other'` filter chip is approved), `scripts/test-classification.mjs`.
- **Proposed Fix:** Remove `Agent Skill` default fallback; require explicit `SKILL.md` / `.claude-plugin/` / skill-manifest evidence for `Agent Skill`; distinguish `Framework`, `Library`, `CLI Tool`, `MCP Server`, `Web Application`, `Directory`, and fallback to `Other` on insufficient evidence (never classify from name alone); add `\b` word boundaries to `work_areas`.
- **Tests & Acceptance Criteria:** Fixtures for `Framework`, `Library`, `Desktop App`, `Directory`, `Other`, and negative word-boundary tests (`"build"`, `"API key"`, `"latest"`) pass.

### Workstream 1C: Agent Compatibility Detection & Nested Skill Scanning
- **Target Files:** `scripts/remediate-pilot-70.mjs` (`detectAgentsFromText`, compatibility block), `scripts/bulk-fetch-classify.mjs` (tree scan), `scripts/test-classification.mjs`.
- **Proposed Fix:** Require explicit install/config/MCP/plugin context before creating `skill_agents` rows; scan nested `skills/*/SKILL.md` and `.claude-plugin/` paths; disallow `(declared_by_author, unknown)`; omit `skill_agents` rows when no evidence exists (separating insufficient evidence from explicit incompatibility).
- **Tests & Acceptance Criteria:** Unit tests pass for root `SKILL.md`, nested `skills/*/SKILL.md`, MCP integration (`connects_via_mcp`), bare README keyword mention (`0` rows), and missing evidence (`0` rows).

### Workstream 1D: GitHub Metadata Synchronization
- **Target Files:** `scripts/sync-github-stats.mjs` (refactor from deleted `skills/*.md` to D1/JSON input), `scripts/bulk-fetch-classify.mjs` (rate-limit handling).
- **Proposed Fix:** Support `GITHUB_TOKEN`, respect `X-RateLimit-Remaining` / backoff instead of permanent `githubRateLimited = true`, follow `301` redirects, and handle `404`/`410` deleted repos and non-GitHub URLs cleanly.
- **Tests & Acceptance Criteria:** Small-sample dry-run (`10` repos covering `200`, `301`, `404`, non-GitHub, rate-limit backoff) passes without writing to D1.

---

## 4. Batch 2 — FTS Integrity Repair (D1 Migration, Depends on 1A)

- **Scope & Count:** `616` stale FTS rows ([phase-1-stale-fts-ids.json](file:///d:/ai-skills-index/docs/audit/phase-1-stale-fts-ids.json)) + `1` duplicate FTS ID (`wshobson-agents`, `cnt = 2`).
- **Mandatory Local Pre-Selection Comparison (Before Choosing Strategy):**
  Before selecting targeted repair vs. full rebuild for production, execute **both** on a local D1 copy (`--local`) and verify:
  1. All 4 indexed fields (`name`, `clean_description`, `what_it_does`, `tags`) match `skills` with `COALESCE(..., '')`.
  2. `COUNT(skills_fts) == COUNT(DISTINCT skills_fts.id) == COUNT(skills) == 4541`.
  3. Zero `NULL` or empty-row regressions.
  4. Identical BM25 search results before/after for control queries (`"vitest"`, `"humanizer"`, `"wshobson"`, `"mcp"`).
  5. Ingestion path (`1A`) cannot recreate a duplicate `wshobson-agents` row.
- **Evidence-Based Recommendation:**
  - Use **Targeted Repair** (`DELETE FROM skills_fts WHERE id IN (<617 IDs>); INSERT INTO skills_fts ... WHERE id IN (<617 IDs>);`) if repairing FTS standalone before content batches (`4`–`5`), because it minimizes D1 write amplification (`617` rows vs `4,541`) while fixing the `wshobson-agents` duplicate and all `616` stale rows.
  - Or run a **Full Rebuild** once after Batch 4/5 completes.
- **Validation & Recovery:** Pre/post parity `SELECT` query; rollback by restoring pre-migration `skills_fts` snapshot or re-running `INSERT INTO skills_fts ... SELECT ... FROM skills`.

---

## 5. Batch 3 — Reversible Repository Integrity Cleanup (D1 Migration)

**Rule:** Do not assume orphan rows are safe to delete solely because `skills.repo_id` has no match; inspect external/submission references and keep the `37` `DevelopersGlobal` subpath rows unchanged until a data-model decision is documented.

| Target | Current `repo_id` & URL | Affected `skill_id`s | FKs & Other Refs | Preserved Metadata | Proposed New State | Validation Query | Recovery Procedure |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Orphan 1** | `wshobson-agents-repo` (`https://github.com/wshobson/agents/tree/main`) | None (`0` skills) | `0` in `skills`; check `skill_submissions` | Active `github-com-wshobson-agents` (`wshobson/agents`) already preserved | Delete `wshobson-agents-repo` (duplicate subpath of existing repo) | `SELECT COUNT(*) FROM skills WHERE repo_id='wshobson-agents-repo'` (`0`) | `INSERT INTO repositories (...) VALUES (...)` from pre-migration JSON |
| **Orphan 2** | `github-com-liyupi-ai-guide` (`https://github.com/liyupi/ai-guide`) | None (`0` skills) | `0` in `skills`; check `skill_submissions` | `stars: 22419`, `author: liyupi`, `last_updated: 2026-11-27` | **Decision needed:** Either delete orphan OR re-ingest `liyupi/ai-guide` as `Directory` | `SELECT * FROM repositories WHERE id='github-com-liyupi-ai-guide'` | Restore `repositories` row from pre-migration JSON |
| **Redirect Dup** | `agenticskills-ai-research-skills` (`zechenzhangAGI/AI-research-SKILLs`) vs `orchestra-research-ai-research-skills-repo` (`Orchestra-Research/AI-Research-SKILLs`) | `ai-research-skills` & `orchestra-research-ai-research-skills` | `0` in `skill_agents`; check `skill_submissions` | Keep `ai-research-skills` rich `clean_description` & `research` category + canonical `Orchestra-Research` URL | Update `agenticskills-ai-research-skills.url` to `Orchestra-Research/AI-Research-SKILLs`; delete `orchestra-research-ai-research-skills` (`skills`, `skills_fts`, `repositories`) | `SELECT id FROM skills WHERE id LIKE '%ai-research-skills%'` (`1` row) | Restore deleted `repositories`, `skills`, and `skills_fts` rows from pre-migration JSON |
| **Monorepo (Hold)** | `developersglobal-skills-*-repo` (`37` subpath URLs) | `37` `developersglobal-skills-*` skills | `37` 1:1 links | All `37` skills & metadata | **No change in Batch 3** — hold until monorepo data-model decision is documented | `SELECT COUNT(*) FROM repositories WHERE url LIKE '%DevelopersGlobal/ai-agent-skills%'` (`37`) | N/A (unchanged) |

---

## 6. Batch 4 — Classification & `work_areas` Pilot (Depends on 1B)

**Rule:** Unverified heuristic candidates must NOT enter an approved migration batch.

- **Group A — Upstream-Confirmed Records (9 records, eligible for Batch 4 migration after preview & approval):**
  - `agentdock-agentdock` -> `Framework` (`Use as a library`), remove `UI/UX Design`, clean `best_for`.
  - `ai45lab-agentdog` -> `Framework` (`Use as a library`), remove unverified `codex`, remove `UI/UX Design`.
  - `aipoch-open-science` -> `Agent Platform` (desktop workbench), remove `UI/UX Design`, clean `best_for`.
  - `antvis-ava` -> `Framework` + secondary `Agent Skill`, remove false-positive `Backend`/`Testing`/`UI/UX Design`.
  - `claude-scientific-skills` -> update URL to `K-Dense-AI/scientific-agent-skills`, `primary_category = 'research'`, remove `Security`/`Backend`.
  - `21st-dev-magic-mcp` -> `primary_category = 'mcp'`, note deprecated compatibility proxy in `clean_description`.
  - `artokun-comfyui-mcp` -> add secondary `Agent Skill`, remove false-positive `Backend`/`UI/UX Design`.
  - `anti-slop-ui` -> remove contradictory `Backend` & `Security` `work_areas`.
  - `squirrelscan-squirrelscan` -> add `MCP Server`, `Agent Skill` secondary types.
- **Group B — Heuristic Candidates Requiring Upstream Inspection (67 records, read-only inspection first; excluded from Batch 4 migration until verified):**
  - `44` records typed `Agent Skill` with `framework`/`sdk`/`cli tool`/`desktop app`/`benchmark`/`library` keywords (including `0x0funky-agent-game-forge`, which hit GitHub `403`).
  - `23` records with `awesome`/`curated list` not typed `Directory`.
- **Tests, Validation & Rollback:** Run `1B` classifier assertions + `--local` D1 migration + FTS sync check for all 9 Group A IDs; restore from pre-migration JSON snapshot if needed.

---

## 7. Batch 5 — Agent Compatibility, `best_for` & `work_areas` (Two-Stage, Depends on 1C & Batch 4)

### Stage 5A: Read-Only Discovery (Zero Writes)
- Run read-only upstream scanner (using `GITHUB_TOKEN`) across:
  - `3,575` `Agent Skill` records with `0` `skill_agents` rows (scanning nested `skills/*/SKILL.md` and `.claude-plugin/`).
  - `1,761` `skill_agents` rows (`600` skills) with `relation_type = 'unknown'`.
  - `1,066` `2026-11-27` records with stale `best_for` prefixes (`Works with:`, `Key topics:`, `Primary goal:`).
  - `687` `UI/UX Design`, `532` `Backend`, `461` `Testing` heuristic `work_areas` flags.
- Classify every scanned record into: **(a)** explicit integration evidence, **(b)** insufficient evidence, or **(c)** no compatibility evidence. Output proposed JSON diff files only.

### Stage 5B: Bounded Remediation (D1 Migration After Stage 5A Review)
- **Compatibility:** Only write `skill_agents` rows backed by explicit upstream evidence; never force `unknown` into supported or incompatible; never create rows from bare README keywords.
- **`best_for`:** Inspect exact affected IDs from the `1,066` list before rewriting; only replace verified metadata-prefix strings (`Works with:`, `Key topics:`, `Primary goal:`).
- **`work_areas`:** Validate removals/additions against positive examples (e.g., `testdriverai` keeps `Testing`, `Frontend`) and negative examples (e.g., `AntiSlopUI` removes `Backend`, `Security`; `"build"`/`"guide"` do not add `UI/UX Design`).
- Refresh `skills_fts` for every modified record. Rollback via pre-migration JSON snapshots in chunks of `<= 500` records.

---

## 8. Batch 6 — Split Metadata Sync & Scoring/Security Workstreams (Depends on 1D)

Each workstream executes independently after small-sample testing (`10` repos: `200`, `301`, `404`/`410`, non-GitHub URL, rate-limit backoff). **Do not lower quality scores solely because stars or license data are missing.**

### Workstream 6A: GitHub Stars Synchronization
- Backfill `stars` and `last_pushed` for `null`-star GitHub repos without altering `quality` or `status`.

### Workstream 6B: License Metadata Lookup
- Backfill `repositories.license` for the `3,653` `unknown`/`Unknown` records using GitHub SPDX IDs (`NOASSERTION` -> `'unknown'`, normalize casing to lowercase `'unknown'`).

### Workstream 6C: Quality-Score Calibration (Policy + Migration)
- Inspect `381` records with `quality >= 8` (`76` at `quality = 9` / `excellent`) when `tested_status = 0`.
- Define written scoring rubric separating **Repository Review** (`Repo Signals Only`) from **Hands-on Testing** (`tested_status = 1`), and decide whether `quality >= 8` / `excellent` requires `tested_status = 1` or documented multi-signal criteria.

### Workstream 6D: Security-Status Review (Policy + Individual Review)
- **Individual Review of the 3 `security_status = 'verified'` (`Reviewed` in UI) Records:**
  1. `anthropic-skills` (`anthropics/skills`, `201,014` stars, `Apache-2.0`, `tested_status = 0`, `last_reviewed: 2026-11-27`) — official Anthropic repo, `verdict` cites repo signals only.
  2. `nvidia-skills` (`NVIDIA/skills`, `4,167` stars, `Apache-2.0`, `tested_status = 0`, `last_reviewed: 2026-11-27`) — official NVIDIA repo, `verdict` cites repo signals only.
  3. `skill-spector` (`NVIDIA/SkillSpector`, `27,801` stars, `Apache-2.0`, `tested_status = 0`, `last_reviewed: 2026-11-27`) — official NVIDIA scanner repo, `verdict` cites repo signals only.
- **Required Evidence Definition:** Define exact checklist evidence required for each `security_status` (`unverified`, `verified`/`Reviewed`, `caution`, `risky`), and align API (`worker.js`) vs UI (`constants.ts`) terminology.

---

## 9. Decisions Requiring User Approval

1. **Batch 1B (`ExplorePage.tsx`):** Add `'Other'` (and `'Template'`) to `RESOURCE_TYPE_OPTIONS` filter chips?
2. **Batch 2 (FTS Strategy):** Run **Targeted Repair** (`617` IDs) now, or wait and run **Full Rebuild** once after Batches 4–5?
3. **Batch 3 (`github-com-liyupi-ai-guide`):** Delete orphan repo row (`22,419` stars) or re-ingest `liyupi/ai-guide` as a `Directory`?
4. **Batch 3 (`orchestra-research-ai-research-skills`):** Add a `/skill/orchestra-research-ai-research-skills` -> `/skill/ai-research-skills` redirect in `worker.js`?
5. **Batch 6C & 6D (Policy):** Cap `quality` / `excellent` when `tested_status = 0`? What documented audit evidence is required to keep `security_status = 'verified'` (`Reviewed`) on `anthropic-skills`, `nvidia-skills`, and `skill-spector`?
