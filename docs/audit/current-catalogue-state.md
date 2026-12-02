# SkillAtlas — Current Catalogue State (Fresh Phase 1 Read-Only Audit)

**Audit Date:** 2026-12-02  
**SkillAtlas Repo:** `D:\ai-skills-index` (branch `feat/premium-ui-redesign`, `HEAD`: `98271a5`)  
**SkillAtlas Scout Repo:** `D:\skillatlas-scout` (branch `main`, `HEAD`: `4a42a8c`)  
**Database:** Cloudflare D1 `skillatlas-db` (read-only `SELECT` queries only; `0` rows written)

---

## 1. Executive Summary

A fresh read-only inspection of production D1 (`skillatlas-db`) and both local repositories confirms that:

1. **Production D1 is unchanged since the prior Phase 1 audit:** `4,541` skills, `4,543` repositories, `2,333` `skill_agents` rows, `4,542` `skills_fts` rows (`616` stale, `1` duplicate `wshobson-agents`), `1,066` stale `best_for` records, and `tested_status = 0` across all `4,541` records.
2. **Local Batch 1A–1D code & tests already exist as uncommitted changes in `D:\ai-skills-index`:** `scripts/bulk-fetch-classify.mjs`, `scripts/remediate-pilot-70.mjs`, `scripts/sync-github-stats.mjs`, `scripts/test-classification.mjs`, `scripts/test-github-sync.mjs`, `scripts/validate-pilot.mjs`, `website/src/pages/ExplorePage.tsx`, `worker.js`, and `data/remediation/batch-12.json` are modified/untracked on `feat/premium-ui-redesign` (alongside untracked migrations `0027`–`0030` and prior audit docs). Both local test scripts (`test-classification.mjs` and `test-github-sync.mjs`) pass.
3. **Scout (`D:\skillatlas-scout`) is clean on `main` (`4a42a8c`),** with `29/29` unit tests passing and live API integration verified. Two minor documentation gaps were noted in Scout (no code changes made in Phase 1).

---

## 2. Current Production D1 Record Counts & Integrity

| Metric | Production D1 (`2026-12-02`) | Previous Audit (`phase-1-critical-findings-verification.md`) | Notes |
| :--- | ---: | ---: | :--- |
| `skills` rows | **4,541** | 4,541 | Primary catalogue |
| `repositories` rows | **4,543** | 4,543 | **2** orphan repository rows (`s.id IS NULL`) |
| `skill_agents` rows | **2,333** | 2,333 | **3,673** skills (`80.9%`) have `0` rows in `skill_agents` |
| `skills_fts` rows | **4,542** | 4,542 | **4,541** distinct IDs; **1** duplicate (`wshobson-agents`); **0** orphans; **0** missing |
| Stale `skills_fts` rows (4 indexed cols) | **616** | 616 | `616` distinct IDs (includes `wshobson-agents`); `name`: 1, `desc`: 126, `what`: 551, `tags`: 1 |

---

## 3. Resource Classification Distribution (`primary_resource_type`)

| `primary_resource_type` | Count | Share |
| :--- | ---: | ---: |
| `Agent Skill` | 4,413 | 97.18% |
| `Directory` | 56 | 1.23% |
| `Agent Platform` | 40 | 0.88% |
| `MCP Server` | 25 | 0.55% |
| `Web Application` | 3 | 0.07% |
| `CLI Tool` | 2 | 0.04% |
| `Framework` | 1 | 0.02% |
| `Library` | 1 | 0.02% |
| `Other` | 0 | 0.00% |

- **Issue:** Production data still reflects the pre-Batch-1B `Agent Skill` default fallback (`97.18%`). Batch 1B local code changes exist in `scripts/remediate-pilot-70.mjs` and `website/src/pages/ExplorePage.tsx`, not yet committed or applied to D1.

---

## 4. Agent Compatibility Evidence Gaps (`skill_agents`)

| `relation_type` | Row Count | Share |
| :--- | ---: | ---: |
| `unknown` | 1,761 | 75.48% |
| `runs_inside` | 525 | 22.50% |
| `connects_via_mcp` | 40 | 1.71% |
| `inspects_files_for` | 7 | 0.30% |

- **3,673 of 4,541 skills (`80.9%`)** have zero `skill_agents` rows (including multi-skill repositories where skills live under `skills/*/SKILL.md` rather than root `SKILL.md`).
- **75.5% of existing compatibility rows** carry `relation_type = 'unknown'`.

