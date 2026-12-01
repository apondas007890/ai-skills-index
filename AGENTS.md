# SkillAtlas — Project Context & Rules

## Stack
- **Frontend:** React 18 (`^18.3.1`), TypeScript (`~5.6.2`), Vite 6, Tailwind CSS 4 (`website/`)
- **Backend / Edge:** Cloudflare Worker (`worker.js`, `wrangler.jsonc`) + Cloudflare D1 (`skillatlas-db`, binding `DB`)
- **Live URL:** `https://skillatlas.apondas007890.workers.dev`

## Commands
- Build frontend: `npm run build` (`tsc -b && vite build`)
- Run classification & trust tests: `node scripts/test-classification.mjs` & `node scripts/test-search.mjs`
- Run local D1 harness: `node scripts/test-local-d1.mjs`
- Deploy Worker + assets: `npx wrangler deploy` (only after any required D1 migration is applied)
- Migrate/update D1: `npx wrangler d1 execute skillatlas-db --remote --yes --file=db/migrations/0002_classification.sql`

## Architecture & Conventions
- **D1-first:** All catalog data lives in Cloudflare D1 (`repositories`, `skills`, `skill_agents`, `skills_fts` with `tokenize='porter unicode61'`). Do **not** store static `skills/*.md` or `skills.json` in GitHub.
- **Safe Migration Order:** Never deploy `worker.js` querying new columns before applying the corresponding `db/migrations/*.sql` to remote D1. Never run production D1 migrations or deploys without explicit user approval.
- **Categories:** Use the 14 repository categories in `website/src/lib/categories.ts` and `worker.js`. Only render categories with `count > 0`.
- **Search:** Query `/api/skills?q=...` (250ms debounce, 2-char minimum). Uses `WITH fts AS MATERIALIZED (...)` for BM25 ranking + `match_reason`.
- **Public API:** `GET /api/skills.json` returns ranked `skillatlas.v1` JSON for AI coding agents.
- **Honesty & Security:** Always show `Hands-on Tested` vs `Repo Signals Only`. Never display `"Verified Safe"` as an absolute claim (use `Reviewed`). Never display installation commands in the UI. Keep `/submit` honeypot, length caps, and D1 IP rate limiting intact.
- **Hallmark Floor:** All colors/fonts via `:root` tokens in `website/src/index.css`, `overflow-x: clip`, instant `:focus-visible`, `prefers-reduced-motion` support.
