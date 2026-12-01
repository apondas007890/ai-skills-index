# SkillAtlas — Resource Information Model & Description Standard

This document defines the canonical classification, compatibility-evidence, and description-writing rules for SkillAtlas.

---

## 1. Resource Information Model (Separate Concepts)

1. **Resource Type (`primary_resource_type`, `resource_types`):**
   - Allowed values: `Agent Skill`, `MCP Server`, `CLI Tool`, `Library`, `Framework`, `API`, `Web Application`, `IDE Extension`, `Workflow`, `Template`, `Agent Platform`, `Directory`, `Other`.
   - Assign multiple types only when a project genuinely ships multiple components (e.g., a `CLI Tool` that also includes an `Agent Skill`).
2. **Primary Capability (`primary_capability`):** One concise job phrase (e.g., `UI design`, `Web scraping`, `Security auditing`, `Database optimization`, `Skill discovery`, `Agent orchestration`, `Code testing`, `Data extraction`).
3. **Work Areas (`work_areas`):** Relevant subset of: `Frontend`, `Backend`, `Full-stack`, `Database`, `Data Engineering`, `Data Science`, `Cloud and Infrastructure`, `DevOps`, `Security`, `Testing`, `UI/UX Design`, `Research`, `Documentation`, `General Productivity`.
4. **Environments (`environments`):** Relevant subset of: `AI coding agent`, `IDE`, `Terminal`, `Browser`, `Web application`, `API`, `Cloud environment`, `Local development environment`, `MCP-compatible client`.
5. **Access Methods (`access_methods`):** Relevant subset of: `Agent skill repository`, `MCP server source`, `Source repository`, `Official website`, `Hosted application`, `Package registry`, `API documentation`, `IDE marketplace`.

---

## 2. Agent Compatibility & Evidence Model

Every entry in `skill_agents` must record **both** a relationship and an evidence level:
- **Relationships (`relation_type`):** `runs_inside`, `connects_via_mcp`, `format_compatible`, `inspects_files_for`, `not_applicable`, `unknown`.
- **Evidence (`evidence_level`):** `tested`, `officially_supported`, `declared_by_author`, `format_compatible`, `unknown`, `not_applicable`.

**Strict Rules:**
- A Python library or CLI tool is **not** automatically an `Agent Skill` or compatible with an AI coding agent.
- A security scanner that inspects `SKILL.md` files uses `inspects_files_for`, **not** `runs_inside`.
- MCP servers use `connects_via_mcp` rather than native skill compatibility unless they also ship native agent skills.
- Generic `SKILL.md` format alone is `format_compatible`, never `officially_supported` or `tested`.
- Never invent agent support; omit or mark `unknown` / `not_applicable`.

---

## 3. Description Writing & English Consistency Standard

- **Short Description (`clean_description`, 1–2 sentences):** Explain what the resource is, what it does, and its main purpose. Pattern: `"[Resource type] that [specific action] using [important method or technology] to [actual outcome]."` Avoid marketing fluff, generic claims, and technology-only lists.
- **Detailed Description (`what_it_does`, 3–6 sentences):** Add real detail beyond the short description: how it works, capabilities, inputs/tools/technologies, outputs, where it helps, and documented requirements.
- **Best For (`best_for`, 2–4 specific tasks):** Concrete engineering tasks (never `"Developers working on ... tasks"`).
- **Limitations (`limitations`):** Only documented or verified constraints. If undocumented, use `"Not sufficiently documented."`
- **Verdict (`verdict`):** Plain-language assessment separating repository documentation signals from independent testing and open uncertainties.
- **English Consistency:** All descriptive prose must be natural English while preserving official names, repo identifiers, URLs, code, and commands. Record when an upstream source is non-English.
