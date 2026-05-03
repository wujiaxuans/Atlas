/** InfoCard 信息卡组件 - 320×480 */
/** 显示当前 session 信息,可展开为 ChatPanel */

// 动画库,用于进入/退出动画
import { motion } from 'framer-motion'
export function InfoCard() {
  return (
    // motion.div:固定尺寸 320×480,居中显示
    <motion.div
      className="rounded-2xl backdrop-blur-xl bg-white/50 border border-white/30 shadow-lg flex flex-col"
      style={{ width: 320, height: 480 }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
    >
      {/* 顶部标题栏 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/20">
        <span className="text-sm font-medium text-gray-700">Desktop Companion</span>
        {/* 收起按钮:切换到 Orb */}
        <button
          onClick={() => window.electron?.setOrb()}
          className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-white/20"
        >
          收起
        </button>
      </div>

      {/* 内容区:当前 session 信息占位 */}
      <div className="flex-1 p-4 text-gray-600 text-sm">
        <p className="mb-4">InfoCard 信息卡占位内容</p>
        <p>当前 session 信息将在此显示...</p>
      </div>

      {/* 底部操作栏 */}
      <div className="px-4 py-3 border-t border-white/20">
        {/* 展开按钮:切换到 ChatPanel */}
        <button
          onClick={() => window.electron?.setChatPanel()}
          className="w-full py-2 rounded-lg bg-blue-500/80 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
        >
          展开
        </button>
      </div>
    </motion.div>
  )
}
