import { CATEGORY_CONFIG } from './categories';
import type { CategoryInfo, Skill, TagInfo } from '../types/skill';
import type { SortOption } from './search';

export interface CatalogMeta {
  totalSkills: number;
  categories: CategoryInfo[];
  agents: string[];
  tags: TagInfo[];
}

export interface SkillsQueryParams {
  query?: string;
  categories?: string[];
  statuses?: string[];
  security?: string[];
  agents?: string[];
  tags?: string[];
  resourceTypes?: string[];
  workAreas?: string[];
  sort?: SortOption;
  limit?: number;
  offset?: number;
}

export interface SkillsResponse {
  total: number;
  skills: Skill[];
}

export interface SkillDetailResponse {
  skill: Skill | null;
  related: Skill[];
}

export const defaultCategories: CategoryInfo[] = CATEGORY_CONFIG.map((c) => ({
  ...c,
  count: 0,
  primary_count: 0,
}));

export function getCategoryById(
  id: string,
  list: CategoryInfo[] = defaultCategories
): CategoryInfo | undefined {
  return list.find((c) => c.id === id) || defaultCategories.find((c) => c.id === id);
}

let cachedMeta: CatalogMeta | null = null;
let metaPromise: Promise<CatalogMeta> | null = null;

export async function fetchCatalogMeta(): Promise<CatalogMeta> {
  if (cachedMeta) return cachedMeta;
  if (metaPromise) return metaPromise;

  metaPromise = fetch('/api/meta')
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const counts = data.categoryCounts || {};
      const categories: CategoryInfo[] = CATEGORY_CONFIG.map((c) => ({
        ...c,
        count: counts[c.id]?.count ?? 0,
        primary_count: counts[c.id]?.primary_count ?? 0,
      }));
      cachedMeta = {
        totalSkills: Number(data.totalSkills || 0),
        categories,
        agents: Array.isArray(data.agents) ? data.agents : [],
        tags: Array.isArray(data.tags) ? data.tags : [],
      };
      return cachedMeta;
    })
    .catch(() => ({
      totalSkills: 0,
      categories: defaultCategories,
      agents: [],
      tags: [],
    }));

  return metaPromise;
}

export async function fetchSkillsFromD1(params: SkillsQueryParams): Promise<SkillsResponse> {
  const qs = new URLSearchParams();
  if (params.query?.trim()) qs.set('q', params.query.trim());
  if (params.categories?.length) qs.set('category', params.categories.join(','));
  if (params.statuses?.length) qs.set('status', params.statuses.join(','));
  if (params.security?.length) qs.set('security', params.security.join(','));
  if (params.agents?.length) qs.set('agent', params.agents.join(','));
  if (params.tags?.length) qs.set('tag', params.tags.join(','));
  if (params.resourceTypes?.length) qs.set('resource_type', params.resourceTypes.join(','));
  if (params.workAreas?.length) qs.set('work_area', params.workAreas.join(','));
  if (params.sort) qs.set('sort', params.sort);
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.offset) qs.set('offset', String(params.offset));

  const res = await fetch(`/api/skills?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch skills (HTTP ${res.status})`);
  }
  const data = await res.json();
  return {
    total: Number(data.total || 0),
    skills: Array.isArray(data.skills) ? data.skills : [],
  };
}

export async function fetchSkillByIdFromD1(id: string): Promise<SkillDetailResponse> {
  const res = await fetch(`/api/skills/${encodeURIComponent(id)}`);
  if (res.status === 404) {
    return { skill: null, related: [] };
  }
  if (!res.ok) {
    throw new Error(`Failed to fetch skill (HTTP ${res.status})`);
  }
  const data = await res.json();
  return {
    skill: data.skill || null,
    related: Array.isArray(data.related) ? data.related : [],
  };
}

export async function checkDuplicateUrlInD1(
  url: string
): Promise<{ exists: boolean; skillName?: string | null; skillId?: string | null }> {
  try {
    const res = await fetch(`/api/check-url?url=${encodeURIComponent(url)}`);
    if (!res.ok) return { exists: false };
    const data = await res.json();
    return { exists: Boolean(data.exists), skillName: data.skillName, skillId: data.skillId };
  } catch {
    return { exists: false };
  }
}
