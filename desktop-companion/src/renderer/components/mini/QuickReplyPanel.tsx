import { ArrowUp, PenLine } from 'lucide-react'
import { useUIStore } from '../../store/ui'

export function QuickReplyPanel() {
  const activeNudge = useUIStore((s) => s.activeNudge)
  const openMainView = useUIStore((s) => s.openMainView)
  const setMiniState = useUIStore((s) => s.setMiniState)

  return (
    <div className="flex h-[280px] flex-col p-3">
      <div className="app-drag">
        <div className="atlas-label text-[var(--accent)]">QUICK REPLY</div>
        <div className="mt-2 text-base leading-snug text-[var(--ink)]">{activeNudge.message}</div>
      </div>

      <div className="mt-4 space-y-2">
        {activeNudge.quickReplies.map((reply, index) => (
          <button
            key={reply.label}
            className="flex w-full items-center gap-3 rounded-xl border border-[var(--line)] bg-[rgba(232,230,223,0.026)] px-3 py-2 text-left text-xs text-[var(--ink-2)] hover:border-[var(--accent-line)] hover:bg-[var(--accent-soft)] hover:text-[var(--ink)]"
            onClick={() => setMiniState('thinking')}
            title={reply.value}
          >
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[var(--line)] text-[10px] text-[var(--accent)]">
              {index + 1}
            </span>
            {reply.label}
          </button>
        ))}
      </div>

      <button
        className="mt-auto flex items-center justify-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--accent)] px-3 py-2 text-xs tracking-[0.08em] text-[#07140c] hover:opacity-90"
        onClick={() => openMainView('daily')}
      >
        <PenLine size={14} strokeWidth={1.5} />
        CUSTOM
        <ArrowUp size={14} strokeWidth={1.5} />
      </button>
    </div>
  )
}
