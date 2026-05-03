import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { TaskCard } from './TaskCard'

const columns = [
  { id: 'todo', title: '待开始' },
  { id: 'doing', title: '进行中' },
  { id: 'done', title: '已完成' }
] as const

export function WorkflowBoard() {
  const [tasks, setTasks] = useState<WorkspaceTask[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    void window.electron
      ?.listWorkspaceTasks()
      .then(setTasks)
      .catch(() => setError('读取任务失败'))
  }, [])

  return (
    <main className="min-h-0 flex-1 p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="atlas-label">BOARD</div>
          <h2 className="mt-1 text-base text-[var(--ink)]">工作流看板</h2>
        </div>
        <button className="flex items-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--accent)]">
          <Plus size={14} strokeWidth={1.5} />
          NEW
        </button>
      </div>

      <div className="grid h-[calc(100%-58px)] grid-cols-3 gap-3">
        {columns.map((column) => {
          const columnTasks = tasks.filter((task) => task.status === column.id)

          return (
            <section key={column.id} className="min-h-0 rounded-2xl border border-[var(--line)] bg-[rgba(232,230,223,0.018)] p-3">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm text-[var(--ink)]">{column.title}</h3>
                <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-[10px] text-[var(--ink-4)]">{columnTasks.length}</span>
              </div>
              <div className="atlas-scroll space-y-3 overflow-auto pr-1">
                {error && <div className="rounded-xl border border-[rgba(196,106,106,0.35)] bg-[rgba(196,106,106,0.08)] p-3 text-xs text-[var(--danger)]">{error}</div>}
                {!error && columnTasks.length === 0 && (
                  <div className="rounded-xl border border-[var(--line)] p-3 text-xs text-[var(--ink-4)]">暂无任务</div>
                )}
                {columnTasks.map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </main>
  )
}
