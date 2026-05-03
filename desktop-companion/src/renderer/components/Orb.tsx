/** Orb 悬浮球组件 - 可拖拽 + 屏幕边缘吸附 */
/** 尺寸: 48×48, 点击展开为 InfoCard */

// 动画库,用于 hover/拖拽时的缩放动画
import { motion } from 'framer-motion'
// React hooks: 状态、引用、回调优化
import { useState, useRef, useCallback, useEffect } from 'react'
// 拖拽阈值:移动超过此距离才算拖拽,否则视为点击
const DRAG_THRESHOLD = 5

export function Orb() {
  // 调试:确认组件渲染
  useEffect(() => {
    console.log('[Orb] Component rendered')
    return () => console.log('[Orb] Component unmounted')
  }, [])
  // hover 状态,用于放大动画
  const [isHovered, setIsHovered] = useState(false)
  // 拖拽参考点:记录起始鼠标位置和窗口位置
  const dragRef = useRef<{ startX: number; startY: number; windowX: number; windowY: number; moved: boolean } | null>(null)
  // 鼠标按下:记录起始位置,不立即设置拖拽状态
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return // 只响应左键
    e.preventDefault()
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      windowX: 0,
      windowY: 0,
      moved: false  // 标记是否真正移动了
    }
    // 获取当前窗口位置(异步)
    window.electron?.getPosition().then((pos) => {
      if (dragRef.current) {
        dragRef.current.windowX = pos.x
        dragRef.current.windowY = pos.y
      }
    })
  }, [])

  // 鼠标移动:计算位移,超过阈值才算拖拽
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    // 超过阈值才算拖拽
    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
      dragRef.current.moved = true
      const newX = dragRef.current.windowX + dx
      const newY = dragRef.current.windowY + dy
      window.electron?.setPosition(newX, newY)
    }
  }, [])

  // 鼠标释放:清理参考点
  const handleMouseUp = useCallback(() => {
    dragRef.current = null
  }, [])

  // 点击:只有在没有移动时才切换状态
  const handleClick = useCallback(() => {
    console.log('[Orb] handleClick triggered, moved:', dragRef.current?.moved)
    if (dragRef.current?.moved) return  // 有移动,不触发点击
    console.log('[Orb] Calling setInfoCard')
    void window.electron?.setInfoCard()
  }, [])

  // 鼠标离开时清理
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      dragRef.current = null
    }
    window.addEventListener('mouseup', handleGlobalMouseUp)
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp)
  }, [])

  return (
    <div
      className="orb-container cursor-pointer select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false)
        dragRef.current = null
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleClick}
      style={{ position: 'relative', width: 48, height: 48 }}
    >
      {/* 发光效果:绿色光晕,hover 时放大 */}
      <motion.div
        className="absolute inset-0 rounded-full bg-green-400/30 blur-md"
        animate={{ scale: isHovered ? 1.3 : 1, opacity: isHovered ? 0.8 : 0.5 }}
        transition={{ duration: 0.2 }}
      />
      {/* Orb 主体:绿色渐变圆球,hover 时放大1.1 */}
      <motion.div
        className="orb w-full h-full rounded-full backdrop-blur-xl bg-gradient-to-br from-green-400 to-green-600 border border-white/30 shadow-lg"
        animate={{ scale: isHovered ? 1.1 : 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        style={{
          background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
          boxShadow: '0 4px 20px rgba(34, 197, 94, 0.4), inset 0 1px 2px rgba(255,255,255,0.3)'
        }}
      >
        {/* 高光:顶部白色渐变,增强立体感 */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'linear-gradient(to top, transparent 60%, rgba(255,255,255,0.25) 100%)'
          }}
        />
      </motion.div>
    </div>
  )
}
