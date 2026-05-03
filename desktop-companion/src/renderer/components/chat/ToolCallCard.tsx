export function ToolCallCard() {
  return (
    <div className="max-w-[78%] rounded-2xl border border-orange-200 bg-orange-50 p-3 text-sm text-orange-950">
      <div className="flex items-center justify-between">
        <span className="font-semibold">工具调用占位</span>
        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs">Read</span>
      </div>
      <p className="mt-2 text-xs leading-5 text-orange-900/80">
        后续接入 Claude Agent SDK 后,这里会展示 WebSearch、Read、Write 等工具调用输入和结果。
      </p>
    </div>
  )
}