---

## 5. Reconciled Metadata, Licence Coverage, Quality & Security

### Metric Reconciliation (`repositories` vs. `skills`-Linked Repositories)

The apparent `1`–`2` row differences between earlier audit summaries are **100% explained by the 2 orphan `repositories` rows** (`github-com-liyupi-ai-guide` and `wshobson-agents-repo`):

| Metric | All `repositories` (`4,543`) | `skills`-Linked (`4,541`) | Diff | Exact Explanation |
| :--- | ---: | ---: | ---: | :--- |
| **Missing Stars (`stars IS NULL`)** | **3,449** | **3,448** | +1 | `wshobson-agents-repo` has `stars = NULL`; `github-com-liyupi-ai-guide` has `stars = 22419`. |
| **Unknown Licence (`NULL` / `''` / `'unknown'`)** | **3,655** | **3,653** | +2 | Both orphan repos have unknown licence (`github-com-liyupi-ai-guide`: `'Unknown'`, `wshobson-agents-repo`: `'unknown'`). |
| **Empty `last_pushed` (`NULL` / `''`)** | **3,394** | **3,393** | +1 | `wshobson-agents-repo` has `last_pushed = ''`; `github-com-liyupi-ai-guide` has `'2026-11-25'`. |
| **Stale `skills_fts` Rows** | **616** | **616** | 0 | `diff_name: 1`, `diff_desc: 126`, `diff_what: 551`, `diff_tags: 1` (using `COALESCE`). |

**Reconciled Read-Only Queries (`2026-12-02`):**
```sql
SELECT COUNT(*) AS total_repos,
  SUM(CASE WHEN stars IS NULL THEN 1 ELSE 0 END) AS repos_null_stars,
  SUM(CASE WHEN license IS NULL OR TRIM(license) = '' OR LOWER(TRIM(license)) = 'unknown' THEN 1 ELSE 0 END) AS repos_unknown_license,
  SUM(CASE WHEN last_pushed IS NULL OR TRIM(last_pushed) = '' THEN 1 ELSE 0 END) AS repos_empty_last_pushed
FROM repositories;

SELECT COUNT(*) AS linked_skills_repos,
  SUM(CASE WHEN r.stars IS NULL THEN 1 ELSE 0 END) AS linked_null_stars,
  SUM(CASE WHEN r.license IS NULL OR TRIM(r.license) = '' OR LOWER(TRIM(r.license)) = 'unknown' THEN 1 ELSE 0 END) AS linked_unknown_license,
  SUM(CASE WHEN r.last_pushed IS NULL OR TRIM(r.last_pushed) = '' THEN 1 ELSE 0 END) AS linked_empty_last_pushed
FROM skills s JOIN repositories r ON s.repo_id = r.id;
```

- **Stale `best_for` prefixes (`Works with:` / `Key topics:` / `Primary goal:`):** **1,066** of `4,541` (`23.5%`).
- **Quality Score Distribution (`skills.quality`):** `9` (`76`), `8` (`305`), `7` (`3,976`), `6` (`183`), `5` (`1`).
- **Testing Status (`tested_status`):** `0` on **4,541 / 4,541 (`100%`)** — no record is hands-on tested, yet `381` records carry `quality >= 8`.
- **Security Status (`security_status`):** `unverified` (`4,536`), `verified` (`3` — mapped to `Reviewed` in UI, raw `'verified'` in API without documented audit artifacts), `caution` (`2`).
- **Migrations `0027`–`0030` Status:** Confirmed **already applied** in production D1 (`testdriverai-testdriverai` has `primary_resource_type = 'Library'`, `primary_category = 'automation'`, updated `clean_description`/`what_it_does`, `last_reviewed = '2026-12-02'`). Note: `d1_migrations` table does not exist in production D1 (`wrangler d1 execute --file=...` was used).

---

## 6. Local Repository & Testing Status (`D:\ai-skills-index`)

- **Branch:** `feat/premium-ui-redesign` (dirty working tree containing uncommitted Batch 1A–1D work, migrations `0027`–`0030`, and audit docs).
- **Automated Tests Run (`2026-12-02`):**
  - `node D:\ai-skills-index\scripts\test-classification.mjs` → **Passed** (`All classification, compatibility, language, and API backward-compatibility tests passed.`)
  - `node D:\ai-skills-index\scripts\test-github-sync.mjs` → **Passed** (`All GitHub metadata sync tests passed.`)

---

