# SkillAtlas — Public API Reference

Base URL: `https://skillatlas.apondas007890.workers.dev`

All `/api/*` endpoints support CORS (`Access-Control-Allow-Origin: *`, `GET, POST, OPTIONS`).

---

## 1. `GET /api/skills.json` (`skillatlas.v1`)

Machine-readable ranked resource feed designed for AI coding agents and the future `skillatlas-recommender`. Includes `Cache-Control: public, max-age=120`.

### Query Parameters
Supported on both `GET /api/skills.json` and `GET /api/skills`:

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `q` | string | `""` | Search query (min 2 chars for FTS5 + BM25; stop-words stripped, task-intent synonyms expanded) |
| `category` | CSV | `""` | Filter by category IDs (`coding`, `agents`, `mcp`, `security`, `devops`, `design`, `automation`, `research`, `image-video`, `youtube`, `audio-music`, `business`, `productivity`, `other`) |
| `resource_type` | CSV | `""` | Filter by resource type (`Agent Skill`, `MCP Server`, `CLI Tool`, `Library`, `Framework`, `Web Application`, `API`, `IDE Extension`, `Workflow`, `Template`, `Agent Platform`, `Directory`, `Other`) |
| `work_area` | CSV | `""` | Filter by work area (`Frontend`, `Backend`, `Full-stack`, `Database`, `Data Engineering`, `Security`, `Testing`, `UI/UX Design`, `DevOps`, `Research`, `Documentation`, `General Productivity`) |
| `agent` | CSV | `""` | Filter by compatible agent (`claude-code`, `gemini-cli`, `codex`, `cursor`, `github-copilot`, `windsurf`, `cline`, `opencode`, `kiro`, `antigravity`, `roo-code`, `aider`) |
| `tag` | CSV | `""` | Filter by tag slug |
| `status` | CSV | `""` | Filter by evaluation status (`excellent`, `good`, `promising`, `experimental`, `neutral`, `needs-review`, `bad`, `risky`, `archived`) |
| `security` | CSV | `""` | Filter by security review level (`verified`, `unverified`, `caution`, `risky`) |
| `sort` | string | `relevance` (if `q`) else `quality` | `relevance`, `quality`, `stars`, `added`, `reviewed`, `name`, `name_desc` |
| `limit` | number | `36` | Page size (`1`–`100`) |
| `offset` | number | `0` | Pagination offset |

### Example (`curl`)

```bash
curl -s "https://skillatlas.apondas007890.workers.dev/api/skills.json?q=accessibility&limit=5" | jq .
```

### Response Structure (`skillatlas.v1`)

```json
{
  "schema": "skillatlas.v1",
  "total": 42,
  "count": 5,
  "skills": [
    {
      "id": "pbakaus-impeccable",
      "name": "Impeccable",
      "clean_description": "Gives AI coding agents structured UI/UX design commands and 62 deterministic anti-slop checks to improve frontend layouts and accessibility.",
      "primary_category": "design",
      "compatible_agents": ["claude-code", "cursor"],
      "quality": 9,
      "status": "excellent",
      "tested": false,
      "security_status": "unverified",
      "stars": 117527,
      "source": "https://github.com/pbakaus/impeccable",
      "match_reason": "Matched in description: \"...improve frontend layouts and accessibility.\""
    }
  ]
}
```

---

## 2. `GET /api/skills`

Full catalog search endpoint used by the SkillAtlas web UI. Accepts the same query parameters as `/api/skills.json` and returns full resource objects (`what_it_does`, `best_for`, `verdict`, `limitations`, `primary_resource_type`, `resource_types`, `primary_capability`, `work_areas`, `environments`, `access_methods`, `usage_model`, `agent_compatibility`, etc.).

```bash
curl -s "https://skillatlas.apondas007890.workers.dev/api/skills?resource_type=CLI%20Tool&work_area=Security&limit=10"
```

---

## 3. `GET /api/skills/:id`

Returns a single resource record plus up to 3 `related` resources with `related_reason`.

```bash
curl -s "https://skillatlas.apondas007890.workers.dev/api/skills/pbakaus-impeccable"
```

---

## 4. `GET /api/meta`

Returns `totalSkills`, per-category counts (`categoryCounts`), supported `agents`, and top `tags`.

```bash
curl -s "https://skillatlas.apondas007890.workers.dev/api/meta"
```

---

## 5. `POST /api/submit` & Rate Limiting

- **`POST /api/submit`:** Protected by a hidden honeypot field (`website`), input length caps (`url <= 300`, `name <= 120`, `description <= 1000`), and D1 IP rate limiting (`3` submissions/hour/IP via `submission_rate_limits`).
- **Read Endpoints (`GET /api/skills*`):** Currently have **no** per-IP rate limiting (`/api/skills.json` sets `Cache-Control: public, max-age=120`). If `skillatlas-recommender` traffic grows significantly, add edge/KV caching or a Cloudflare Rate Limiting binding before scaling.
