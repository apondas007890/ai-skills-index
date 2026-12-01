# SkillAtlas — Production Deployment Playbook

> **Warning:** Do **not** run any `--remote` D1 command or `npx wrangler deploy` without explicit user approval. Never deploy `worker.js` before applying `0002_classification.sql` to remote D1.

---

## 1. Pre-Deployment Verification (Local)

Run the full local verification suite before touching production:

```powershell
npm run build
node scripts/test-classification.mjs
node scripts/test-search.mjs
node scripts/validate-pilot.mjs
node scripts/test-local-d1.mjs
```

---

## 2. Backup Remote D1 Database

Export a full snapshot of `skillatlas-db` before applying schema or data migrations:

```powershell
npx wrangler d1 export skillatlas-db --remote --output=db/backup-pre-0002.sql
```

*(Store backups locally or out-of-band; never commit production data dumps if unintended.)*

---

## 3. Apply Remote D1 Migrations (Strict Order)

1. **Apply schema migration `0002_classification.sql` first** (required by `worker.js`):
   ```powershell
   npx wrangler d1 execute skillatlas-db --remote --yes --file=db/migrations/0002_classification.sql
   ```
2. **Apply 70-entry sample & pilot remediation (`0003_pilot_70_remediation.sql`):**
   ```powershell
   npx wrangler d1 execute skillatlas-db --remote --yes --file=db/migrations/0003_pilot_70_remediation.sql
   ```
3. **Apply 50-entry Batch 1 remediation (`0004_remediation_batch_1.sql`):**
   ```powershell
   npx wrangler d1 execute skillatlas-db --remote --yes --file=db/migrations/0004_remediation_batch_1.sql
   ```

---

## 4. Build & Deploy Worker + Frontend Assets

```powershell
npm run build
npx wrangler deploy
```

---

## 5. Post-Deployment Verification

1. **Public JSON API (`skillatlas.v1`):**
   - Open `https://skillatlas.apondas007890.workers.dev/api/skills.json?q=css` directly in a browser (or `curl`) and confirm HTTP `200` `application/json` with `"schema": "skillatlas.v1"` (not SPA 404 HTML).
2. **Trust & Scope Copy (`/about`):**
   - Visit `https://skillatlas.apondas007890.workers.dev/about` and confirm `"Reviewed"` is displayed and `"Verified Safe"` does not appear.
3. **Homepage & Navigation (`/`):**
   - Confirm active categories (`count > 0`) render above the fold on `1280×800`, and zero header clipping occurs at `768px` / `850px` / `375px`.
4. **Explore Search & Filters (`/explore`):**
   - Search `"Find skills for PostgreSQL optimization"` and confirm targeted Postgres/database results appear without matching every `#agent-skills` entry.
   - Confirm `Resource type` and `Work area` filters work, Sort switches to `Sort: Relevance`, and the mobile Filters drawer closes on `Escape`.
5. **Resource Detail Page (`/skill/pbakaus-impeccable` & `/skill/scrapegraph-ai`):**
   - Confirm `Hands-on Tested` vs `Repo Signals Only` badges render, `scrapegraph-ai` hides empty compatibility, and zero installation commands appear.
6. **Console & Network:** Confirm `0` browser console errors and `0` failed API requests.

---

## 6. Rollback Plan

- If `worker.js` or frontend assets fail after deploy, roll back the Worker deployment via Cloudflare Dashboard or `npx wrangler rollback`.
- If D1 data needs restoration, restore from `db/backup-pre-0002.sql` or Cloudflare D1 Time Travel (`npx wrangler d1 time-travel restore skillatlas-db ...`).