## 7. SkillAtlas Scout Documentation Review (`D:\skillatlas-scout`)

- **Branch:** `main` (`4a42a8c`), clean working tree, `29/29` unit tests passing, live API integration verified.
- **Inaccuracies / Gaps Found (No Code Changes Made in Phase 1):**
  1. [docs/integrations/supported-environments.md](../../skillatlas-scout/docs/integrations/supported-environments.md) still marks Antigravity skill discovery and full workflow as `Not tested`, even though Antigravity skill discovery/invocation was tested in an isolated workspace on `2026-12-02`.
  2. [docs/integrations/skillatlas-api.md](../../skillatlas-scout/docs/integrations/skillatlas-api.md) documents `q`, `limit`, `offset`, `category`, `agent`, and `resource_type`, and accurately notes `primary_resource_type` is ignored by the API, but does not yet list other `worker.js` query parameters (if any) or note the `4,541`-record catalogue's current `relation_type = 'unknown'` / `tested_status = 0` limitations.

---

## 8. Differences from Previous Audit (Reconciled `2026-12-02T14:56 +06:00`)

- **All core D1 counts match** the previous audit (`4,541` skills, `4,543` repos, `2,333` `skill_agents`, `4,542` `skills_fts`, `616` stale FTS, `1,066` stale `best_for`).
- **Reconciliation of `repositories` (`4,543`) vs `skills JOIN repositories` (`4,541`):**
  A single consistent read-only D1 query (`2026-12-02T14:56 +06:00`) confirmed that the `1`–`2` row differences between reports came from the **`2` orphan `repositories` rows** (`github-com-liyupi-ai-guide` with `stars=22419, license='Unknown'`, and `wshobson-agents-repo` with `stars=NULL, license='unknown', last_pushed=''`):

  | Metric | `repositories` (4,543) | `skills JOIN repositories` (4,541) |
  | --- | ---: | ---: |
  | Missing stars (`stars IS NULL`) | **3,449** | **3,448** |
  | Unknown licence (`LOWER(TRIM(COALESCE(license,''))) IN ('','unknown')`) | **3,655** | **3,653** |
  | Empty `last_pushed` (`TRIM(COALESCE(last_pushed,'')) = ''`) | **3,394** | **3,393** |
  | Stale FTS rows | — | **616** |

- **Additional verified findings:** `skills` with `0` `skill_agents` rows across the whole catalogue is `3,673` (`3,575` among `Agent Skill`s); `3,271` repos are GitHub owner-only profile URLs; `claude-scientific-skills` duplicates `scientific-agent-skills` via `301` redirect; uncommitted Batch 1A–1D code and passing unit tests (`test-classification.mjs`, `test-github-sync.mjs`) are present locally in `D:\ai-skills-index`.

---

## 9. Risks & Recommended Priorities

1. **Git Branch Hygiene (`D:\ai-skills-index`):** Uncommitted Batch 1A–1D changes and migrations `0027`–`0030` currently sit on `feat/premium-ui-redesign` (`27` commits ahead of `main`). Use a separate worktree/branch from `377debf` (`origin/phase-1-to-9-website-overhaul`, before Premium UI commits `c4d4ba4` & `98271a5`) to isolate remediation without unrelated UI work.
2. **Priority 1 — FTS Integrity (Phase 2 — Hardened Local Tests Complete, Production Unchanged):** Exact repair scope verified as **616 distinct IDs** (`wshobson-agents` already included) + **1** duplicate row. Hardened `0031_repair_stale_fts_targeted.sql` (`1,232` statements, `694` max bytes/stmt, `501,038` total bytes) only deletes older `rowid`s when `MAX(rowid)` matches `skills`; all 5 failure/missing-skill/retry cases and backup recovery passed locally. **Production status: NOT EXECUTED.** See [fts-remediation-preview.md](file:///d:/ai-skills-index-remediation/docs/audit/fts-remediation-preview.md).
3. **Priority 2 — Resource Classification (Phase 3):** Verify Batch 1B rules + `Other` fallback on a measurable pilot before any D1 migration.
4. **Priority 3 — Agent Compatibility (Phase 4):** Verify Batch 1C rules (`skills/*/SKILL.md`, no bare-word inference, no `(declared_by_author, unknown)`).
5. **Priority 4 — GitHub Metadata & Quality/Content (Phases 5–6):** Dry-run Batch 1D (`stars`, `last_pushed`, `license`, redirects) and calibrate `quality >= 8` / `security_status = 'verified'` policy.
