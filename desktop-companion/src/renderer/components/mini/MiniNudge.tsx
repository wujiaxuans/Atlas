import { MessageCircle, X } from 'lucide-react'
import { useUIStore } from '../../store/ui'

export function MiniNudge() {
  const activeNudge = useUIStore((s) => s.activeNudge)
  const ignoreNudge = useUIStore((s) => s.ignoreNudge)
  const showQuickReplies = useUIStore((s) => s.showQuickReplies)

  return (
    <div className="flex h-[280px] flex-col p-3">
      <div className="app-drag flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent-glow)]" />
          <span className="atlas-label text-[var(--accent)]">CLAUDE</span>
        </div>
        <button
          className="grid h-7 w-7 place-items-center rounded-full border border-[var(--line)] text-[var(--ink-3)] hover:text-[var(--ink)]"
          onClick={ignoreNudge}
          title="忽略"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>

      <button
        className="mt-4 flex flex-1 flex-col justify-between rounded-2xl border border-[var(--accent-line)] bg-[var(--accent-soft)] p-4 text-left hover:bg-[rgba(124,255,178,0.12)]"
        onClick={showQuickReplies}
      >
        <MessageCircle size={22} className="text-[var(--accent)]" strokeWidth={1.5} />
        <span className="text-lg leading-snug text-[var(--ink)]">{activeNudge.message}</span>
        <span className="atlas-label">CLICK TO REPLY</span>
      </button>

      <button
        className="mt-3 rounded-full border border-[var(--line)] px-3 py-2 text-xs tracking-[0.08em] text-[var(--ink-3)] hover:border-[var(--line-2)] hover:text-[var(--ink)]"
        onClick={ignoreNudge}
      >
        IGNORE
      </button>
    </div>
  )
}
