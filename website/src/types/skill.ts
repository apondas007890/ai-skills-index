export type SkillStatus =
  | 'excellent'
  | 'good'
  | 'promising'
  | 'experimental'
  | 'neutral'
  | 'needs-review'
  | 'bad'
  | 'risky'
  | 'archived';

export type SecurityLevel = 'verified' | 'unverified' | 'caution' | 'risky';

export type SourceType =
  | 'github'
  | 'website'
  | 'docs'
  | 'blog'
  | 'directory'
  | 'social'
  | 'other';

export type ResourceType =
  | 'Agent Skill'
  | 'MCP Server'
  | 'CLI Tool'
  | 'Web Application'
  | 'API'
  | 'Library'
  | 'Framework'
  | 'IDE Extension'
  | 'Workflow'
  | 'Template'
  | 'Agent Platform'
  | 'Directory'
  | 'Other';

export type CompatibilityEvidence =
  | 'tested'
  | 'officially_supported'
  | 'declared_by_author'
  | 'format_compatible'
  | 'unknown'
  | 'not_applicable';

export type AgentRelation =
  | 'runs_inside'
  | 'connects_via_mcp'
  | 'format_compatible'
  | 'inspects_files_for'
  | 'unknown'
  | 'not_applicable';

export interface AgentCompatibility {
  agent: string;
  evidence: CompatibilityEvidence;
  relation: AgentRelation;
}

export interface Skill {
  id: string;
  name: string;
  source: string;
  author: string;
  primary_category: string;
  categories: string[];
  tags: string[];
  compatible_agents: string[];
  status: SkillStatus;
  quality: number;
  security: SecurityLevel;
  added: string;
  last_reviewed: string;
  source_type: SourceType;
  license: string;
  stars: number | null;
  last_pushed: string;
  install_command: string;
  tested: boolean;
  featured: boolean;
  file_path: string;
  description: string;
  what_it_does: string;
  best_for: string[];
  verdict: string;
  limitations: string[];
  risk: string;
  installation: string;
  notes: string;
  related_skills: string[];
  match_reason?: string;
  related_reason?: string;
  primary_resource_type?: string;
  resource_types?: string[];
  primary_capability?: string;
  work_areas?: string[];
  environments?: string[];
  access_methods?: string[];
  usage_model?: string;
  model_compatibility?: string;
  agent_compatibility?: AgentCompatibility[];
}

export interface CategoryInfo {
  id: string;
  name: string;
  description: string;
  icon: string;
  subcategories: string[];
  count: number;
  primary_count: number;
}

export interface TagInfo {
  tag: string;
  count: number;
}
