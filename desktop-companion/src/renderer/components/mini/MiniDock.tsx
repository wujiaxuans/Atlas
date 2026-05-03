import { motion } from 'framer-motion'
import {
  ArrowUp,
  BookOpen,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Folder,
  LayoutDashboard,
  Maximize2,
  Minimize2,
  PanelsTopLeft,
  Settings as SettingsIcon,
  Sparkles,
  X as XIcon
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import avatarIp from '../../assets/picture-ip-avatar.png'
import sittingIp from '../../assets/picture-ip-sitting.png'
import thinkingIp from '../../assets/picture-ip-thinking.png'
import workingIp from '../../assets/picture-ip-working.png'
import bubbleThinkingImg from '../../assets/bubble-thinking1.png'
import bubbleStopImg from '../../assets/bubble-stop1.png'
import { useUIStore } from '../../store/ui'
import type { DockMode } from '../../store/ui'

type ModeKind = 'DAY' | 'LRN' | 'WRK' | 'AI' | 'DND'
type TodayKind = 'level-1' | 'level-2' | 'level-3' | 'level-4' | 'level-5'

const mdPages = [
  { kind: 'one', entries: [{ key: 'files', label: 'FILES', iconKey: 'folder' }] },
  {
    kind: 'two',
    entries: [
      { key: 'learn', label: 'LEARN', iconKey: 'book' },
      { key: 'learn-board', label: 'BOARD', iconKey: 'panels' }
    ]
  },
  {
    kind: 'two',
    entries: [
      { key: 'office', label: 'OFFICE', iconKey: 'briefcase' },
      { key: 'office-board', label: 'BOARD', iconKey: 'dashboard' }
    ]
  },
  { kind: 'one', entries: [{ key: 'settings', label: 'SETTINGS', iconKey: 'settings' }] }
] as const

export function MiniDock() {
  const miniState = useUIStore((s) => s.miniState)
  const setMiniState = useUIStore((s) => s.setMiniState)
  const dockMode = useUIStore((s) => s.dockMode)
  const openMainView = useUIStore((s) => s.openMainView)
  const beginDockMode = useUIStore((s) => s.beginDockMode)
  const attachQuickSession = useUIStore((s) => s.attachQuickSession)
  const quickSession = useUIStore((s) => s.quickSession)
  const activeNudge = useUIStore((s) => s.activeNudge)
  const ignoreNudge = useUIStore((s) => s.ignoreNudge)
  const hideTimerRef = useRef<number | null>(null)
  const suppressExpandUntilRef = useRef(0)
  const [idlePage, setIdlePage] = useState(0)
  const [isHidden, setIsHidden] = useState(false)
  const [hiddenEdge, setHiddenEdge] = useState<'left' | 'right'>('right')
  const [dailyMessage, setDailyMessage] = useState('')
  const [dailySession, setDailySession] = useState<WorkspaceSession | null>(null)

  useEffect(() => {
    if (isHidden) return
    void window.electron?.setMiniDockSize(miniState === 'quick_session' ? 'quick-session' : 'default')
  }, [isHidden, miniState])

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const restoreMiniDock = useCallback(() => {
    clearHideTimer()
    const expand = window.electron?.setMiniDock()
    if (expand) {
      void expand.finally(() => setIsHidden(false))
      return
    }
    setIsHidden(false)
  }, [clearHideTimer])

  const handleMouseLeave = useCallback(() => {
    if (miniState !== 'idle') return

    clearHideTimer()
    hideTimerRef.current = window.setTimeout(() => {
      suppressExpandUntilRef.current = Date.now() + 350
      void window.electron?.hideMiniDockIfNearEdge().then((result) => {
        if (result.hidden && result.edge) {
          setHiddenEdge(result.edge)
          setIsHidden(true)
        }
      })
      hideTimerRef.current = null
    }, 450)
  }, [clearHideTimer, miniState])

  useEffect(() => {
    return window.electron?.onMiniDockHidden?.((result) => {
      if (result.hidden && result.edge) {
        suppressExpandUntilRef.current = Date.now() + 350
        setHiddenEdge(result.edge)
        setIsHidden(true)
      }
    })
  }, [])

  function openEntry(key: string) {
    if (key === 'files') void window.electron?.openOverlayWindow('mini-files')
    if (key === 'learn') void beginDockMode('learn')
    if (key === 'learn-board') void window.electron?.openOverlayWindow('learn-board')
    if (key === 'office') void beginDockMode('office')
    if (key === 'office-board') void window.electron?.openOverlayWindow('office-board')
    if (key === 'settings') void openMainView('settings')
  }

  async function attachDroppedCard(card: { id: string; kind: 'learn' | 'office'; title: string }) {
    const boardKind: WorkspaceBoardKind = card.kind === 'learn' ? 'learning' : 'work'
    try {
      await window.electron?.updateWorkspaceBoardItem(boardKind, card.id, { status: 'doing' })
    } catch {
      // Quick session can still attach even if an older board row was already moved.
    }

    const lookupKind = card.kind === 'learn' ? 'learn' : 'office'
    try {
      const timeline = await window.electron?.readSessionTimeline({ kind: lookupKind, parentId: card.id })
      attachQuickSession({
        kind: card.kind,
        title: card.title,
        parentId: card.id,
        sessionId: timeline?.session?.id,
        sessionFile: timeline?.session?.file,
        itemSummary: timeline?.session?.summary,
        messages: timeline?.session
          ? timeline.messages.map((message) => ({ role: message.role, text: message.text }))
          : [{ role: 'assistant', text: '先在主面板生成/打开内容，再从 MiniDock 继续。' }]
      })
    } catch {
      attachQuickSession({
        kind: card.kind,
        title: card.title,
        parentId: card.id,
        messages: [{ role: 'assistant', text: '读取 session 失败，请回主面板确认内容状态。' }]
      })
    }
  }

  async function sendDailyMessage(message: string) {
    const text = message.trim()
    if (!text) return

    setDailyMessage('')
    setMiniState('thinking')

    try {
      const daily = await window.electron?.createDailySession({ message: text })
      setDailySession(daily?.session ?? null)
      const result = window.electron
        ? await window.electron.sendClaudeMessage({
          kind: 'daily',
          message: text,
          sessionId: daily?.session.id,
          sessionFile: daily?.session.file
        })
        : { ok: true, text: '浏览器预览模式不会调用 Claude CLI。' }
      setDailyMessage(result.text || '已创建日常会话。')
    } catch {
      setDailyMessage('Claude 调用失败，请检查设置里的 CLI 配置。')
    } finally {
      setMiniState('message')
    }
  }

  if (isHidden) {
    const ModeIcon = dockMode === 'learn' ? BookOpen : dockMode === 'office' ? BriefcaseBusiness : Coffee
    const ExpandIcon = hiddenEdge === 'left' ? ChevronRight : ChevronLeft
    return (
      <motion.div
        className={`mini-dock-hidden-surface grid h-[196px] w-[64px] place-items-center bg-transparent ${hiddenEdge}`}
        initial={{ opacity: 0.8 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.12 }}
      >
        <div className="dock strip app-drag">
          <button className="dock-dnd on app-no-drag" aria-label="DND" onClick={() => setMiniState('muted')} />
          <div className="dock-mode">
            <ModeIcon size={16} strokeWidth={1.5} />
          </div>
          <div className="dock-divider" />
          <button className={`dock-icon app-no-drag ${dockMode === 'daily' ? 'active' : ''}`} onClick={() => openEntry('files')} title="files">
            <Folder size={15} strokeWidth={1.5} />
          </button>
          <button className={`dock-icon app-no-drag ${dockMode === 'learn' ? 'active' : ''}`} onClick={() => openEntry('learn-board')} title="learn-board">
            <PanelsTopLeft size={15} strokeWidth={1.5} />
          </button>
          <button className={`dock-icon app-no-drag ${dockMode === 'office' ? 'active' : ''}`} onClick={() => openEntry('office-board')} title="office-board">
            <LayoutDashboard size={15} strokeWidth={1.5} />
          </button>
          <button className="dock-expand app-no-drag" aria-label="展开 MiniDock" onClick={restoreMiniDock}>
            <ExpandIcon size={14} strokeWidth={1.5} />
          </button>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className={`mini-dock-window-surface grid place-items-center ${miniState === 'quick_session' ? 'is-large h-[500px] w-[380px]' : 'h-[280px] w-[236px]'}`}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.16 }}
    >
      {miniState === 'message' && (
        <DockCardMessage
          text={dailyMessage || activeNudge.message}
          primary={dailyMessage ? '继续聊' : activeNudge.quickReplies[0]?.label}
          secondary={dailyMessage ? '忽略' : activeNudge.quickReplies[1]?.label}
          dockMode={dailyMessage ? 'daily' : dockMode}
          muted={false}
          todayStatus={dailyMessage ? '刚回复' : '小忙'}
          todayLevel={dailyMessage ? 2 : 3}
          onIgnore={() => {
            setDailyMessage('')
            ignoreNudge()
          }}
          onPrimary={dailyMessage ? () => attachQuickSession({
            kind: 'daily',
            mode: 'dialogue',
            title: '日常会话',
            sessionId: dailySession?.id,
            sessionFile: dailySession?.file,
            messages: [{ role: 'assistant', text: dailyMessage }]
          }) : () => { void beginDockMode('learn') }}
          onSecondary={dailyMessage ? () => {
            setDailyMessage('')
            ignoreNudge()
          } : () => {
            setMiniState('thinking')
            window.setTimeout(() => setMiniState('idle'), 520)
          }}
          onCustom={dailyMessage ? () => attachQuickSession({
            kind: 'daily',
            mode: 'dialogue',
            title: '日常会话',
            sessionId: dailySession?.id,
            sessionFile: dailySession?.file,
            messages: [{ role: 'assistant', text: dailyMessage }]
          }) : () => attachQuickSession({
            kind: dockMode === 'office' ? 'office' : 'learn',
            mode: 'dialogue',
            title: '自定义回复',
            messages: [{ role: 'assistant', text: activeNudge.message }]
          })}
        />
      )}
      {miniState === 'quickReply' && (
        <DockCardMessage
          text={activeNudge.message}
          primary={activeNudge.quickReplies[0]?.label}
          secondary={activeNudge.quickReplies[1]?.label}
          dockMode={dockMode}
          muted={false}
          todayStatus="处理中"
          todayLevel={3}
          onIgnore={ignoreNudge}
          onPrimary={() => setMiniState('thinking')}
          onSecondary={ignoreNudge}
          onCustom={() => openMainView('daily')}
        />
      )}
      {miniState === 'thinking' && <DockCardThinking onOpenMain={() => openMainView('daily')} />}
      {miniState === 'drag_wait' && (
        <DockCardDrag
          dockMode={dockMode}
          onOpenMain={() => openMainView(dockMode === 'office' ? 'office' : 'learn')}
          onCancel={() => setMiniState('idle')}
          onTaskDrop={(card) => void attachDroppedCard(card)}
        />
      )}
      {miniState === 'quick_session' && (
        quickSession?.mode === 'flashcard' ? (
          <DockCardFlashcard
            dockMode={quickSession.kind}
            title={quickSession.title}
            parentId={quickSession.parentId}
            onOpenMain={() => openMainView('learn')}
            onClose={ignoreNudge}
          />
        ) : (
          <DockCardQuickSession
            dockMode={quickSession?.kind ?? dockMode}
            title={quickSession?.title}
            parentId={quickSession?.parentId}
            sessionId={quickSession?.sessionId}
            sessionFile={quickSession?.sessionFile}
            itemSummary={quickSession?.itemSummary}
            messages={quickSession?.messages}
            onOpenFlashcard={quickSession?.kind === 'learn' && quickSession.parentId ? () => attachQuickSession({
              ...quickSession,
              mode: 'flashcard',
              messages: []
            }) : undefined}
            onOpenMain={() => openMainView((quickSession?.kind ?? dockMode) === 'office' ? 'office' : (quickSession?.kind ?? dockMode) === 'learn' ? 'learn' : 'daily')}
            onClose={ignoreNudge}
          />
        )
      )}
      {miniState === 'muted' && (
        <DockCardMuted
          dockMode={dockMode}
          onToggleMuted={() => setMiniState('idle')}
        />
      )}
      {miniState === 'idle' && (
        <DockCardIdle
          idlePage={idlePage}
          onIdlePageChange={setIdlePage}
          onIconClick={openEntry}
          onOpenMain={() => openMainView('daily')}
          onChatSend={(message) => void sendDailyMessage(message)}
          onToggleMuted={() => setMiniState('muted')}
          muted={false}
        />
      )}
    </motion.div>
  )
}

