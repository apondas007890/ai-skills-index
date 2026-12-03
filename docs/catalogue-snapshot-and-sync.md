# Canonical Catalogue Snapshot & Scout Synchronization

**Schema Version:** `skillatlas.catalogue.v1`  
**Canonical Snapshot Path:** `data/catalogue/skills.json`  
**Scout Snapshot Path:** `../skillatlas-scout/data/catalogue/skills.json`

---

## 1. Architecture Overview

1. **SkillAtlas D1 (`skillatlas-db`)** remains the authoritative production database for the SkillAtlas website (`worker.js`).
2. **Website Edge Caching & Two-Phase D1 Search (`worker.js`):** `GET /api/skills`, `GET /api/skills.json`, `GET /api/meta`, and `GET /api/skills/:id` use Cloudflare edge caching plus two-phase D1 ID lookup (`WITH fts AS MATERIALIZED (...)`) to minimize D1 `rows_read`.
3. **Canonical Snapshot (`data/catalogue/skills.json`):** Generated from a single `wrangler d1 export` of the regular tables (`repositories`, `skills`, `skill_agents`) and validated locally with `scripts/validate-catalogue-snapshot.mjs`.
4. **SkillAtlas Scout (`D:\skillatlas-scout`):** Reads its own identical copy of `data/catalogue/skills.json` locally for search, filtering, sorting, pagination, and detail lookup — zero Worker/D1 requests per CLI query.

---

## 2. Snapshot Schema (`skillatlas.catalogue.v1`)

Top-level JSON object:

| Field | Type | Description |
| :--- | :--- | :--- |
| `schema_version` | `string` | `"skillatlas.catalogue.v1"` |
| `generated_at` | `string` | ISO-8601 UTC export timestamp |
| `source` | `string` | `"cloudflare-d1:skillatlas-db"` |
| `catalogue_version` | `string` | Date-stamped snapshot version (e.g., `"2026-12-03.1"`) |
| `source_revision` | `string` | `"d1-export:<sha256_12>"` of the exported SQL dump |
| `total_skills` | `integer` | Exact count of records in `skills` (`4541`) |
| `skills` | `array<object>` | Ordered skill records (`quality DESC, COALESCE(stars, -1) DESC, id ASC`) |

Each record in `skills` preserves `null` (`stars: null` when missing) and `'unknown'` / `'Unknown'` values accurately:
- Identity & repo: `id`, `repo_id`, `name`, `source`, `author`, `stars`, `license`, `source_type`, `last_pushed`, `last_updated`, `skill_path`
- Discovery: `clean_description`, `what_it_does`, `best_for`, `verdict`, `limitations`
- Classification: `primary_category`, `categories`, `tags`, `primary_resource_type`, `resource_types`, `primary_capability`, `work_areas`
- Environment & compatibility: `environments`, `access_methods`, `usage_model`, `model_compatibility`, `compatible_agents`, `agent_compatibility`
- Quality & trust: `quality`, `status`, `tested_status`, `tested`, `security_status`, `added`, `last_reviewed`

---

## 3. Repeatable Export & Sync Workflow

```bash
# Export D1 regular tables (skips skills_fts virtual table) -> build data/catalogue/skills.json -> validate -> copy to Scout -> verify SHA-256
node scripts/sync-scout-snapshot.mjs --export-remote

# Regenerate & sync from an already-downloaded D1 SQL dump (zero remote D1 calls)
node scripts/sync-scout-snapshot.mjs --from-sql .wrangler/backups/skillatlas-db-export.sql

# Standalone validation
node scripts/validate-catalogue-snapshot.mjs data/catalogue/skills.json
```

---

## 4. Known Limitations

- `wrangler d1 export` does not support FTS5 virtual tables (`skills_fts`), so `export-catalogue-snapshot.mjs` exports `repositories`, `skills`, and `skill_agents` only.
- Scout results reflect the synced snapshot timestamp (`generated_at`) until the next `sync-scout-snapshot.mjs` run; Scout does not query live D1 for searches or details.
- Any upstream GitHub inspection beyond the snapshot requires explicit network access and user permission.
