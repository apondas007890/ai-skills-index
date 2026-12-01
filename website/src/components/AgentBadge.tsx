const AGENT_DOT: Record<string, string> = {
  'claude-code': 'bg-orange-500',
  'gemini-cli': 'bg-blue-500',
  codex: 'bg-emerald-500',
  cursor: 'bg-violet-500',
  'github-copilot': 'bg-sky-500',
  windsurf: 'bg-cyan-500',
  cline: 'bg-amber-500',
  opencode: 'bg-teal-500',
  kiro: 'bg-rose-500',
  antigravity: 'bg-indigo-500',
  'roo-code': 'bg-fuchsia-500',
  aider: 'bg-lime-500',
};

export function AgentBadge({
  agent,
  compact = false,
}: {
  agent: string;
  compact?: boolean;
}) {
  const dot = AGENT_DOT[agent] || 'bg-zinc-400';
  return (
    <span
      title={`Compatible with ${agent}`}
      className={
        compact
          ? 'inline-flex items-center gap-1.5 rounded-full border border-zinc-200/70 bg-zinc-100/70 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700/70 dark:bg-zinc-800/70 dark:text-zinc-300'
          : 'inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-100/80 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-300'
      }
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      <span>{agent}</span>
    </span>
  );
}
