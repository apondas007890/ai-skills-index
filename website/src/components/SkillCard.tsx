import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, ChevronRight, GitCompareArrows, Star } from 'lucide-react';
import type { Skill } from '../types/skill';
import { STATUS_META } from '../lib/constants';
import { getCategoryById } from '../lib/data';
import { useCompare } from '../lib/compare';
import { useFavorites } from '../lib/favorites';
import { StatusBadge } from './StatusBadge';
import { AgentBadge } from './AgentBadge';
import { CategoryIcon } from './CategoryIcon';
import { RichText } from './RichText';

export function formatStars(stars: number | null): string {
  if (stars === null || stars === undefined) return '';
  if (stars >= 1000) return `${(stars / 1000).toFixed(stars >= 10000 ? 0 : 1)}k`;
  return String(stars);
}

export function SkillCard({
  skill,
  view = 'grid',
  highlightQuery = '',
  index = 0,
}: {
  skill: Skill;
  view?: 'grid' | 'list';
  highlightQuery?: string;
  index?: number;
}) {
  const primaryCat = getCategoryById(skill.primary_category);
  const statusMeta = STATUS_META[skill.status] || STATUS_META['needs-review'];
  const { isComparing, toggleCompare } = useCompare();
  const { isFavorite, toggleFavorite } = useFavorites();
  const comparing = isComparing(skill.id);
  const saved = isFavorite(skill.id);
  const staggerDelay = Math.min(index, 12) * 0.05;

  if (view === 'list') {
    return (
      <motion.article
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: staggerDelay, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ y: -8, scale: 1.01, transition: { type: 'spring', stiffness: 320, damping: 24 } }}
        className={`surface-card group min-w-0 flex flex-col gap-4 rounded-2xl border border-zinc-200/80 border-t-2 ${statusMeta.borderAccentClass} bg-white/85 p-6 backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-300 hover:-translate-y-2 hover:scale-[1.01] hover:border-black/20 hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:border-white/10 dark:bg-zinc-900/75 dark:hover:border-white/30 sm:flex-row sm:items-center sm:justify-between`}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/skill/${skill.id}`}
              className="text-[15px] font-semibold text-zinc-950 transition-colors group-hover:text-blue-600 dark:text-zinc-50 dark:group-hover:text-blue-400"
            >
              <RichText text={skill.name} highlightQuery={highlightQuery} />
            </Link>
            <StatusBadge status={skill.status} size="xs" />
            {skill.stars !== null && (
              <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-zinc-100/80 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-zinc-700 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-300">
                <Star className="h-3 w-3 text-amber-500" />
                {formatStars(skill.stars)}
              </span>
            )}
            <span
              className={
                skill.tested
                  ? 'rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'rounded-full border border-zinc-200/80 bg-zinc-100/80 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-zinc-700 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-300'
              }
            >
              {skill.quality}/10 {skill.tested ? 'Hands-on Tested' : 'Repo Signals'}
            </span>
          </div>

          <p className="text-[13.5px] leading-[1.65] text-zinc-600 dark:text-zinc-400">
            <RichText text={skill.description} highlightQuery={highlightQuery} />
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <a
            href={skill.source}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${skill.name} source`}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-[background-color,transform] hover:bg-zinc-100 active:scale-95 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {skill.source_type === 'github' ? 'GitHub' : 'Source'}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <Link
            to={`/skill/${skill.id}`}
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition-[background-color,transform] hover:bg-blue-600 active:scale-95 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-blue-500 dark:hover:text-white"
          >
            Details
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: staggerDelay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -8, scale: 1.01, transition: { type: 'spring', stiffness: 320, damping: 24 } }}
      className={`surface-card group min-w-0 flex h-full flex-col justify-between rounded-2xl border border-zinc-200/80 border-t-2 ${statusMeta.borderAccentClass} overflow-hidden bg-white/85 backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-300 hover:-translate-y-2 hover:scale-[1.01] hover:border-black/20 hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:border-white/10 dark:bg-zinc-900/75 dark:hover:border-white/30`}
    >
      <div className="min-w-0 p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/skill/${skill.id}`}
              className="block truncate text-[15px] font-semibold tracking-tight text-zinc-950 transition-colors group-hover:text-blue-600 dark:text-zinc-50 dark:group-hover:text-blue-400"
            >
              <RichText text={skill.name} highlightQuery={highlightQuery} />
            </Link>
            <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              @{skill.author}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {skill.stars !== null && (
              <span
                title={`${skill.stars.toLocaleString()} GitHub stars (popularity, not quality)`}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-zinc-100/80 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-zinc-700 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-300"
              >
                <Star className="h-3 w-3 text-amber-500" />
                {formatStars(skill.stars)}
              </span>
            )}
            <a
              href={skill.source}
              target="_blank"
              rel="noopener noreferrer"
              title="Open GitHub repository"
              aria-label={`Open ${skill.name} on GitHub`}
              className="inline-flex items-center gap-0.5 rounded-full border border-zinc-200/80 bg-zinc-100/80 px-2 py-0.5 text-[11px] font-medium text-zinc-600 transition-[border-color,color,transform] hover:border-blue-400 hover:text-blue-600 active:scale-95 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
            >
              Git
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {skill.primary_resource_type && (
            <span className="inline-flex items-center rounded-full border border-blue-200/80 bg-blue-50/80 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
              {skill.primary_resource_type}
            </span>
          )}
          <StatusBadge status={skill.status} size="xs" />
          <span
            title={
              skill.tested
                ? 'Score backed by hands-on testing'
                : 'Score backed by repository signals (stars, maintenance, docs)'
            }
            className={
              skill.tested
                ? 'inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'inline-flex items-center rounded-full border border-zinc-200/80 bg-zinc-100/80 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-zinc-600 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-400'
            }
          >
            {skill.quality}/10 {skill.tested ? 'Hands-on Tested' : 'Repo Signals'}
          </span>
          {primaryCat && (
            <Link
              to={`/category/${primaryCat.id}`}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-zinc-100/70 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-200/70 hover:text-zinc-900 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <CategoryIcon name={primaryCat.icon} className="h-3 w-3" />
              {primaryCat.name}
            </Link>
          )}
        </div>

        <p className="mt-4 line-clamp-3 text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
          <RichText text={skill.description} highlightQuery={highlightQuery} />
        </p>

        {(skill.match_reason || skill.related_reason) && (
          <p className="mt-3 truncate rounded-lg bg-blue-50/80 px-2.5 py-1.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            {skill.match_reason || skill.related_reason}
          </p>
        )}
      </div>

      <div className="border-t border-zinc-100/80 px-6 py-4 dark:border-white/10">
        {skill.tags.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
            {skill.tags.slice(0, 2).map((tag) => (
              <Link
                key={tag}
                to={`/explore?tag=${encodeURIComponent(tag)}`}
                className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
              >
                #{tag}
              </Link>
            ))}
            {skill.tags.length > 2 && (
              <span className="px-1 py-0.5 font-mono text-[11px] text-zinc-400">
                +{skill.tags.length - 2}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {skill.compatible_agents.slice(0, 2).map((ag) => (
              <AgentBadge key={ag} agent={ag} compact />
            ))}
            {skill.compatible_agents.length > 2 && (
              <span className="font-mono text-[11px] text-zinc-400">
                +{skill.compatible_agents.length - 2}
              </span>
            )}
            {skill.license && skill.license !== 'Unknown' && (
              <span
                title={`License: ${skill.license}`}
                className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100 dark:bg-zinc-800 dark:text-zinc-400"
              >
                {skill.license}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleFavorite(skill.id)}
              title={saved ? 'Remove from saved' : 'Save to shortlist'}
              aria-label={saved ? `Remove ${skill.name} from saved` : `Save ${skill.name}`}
              aria-pressed={saved}
              className={`inline-flex items-center rounded-md border p-1 transition-[border-color,color,background-color,transform] active:scale-95 ${
                saved
                  ? 'border-amber-400 bg-amber-50 text-amber-600 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                  : 'border-zinc-200 bg-white text-zinc-400 hover:text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Bookmark className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(skill)}
              title={comparing ? 'Remove from comparison' : 'Add to side-by-side compare'}
              aria-label={comparing ? `Remove ${skill.name} from compare` : `Compare ${skill.name}`}
              aria-pressed={comparing}
              className={`inline-flex items-center rounded-md border p-1 transition-[border-color,color,background-color,transform] active:scale-95 ${
                comparing
                  ? 'border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-400'
                  : 'border-zinc-200 bg-white text-zinc-400 hover:text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <GitCompareArrows className="h-3 w-3" />
            </button>
            <Link
              to={`/skill/${skill.id}`}
              className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-blue-600 transition-transform hover:underline active:scale-95 dark:text-blue-400"
            >
              Details
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
