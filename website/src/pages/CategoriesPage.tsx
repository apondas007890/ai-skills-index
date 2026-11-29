import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { defaultCategories, fetchCatalogMeta, type CatalogMeta } from '../lib/data';
import { usePageSeo } from '../lib/seo';
import { CategoryIcon } from '../components/CategoryIcon';

export function CategoriesPage() {
  const [meta, setMeta] = useState<CatalogMeta | null>(null);

  useEffect(() => {
    fetchCatalogMeta().then(setMeta);
  }, []);

  const categories = (meta?.categories || defaultCategories).filter(
    (c) => !meta || c.count > 0
  );

  usePageSeo({
    title: 'Categories — SkillAtlas',
    description: `Explore ${categories.length} curated AI skill categories from the SkillAtlas repository.`,
    path: '/categories',
  });

  return (
    <div className="animate-fade-up space-y-6">
      <div className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          Skill Categories
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Browse the {categories.length} active categories mapped directly from the SkillAtlas catalog.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={`/category/${cat.id}`}
            className="surface-card group flex flex-col justify-between rounded-xl p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-400">
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </div>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {meta ? `${cat.count} skills` : '…'}
                </span>
              </div>
              <h2 className="mt-3.5 text-[15px] font-semibold text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400">
                {cat.name}
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                {cat.description}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
              <div className="flex flex-wrap gap-1">
                {cat.subcategories.slice(0, 3).map((sub) => (
                  <span
                    key={sub}
                    className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                  >
                    {sub}
                  </span>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                Browse <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
