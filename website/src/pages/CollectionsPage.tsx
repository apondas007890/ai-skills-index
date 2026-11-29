import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import { usePageSeo } from '../lib/seo';

export const STARTER_COLLECTIONS = [
  {
    id: 'fullstack-ui',
    title: 'Full-Stack React + UI Polish',
    category: 'UI/UX & Design',
    description:
      'UI critique, accessibility audits, design systems, Tailwind tokens, and anti-slop frontend craft.',
    tags: ['ui', 'frontend', 'accessibility', 'design'],
    href: '/explore?category=design&q=ui',
  },
  {
    id: 'sql-data',
    title: 'SQL & Data Engineering',
    category: 'Research & Science',
    description:
      'Query optimization, schema review, PostgreSQL/SQLite diagnostics, and analytics pipelines.',
    tags: ['sql', 'database', 'analytics', 'postgres'],
    href: '/explore?q=sql',
  },
  {
    id: 'security-audit',
    title: 'Security & Code Review',
    category: 'Security & Auditing',
    description:
      'Static analysis, vulnerability scanning, skill vetting, and pre-merge security hardening.',
    tags: ['security', 'audit', 'code-review', 'appsec'],
    href: '/explore?category=security',
  },
  {
    id: 'mcp-bridges',
    title: 'MCP Servers & Tool Bridges',
    category: 'MCP Servers & Tools',
    description:
      'Model Context Protocol servers connecting coding agents to APIs, browsers, and repositories.',
    tags: ['mcp', 'tools', 'api', 'claude-code'],
    href: '/explore?category=mcp',
  },
  {
    id: 'automation-scraping',
    title: 'Browser Automation & Scraping',
    category: 'Automation & Scraping',
    description:
      'Playwright workflows, structured web extraction, crawling, and end-to-end browser testing.',
    tags: ['playwright', 'scraping', 'browser', 'automation'],
    href: '/explore?category=automation',
  },
  {
    id: 'devops-cloud',
    title: 'DevOps, Docker & CI/CD',
    category: 'DevOps & Cloud',
    description:
      'Containerization, Kubernetes, Terraform, deployment pipelines, and cloud observability.',
    tags: ['docker', 'kubernetes', 'ci-cd', 'cloud'],
    href: '/explore?category=devops',
  },
];

export function CollectionsPage() {
  usePageSeo({
    title: 'Curated Collections — SkillAtlas',
    description:
      'Task-based AI skill collections for frontend UI, SQL & data engineering, security auditing, MCP servers, and DevOps.',
    path: '/collections',
  });

  return (
    <div className="animate-fade-up space-y-6">
      <div className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
          <Layers className="h-4 w-4" />
          <span className="text-xs font-semibold">Starter Stacks</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          Curated Skill Collections
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Skip browsing a thousand entries one by one. Start with focused bundles grouped by engineering workflow.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STARTER_COLLECTIONS.map((col) => (
          <Link
            key={col.id}
            to={col.href}
            className="surface-card group flex flex-col justify-between rounded-xl p-5"
          >
            <div>
              <span className="inline-block rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {col.category}
              </span>
              <h2 className="mt-3 text-[15px] font-semibold text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400">
                {col.title}
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                {col.description}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
              <div className="flex flex-wrap gap-1">
                {col.tags.slice(0, 3).map((t) => (
                  <span
                    key={t}
                    className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                  >
                    #{t}
                  </span>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                Open <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
