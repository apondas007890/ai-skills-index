import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Shield,
} from 'lucide-react';
import { fetchSkillByIdFromD1, getCategoryById } from '../lib/data';
import type { Skill } from '../types/skill';
import { SECURITY_META } from '../lib/constants';
import { usePageSeo } from '../lib/seo';
import { StatusBadge } from '../components/StatusBadge';
import { AgentBadge } from '../components/AgentBadge';
import { CategoryIcon } from '../components/CategoryIcon';
import { SkillCard } from '../components/SkillCard';
import { RichText } from '../components/RichText';

const EVIDENCE_LABEL: Record<string, string> = {
  tested: 'Tested',
  officially_supported: 'Officially supported',
  declared_by_author: 'Declared by author',
  format_compatible: 'Format-compatible',
  unknown: 'Unknown',
  not_applicable: 'Not applicable',
};

const RELATION_LABEL: Record<string, string> = {
  runs_inside: 'Runs inside',
  connects_via_mcp: 'Connects via MCP',
  format_compatible: 'Format-compatible',
  inspects_files_for: 'Inspects files for',
  unknown: 'Relation unverified',
  not_applicable: 'Not applicable',
};

export function SkillDetailPage() {
  const { skillId } = useParams<{ skillId: string }>();
  const navigate = useNavigate();
  const [skill, setSkill] = useState<Skill | null>(null);
  const [relatedSkills, setRelatedSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!skillId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchSkillByIdFromD1(skillId)
      .then((res) => {
        if (cancelled) return;
        setSkill(res.skill);
        setRelatedSkills(res.related);
      })
      .catch(() => {
        if (!cancelled) {
          setSkill(null);
          setRelatedSkills([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [skillId]);

  usePageSeo({
    title: skill
      ? `${skill.name} — ${skill.primary_resource_type || 'AI Resource'}`
      : loading
        ? 'Loading Resource'
        : 'Resource Not Found',
    description: skill
      ? `${skill.description} Quality ${skill.quality}/10, ${skill.security} security.`
      : 'The requested AI resource was not found on SkillAtlas.',
    path: skill ? `/skill/${skill.id}` : '/explore',
    noindex: !loading && !skill,
    jsonLd: skill
      ? {
          '@context': 'https://schema.org',
          '@type': 'SoftwareSourceCode',
          name: skill.name,
          description: skill.description,
          url: `https://skillatlas.apondas007890.workers.dev/skill/${skill.id}`,
          codeRepository: skill.source,
          author: {
            '@type': 'Person',
            name: skill.author,
          },
          ...(skill.license && skill.license !== 'unknown' ? { license: skill.license } : {}),
          keywords: skill.tags.join(', '),
        }
      : undefined,
  });

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  if (loading) {
    return (
      <div className="surface-card rounded-2xl p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
        Loading skill details...
      </div>
    );
  }

  if (!skill) {
    return (
      <div className="surface-card rounded-2xl p-10 text-center">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Skill not found</h1>
        <Link
          to="/explore"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Browse
        </Link>
      </div>
    );
  }

  const primaryCat = getCategoryById(skill.primary_category);
  const securityMeta = SECURITY_META[skill.security];
  const fallbackRelated = relatedSkills;
  const secondaryTypes = (skill.resource_types || []).filter(
    (t) => t !== skill.primary_resource_type
  );
  const hasWorkAreasOrEnvs =
    (skill.work_areas && skill.work_areas.length > 0) ||
    (skill.environments && skill.environments.length > 0);
  const rawCompat =
    skill.agent_compatibility && skill.agent_compatibility.length > 0
      ? skill.agent_compatibility
      : skill.compatible_agents.map((ag) => ({
          agent: ag,
          evidence: 'unknown',
          relation: 'unknown',
        }));
  const visibleCompat = rawCompat.filter(
    (item) => item.evidence !== 'not_applicable' && item.relation !== 'not_applicable'
  );
  const hasCompat = visibleCompat.length > 0;
  const hasLimitationsOrModel =
    skill.limitations.length > 0 ||
    (Boolean(skill.model_compatibility) && skill.model_compatibility !== 'Unknown');

  return (
    <div className="animate-fade-up space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Link to="/" className="transition-colors hover:text-blue-600 dark:hover:text-blue-400">
            Catalog
          </Link>
          <span>/</span>
          {primaryCat && (
            <>
              <Link
                to={`/category/${primaryCat.id}`}
                className="transition-colors hover:text-blue-600 dark:hover:text-blue-400"
              >
                {primaryCat.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="font-medium text-zinc-900 dark:text-zinc-200">{skill.name}</span>
        </nav>

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition-[background-color,transform] hover:bg-zinc-100 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
      </div>

      {/* 1. Name & Short Description + 2. Resource Type & Primary Capability */}
      <section className="surface-card rounded-2xl p-6 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-100">
                {skill.name}
              </h1>
              {skill.primary_resource_type && (
                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
                  {skill.primary_resource_type}
                </span>
              )}
              {secondaryTypes.map((rt) => (
                <span
                  key={rt}
                  className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  {rt}
                </span>
              ))}
              {skill.primary_capability && (
                <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                  Capability: {skill.primary_capability}
                </span>
              )}
              <span
                className={
                  skill.tested
                    ? 'inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300'
                }
              >
                {skill.tested ? 'Hands-on Tested' : 'Repo Signals Only'}
              </span>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${securityMeta.badgeClass}`}>
                <Shield className="h-3 w-3" />
                {securityMeta.label}
              </span>
            </div>

            <p className="max-w-3xl text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              <RichText text={skill.description} />
            </p>
          </div>

          {/* 10. Primary Source Link & Share Actions */}
          <div className="flex shrink-0 flex-wrap gap-2">
            <a
              href={skill.source}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition-[background-color,transform] hover:bg-blue-600 active:scale-95 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-blue-500 dark:hover:text-white"
            >
              Open Source
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => copyText('link', window.location.href)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {copiedKey === 'link' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'link' ? 'Copied Link' : 'Copy Link'}
            </button>

            <button
              type="button"
              onClick={() => copyText('name', skill.name)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {copiedKey === 'name' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'name' ? 'Copied Name' : 'Copy Name'}
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          {/* 3. What it does, 4. Best for, 5. How it works & evaluation verdict */}
          {(skill.what_it_does || skill.best_for.length > 0 || skill.verdict) && (
            <div className="surface-card rounded-2xl p-6">
              {skill.what_it_does && (
                <>
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    What it does &amp; how it works
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    <RichText text={skill.what_it_does} />
                  </p>
                </>
              )}

              {skill.best_for.length > 0 && (
                <>
                  <h2 className={`${skill.what_it_does ? 'mt-6' : ''} text-sm font-semibold text-zinc-900 dark:text-zinc-100`}>
                    Best for
                  </h2>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
                    {skill.best_for.map((item) => (
                      <li key={item}>
                        <RichText text={item} />
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {skill.verdict && (
                <>
                  <h2 className="mt-6 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Evaluation verdict
                  </h2>
                  <div className="mt-2 border-l-2 border-blue-600 pl-4 dark:border-blue-500">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      <RichText text={skill.verdict} />
                    </p>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {skill.tested
                        ? 'Score reflects hands-on testing, instruction clarity, and repository health.'
                        : 'Score reflects repository signals (stars, maintenance, license, and documentation) rather than hands-on execution.'}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 6. Work areas and environments */}
          {hasWorkAreasOrEnvs && (
            <div className="surface-card rounded-2xl p-6">
              <div className="grid gap-5 sm:grid-cols-2">
                {skill.work_areas && skill.work_areas.length > 0 && (
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      Work areas
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {skill.work_areas.map((area) => (
                        <span
                          key={area}
                          className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {skill.environments && skill.environments.length > 0 && (
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      Environments
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {skill.environments.map((env) => (
                        <span
                          key={env}
                          className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        >
                          {env}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7. Agent compatibility and evidence */}
          {hasCompat && (
            <div className="surface-card rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Agent compatibility &amp; evidence
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {visibleCompat.map((item) => (
                  <Link
                    key={item.agent}
                    to={`/explore?agent=${encodeURIComponent(item.agent)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50/70 px-2.5 py-1.5 text-xs transition-colors hover:border-blue-400 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <AgentBadge agent={item.agent} />
                    <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
                      {RELATION_LABEL[item.relation] || item.relation} ·{' '}
                      <strong className="font-medium text-zinc-800 dark:text-zinc-200">
                        {EVIDENCE_LABEL[item.evidence] || item.evidence}
                      </strong>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* 8. Requirements and limitations */}
          {hasLimitationsOrModel && (
            <div className="surface-card rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Requirements &amp; limitations
              </h2>
              {skill.model_compatibility && skill.model_compatibility !== 'Unknown' && (
                <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">Model support:</span>{' '}
                  {skill.model_compatibility}
                </p>
              )}
              {skill.limitations.length > 0 && (
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
                  {skill.limitations.map((lim) => (
                    <li key={lim}>
                      <RichText text={lim} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* 9. Quality & Review Evidence + 10. Source & Access Sidebar */}
        <aside className="space-y-4">
          <div className="surface-card rounded-2xl p-5">
            <h2 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Quality &amp; review evidence
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-500 dark:text-zinc-400">Quality Score</dt>
                <dd className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                  {skill.quality}/10
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-500 dark:text-zinc-400">Status</dt>
                <dd><StatusBadge status={skill.status} size="xs" /></dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-500 dark:text-zinc-400">Testing</dt>
                <dd className="font-mono text-xs text-zinc-800 dark:text-zinc-200">
                  {skill.tested ? 'Hands-on Tested' : 'Repo Signals Only'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-500 dark:text-zinc-400">Security</dt>
                <dd>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${securityMeta.badgeClass}`}>
                    <Shield className="h-3 w-3" />
                    {securityMeta.label}
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-500 dark:text-zinc-400">Author</dt>
                <dd className="font-mono font-medium text-zinc-900 dark:text-zinc-100">{skill.author}</dd>
              </div>
              {skill.stars !== null && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-zinc-500 dark:text-zinc-400">GitHub Stars</dt>
                  <dd className="font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                    ★ {skill.stars.toLocaleString()}
                  </dd>
                </div>
              )}
              {skill.license && skill.license !== 'unknown' && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-zinc-500 dark:text-zinc-400">License</dt>
                  <dd className="font-mono text-xs text-zinc-800 dark:text-zinc-200">{skill.license}</dd>
                </div>
              )}
              {skill.usage_model && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-zinc-500 dark:text-zinc-400">How to Use</dt>
                  <dd className="text-right text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    {skill.usage_model}
                  </dd>
                </div>
              )}
              {skill.last_pushed && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-zinc-500 dark:text-zinc-400">Repo Activity</dt>
                  <dd className="font-mono text-xs text-zinc-800 dark:text-zinc-200">{skill.last_pushed}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-500 dark:text-zinc-400">Last Reviewed</dt>
                <dd className="font-mono text-xs text-zinc-800 dark:text-zinc-200">{skill.last_reviewed}</dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3 text-xs leading-relaxed text-zinc-700 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                Review notice:
              </span>{' '}
              <RichText text={skill.risk || 'Inspect upstream source code, permissions, and documentation before adopting.'} />
            </div>

            {skill.access_methods && skill.access_methods.length > 0 && (
              <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                <h3 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Access methods
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skill.access_methods.map((am) => (
                    <span
                      key={am}
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {am}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {skill.categories.length > 0 && (
              <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                <h3 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Categories
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skill.categories.map((catId) => {
                    const cat = getCategoryById(catId);
                    return (
                      <Link
                        key={catId}
                        to={`/category/${catId}`}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-blue-400 hover:text-blue-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      >
                        {cat && <CategoryIcon name={cat.icon} className="h-3 w-3" />}
                        {cat ? cat.name : catId}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {skill.tags.length > 0 && (
              <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                <h3 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Tags
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skill.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/explore?tag=${encodeURIComponent(tag)}`}
                      className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {fallbackRelated.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Related skills</h2>
            {primaryCat && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Similar skills in {primaryCat.name}
              </span>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fallbackRelated.map((rel) => (
              <SkillCard key={rel.id} skill={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
