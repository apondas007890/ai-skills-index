<div align="center">

# SkillAtlas

**Curated AI resource discovery and evaluation platform for Agent Skills, MCP servers, CLI tools, libraries, frameworks, and developer workflows.**

[![Live on Cloudflare Workers](https://img.shields.io/badge/Live-Cloudflare%20Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://skillatlas.apondas007890.workers.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](LICENSE)

[**Open Catalog**](https://skillatlas.apondas007890.workers.dev/) · [**Explore & Filter**](https://skillatlas.apondas007890.workers.dev/explore) · [**Categories**](https://skillatlas.apondas007890.workers.dev/categories) · [**Submit a Resource**](https://skillatlas.apondas007890.workers.dev/submit) · [**Public JSON API**](https://skillatlas.apondas007890.workers.dev/api/skills.json)

</div>

---

## What is SkillAtlas?

Finding reliable AI agent skills and tooling across GitHub repositories, `SKILL.md` modules, and MCP directories wastes time — and adopting unvetted resources blindly introduces security and quality risks.

**SkillAtlas** is a **discovery and evaluation platform** (not an installation platform) backed by **Cloudflare Workers** and **Cloudflare D1**:

- **Multi-Type Resource Classification:** Distinguishes between Agent Skills, MCP Servers, CLI Tools, Libraries, Frameworks, APIs, Web Applications, IDE Extensions, Workflows, Templates, Agent Platforms, and Directories.
- **Evidence-Based Trust Model:** Separates repository signals, security review status (`Reviewed`, `Unverified`, `Caution`, `Risky`), testing status (`Hands-on Tested` vs `Repo Signals Only`), and quality score (`1–10`). SkillAtlas never displays `"Verified Safe"` as an absolute claim and never renders copy-paste installation commands in the UI.
- **Task-Intent Search (`FTS5` + `BM25`):** Queries Cloudflare D1 using SQLite FTS5 (`porter unicode61`), stop-word filtering, task-intent synonym expansion, and transparent `match_reason` explanations.

---

## How It Works

```text
Visitor / AI Coding Agent
        │
        ▼
Cloudflare Worker (worker.js)
  ├── GET /api/meta           -> Category counts, agent filters, total indexed resources
  ├── GET /api/skills         -> Paginated, filtered, FTS5 + BM25 ranked search
  ├── GET /api/skills.json    -> Public ranked skillatlas.v1 JSON feed for AI agents
  ├── GET /api/skills/:id     -> Resource details + related resources
  ├── GET /api/check-url      -> Duplicate & GitHub repository metadata check
  ├── POST /api/submit        -> Moderation queue in D1 (honeypot + IP rate limit)
  ├── GET /sitemap.xml        -> Dynamic XML sitemap from D1
  └── GET /*                  -> React SPA static assets (website/dist)
```

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React `18.3`, TypeScript `5.6`, Vite `6`, Tailwind CSS `4`, React Router `7`, Lucide Icons |
| **Edge Runtime** | Cloudflare Worker (`worker.js`, `wrangler.jsonc`) |
| **Database** | Cloudflare D1 (`skillatlas-db`) with SQLite FTS5 (`porter unicode61`) |
| **Design System** | Hallmark `:root` / `:root.dark` tokens (`Inter`, `Space Grotesk`, `JetBrains Mono`) |

---

## Public API (`skillatlas.v1`)

AI coding agents and external tools can query ranked resources directly:

```http
GET https://skillatlas.apondas007890.workers.dev/api/skills.json?q=accessibility&limit=10
```

Query parameters supported on `/api/skills` and `/api/skills.json`:
- `q` — Search query (2+ characters; supports multi-word, stop-word filtering, and task-intent synonyms)
- `category` — Comma-separated category IDs (14 categories)
- `resource_type` — Comma-separated resource types (`Agent Skill`, `MCP Server`, `CLI Tool`, `Library`, etc.)
- `work_area` — Comma-separated work areas (`Frontend`, `Backend`, `Security`, `Testing`, etc.)
- `agent` — Comma-separated AI coding agent slugs (`claude-code`, `gemini-cli`, `codex`, `cursor`, `github-copilot`, `windsurf`, `cline`, `opencode`, `kiro`, `antigravity`, `roo-code`, `aider`)
- `security` — `verified` (displayed as `Reviewed`), `unverified`, `caution`, `risky`
- `status` — `excellent`, `good`, `promising`, `experimental`, `neutral`, `needs-review`, `bad`, `risky`, `archived`
- `sort` — `relevance`, `quality`, `stars`, `added`, `reviewed`, `name`, `name_desc`
- `limit` & `offset` — Pagination controls

Response shape (`skillatlas.v1`):
```json
{
  "schema": "skillatlas.v1",
  "total": 42,
  "count": 10,
  "skills": [
    {
      "id": "pbakaus-impeccable",
      "name": "Impeccable",
      "clean_description": "...",
      "primary_category": "design",
      "compatible_agents": ["claude-code", "cursor"],
      "quality": 9,
      "status": "excellent",
      "tested": false,
      "security_status": "unverified",
      "stars": 117527,
      "source": "https://github.com/pbakaus/impeccable",
      "match_reason": "Matched in description: \"...\""
    }
  ]
}
```

---

## Data & Trust Model

- **Source & Provenance:** Every entry links to its original upstream repository or documentation URL.
- **Testing Status:** Explicitly separates `Hands-on Tested` from `Repo Signals Only`.
- **Security Status:** Uses `Reviewed`, `Unverified`, `Caution`, or `Risky` — never `"Verified Safe"`.
- **No Blind Execution:** SkillAtlas intentionally omits installation commands from the UI so users inspect upstream repositories before adopting them.

---

## Development Setup

### Prerequisites
- Node.js (v20+ recommended) and `npm`
- Cloudflare Wrangler CLI (for local/remote D1 and Worker deployments)

### Install & Build

```bash
# Install root tooling dependencies
npm install

# Install frontend dependencies
cd website && npm install && cd ..

# Build frontend (TypeScript check + Vite production bundle)
npm run build
```

### Run Verification Checks

```bash
# Classification & backward-compatibility checks
node scripts/test-classification.mjs

# Trust label & search logic checks
node scripts/test-search.mjs

# Two-phase D1 search equivalence & edge-cache checks
node scripts/test-search-equivalence.mjs

# Canonical snapshot schema, SHA-256 & Scout sync checks
node scripts/test-catalogue-snapshot.mjs

# FTS backup validation & recovery SQL checks
node scripts/test-fts-backup-recovery.mjs

# Local D1 schema, migration, and 20-entry query test (requires Wrangler)
node scripts/test-local-d1.mjs
```

---

## Canonical Catalogue Snapshot & Scout Sync

SkillAtlas D1 (`skillatlas-db`) is the single source of truth. To avoid hitting Cloudflare D1 free-tier read limits from CLI/agent discovery traffic, SkillAtlas exports a canonical versioned JSON snapshot at [data/catalogue/skills.json](data/catalogue/skills.json) (`skillatlas.catalogue.v1`, `4,541` skills) and syncs an identical copy to [SkillAtlas Scout](https://github.com/apondas007890/skillatlas-scout):

```bash
# 1. Export regular D1 tables once (skips FTS5 virtual table) & sync to Scout
node scripts/sync-scout-snapshot.mjs --export-remote

# Or regenerate from an existing D1 SQL export and sync to Scout
node scripts/sync-scout-snapshot.mjs --from-sql .wrangler/backups/skillatlas-db-export.sql

# Validate the canonical snapshot standalone
node scripts/validate-catalogue-snapshot.mjs data/catalogue/skills.json
```

See [docs/catalogue-snapshot-and-sync.md](docs/catalogue-snapshot-and-sync.md) for the full snapshot schema, sync verification, and edge-caching architecture. See [READFIRST.md](READFIRST.md) for D1 schema/migration rules and deployment checklists, and [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

---

## License

MIT — see [LICENSE](LICENSE).
