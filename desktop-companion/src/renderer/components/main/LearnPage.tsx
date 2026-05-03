import { ArrowUp, BookOpen, Plus } from 'lucide-react'
import { useState } from 'react'

const learnTabs = ['对话', '学习详情', '学习计划', 'Quiz', '复盘'] as const
type LearnTab = (typeof learnTabs)[number]

const items = [
  { title: '哈希冲突处理', status: 'doing', priority: 'P1', summary: '继续推进开放寻址和链地址法对比。' },
  { title: '数据结构复习', status: 'todo', priority: 'P2', summary: '等待 Atlas 生成第一组章节。' }
]

export function LearnPage() {
  const [activeTab, setActiveTab] = useState<LearnTab>('对话')

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[250px_1fr]">
      <aside className="border-r border-[var(--line)] bg-[rgba(232,230,223,0.012)] p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="atlas-label">LEARNING</div>
            <h2 className="mt-1 text-base text-[var(--ink)]">学习项</h2>
          </div>
          <button className="grid h-8 w-8 place-items-center rounded-full border border-[var(--line)] text-[var(--ink-3)] hover:border-[var(--accent-line)] hover:text-[var(--accent)]">
            <Plus size={15} strokeWidth={1.5} />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {items.map((item, index) => (
            <button key={item.title} className={`w-full rounded-xl border p-3 text-left ${index === 0 ? 'atlas-card-active' : 'border-[var(--line)] bg-[rgba(232,230,223,0.024)]'}`}>
              <div className="flex items-start gap-2">
                <BookOpen size={15} className="mt-0.5 text-[var(--accent)]" strokeWidth={1.5} />
                <div className="min-w-0">
                  <div className="truncate text-sm text-[var(--ink)]">{item.title}</div>
                  <div className="mt-2 flex items-center gap-2 text-[10px] tracking-[0.08em] text-[var(--ink-4)]">
                    <span>{item.status.toUpperCase()}</span>
                    <span>{item.priority}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--ink-3)]">{item.summary}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="flex min-h-0 flex-col">
        <div className="flex items-center gap-1 border-b border-[var(--line)] px-3">
          {learnTabs.map((tab) => (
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

        {activeTab === '对话' && <LearnChat />}
        {activeTab === '学习详情' && <InfoTab title="学习详情" items={['目标: 能独立解释哈希冲突的发生原因', '掌握点: 链地址法、开放寻址、负载因子', 'Next Action: 用一个例子手推插入过程']} />}
        {activeTab === '学习计划' && <InfoTab title="学习计划" items={['01 / 建立概念边界', '02 / 对比两种冲突处理策略', '03 / 5 张闪卡抽查']} />}
        {activeTab === 'Quiz' && <InfoTab title="Quiz" items={['什么情况下开放寻址会明显退化？', '链地址法的空间开销来自哪里？', '负载因子为什么会影响查询性能？']} />}
        {activeTab === '复盘' && <InfoTab title="复盘" items={['完成后记录答错点', '更新 review_round', '写入 next_review_date']} />}
      </section>
    </main>
  )
}

function LearnChat() {
  return (
    <>
      <div className="atlas-scroll flex-1 space-y-3 overflow-auto p-5">
        <Bubble who="assistant" text="我们先把哈希冲突的两个处理方向拆开：链地址法偏空间换稳定，开放寻址偏缓存局部性。" />
        <Bubble who="user" text="先用例子讲，后面再抽查。" />
      </div>
      <Composer placeholder="> 输入学习对话..." />
    </>
  )
}

function InfoTab({ title, items: rows }: { title: string; items: string[] }) {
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

function Bubble({ who, text }: { who: 'assistant' | 'user'; text: string }) {
  return (
    <div className={who === 'user' ? 'ml-auto max-w-[72%]' : 'max-w-[72%]'}>
      <div className="rounded-2xl border border-[var(--line)] bg-[rgba(232,230,223,0.026)] px-4 py-3 text-sm leading-6 text-[var(--ink-2)]">{text}</div>
    </div>
  )
}

function Composer({ placeholder }: { placeholder: string }) {
  return (
    <div className="border-t border-[var(--line)] p-4">
      <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] p-2">
        <input className="min-w-0 flex-1 bg-transparent px-2 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink-4)]" placeholder={placeholder} />
        <button className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-[#07140c]">
          <ArrowUp size={16} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  )
}
