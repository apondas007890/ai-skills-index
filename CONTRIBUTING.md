# Contributing to SkillAtlas

Thank you for helping keep **SkillAtlas** accurate, evidence-based, and genuinely useful for discovering AI agent skills and developer tools.

---

## Quickest Way to Contribute

1. Open the live [**Submit Resource**](https://skillatlas.apondas007890.workers.dev/submit) page.
2. Paste the repository or tool URL and click **Verify URL** to check for duplicates and fetch public GitHub metadata.
3. Enter a clear name and a factual 1–3 sentence description explaining what the resource does and what problem it solves.
4. Submit to the D1 moderation queue.

---

## Development Setup

SkillAtlas uses a **D1-first** architecture. Catalog entries are stored in Cloudflare D1 (`skillatlas-db`), **not** as static `skills/*.md` files in Git.

```bash
# 1. Install dependencies
npm install
npm --prefix website install

# 2. Build frontend (TypeScript + Vite)
npm run build

# 3. Start local Worker + D1 dev server
npx wrangler dev
```

---

## Project Conventions & Classification Rules

### Multi-Type Resource Classification
Do not force multi-component projects into a single misleading label. Keep these concepts separate:
- **`primary_resource_type` / `resource_types`:** `Agent Skill`, `MCP Server`, `CLI Tool`, `Web Application`, `API`, `Library`, `Framework`, `IDE Extension`, `Workflow`, `Template`, `Agent Platform`, `Directory`, `Other`.
- **`usage_model`:** `Installable in an AI agent`, `Connect through MCP`, `Install as a CLI tool`, `Use as a library`, `Access through a website`, `Use through an API`, `Reference directory`, `Other`.
- **Agent Compatibility (`skill_agents`):** Record both `evidence_level` (`tested`, `officially_supported`, `declared_by_author`, `format_compatible`, `unknown`, `not_applicable`) and `relation_type` (`runs_inside`, `connects_via_mcp`, `format_compatible`, `inspects_files_for`, `unknown`, `not_applicable`).

### Evidence, Honesty & Security Rules
- **Never fabricate evidence:** Never set `tested_status = 1` (`Hands-on Tested`) or `security_status = 'verified'` (`Reviewed`) without direct inspection.
- **Never claim `"Verified Safe"`:** Always use `"Reviewed"` for inspected entries and `"Unverified"` by default.
- **No installation commands in the UI:** SkillAtlas is a discovery and evaluation platform, not an installer.
- **Preserve provenance:** Every resource must include a valid `http://` or `https://` source URL.
- **Never expose secrets:** Never commit `.wrangler/` local state, API tokens, or credentials.

---

## Testing & PR Checklist

Before opening a pull request:

1. Run the frontend typecheck & build:
   ```bash
   npm run build
   ```
2. Run classification, trust/search, and remediation validation checks:
   ```bash
   node scripts/test-classification.mjs
   node scripts/test-search.mjs
   node scripts/validate-pilot.mjs
   ```
3. If modifying `db/schema.sql`, `db/migrations/*.sql`, or `worker.js` queries, run:
   ```bash
   node scripts/test-local-d1.mjs
   ```
4. Follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`).
5. Never deploy a `worker.js` change that queries new D1 columns before applying the corresponding D1 migration to `--remote`.
