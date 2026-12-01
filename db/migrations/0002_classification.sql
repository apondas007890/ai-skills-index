-- Migration 0002: Independent Resource Classification, Usage Model & Compatibility Evidence
-- Safe defaults: never assume compatibility or relation without evidence.

ALTER TABLE skills ADD COLUMN primary_resource_type TEXT NOT NULL DEFAULT '';
ALTER TABLE skills ADD COLUMN resource_types TEXT NOT NULL DEFAULT '[]';
ALTER TABLE skills ADD COLUMN primary_capability TEXT NOT NULL DEFAULT '';
ALTER TABLE skills ADD COLUMN work_areas TEXT NOT NULL DEFAULT '[]';
ALTER TABLE skills ADD COLUMN environments TEXT NOT NULL DEFAULT '[]';
ALTER TABLE skills ADD COLUMN access_methods TEXT NOT NULL DEFAULT '[]';
ALTER TABLE skills ADD COLUMN usage_model TEXT NOT NULL DEFAULT '';
ALTER TABLE skills ADD COLUMN model_compatibility TEXT NOT NULL DEFAULT 'Unknown';
ALTER TABLE skills ADD COLUMN limitations TEXT NOT NULL DEFAULT '[]';

ALTER TABLE skill_agents ADD COLUMN evidence_level TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE skill_agents ADD COLUMN relation_type TEXT NOT NULL DEFAULT 'unknown';

CREATE INDEX IF NOT EXISTS idx_skills_resource_type ON skills(primary_resource_type);
