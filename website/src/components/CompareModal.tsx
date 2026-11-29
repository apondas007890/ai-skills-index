import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, Star, X } from 'lucide-react';
import { useCompare } from '../lib/compare';
import { SECURITY_META } from '../lib/constants';
import { getCategoryById } from '../lib/data';
import { formatStars } from './SkillCard';

export function CompareModal() {
  const { items, modalOpen, setModalOpen, toggleCompare, clearCompare } = useCompare();

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, setModalOpen]);

  if (items.length === 0) return null;

  return (
    <>
      {/* Floating Compare Tray */}
      {!modalOpen && (
        <div className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-zinc-200 bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur sm:gap-3 sm:px-4 dark:border-zinc-700 dark:bg-zinc-900/95">
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-zinc-800 dark:text-zinc-100">
            <GitCompareArrows className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Compare ({items.length}/3)
          </span>
          <div className="hidden items-center gap-1.5 sm:flex">
            {items.map((s) => (
              <span
                key={s.id}
                className="inline-flex max-w-[140px] items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              >
                <span className="truncate">{s.name}</span>
                <button
                  type="button"
                  onClick={() => toggleCompare(s)}
                  aria-label={`Remove ${s.name} from comparison`}
                  className="shrink-0 text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <button
            type="button"
            disabled={items.length < 2}
            onClick={() => setModalOpen(true)}
            className="shrink-0 whitespace-nowrap rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {items.length < 2 ? 'Select 1 more' : 'Compare'}
          </button>
          <button
            type="button"
            onClick={clearCompare}
            className="shrink-0 whitespace-nowrap text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            Clear
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare AI Skills"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="surface-card max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <GitCompareArrows className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  Side-by-Side Comparison
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close comparison modal"
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800">
                    <th className="w-40 py-3 pr-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Field
                    </th>
                    {items.map((skill) => (
                      <th key={skill.id} className="min-w-[220px] py-3 px-3 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/skill/${skill.id}`}
                            onClick={() => setModalOpen(false)}
                            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                          >
                            {skill.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleCompare(skill)}
                            aria-label={`Remove ${skill.name}`}
                            className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-normal text-zinc-500">
                          @{skill.author}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-[13px] dark:divide-zinc-800">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Description</td>
                    {items.map((s) => (
                      <td key={s.id} className="py-3 px-3 text-zinc-700 dark:text-zinc-300">
                        {s.description}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Category</td>
                    {items.map((s) => (
                      <td key={s.id} className="py-3 px-3 text-zinc-700 dark:text-zinc-300">
                        {getCategoryById(s.primary_category)?.name || s.primary_category}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Compatible Agents</td>
                    {items.map((s) => (
                      <td key={s.id} className="py-3 px-3 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                        {s.compatible_agents.join(', ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Testing Evidence</td>
                    {items.map((s) => (
                      <td key={s.id} className="py-3 px-3">
                        <span
                          className={
                            s.tested
                              ? 'inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'inline-flex rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                          }
                        >
                          {s.tested ? 'Hands-on Tested' : 'Repo Signals Only'}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Security</td>
                    {items.map((s) => (
                      <td key={s.id} className="py-3 px-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${
                            (SECURITY_META[s.security] || SECURITY_META.unverified).badgeClass
                          }`}
                        >
                          {(SECURITY_META[s.security] || SECURITY_META.unverified).label}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-zinc-500">Quality &amp; Stars</td>
                    {items.map((s) => (
                      <td key={s.id} className="py-3 px-3 font-mono text-xs text-zinc-800 dark:text-zinc-200">
                        {s.quality}/10
                        {s.stars !== null && (
                          <span className="ml-2 inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            <Star className="h-3 w-3" />
                            {formatStars(s.stars)}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
