import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import {
  defaultCategories,
  fetchCatalogMeta,
  fetchSkillsFromD1,
  type CatalogMeta,
} from '../lib/data';
import type { Skill } from '../types/skill';
import { usePageSeo } from '../lib/seo';
import { CategoryIcon } from '../components/CategoryIcon';
import { SkillCard } from '../components/SkillCard';

type ShelfTab = 'all' | 'added' | 'excellent' | 'good' | 'promising' | 'stars';

const AGENT_ACCENT: Record<string, { active: string; idle: string; dot: string }> = {
  'claude-code': {
    active: 'border-orange-500 bg-orange-50 text-orange-700 dark:border-orange-500/70 dark:bg-orange-950/60 dark:text-orange-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-orange-300 hover:text-orange-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-orange-700 dark:hover:text-orange-300',
    dot: 'bg-orange-500',
  },
  cline: {
    active: 'border-amber-500 bg-amber-50 text-amber-700 dark:border-amber-500/70 dark:bg-amber-950/60 dark:text-amber-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-amber-300 hover:text-amber-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-amber-700 dark:hover:text-amber-300',
    dot: 'bg-amber-500',
  },
  codex: {
    active: 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/70 dark:bg-emerald-950/60 dark:text-emerald-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-emerald-700 dark:hover:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  cursor: {
    active: 'border-violet-500 bg-violet-50 text-violet-700 dark:border-violet-500/70 dark:bg-violet-950/60 dark:text-violet-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-violet-300 hover:text-violet-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-violet-700 dark:hover:text-violet-300',
    dot: 'bg-violet-500',
  },
  'gemini-cli': {
    active: 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500/70 dark:bg-blue-950/60 dark:text-blue-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-blue-300 hover:text-blue-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-blue-700 dark:hover:text-blue-300',
    dot: 'bg-blue-500',
  },
  kiro: {
    active: 'border-rose-500 bg-rose-50 text-rose-700 dark:border-rose-500/70 dark:bg-rose-950/60 dark:text-rose-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-rose-300 hover:text-rose-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-rose-700 dark:hover:text-rose-300',
    dot: 'bg-rose-500',
  },
  opencode: {
    active: 'border-teal-500 bg-teal-50 text-teal-700 dark:border-teal-500/70 dark:bg-teal-950/60 dark:text-teal-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-teal-300 hover:text-teal-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-teal-700 dark:hover:text-teal-300',
    dot: 'bg-teal-500',
  },
  windsurf: {
    active: 'border-cyan-500 bg-cyan-50 text-cyan-700 dark:border-cyan-500/70 dark:bg-cyan-950/60 dark:text-cyan-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-cyan-300 hover:text-cyan-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-cyan-700 dark:hover:text-cyan-300',
    dot: 'bg-cyan-500',
  },
  'github-copilot': {
    active: 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-500/70 dark:bg-sky-950/60 dark:text-sky-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-sky-300 hover:text-sky-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-sky-700 dark:hover:text-sky-300',
    dot: 'bg-sky-500',
  },
  antigravity: {
    active: 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500/70 dark:bg-indigo-950/60 dark:text-indigo-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-indigo-700 dark:hover:text-indigo-300',
    dot: 'bg-indigo-500',
  },
  'roo-code': {
    active: 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700 dark:border-fuchsia-500/70 dark:bg-fuchsia-950/60 dark:text-fuchsia-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-fuchsia-300 hover:text-fuchsia-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-fuchsia-700 dark:hover:text-fuchsia-300',
    dot: 'bg-fuchsia-500',
  },
  aider: {
    active: 'border-lime-500 bg-lime-50 text-lime-700 dark:border-lime-500/70 dark:bg-lime-950/60 dark:text-lime-300',
    idle: 'border-zinc-200 bg-white text-zinc-600 hover:border-lime-300 hover:text-lime-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-lime-700 dark:hover:text-lime-300',
    dot: 'bg-lime-500',
  },
};

export function HomePage() {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<ShelfTab>('all');
  const [quickCat, setQuickCat] = useState<string>('all');
  const [quickAgent, setQuickAgent] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(12);
  const [meta, setMeta] = useState<CatalogMeta | null>(null);
  const [liveMatches, setLiveMatches] = useState<Skill[]>([]);
  const [liveTotal, setLiveTotal] = useState(0);
  const [shelfSkills, setShelfSkills] = useState<Skill[]>([]);
  const [shelfTotal, setShelfTotal] = useState(0);
  const [shelfLoading, setShelfLoading] = useState(true);
  const navigate = useNavigate();

  const categories = meta?.categories || defaultCategories;
  const allAgents = meta?.agents || [];
  const tags = meta?.tags || [];
  const totalSkills = meta?.totalSkills || 0;
  const activeCategories = categories.filter((c) => c.count > 0).length;

  useEffect(() => {
    fetchCatalogMeta().then(setMeta);
  }, []);

  usePageSeo({
    title: 'SkillAtlas — Curated AI Skills Index',
    description: `Browse ${totalSkills ? totalSkills.toLocaleString() : 'curated'} AI agent skills across ${categories.length} categories for ${allAgents.length || 12} coding agents including claude-code, gemini-cli, codex, and cursor.`,
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'SkillAtlas — Curated AI Skills Index',
      url: 'https://skillatlas.apondas007890.workers.dev/',
      description: `Curated directory of ${totalSkills || ''} AI agent skills, SKILL.md modules, and MCP servers.`,
      numberOfItems: totalSkills,
    },
  });

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setLiveMatches([]);
      setLiveTotal(0);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchSkillsFromD1({ query: trimmed, sort: 'relevance', limit: 6 })
        .then((res) => {
          if (cancelled) return;
          setLiveMatches(res.skills);
          setLiveTotal(res.total);
        })
        .catch(() => {
          if (!cancelled) {
            setLiveMatches([]);
            setLiveTotal(0);
          }
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    setShelfLoading(true);
    const statuses =
      activeTab === 'excellent'
        ? ['excellent']
        : activeTab === 'good'
        ? ['good']
        : activeTab === 'promising'
        ? ['promising', 'experimental']
        : undefined;
    const sort =
      activeTab === 'stars' ? 'stars' : activeTab === 'added' ? 'added' : 'quality';

    fetchSkillsFromD1({
      categories: quickCat !== 'all' ? [quickCat] : undefined,
      agents: quickAgent !== 'all' ? [quickAgent] : undefined,
      statuses,
      sort,
      limit: visibleCount,
    })
      .then((res) => {
        if (cancelled) return;
        setShelfSkills(res.skills);
        setShelfTotal(res.total);
      })
      .catch(() => {
        if (!cancelled) {
          setShelfSkills([]);
          setShelfTotal(0);
        }
      })
      .finally(() => {
        if (!cancelled) setShelfLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, quickCat, quickAgent, visibleCount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  return (
    <div className="min-w-0 space-y-8">
      {/* Hallmark-inspired Editorial Hero with subtle architectural grid + fanned showcase */}
      <section className="animate-fade-up bg-grid-editorial relative overflow-hidden rounded-2xl border border-zinc-200 bg-white px-5 py-10 sm:px-8 sm:py-12 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <span className="text-orange-500">/</span>
            <span>skillatlas</span>
          </div>

          <h1 className="mt-3 min-w-0 break-words text-3xl font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-100">
            Discover AI agent skills for the work you want to do.
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            Explore {totalSkills ? totalSkills.toLocaleString() : 'curated'} curated skills, MCP servers, and workflows across {activeCategories || 14} categories — with transparent quality and security evidence.
          </p>

          {/* Centered Search Bar */}
          <form onSubmit={handleSubmit} className="relative mx-auto mt-6 max-w-2xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills by task, tool, or capability (e.g. 'css', 'sql', 'mcp')..."
              aria-label="Search SkillAtlas"
              className="w-full rounded-xl border border-zinc-200 bg-white py-3.5 pl-11 pr-24 text-[14px] text-zinc-900 shadow-sm placeholder:text-zinc-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-blue-500 dark:hover:text-white"
            >
              Search
            </button>
          </form>

          {/* Search Suggestions & Popular Tags */}
          {!query.trim() && (
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Try:
              </span>
              {['css', 'mcp', 'security', 'sql', 'playwright'].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setQuery(suggestion)}
                  className="rounded-md border border-zinc-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-zinc-700 transition-colors hover:border-blue-400 hover:text-blue-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
                >
                  {suggestion}
                </button>
              ))}
              {tags.slice(0, 4).map((t) => (
                <Link
                  key={t.tag}
                  to={`/explore?tag=${encodeURIComponent(t.tag)}`}
                  className="rounded-md border border-zinc-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
                >
                  #{t.tag}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Live Search Preview */}
        {query.trim().length >= 2 && (
          <div className="surface-subtle mt-6 rounded-xl p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-zinc-600 dark:text-zinc-300">
                Found <span className="font-mono font-bold text-zinc-900 dark:text-white">{liveTotal}</span> match(es) for{' '}
                <span className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono font-semibold text-zinc-900 dark:bg-amber-500/20 dark:text-amber-200">
                  {query}
                </span>
              </span>
              <Link
                to={`/explore?q=${encodeURIComponent(query.trim())}`}
                className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Open in Explore <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {liveMatches.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {liveMatches.slice(0, 6).map((skill) => (
                  <SkillCard key={skill.id} skill={skill} highlightQuery={query} />
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-[13px] text-zinc-500 dark:text-zinc-400">
                No skills matched "{query}". Try a different keyword.
              </p>
            )}
          </div>
        )}

        {/* Fanned 3-Card Live Showcase (Hallmark-style product triptych) */}
        {!query.trim() && shelfSkills.length >= 3 && (
          <div className="mx-auto mt-8 grid max-w-5xl gap-4 md:grid-cols-3 md:items-center">
            {shelfSkills.slice(0, 3).map((skill, idx) => {
              const tiltClass =
                idx === 0
                  ? 'md:-rotate-1 md:translate-y-2'
                  : idx === 1
                  ? 'md:z-10 md:-translate-y-1 md:shadow-xl'
                  : 'md:rotate-1 md:translate-y-2';
              return (
                <Link
                  key={skill.id}
                  to={`/skill/${skill.id}`}
                  className={`surface-card group block rounded-xl p-4 text-left transition-transform duration-200 hover:z-20 hover:rotate-0 hover:-translate-y-1 ${tiltClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400">
                      {skill.name}
                    </span>
                    <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {skill.quality}/10
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {skill.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                    <span className="truncate">{skill.compatible_agents.slice(0, 2).join(', ')}</span>
                    <span className="text-blue-600 dark:text-blue-400">Inspect</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Starter Stacks + Live Category Spotlight */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Starter Stacks
          </h2>
          <Link
            to="/collections"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            All collections <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              title: 'Full-Stack React + UI Polish',
              desc: 'UI critique, accessibility audits, Tailwind & React best practices.',
              href: '/explore?category=design&q=ui',
            },
            {
              title: 'SQL & Data Engineering',
              desc: 'Query optimization, schema design, Postgres & analytics workflows.',
              href: '/explore?q=sql',
            },
            {
              title: 'Security & Code Review',
              desc: 'Static analysis, vulnerability scanning, and pre-merge auditing.',
              href: '/explore?category=security',
            },
          ].map((stack) => (
            <Link
              key={stack.title}
              to={stack.href}
              className="surface-card group rounded-xl p-4 transition-colors hover:border-blue-500"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[13px] font-semibold text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400">
                  {stack.title}
                </h3>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400 group-hover:text-blue-500" />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {stack.desc}
              </p>
            </Link>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Top Categories
          </h2>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            All {activeCategories || categories.length} categories <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {[...categories]
            .filter((c) => c.count > 0)
            .sort((a, b) => b.count - a.count)
            .slice(0, 6)
            .map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.id}`}
                title={cat.name}
                className="surface-card group flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <CategoryIcon name={cat.icon} className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-medium text-zinc-800 group-hover:text-blue-600 dark:text-zinc-200 dark:group-hover:text-blue-400">
                    {cat.name}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{cat.count}</span>
              </Link>
            ))}
        </div>
        <div className="surface-subtle mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">
          <span>
            <strong className="text-zinc-900 dark:text-zinc-100">Transparent Evidence:</strong>{' '}
            Every card separates <span className="font-mono">Quality · Basis</span> (Hands-on Tested vs. Repo Signals),{' '}
            <span className="font-mono">Security</span> (Reviewed vs. Unverified), and <span className="font-mono">Stars</span> (popularity, not quality).
          </span>
          <Link to="/about" className="shrink-0 font-semibold text-blue-600 hover:underline dark:text-blue-400">
            How we evaluate
          </Link>
        </div>
      </section>

      {/* AI Tool & Category Filters */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <span className="mr-1 inline-flex shrink-0 items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <Bot className="h-3.5 w-3.5" /> Agent:
            </span>
            <button
              type="button"
              onClick={() => {
                setQuickAgent('all');
                setVisibleCount(12);
              }}
              className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                quickAgent === 'all'
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              All Tools
            </button>
            {allAgents.map((agent) => {
              const accent = AGENT_ACCENT[agent] ?? {
                active: 'border-blue-600 bg-blue-50 text-blue-700',
                idle: 'border-zinc-200 bg-white text-zinc-600',
                dot: 'bg-zinc-400',
              };
              const isSelected = quickAgent === agent;
              return (
                <button
                  key={agent}
                  type="button"
                  onClick={() => {
                    setQuickAgent(isSelected ? 'all' : agent);
                    setVisibleCount(12);
                  }}
                  className={`inline-flex shrink-0 items-center rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                    isSelected ? accent.active : accent.idle
                  }`}
                >
                  {agent}
                </button>
              );
            })}
          </div>

          <Link
            to="/explore"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> All filters
          </Link>
        </div>

        {/* Category pills */}
        <div className="flex flex-nowrap gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onClick={() => {
              setQuickCat('all');
              setVisibleCount(12);
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              quickCat === 'all'
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            All Categories ({totalSkills})
          </button>
          {categories
            .filter((c) => c.count > 0)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setQuickCat(cat.id === quickCat ? 'all' : cat.id);
                  setVisibleCount(12);
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  quickCat === cat.id
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                <CategoryIcon name={cat.icon} className="h-3.5 w-3.5 opacity-80" />
                {cat.name}
                <span className="font-mono opacity-60">{cat.count}</span>
              </button>
            ))}
        </div>
      </section>

      {/* Skill Grid */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 border-b border-zinc-200 pb-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${shelfTotal})`, icon: null },
                { id: 'added', label: 'Recently Added', icon: null },
                { id: 'excellent', label: 'Excellent', icon: null },
                { id: 'good', label: 'Good', icon: null },
                { id: 'promising', label: 'Promising', icon: null },
                { id: 'stars', label: 'Most Starred', icon: <Star className="h-3.5 w-3.5 text-amber-500" /> },
              ] as { id: ShelfTab; label: string; icon: React.ReactNode }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setVisibleCount(36);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {(quickCat !== 'all' || quickAgent !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQuickCat('all');
                setQuickAgent('all');
                setVisibleCount(36);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <X className="h-3.5 w-3.5" /> Reset quick filters
            </button>
          )}
        </div>

        {shelfLoading && shelfSkills.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Loading skills from Cloudflare D1...
          </div>
        ) : shelfSkills.length > 0 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shelfSkills.slice(0, visibleCount).map((skill) => (
                <SkillCard key={skill.id} skill={skill} />
              ))}
            </div>
            {shelfTotal > visibleCount && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 12)}
                  className="surface-card rounded-xl px-5 py-2.5 text-[13px] font-semibold text-zinc-800 hover:border-blue-500 hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400"
                >
                  Show 12 more ({(shelfTotal - visibleCount).toLocaleString()} remaining)
                </button>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-blue-600 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-blue-500 dark:hover:text-white"
                >
                  Browse all {totalSkills.toLocaleString()} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="surface-card rounded-2xl p-10 text-center">
            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
              No skills match this combination.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuickCat('all');
                setQuickAgent('all');
                setActiveTab('all');
              }}
              className="mt-3 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Show all skills
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
