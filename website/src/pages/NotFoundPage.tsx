import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { usePageSeo } from '../lib/seo';

export function NotFoundPage() {
  usePageSeo({
    title: 'Page Not Found — SkillAtlas',
    description: 'The page you requested could not be found on SkillAtlas.',
    path: '/404',
    noindex: true,
  });

  return (
    <div className="surface-card mx-auto max-w-lg rounded-2xl p-10 text-center animate-fade-up">
      <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        The skill, category, or page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Catalog
        </Link>
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-blue-500 dark:hover:text-white"
        >
          <Compass className="h-3.5 w-3.5" />
          Explore Skills
        </Link>
      </div>
    </div>
  );
}
