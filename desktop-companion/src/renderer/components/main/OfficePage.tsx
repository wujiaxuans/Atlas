import { ArrowUp, BriefcaseBusiness, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { WorkflowBoard } from '../tasks/WorkflowBoard'

const officeTabs = ['对话', '任务详情', '阶段分析', '审查'] as const
type OfficeTab = (typeof officeTabs)[number]

export function OfficePage() {
  const [activeTab, setActiveTab] = useState<OfficeTab>('对话')
  const [tasks, setTasks] = useState<WorkspaceTask[]>([])

  useEffect(() => {
    void window.electron?.listWorkspaceTasks().then(setTasks).catch(() => setTasks([]))
  }, [])

  const visibleTasks = tasks.length > 0 ? tasks : [
    {
      id: 'demo',
      title: '完成 P0 静态界面壳',
      status: 'doing' as const,
      nextAction: '迁移 web 原型视觉到 Electron',
      files: 1,
      updatedAt: '现在',
      summary: '当前用于界面预览的 demo 任务。',
      priority: 1,
      aiState: 'ready' as const
    }
  ]

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[270px_1fr]">
      <aside className="border-r border-[var(--line)] bg-[rgba(232,230,223,0.012)] p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="atlas-label">OFFICE</div>
            <h2 className="mt-1 text-base text-[var(--ink)]">任务列表</h2>
          </div>
          <button className="grid h-8 w-8 place-items-center rounded-full border border-[var(--line)] text-[var(--ink-3)] hover:border-[var(--accent-line)] hover:text-[var(--accent)]">
            <Plus size={15} strokeWidth={1.5} />
          </button>
        </div>

        <div className="atlas-scroll mt-4 max-h-[500px] space-y-2 overflow-auto pr-1">
          {visibleTasks.map((task, index) => (
            <button key={task.id} className={`w-full rounded-xl border p-3 text-left ${index === 0 ? 'atlas-card-active' : 'border-[var(--line)] bg-[rgba(232,230,223,0.024)]'}`}>
              <div className="flex items-start gap-2">
                <BriefcaseBusiness size={15} className="mt-0.5 text-[var(--accent)]" strokeWidth={1.5} />
                <div className="min-w-0">
                  <div className="truncate text-sm text-[var(--ink)]">{task.title}</div>
                  <div className="mt-2 flex items-center gap-2 text-[10px] tracking-[0.08em] text-[var(--ink-4)]">
                    <span>{task.status.toUpperCase()}</span>
                    <span>P{task.priority ?? '-'}</span>
                    <span>{task.aiState ?? 'idle'}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--ink-3)]">{task.nextAction || task.summary}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="flex min-h-0 flex-col">
        <div className="flex items-center gap-1 border-b border-[var(--line)] px-3">
          {officeTabs.map((tab) => (
            <button
              key={tab}
              className={[
                'px-4 py-3 text-xs tracking-[0.04em]',
                activeTab === tab
                  ? 'border-b border-[var(--accent)] text-[var(--ink)]'
                  : 'text-[var(--ink-4)] hover:text-[var(--ink-2)]'
              ].join(' ')}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === '对话' && <OfficeChat />}
        {activeTab === '任务详情' && <InfoTab title="任务详情" rows={['目标: 把 /web 的关键界面迁移到 Electron', '工作目录: 由当前 task 的 work_dir 提供', 'Next Action: 完成视觉迁移后运行应用验收']} />}
        {activeTab === '阶段分析' && <PhaseAnalysisTab />}
        {activeTab === '审查' && <InfoTab title="审查" rows={['等待用户提交产出后，Claude 在 Review 段给出具体反馈。', 'P0 先保留审查入口，避免信息架构返工。']} />}
      </section>
    </main>
  )
}

function OfficeChat() {
  return (
    <>
      <div className="atlas-scroll flex-1 space-y-3 overflow-auto p-5">
        <Bubble text="我会把任务目标、阶段分析和审查分开沉淀，避免一个办公任务拆成很多 BOARD 条目。" />
        <Bubble text="当前先迁移界面，再接 P15 创建窗口和 Claude 调用。" align="right" />
      </div>
      <div className="border-t border-[var(--line)] p-4">
        <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] p-2">
          <input className="min-w-0 flex-1 bg-transparent px-2 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink-4)]" placeholder="> 输入办公对话..." />
          <button className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-[#07140c]">
            <ArrowUp size={16} strokeWidth={1.8} />
          </button>
        </div>
        <div className="mt-2 text-[11px] text-[var(--ink-4)]">工作目录: 由当前 task 的 work_dir 提供</div>
      </div>
    </>
  )
}

function PhaseAnalysisTab() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-[var(--line)] px-5 py-4">
        <div className="atlas-label">PHASES</div>
        <p className="mt-1 text-sm text-[var(--ink-3)]">任务看板、阶段拆解和进展监控。</p>
      </div>
      <WorkflowBoard />
    </div>
  )
}

function InfoTab({ title, rows }: { title: string; rows: string[] }) {
  return (
    <div className="atlas-scroll flex-1 overflow-auto p-5">
      <div className="atlas-card p-5">
        <div className="atlas-label">{title}</div>
        <div className="mt-4 space-y-2">
          {rows.map((row) => (
            <div key={row} className="rounded-xl border border-[var(--line)] bg-[rgba(232,230,223,0.022)] px-4 py-3 text-sm text-[var(--ink-2)]">
              {row}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Bubble({ text, align = 'left' }: { text: string; align?: 'left' | 'right' }) {
  return (
    <div className={align === 'right' ? 'ml-auto max-w-[72%]' : 'max-w-[72%]'}>
      <div className="rounded-2xl border border-[var(--line)] bg-[rgba(232,230,223,0.026)] px-4 py-3 text-sm leading-6 text-[var(--ink-2)]">{text}</div>
    </div>
  )
}
