/** ChatPanel 对话面板组件 - 720×720 */
/** 左侧会话列表,右侧对话区,支持流式对话和工具调用卡片 */

// 动画库,用于进入/退出动画
import { motion } from 'framer-motion'
export function ChatPanel() {
  return (
    // motion.div:固定尺寸 720×720,居中显示
    <motion.div
      className="rounded-2xl backdrop-blur-xl bg-white/50 border border-white/30 shadow-lg flex"
      style={{ width: 720, height: 720 }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
    >
      {/* 左侧会话列表:宽度 192px */}
      <div className="w-48 border-r border-white/20 p-3">
        <div className="text-xs text-gray-500 mb-2">会话列表</div>
        <div className="space-y-2">
          {/* 当前会话:高亮显示 */}
          <div className="p-2 rounded bg-white/30 text-sm text-gray-700">当前会话</div>
          {/* 历史会话:占位 */}
          <div className="p-2 rounded hover:bg-white/20 text-sm text-gray-500">历史会话占位</div>
        </div>
      </div>

      {/* 右侧对话区 */}
      <div className="flex-1 flex flex-col">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/20">
          <span className="text-sm font-medium text-gray-700">对话面板</span>
          {/* 折叠按钮:切换到 InfoCard */}
          <button
            onClick={() => window.electron?.setInfoCard()}
            className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-white/20"
          >
            折叠
          </button>
        </div>

        {/* 对话内容区:消息列表 */}
        <div className="flex-1 p-4 overflow-auto">
          <div className="space-y-3">
            {/* 占位消息 */}
            <div className="p-3 rounded-lg bg-gray-100/80 text-sm text-gray-700">
              ChatPanel 对话面板占位内容
            </div>
            <div className="p-3 rounded-lg bg-blue-100/80 text-sm text-gray-700 ml-8">
              消息和工具调用卡片将在此显示...
            </div>
          </div>
        </div>

        {/* 底部输入区 */}
        <div className="px-4 py-3 border-t border-white/20">
          <div className="flex gap-2">
            {/* 输入框 */}
            <input
              type="text"
              placeholder="输入消息..."
              className="flex-1 px-3 py-2 rounded-lg bg-white/30 border border-white/30 text-sm focus:outline-none focus:border-blue-300"
            />
            {/* 发送按钮 */}
            <button
              className="px-4 py-2 rounded-lg bg-blue-500/80 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
            >
              发送
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
