import { BookOpen, BriefcaseBusiness, Coffee, Folder, Settings } from 'lucide-react'
import type { ReactNode } from 'react'
import type { MainView } from '../../store/ui'
import { useUIStore } from '../../store/ui'

const navItems: Array<{ id: MainView; label: string; icon: ReactNode }> = [
  { id: 'daily', label: '日常', icon: <Coffee size={17} strokeWidth={1.5} /> },
  { id: 'files', label: '文件', icon: <Folder size={17} strokeWidth={1.5} /> },
  { id: 'learn', label: '学习', icon: <BookOpen size={17} strokeWidth={1.5} /> },
  { id: 'office', label: '办公', icon: <BriefcaseBusiness size={17} strokeWidth={1.5} /> },
  { id: 'settings', label: '设置', icon: <Settings size={17} strokeWidth={1.5} /> }
]

export function SideNav() {
  const mainView = useUIStore((s) => s.mainView)
  const setMainView = useUIStore((s) => s.setMainView)

  return (
    <aside className="atlas-content flex w-[68px] shrink-0 flex-col items-center gap-2 border-r border-[var(--line)] bg-[rgba(232,230,223,0.012)] py-4">
      <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[11px] tracking-[0.1em] text-[var(--accent)]">
        AT
      </div>
      {navItems.map((item) => (
        <button
          key={item.id}
          className={[
            'grid h-11 w-11 place-items-center rounded-xl border text-[var(--ink-3)] transition-colors',
            mainView === item.id
              ? 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--ink)]'
              : 'border-transparent hover:border-[var(--line)] hover:bg-[rgba(232,230,223,0.03)] hover:text-[var(--ink)]'
          ].join(' ')}
          onClick={() => setMainView(item.id)}
          title={item.label}
        >
          {item.icon}
        </button>
      ))}
    </aside>
  )
}
