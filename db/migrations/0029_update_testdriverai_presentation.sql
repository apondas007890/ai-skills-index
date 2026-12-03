-- Forward-only migration: update TestdriverAI presentation metadata (primary_capability, clean_description)
-- and refresh its single row in standalone skills_fts (no FTS triggers exist in db/schema.sql).
UPDATE skills
SET primary_capability = 'JavaScript SDK & Vitest testing plugin',
    clean_description = 'A JavaScript SDK and Vitest plugin for end-to-end testing. It runs tests in hosted or self-hosted environments and uses vision-based AI to interact with applications and verify results.'
WHERE id = 'testdriverai-testdriverai';

DELETE FROM skills_fts WHERE id = 'testdriverai-testdriverai';
INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags)
SELECT id, name, clean_description, what_it_does, tags
FROM skills
WHERE id = 'testdriverai-testdriverai';
