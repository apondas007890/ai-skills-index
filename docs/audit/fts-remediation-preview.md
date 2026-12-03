# SkillAtlas — FTS5 Remediation Preview (Read-Only, Phase 2 Prep)

**Prepared:** 2026-12-02  
**Target Table:** `skills_fts` (FTS5 virtual table: `id UNINDEXED, name, clean_description, what_it_does, tags`, `tokenize='porter unicode61'`)  
**Status:** Preview only — **NO SQL executed against production D1**.

---

## 1. Verified Issue Counts

| Metric | Current Production Count | Expected After Repair |
| :--- | ---: | ---: |
| `skills` rows | 4,541 | 4,541 |
| `skills_fts` rows | 4,542 | **4,541** |
| `skills_fts` distinct `id` | 4,541 | 4,541 |
| Duplicate FTS IDs (`cnt > 1`) | **1** (`wshobson-agents`: `rowid 196` & `rowid 4541`) | **0** |
| Orphan FTS rows (`s.id IS NULL`) | 0 | 0 |
| Missing FTS rows (`f.id IS NULL`) | 0 | 0 |
| Stale FTS rows (`name`/`clean_description`/`what_it_does`/`tags` mismatch) | **616** | **0** |

- **Exact affected stale IDs (`616` distinct IDs, including `wshobson-agents`):** Listed in [phase-1-stale-fts-ids.json](phase-1-stale-fts-ids.json) (`diff_name`: `1`, `diff_desc`: `126`, `diff_what`: `551`, `diff_tags`: `1`). Because `wshobson-agents` is already one of the `616` stale IDs, **616** (not 617) distinct IDs require repair, which also eliminates the `1` duplicate row.
- **Exact duplicate `rowid`s for `wshobson-agents`:**
  - `rowid 196`: `name = 'wshobson Agents & Skills'`, `clean_description = 'A cross-tool collection of plugins, agents, skills, and comm...'` (stale)
  - `rowid 4541`: `name = 'Agents'`, `clean_description = 'Plugins, agents, and skills for AI coding tools New: A deter...'` (current)

---

## 2. Root Causes

1. **`skills_fts` has no triggers** (`db/schema.sql` L47–54): Remediation migrations `0003`–`0026` updated `skills` without refreshing `skills_fts`, causing `616` stale FTS rows.
2. **`INSERT OR IGNORE INTO skills_fts` in `0011_bulk_ingest.sql`:** FTS5 does not enforce uniqueness on `id UNINDEXED`, so `wshobson-agents` received a second FTS row (`rowid 4541`) even though `INSERT OR IGNORE INTO skills` skipped the duplicate skill.
3. **Batch 1A Prevention:** `buildFtsReplaceSql()` now uses **insert-first + `rowid < MAX(rowid)` pruning**, which safely replaces stale rows and prunes duplicate `rowid`s.

---

## 3. Proposed Repair SQL & Strategy Comparison (Preview Only — Not Executed)

### Option A: Targeted Repair (616 Distinct IDs in `phase-1-stale-fts-ids.json`)
Run `INSERT INTO skills_fts ... WHERE id = ...;` followed by `DELETE FROM skills_fts WHERE id = ... AND rowid < (SELECT MAX(rowid) FROM skills_fts WHERE id = ...);` for the **616** distinct IDs (which includes `wshobson-agents`).

### Option B: Full Atomic-Order Rebuild (`4,541` IDs)
```sql
INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags)
SELECT
  id,
  COALESCE(name, ''),
  COALESCE(clean_description, ''),
  COALESCE(what_it_does, ''),
  COALESCE(tags, '[]')
FROM skills;

DELETE FROM skills_fts
WHERE rowid NOT IN (
  SELECT MAX(rowid) FROM skills_fts GROUP BY id
);
```

### Strategy Comparison & Recommendation

| Criterion | A. Targeted Repair (`616` IDs) | B. Full Rebuild (`4,541` IDs) |
| :--- | :--- | :--- |
| **D1 Write Volume** | `~1,233` FTS row ops (`616` inserts + `617` deletes) | `~9,083` FTS row ops (`4,541` inserts + `4,542` deletes) |
| **Data-Loss Risk** | Low (insert-first keeps newest row even if `DELETE` fails) | Low (same insert-first + `MAX(rowid)` pattern) |
| **Failure / Retry** | Idempotent per-ID; safe to retry | Idempotent across full table; safe to retry |
| **Recommendation** | **Hardened & Selected for Phase 2 (`db/migrations/0031_repair_stale_fts_targeted.sql`)** (`616` unique IDs, `1,232` statements, `maxStmtBytes=694`, `totalBytes=501,038`; **Production status: EXECUTED AND VERIFIED**, pre-0031 backup preserved in `.wrangler/backups/skills-fts-pre-0031.json`) | **Recommended once after Batches 4–6** to guarantee full-table parity |

---

## 4. Isolated Local FTS5 Test Results (`2026-12-02`)

Executed in a disposable temporary SQLite FTS5 (`porter unicode61`) database (production D1 untouched):
- **Initial state:** `skills=3`, `fts=4`, `distinct=3`, `stale=2`, `dups=1`, `vitest` search=`[]`, `outdated` search=`['stale-skill']`.
- **Failure during `INSERT` (`ROLLBACK`):** `skills=3`, `fts=4`, `stale=2`, `dups=1` (zero rows lost).
- **Failure during cleanup (`INSERT` committed, `DELETE` skipped):** `skills=3`, `fts=5`, `vitest` search=`['stale-skill']` (zero rows lost; new content immediately searchable).
- **Targeted repair attempt 1 & attempt 2 (safe retry):** Both converged to `skills=3`, `fts=3`, `distinct=3`, `stale=0`, `dups=0`, `vitest`=`['stale-skill']`, `outdated`=`[]`.
- **Full rebuild:** Identical `skills=3`, `fts=3`, `distinct=3`, `stale=0`, `dups=0`; source `skills` table preserved identically (`True`).

---

## 5. Risks & Recovery Plan

- **Risks:** Brief write lock on `skills_fts` during bulk insert/delete. Full rebuild's `DELETE WHERE rowid NOT IN (...)` should be tested on `--local` D1 if chosen.
- **Pre-Migration Backup:** Export `SELECT rowid, id, name, clean_description, what_it_does, tags FROM skills_fts` via read-only `--json` before running any repair.
- **Recovery:** `skills_fts` is a derived index of `skills` and can be restored from the pre-migration JSON export or rebuilt directly from `skills`.
