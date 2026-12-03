-- Finish the testdriverai-testdriverai catalogue record.
-- Updates only what_it_does, tags, work_areas, and last_reviewed,
-- and refreshes the matching row in skills_fts (no triggers exist on skills).
-- Safe to run multiple times; preserves resource types, capability, best_for,
-- agent_compatibility, limitations, quality_score, license, and security fields.

UPDATE skills
SET
  what_it_does = 'TestDriver is a JavaScript SDK for end-to-end testing with Vitest. It launches applications in ephemeral environments, uses vision-based AI to interact with them, and checks application behavior. It supports web apps, desktop apps, and browser or VS Code extensions.',
  tags = '["testing","e2e-testing","test-automation","vitest","browser-automation","computer-use","javascript"]',
  work_areas = '["Testing","Frontend"]',
  last_reviewed = '2026-12-02'
WHERE id = 'testdriverai-testdriverai';

DELETE FROM skills_fts
WHERE id = 'testdriverai-testdriverai';

INSERT INTO skills_fts (id, name, clean_description, what_it_does, tags)
SELECT id, name, clean_description, what_it_does, tags
FROM skills
WHERE id = 'testdriverai-testdriverai';
