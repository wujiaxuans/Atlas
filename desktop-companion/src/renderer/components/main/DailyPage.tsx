import { ArrowUp, Plus } from 'lucide-react'

const sessions = [
  { id: 'd1', title: '今天的节奏', time: '14:28', summary: '把学习和办公主线排出优先级。' },
  { id: 'd2', title: 'PRD 讨论记录', time: '11:02', summary: '确认 Mini Dock、主面板和看板之间的关系。' },
  { id: 'd3', title: '临时问题', time: '昨天', summary: '记录一个不进入学习/办公看板的想法。' }
]

export function DailyPage() {
  return (
    <main className="grid min-h-0 flex-1 grid-cols-[260px_1fr]">
      <aside className="border-r border-[var(--line)] bg-[rgba(232,230,223,0.012)] p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="atlas-label">DAILY</div>
            <h2 className="mt-1 text-base text-[var(--ink)]">日常会话</h2>
          </div>
          <button className="grid h-8 w-8 place-items-center rounded-full border border-[var(--line)] text-[var(--ink-3)] hover:border-[var(--accent-line)] hover:text-[var(--accent)]">
            <Plus size={15} strokeWidth={1.5} />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {sessions.map((session, index) => (
            <button
              key={session.id}
              className={[
                'w-full rounded-xl border p-3 text-left',
                index === 0 ? 'atlas-card-active' : 'border-[var(--line)] bg-[rgba(232,230,223,0.024)] hover:border-[var(--line-2)]'
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm text-[var(--ink)]">{session.title}</span>
                <span className="text-[10px] text-[var(--ink-4)]">{session.time}</span>
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--ink-3)]">{session.summary}</p>
            </button>
          ))}
        </div>
      </aside>

      <section className="flex min-h-0 flex-col">
        <div className="border-b border-[var(--line)] px-5 py-4">
          <div className="atlas-label">CHAT</div>
          <h3 className="mt-1 text-lg text-[var(--ink)]">普通对话，不绑定任务</h3>
        </div>

        <div className="atlas-scroll flex-1 space-y-3 overflow-auto p-5">
          <Message who="assistant" text="我会把今天的学习、办公和临时想法分开记录，避免污染看板。" />
          <Message who="user" text="先帮我看项目进度，然后迁移 web 界面到 Electron。" />
          <Message who="assistant" text="已开始迁移。当前目标是让 Electron 先具备和 web 原型一致的操作界面。" />
        </div>

        <div className="border-t border-[var(--line)] p-4">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] p-2">
            <input
              className="min-w-0 flex-1 bg-transparent px-2 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink-4)]"
              placeholder="> 输入消息，或拖入文件作为上下文"
            />
            <button className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-[#07140c]">
              <ArrowUp size={16} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

function Message({ who, text }: { who: 'assistant' | 'user'; text: string }) {
  return (
    <div className={who === 'user' ? 'ml-auto max-w-[72%]' : 'max-w-[72%]'}>
      <div className="mb-1 text-[10px] tracking-[0.12em] text-[var(--ink-4)]">{who === 'user' ? 'YOU' : 'ATLAS'}</div>
      <div className={[
        'rounded-2xl border px-4 py-3 text-sm leading-6',
        who === 'user'
          ? 'border-[var(--line-2)] bg-[rgba(232,230,223,0.045)] text-[var(--ink)]'
          : 'border-[var(--line)] bg-[rgba(232,230,223,0.026)] text-[var(--ink-2)]'
      ].join(' ')}>
        {text}
      </div>
    </div>
  )
}
