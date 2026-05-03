import { mockMessages } from '../../data/mock'
import { ToolCallCard } from './ToolCallCard'

export function ChatView() {
  return (
    <main className="flex min-h-0 flex-1">
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-slate-200 bg-white/50 px-4 py-3">
          <div className="text-sm font-semibold">Claude 对话</div>
          <div className="mt-1 text-xs text-slate-500">P0 阶段先展示静态消息和工具卡片</div>
        </div>

        <div className="flex-1 space-y-3 overflow-auto p-4">
          {mockMessages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={[
                'max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-6',
                message.role === 'assistant'
                  ? 'border border-slate-200 bg-white text-slate-700'
                  : 'ml-auto bg-blue-600 text-white'
              ].join(' ')}
            >
              {message.text}
            </div>
          ))}
          <ToolCallCard />
        </div>

        <div className="border-t border-slate-200 bg-white/60 p-3">
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-300"
              placeholder="输入消息,或拖入文件作为上下文"
            />
            <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              发送
            </button>
          </div>
        </div>
      </section>

      <aside className="w-72 border-l border-slate-200 bg-white/40 p-4">
        <div className="text-sm font-semibold">当前上下文</div>
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
          <div className="text-xs text-slate-500">关联文件</div>
          <div className="mt-1 text-sm font-medium">PRD.md</div>
        </div>
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
          <div className="text-xs text-slate-500">关联任务</div>
          <div className="mt-1 text-sm font-medium">完成 P0 静态界面壳</div>
        </div>
      </aside>
    </main>
  )
}