function MDTopbar({
  mode = 'DAY',
  today,
  todayKind = 'level-1',
  dndOn = false,
  onDndToggle,
  onExpand,
  toolVariant = 'expand'
}: {
  mode?: ModeKind
  today: string
  todayKind?: TodayKind
  dndOn?: boolean
  onDndToggle?: () => void
  onExpand?: () => void
  toolVariant?: 'expand' | 'shrink'
}) {
  const Icon = mode === 'LRN' ? BookOpen : mode === 'WRK' ? BriefcaseBusiness : mode === 'AI' ? Sparkles : Coffee

  return (
    <div className="md-topbar app-drag" style={{ touchAction: 'none' }}>
      <div className="md-mode">
        <button className={`md-dnd ${dndOn ? 'off' : 'on'} app-no-drag`} aria-label="DND" onClick={onDndToggle} />
        <Icon size={14} strokeWidth={1.6} className="md-mode-icon" />
        <span className="md-mode-code">{mode}</span>
      </div>
      <div className={`md-today ${todayKind}`}>{today}</div>
      <div className="md-tools">
        <button className="md-icon-button app-no-drag" aria-label={toolVariant === 'shrink' ? 'SHRINK' : 'EXPAND'} onClick={onExpand}>
          {toolVariant === 'shrink'
            ? <Minimize2 size={14} strokeWidth={1.5} />
            : <Maximize2 size={14} strokeWidth={1.5} />
          }
        </button>
      </div>
    </div>
  )
}

