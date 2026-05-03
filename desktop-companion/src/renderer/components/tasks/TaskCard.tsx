interface TaskCardProps {
  task: WorkspaceTask
}

export function TaskCard({ task }: TaskCardProps) {
  return (
    <button className="w-full rounded-xl border border-[var(--line)] bg-[rgba(232,230,223,0.024)] p-3 text-left hover:border-[var(--accent-line)] hover:bg-[var(--accent-soft)]">
      <div className="text-sm leading-snug text-[var(--ink)]">{task.title}</div>
      <div className="mt-2 text-xs text-[var(--accent)]">下一步: {task.nextAction || '-'}</div>
      <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--ink-3)]">{task.summary}</p>
      <div className="mt-3 flex items-center justify-between text-[10px] tracking-[0.08em] text-[var(--ink-4)]">
        <span>{task.files} FILE</span>
        <span>{task.updatedAt}</span>
      </div>
    </button>
  )
}
