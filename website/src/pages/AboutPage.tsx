import { Link } from 'react-router-dom';
import { ArrowRight, Code2, ShieldCheck, Sparkles } from 'lucide-react';
import { REPO_GITHUB_URL } from '../lib/constants';
import { usePageSeo } from '../lib/seo';

export function AboutPage() {
  usePageSeo({
    title: 'About SkillAtlas',
    description:
      'How SkillAtlas curates, evaluates, and verifies AI agent skills, SKILL.md modules, and MCP servers with transparent evidence.',
    path: '/about',
  });

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <div className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          About SkillAtlas
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Discover. Explore. Build with AI skills — backed by transparent evidence rather than hype.
        </p>
      </div>

      <section className="surface-card space-y-4 rounded-2xl p-6">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          What belongs in SkillAtlas
        </h2>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          SkillAtlas indexes AI coding capabilities and developer resources — <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">SKILL.md</code> modules, MCP servers, CLI tools, libraries, frameworks, APIs, and agent workflows — with clear classification, evidence levels, and limitations. It is a discovery and evaluation platform, not an installation platform.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="surface-card space-y-2.5 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <Sparkles className="h-4 w-4" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              The Honesty Rule
            </h2>
          </div>
          <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            Every skill displays whether it has been <strong className="text-zinc-900 dark:text-zinc-100">Hands-on Tested</strong> end-to-end or scored from <strong className="text-zinc-900 dark:text-zinc-100">Repo Signals Only</strong> (stars, maintenance, license, and documentation).
          </p>
        </section>

        <section className="surface-card space-y-2.5 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-4 w-4" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Security Review Levels
            </h2>
          </div>
          <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            Resources are tagged as <strong className="text-zinc-900 dark:text-zinc-100">Reviewed</strong>, <strong className="text-zinc-900 dark:text-zinc-100">Unverified</strong>, <strong className="text-zinc-900 dark:text-zinc-100">Caution</strong>, or <strong className="text-zinc-900 dark:text-zinc-100">Risky</strong>. Always inspect upstream source code, instructions, and permissions before adopting third-party resources.
          </p>
        </section>
      </div>

      <section className="surface-card space-y-3 rounded-2xl p-6">
        <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
          <Code2 className="h-4 w-4" />
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Powered by Cloudflare D1 &amp; Public JSON API
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Search runs on Cloudflare D1 with FTS5 stemming (<code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">porter unicode61</code>) and BM25 ranking. AI coding agents can also query ranked results directly via <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">/api/skills.json?q=css</code>.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-blue-500 dark:hover:text-white"
          >
            Explore Skills <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/submit"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Submit a Skill
          </Link>
          <a
            href={REPO_GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            GitHub Repository
          </a>
        </div>
      </section>
    </div>
  );
}
