import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
    <div className="min-w-0 space-y-14">
      {/* Hallmark-inspired Editorial Hero */}
      <section className="animate-fade-up bg-hero-atlas relative overflow-hidden rounded-2xl border border-zinc-200/90 px-6 py-12 sm:px-12 sm:py-16 dark:border-zinc-800/90">
        <div
          className="hero-ambient-glow pointer-events-none absolute left-1/2 top-[56%] h-72 w-[36rem] max-w-full rounded-full"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/85 px-3 py-1 font-mono text-xs font-medium text-zinc-600 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/85 dark:text-zinc-400">
            <span className="text-amber-600 dark:text-amber-400">/</span>
            <span>skillatlas</span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 100, damping: 16 }}
            className="mt-4 min-w-0 break-words text-3xl font-bold leading-[1.1] tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50"
          >
            Find AI skills you can actually trust.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 100, damping: 18, delay: 0.08 }}
            className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400"
          >
            Browse {totalSkills ? totalSkills.toLocaleString() : 'curated'} indexed agent skills, MCP servers, and workflows backed by hands-on testing and repository signals.
          </motion.p>

          {/* Prominent Centered Search Bar */}
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 100, damping: 16, delay: 0.15 }}
            className="search-spotlight relative mx-auto mt-6 max-w-2xl rounded-xl transition-shadow"
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by task, capability, or tool (e.g. 'test react', 'sql', 'mcp')..."
              aria-label="Search SkillAtlas"
              className="min-h-[56px] w-full rounded-xl border border-zinc-300/90 bg-white py-3.5 pl-12 pr-28 text-[15px] text-zinc-950 placeholder:text-zinc-400 transition-colors focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950 dark:focus-visible:ring-white/50"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 inline-flex min-h-[44px] -translate-y-1/2 items-center rounded-lg bg-zinc-950 px-5 py-2 text-xs font-semibold text-white transition-[background-color,transform] hover:bg-blue-600 active:scale-95 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-blue-500 dark:hover:text-white"
            >
              Search
            </button>
          </motion.form>

          {/* Search Suggestions */}
          {!query.trim() && (
            <div className="animate-fade-up animate-delay-3 mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="mr-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Try:
              </span>
              {['css', 'mcp', 'security', 'sql'].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setQuery(suggestion)}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-zinc-200/90 bg-white/90 px-3.5 py-1.5 font-mono text-[11px] text-zinc-700 transition-[border-color,color,transform] hover:border-blue-400 hover:text-blue-600 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {/* Evidence-Based Trust Messaging */}
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            Every entry separates <strong className="font-medium text-zinc-800 dark:text-zinc-200">Hands-on Tested</strong> vs.{' '}
            <strong className="font-medium text-zinc-800 dark:text-zinc-200">Repo Signals Only</strong>,{' '}
            <strong className="font-medium text-zinc-800 dark:text-zinc-200">Reviewed</strong> vs.{' '}
            <strong className="font-medium text-zinc-800 dark:text-zinc-200">Unverified</strong>, and GitHub stars (popularity, not quality).
          </p>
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
                className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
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
      </section>

      {/* Above-the-Fold Category Discovery (All Active Categories, empty categories never linked) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Browse by Category {meta ? `(${activeCategories})` : ''}
          </h2>
          <Link
            to="/categories"
            className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Category guide <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {[...categories]
            .filter((c) => c.count > 0)
            .sort((a, b) => b.count - a.count)
            .map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.id}`}
                title={cat.name}
                className="surface-card group flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 py-2"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <CategoryIcon name={cat.icon} className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span className="truncate text-xs font-medium text-zinc-800 group-hover:text-blue-600 dark:text-zinc-200 dark:group-hover:text-blue-400">
                    {cat.name}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{cat.count}</span>
              </Link>
            ))}
        </div>
      </section>

      {/* Curated Starter Stacks */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Starter Stacks
          </h2>
          <Link
            to="/collections"
            className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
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
              className={`inline-flex min-h-[44px] shrink-0 items-center rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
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
                  className={`inline-flex min-h-[44px] shrink-0 items-center rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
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
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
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
            className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              quickCat === 'all'
                ? 'border-transparent text-white dark:text-zinc-900'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            {quickCat === 'all' && (
              <motion.span
                layoutId="home-category-pill"
                transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                className="absolute inset-0 rounded-lg bg-zinc-900 dark:bg-zinc-100"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              All Categories ({meta ? totalSkills : '…'})
            </span>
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
                className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  quickCat === cat.id
                    ? 'border-transparent text-white dark:text-zinc-900'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                {quickCat === cat.id && (
                  <motion.span
                    layoutId="home-category-pill"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-zinc-900 dark:bg-zinc-100"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <CategoryIcon name={cat.icon} className="h-3.5 w-3.5 opacity-80" />
                  {cat.name}
                  <span className="font-mono opacity-60">{cat.count}</span>
                </span>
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
                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'text-white dark:text-zinc-900'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                {activeTab === tab.id && (
                  <motion.span
                    layoutId="home-shelf-tab-pill"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-zinc-900 dark:bg-zinc-100"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {tab.icon}
                  {tab.label}
                </span>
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
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading skills">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-2xl border border-zinc-200/80 bg-white/70 p-6 dark:border-white/10 dark:bg-zinc-900/50"
              >
                <div className="h-5 w-2/3 rounded-md bg-zinc-200 dark:bg-zinc-800" />
                <div className="mt-2 h-3 w-1/4 rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
                <div className="mt-4 flex gap-2">
                  <div className="h-5 w-20 rounded-full bg-zinc-200/80 dark:bg-zinc-800/80" />
                  <div className="h-5 w-16 rounded-full bg-zinc-200/80 dark:bg-zinc-800/80" />
                </div>
                <div className="mt-5 space-y-2">
                  <div className="h-3.5 w-full rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
                  <div className="h-3.5 w-5/6 rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
                </div>
              </div>
            ))}
          </div>
        ) : shelfSkills.length > 0 ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {shelfSkills.slice(0, visibleCount).map((skill, idx) => (
                <SkillCard key={skill.id} skill={skill} index={idx} />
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
