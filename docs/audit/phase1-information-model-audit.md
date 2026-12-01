# Phase 1 Audit — Resource Information Model, API, UI & Migration Risks

**Date:** 2026-12-01  
**Scope:** Read-only audit of `db/schema.sql`, `db/migrations/0002_classification.sql`, `worker.js`, `website/src/types/skill.ts`, `SkillCard.tsx`, `SkillDetailPage.tsx`, and the 1,148-entry remote D1 catalogue.

---

## 1. Existing Fields That Can Be Reused
- **Identity & Provenance (`repositories` + `skills`):** `id`, `repo_id`, `name`, `url` (`source`), `author`, `stars`, `license`, `source_type`, `last_pushed`, `added`, `last_reviewed`.
- **Descriptions & Evaluation (`skills`):** `clean_description` (short description), `what_it_does` (detailed description / how it works), `best_for` (JSON array), `verdict` (evaluation verdict), `quality` (`1–10`), `status`, `tested_status` (`0`/`1`), `security_status` (`unverified`/`verified`/`caution`/`risky`).
- **Taxonomy (`skills` + `skill_agents`):** `primary_category`, `categories` (JSON array), `tags` (JSON array), `skill_agents.agent_name`.

---

## 2. Missing Fields That Genuinely Need to Be Added
Already staged in uncommitted `db/migrations/0002_classification.sql` (NOT yet applied to production D1):
- **Resource Classification (`skills`):** `primary_resource_type`, `resource_types` (JSON array), `primary_capability`, `work_areas` (JSON array), `environments` (JSON array), `access_methods` (JSON array), `usage_model`, `model_compatibility`, `limitations` (JSON array).
- **Compatibility Evidence (`skill_agents`):** `evidence_level` (`tested`, `officially_supported`, `declared_by_author`, `format_compatible`, `unknown`, `not_applicable`), `relation_type` (`runs_inside`, `connects_via_mcp`, `format_compatible`, `inspects_files_for`, `unknown`, `not_applicable`).
- **Search Index Gap:** `skills_fts` currently indexes `name`, `clean_description`, `what_it_does`, `tags`, but **does not** index `primary_resource_type`, `primary_capability`, or `work_areas`.

---

## 3. Existing Fields with Misleading or Incorrect Data (1,148 Remote D1 Entries)
Verified from `scripts/audit-full-catalogue.mjs` and live inspection:
- `what_it_does`: `484` entries contain generic MCP boilerplate (`"Provides Model Context Protocol (MCP) server integrations..."`) despite having no MCP signal.
- `skill_agents`: `82` entries have unsupported agent compatibility claims on libraries, SDKs, scanners, or awesome-lists.
- `best_for`: `55` entries use placeholder text (`"Developers working on <category> tasks"`).
- `clean_description`: `31` entries are short (`< 35` chars) or placeholder-like, and many repeat verbatim under `best_for`.
- `skill_path`: Points to legacy `skills/<category>/<id>.md` paths that no longer exist in GitHub.

---

## 4. Fields & Elements to Remove or Hide from UI
- **`skill_path` & `installation`:** Never display legacy `skills/*.md` paths or installation commands in the UI.
- **`notes` ("Personal notes"):** Internal/legacy field not needed in public resource evaluation.
- **Duplicate `Compatible agents` block in `SkillDetailPage.tsx` sidebar:** Redundant with the evidence-backed compatibility section and omits evidence levels.
- **Raw `source_type` slug (`github`) in Metadata sidebar:** Replace with clear `Access methods` / `Source` labels.
- **Empty sections:** Hide `Limitations`, `Work areas`, `Environments`, `Tags`, and `Related skills` when empty instead of rendering placeholder noise.
- **Misleading page `<title>`:** `SkillDetailPage.tsx` hardcodes `— AI Agent Skill`; change to `— ${skill.primary_resource_type || 'AI Resource'}`.

---

## 5. Risks in `db/migrations/0002_classification.sql`
1. **Deploy Ordering Risk (Breaking):** `worker.js` already selects `evidence_level`, `relation_type`, and `0002` columns. Deploying `worker.js` before running `0002_classification.sql` on remote D1 will cause SQL `no such column` 500 errors.
2. **Default-Value Noise:** Adding `primary_resource_type DEFAULT ''` and `evidence_level DEFAULT 'unknown'` means all 1,148 existing rows start unclassified until backfilled in verified batches.
3. **Rollback Plan:** Because SQLite/D1 `ALTER TABLE ADD COLUMN` cannot be trivially dropped without table rebuild, rollback requires keeping `worker.js` backward-compatible or restoring from a D1 Time Travel / export snapshot taken before migration.
