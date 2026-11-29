import type { CategoryInfo } from '../types/skill';

export const CATEGORY_CONFIG: Omit<CategoryInfo, 'count' | 'primary_count'>[] = [
  {
    id: 'coding',
    name: 'Coding & Development',
    description:
      'Frontend, backend, refactoring, testing, debugging, code review, architecture, and developer productivity skills.',
    icon: 'Code2',
    subcategories: [
      'Frontend',
      'Backend',
      'Full-stack',
      'React',
      'TypeScript',
      'Python',
      'Testing',
      'Debugging',
      'Code Review',
      'Refactoring',
      'Architecture',
    ],
  },
  {
    id: 'agents',
    name: 'AI & Agents',
    description:
      'Agent frameworks, prompt engineering, multi-agent orchestration, memory, RAG, and skill directories.',
    icon: 'Bot',
    subcategories: [
      'AI Agents',
      'Multi-Agent',
      'Agent Workflows',
      'Prompt Engineering',
      'Memory & RAG',
      'Skill Directories',
    ],
  },
  {
    id: 'mcp',
    name: 'MCP Servers & Tools',
    description:
      'Model Context Protocol (MCP) servers, tool bridges, API connectors, and agent toolkits.',
    icon: 'Plug',
    subcategories: ['MCP Servers', 'Tool Bridges', 'API Connectors', 'Database MCP', 'Browser MCP'],
  },
  {
    id: 'security',
    name: 'Security & Auditing',
    description:
      'Static analysis, vulnerability scanning, smart-contract auditing, skill vetting, and defensive security.',
    icon: 'ShieldCheck',
    subcategories: ['Skill Auditing', 'Vulnerability Scanning', 'AppSec', 'Smart Contract Audit', 'OSINT'],
  },
  {
    id: 'devops',
    name: 'DevOps & Cloud',
    description:
      'Kubernetes, Docker, Terraform, CI/CD, observability, cloud infrastructure, and deployment automation.',
    icon: 'Server',
    subcategories: ['Kubernetes', 'Docker', 'Terraform', 'CI/CD', 'Observability', 'Cloud'],
  },
  {
    id: 'design',
    name: 'UI/UX & Design',
    description:
      'UI design systems, anti-generic layout rules, accessibility, typography, animation, and landing page craft.',
    icon: 'Palette',
    subcategories: ['UI Design', 'UX', 'Design Systems', 'Accessibility', 'Landing Pages', 'Animation', 'Figma'],
  },
  {
    id: 'automation',
    name: 'Automation & Scraping',
    description:
      'Browser automation, web scraping, crawling, workflow automation, and CLI/desktop integrations.',
    icon: 'Workflow',
    subcategories: ['Browser Automation', 'Web Scraping', 'Workflow Automation', 'Integrations', 'CLI'],
  },
  {
    id: 'research',
    name: 'Research & Science',
    description:
      'Deep research, academic papers, data analysis, benchmarks, bioinformatics, and knowledge synthesis.',
    icon: 'Search',
    subcategories: ['Deep Research', 'Academic', 'Data Analysis', 'Science', 'Fact-Checking'],
  },
  {
    id: 'image-video',
    name: 'Image & Video',
    description:
      'Image generation, video editing, Remotion motion graphics, 3D, storyboarding, and visual effects.',
    icon: 'Film',
    subcategories: ['Image Generation', 'Video Generation', 'Video Editing', 'Animation', '3D', 'Remotion'],
  },
  {
    id: 'youtube',
    name: 'YouTube & Content',
    description:
      'Video scripts, storytelling, thumbnails, titles, channel research, Shorts, and creator growth.',
    icon: 'Youtube',
    subcategories: ['YouTube', 'YouTube Shorts', 'Video Scripts', 'Thumbnails', 'Titles', 'Storytelling'],
  },
  {
    id: 'audio-music',
    name: 'Audio & Music',
    description: 'Music generation, voice synthesis, speech-to-text, audio editing, and podcasting.',
    icon: 'Music',
    subcategories: ['Music Generation', 'Voice Generation', 'Transcription', 'Audio Editing', 'Podcasting'],
  },
  {
    id: 'business',
    name: 'Business & Marketing',
    description:
      'SEO, AEO, marketing, copywriting, product management, finance, sales, and e-commerce.',
    icon: 'TrendingUp',
    subcategories: ['SEO', 'Marketing', 'Product Management', 'Finance', 'Sales', 'E-commerce'],
  },
  {
    id: 'productivity',
    name: 'Productivity & Docs',
    description:
      'Planning, technical writing, notes, resumes, personal assistants, and knowledge management.',
    icon: 'CheckSquare',
    subcategories: ['Planning', 'Writing', 'Organization', 'Personal Assistants', 'Knowledge Base'],
  },
  {
    id: 'other',
    name: 'Other',
    description:
      'Experimental, cross-domain, or miscellaneous skills that do not fit a single primary category.',
    icon: 'Layers',
    subcategories: ['Experimental', 'Miscellaneous'],
  },
];