function DockCardIdle({
  onIconClick,
  onChatSend,
  onOpenMain,
  muted = false,
  idlePage = 0,
  onIdlePageChange,
  onToggleMuted
}: {
  onIconClick: (key: string) => void
  onChatSend: (message: string) => void
  onOpenMain: () => void
  muted?: boolean
  idlePage: number
  onIdlePageChange: (value: number | ((prev: number) => number)) => void
  onToggleMuted: () => void
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const lockRef = useRef(false)
  const [draft, setDraft] = useState('')

  function submitDaily() {
    const message = draft.trim()
    if (!message) return
    setDraft('')
    onChatSend(message)
  }

  useEffect(() => {
    const card = cardRef.current
    if (!card) return

    function handleWheel(event: WheelEvent) {
      event.preventDefault()
      if (lockRef.current || Math.abs(event.deltaY) < 6) return
      lockRef.current = true
      onIdlePageChange((prev) => event.deltaY > 0 ? Math.min(mdPages.length - 1, prev + 1) : Math.max(0, prev - 1))
      setTimeout(() => {
        lockRef.current = false
      }, 320)
    }

    card.addEventListener('wheel', handleWheel, { passive: false })
    return () => card.removeEventListener('wheel', handleWheel)
  }, [onIdlePageChange])

  const current = mdPages[idlePage] ?? mdPages[0]

  return (
    <div className="mdv2" ref={cardRef} style={{ touchAction: 'none' }}>
      <div className="md-inner">
        <MDTopbar
          mode="DAY"
          today="悠闲"
          todayKind="level-1"
          dndOn={muted}
          onDndToggle={onToggleMuted}
          onExpand={onOpenMain}
        />
        <div className="md-carousel">
          {current.kind === 'one' ? (
            <div className="md-page" key={idlePage}>
              <div className="md-entry app-no-drag" onClick={() => onIconClick(current.entries[0].key)}>
                <div className={`md-bubble kind-${current.entries[0].key} icon-${current.entries[0].iconKey}`}>
                  <MDIcon kind={current.entries[0].iconKey} size={34} />
                  <div className="md-mode-label">{current.entries[0].label}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="md-page two" key={idlePage}>
              {current.entries.map((entry) => (
                <div key={entry.key} className="md-entry app-no-drag" onClick={() => onIconClick(entry.key)}>
                  <div className={`md-bubble small kind-${entry.key} icon-${entry.iconKey}`}>
                    <MDIcon kind={entry.iconKey} size={27} />
                    <div className="md-mode-label">{entry.label}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="md-page-tabs app-no-drag">
          {mdPages.map((_, index) => (
            <button
              key={index}
              className={`md-page-tab ${index === idlePage ? 'active' : ''}`}
              onClick={() => onIdlePageChange(index)}
              aria-label={`page ${index + 1}`}
            />
          ))}
        </div>

        <img className="md-idle-ip" src={sittingIp} alt="Atlas sitting" />

        <div className="md-chat-input app-no-drag">
          <span className="md-input-prefix">&gt;</span>
          <input
            className="md-quick-input"
            value={draft}
            placeholder="和 Atlas 说点什么"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                submitDaily()
              }
            }}
          />
          <button className="md-send" aria-label="SEND" disabled={!draft.trim()} onClick={submitDaily}>
            <ArrowUp size={15} strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  )
}

function DockCardMessage({
  text,
  primary = '学完了，抽查我',
  secondary = '还没，稍后提醒',
  dockMode,
  muted = false,
  todayStatus = '小忙',
  todayLevel = 3,
  onIgnore,
  onPrimary,
  onSecondary,
  onCustom
}: {
  text: string
  primary?: string
  secondary?: string
  dockMode: DockMode
  muted?: boolean
  todayStatus?: string
  todayLevel?: number
  onIgnore: () => void
  onPrimary: () => void
  onSecondary: () => void
  onCustom?: () => void
}) {
  const todayKind = `level-${Math.min(5, Math.max(1, todayLevel))}` as TodayKind
  return (
    <div className="mdv2">
      <div className="md-inner">
        <MDTopbar mode={modeCode(dockMode)} today={todayStatus} todayKind={todayKind} dndOn={muted} />
        <div className="md-message-box">
          {text}
          <button className="md-ignore app-no-drag" aria-label="IGNORE" onClick={onIgnore}>
            <XIcon size={13} strokeWidth={1.6} />
          </button>
        </div>
        <div className="md-actions app-no-drag">
          <button className="md-reply primary" onClick={onPrimary}>{primary}</button>
          <button className="md-reply" onClick={onSecondary}>{secondary}</button>
          <button className="md-reply with-send" onClick={onCustom ?? onPrimary}>
            <span>其他回答</span>
            <span className="md-send" aria-label="SEND">
              <ArrowUp size={12} strokeWidth={2} />
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

function DockCardThinking({ onOpenMain }: { onOpenMain: () => void }) {
  return (
    <div className="mdv2">
      <div className="md-inner">
        <MDTopbar mode="AI" today="处理中" todayKind="level-3" onExpand={onOpenMain} />
        <div className="md-state-stage">
          <div className="md-thinking-art">
            <img className="md-state-ip" src={thinkingIp} alt="thinking" />
            <button className="md-interrupt-bubble app-no-drag" aria-label="STOP">
              <img className="bubble-thinking" src={bubbleThinkingImg} alt="thinking" />
              <img className="bubble-stop" src={bubbleStopImg} alt="stop" />
            </button>
          </div>
        </div>
        <p className="md-state-note">Atlas 正在处理</p>
      </div>
    </div>
  )
}

function DockCardMuted({
  dockMode,
  onToggleMuted
}: {
  dockMode: DockMode
  onToggleMuted: () => void
}) {
  return (
    <div className="mdv2">
      <div className="md-inner">
        <MDTopbar mode={modeCode(dockMode)} today="免打扰" todayKind="level-5" dndOn onDndToggle={onToggleMuted} />
        <div className="md-state-stage">
          <img className="md-state-ip" src={workingIp} alt="muted" />
        </div>
        <p className="md-state-note">免打扰中，点击状态点恢复</p>
      </div>
    </div>
  )
}

function DockCardDrag({
  dockMode,
  onOpenMain,
  onCancel,
  onTaskDrop
}: {
  dockMode: DockMode
  onOpenMain: () => void
  onCancel: () => void
  onTaskDrop: (card: { id: string; kind: 'learn' | 'office'; title: string }) => void
}) {
  const isOffice = dockMode === 'office'
  const dragKey = isOffice ? 'text/work-task-id' : 'text/learning-item-id'

  function acceptsDrag(event: React.DragEvent<HTMLDivElement>) {
    return Array.from(event.dataTransfer.types).includes(dragKey)
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    if (!acceptsDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'move'
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    if (!acceptsDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    const id = event.dataTransfer.getData(dragKey)
    if (!id) return
    onTaskDrop({
      id,
      kind: isOffice ? 'office' : 'learn',
      title: event.dataTransfer.getData('application/x-atlas-card-title') || id
    })
  }

  return (
    <div className="mdv2" onDragOver={handleDragOver} onDrop={handleDrop}>
      <div className="md-inner">
        <MDTopbar mode={modeCode(dockMode)} today="等待接入" todayKind="level-3" onExpand={onOpenMain} />
        <div className="md-drag-target app-no-drag" onClick={onOpenMain} onDragOver={handleDragOver} onDrop={handleDrop}>
          <div>
            <strong>{isOffice ? '要开启哪个任务？' : '要开启哪个学习？'}</strong>
            <span>{isOffice ? '拖入工作看板卡片，或打开办公页' : '拖入学习看板卡片，或打开学习页'}</span>
          </div>
        </div>
        <button className="md-drag-cancel app-no-drag" onClick={onCancel}>取消</button>
      </div>
    </div>
  )
}

function DockCardQuickSession({
  dockMode,
  title,
  parentId,
  sessionId,
  sessionFile,
  itemSummary,
  messages,
  onOpenFlashcard,
  onOpenMain,
  onClose
}: {
  dockMode: DockMode
  title?: string
  parentId?: string
  sessionId?: string
  sessionFile?: string
  itemSummary?: string
  messages?: Array<{ role: 'assistant' | 'user'; text: string }>
  onOpenFlashcard?: () => void
  onOpenMain: () => void
  onClose: () => void
}) {
  const [reply, setReply] = useState('')
  const [items, setItems] = useState(messages ?? [{ role: 'assistant' as const, text: '已进入轻量会话，可以继续推进。' }])
  const [sending, setSending] = useState(false)
  const requiresSession = Boolean(window.electron) && (dockMode === 'learn' || dockMode === 'office')
  const hasSession = Boolean(sessionId || sessionFile)
  const inputDisabled = sending || (requiresSession && !hasSession)

  useEffect(() => {
    setItems(messages ?? [{ role: 'assistant' as const, text: '已进入轻量会话，可以继续推进。' }])
  }, [messages])

  async function sendReply() {
    const text = reply.trim()
    if (!text || sending) return
    setReply('')
    setSending(true)
    setItems((list) => [...list, { role: 'user', text }, { role: 'assistant', text: 'Atlas 正在处理...' }])
    try {
      const result = await window.electron?.sendClaudeMessage({
        kind: dockMode === 'office' ? 'office' : dockMode === 'learn' ? 'learn' : 'daily',
        message: text,
        parentId,
        sessionId,
        sessionFile,
        itemTitle: title,
        itemSummary
      })
      setItems((list) => [...list.slice(0, -1), { role: 'assistant', text: result?.text || '没有返回内容。' }])
    } catch {
      setItems((list) => [...list.slice(0, -1), { role: 'assistant', text: 'Claude 调用失败，请检查设置里的 CLI 配置。' }])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mdv2 large">
      <div className="md-inner">
        <MDTopbar mode={modeCode(dockMode)} today="会话中" todayKind="level-3" onExpand={onOpenMain} toolVariant="shrink" />
        <div className="md-quick-shell app-no-drag">
          <div className="md-session-line">
            <span className="md-avatar"><img src={avatarIp} alt="avatar" /></span>
            <span>{title || 'quick session'}</span>
            {onOpenFlashcard && <button onClick={onOpenFlashcard}>抽查闪卡</button>}
            <button className="md-session-close" onClick={onClose} aria-label="CLOSE">
              <XIcon size={13} strokeWidth={1.6} />
            </button>
          </div>
          <div className="md-chat-log">
            {items.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`md-bubble-msg ${message.role === 'user' ? 'user' : ''}`}>
                {message.text}
              </div>
            ))}
          </div>
          <div className="md-chat-input">
            <span className="md-input-prefix">&gt;</span>
            <input
              className="md-quick-input"
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void sendReply()
                }
              }}
              placeholder="输入轻量回复"
              disabled={inputDisabled}
            />
            <button className="md-send" aria-label="SEND" disabled={!reply.trim() || inputDisabled} onClick={() => void sendReply()}>
              <ArrowUp size={14} strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function DockCardFlashcard({
  dockMode,
  title,
  parentId,
  onOpenMain,
  onClose
}: {
  dockMode: DockMode
  title?: string
  parentId?: string
  onOpenMain: () => void
  onClose: () => void
}) {
  const [cards, setCards] = useState<LearningQuizCard[]>(() => window.electron ? [] : browserPreviewCards(title))
  const [index, setIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [loading, setLoading] = useState(Boolean(parentId && window.electron))
  const [error, setError] = useState('')
  const card = cards[index]

  useEffect(() => {
    if (!parentId || !window.electron) return
    let cancelled = false
    setLoading(true)
    setError('')
    void window.electron.ensureLearningQuiz({ kind: 'learning', id: parentId })
      .then((result) => {
        if (cancelled) return
        setCards(result.cards || [])
        if (!result.ok) setError(result.error || '读取 Quiz 闪卡失败')
      })
      .catch(() => {
        if (!cancelled) setError('读取 Quiz 闪卡失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [parentId])

  function nextCard() {
    if (!cards.length) return
    setIndex((value) => (value + 1) % cards.length)
    setShowAnswer(false)
  }

  async function mark(level: LearningQuizLevel) {
    if (!parentId || !card || !window.electron) {
      nextCard()
      return
    }
    try {
      const result = await window.electron.saveLearningQuizAttempt({
        kind: 'learning',
        id: parentId,
        cardId: card.id,
        level,
        userAnswer: card.userAnswer || ''
      })
      setCards(result.cards)
      nextCard()
    } catch {
      setError('保存掌握状态失败')
    }
  }

  const flashMode: DockMode = dockMode === 'daily' ? 'learn' : dockMode

  return (
    <div className="mdv2 large">
      <div className="md-inner">
        <MDTopbar mode={modeCode(flashMode)} today="学习中" todayKind="level-3" onExpand={onOpenMain} toolVariant="shrink" />
        <div className="md-flash-stage app-no-drag">
          <button className="md-session-close md-flash-close" onClick={onClose} aria-label="CLOSE">
            <XIcon size={13} strokeWidth={1.6} />
          </button>
          {!parentId && window.electron ? (
            <div className="md-state-note">先在主面板生成/打开内容</div>
          ) : loading ? (
            <div className="md-state-note">正在读取 Quiz 闪卡...</div>
          ) : error ? (
            <div className="md-state-note">{error}</div>
          ) : !card ? (
            <div className="md-state-note">当前没有可用闪卡</div>
          ) : (
          <>
          <div className="md-src-stack" aria-label="learning card stack">
            <div className="md-src-card md-src-card-3" />
            <div className="md-src-card md-src-card-2" />
            <div className="md-src-card md-src-card-1" />
            <div className="md-src-card md-src-card-0">
              <div className="md-src-card-content">
                <div className="md-flash-meta">{index + 1}/{cards.length} · {flashLevelLabel(card.level)}</div>
                <div className="md-flash-question">{card.question}</div>
                <button className="md-flash-answer" onClick={() => setShowAnswer((value) => !value)}>
                  {showAnswer ? card.answer : '> 在这里输入你的回答'}
                </button>
              </div>
            </div>
          </div>
          <div className="md-flash-actions">
            <button onClick={nextCard}>下一张</button>
            <button onClick={() => void mark('unknown')}>不懂</button>
            <button onClick={() => void mark('learning')}>了解</button>
            <button className="primary" onClick={() => void mark('known')}>熟练</button>
          </div>
          </>
          )}
        </div>
      </div>
    </div>
  )
}

function flashLevelLabel(level: LearningQuizLevel): string {
  if (level === 'known') return '熟练'
  if (level === 'learning') return '了解'
  return '不懂'
}

function browserPreviewCards(title?: string): LearningQuizCard[] {
  return [{
    id: 'preview-q001',
    question: title === '抽查闪卡' ? '这一节最核心的概念是什么？' : `${title || '当前学习项'} 的核心概念是什么？`,
    answer: '先用自己的话解释，再补一个能落到当前项目里的例子。',
    source: '浏览器预览',
    createdAt: new Date().toISOString(),
    level: 'learning',
    userAnswer: ''
  }]
}

function modeCode(mode: DockMode): ModeKind {
  if (mode === 'learn') return 'LRN'
  if (mode === 'office') return 'WRK'
  return 'DAY'
}

function MDIcon({ kind, size = 27 }: { kind: string; size?: number }) {
  const props = { size, strokeWidth: 1.5 }
  switch (kind) {
    case 'folder':
      return <Folder {...props} />
    case 'book':
      return <BookOpen {...props} />
    case 'panels':
      return <PanelsTopLeft {...props} />
    case 'briefcase':
      return <BriefcaseBusiness {...props} />
    case 'dashboard':
      return <LayoutDashboard {...props} />
    case 'settings':
      return <SettingsIcon {...props} />
    case 'coffee':
      return <Coffee {...props} />
    default:
      return null
  }
}
