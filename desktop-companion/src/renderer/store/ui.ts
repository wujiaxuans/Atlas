import { create } from 'zustand'

export type WindowState = 'mini' | 'main'
export type MiniState = 'idle' | 'message' | 'quickReply' | 'drag_wait' | 'quick_session' | 'thinking' | 'muted'
export type DockMode = 'daily' | 'learn' | 'office'
export type MainView = 'daily' | 'files' | 'learn' | 'office' | 'settings'
export type OverlayView = 'mini-files' | 'learn-board' | 'office-board' | 'settings-window' | null

interface QuickReply {
  label: string
  value: string
}

interface Nudge {
  id: string
  message: string
  quickReplies: QuickReply[]
}

interface QuickSessionState {
  kind: DockMode
  mode?: 'dialogue' | 'flashcard'
  title: string
  parentId?: string
  sessionId?: string
  sessionFile?: string
  itemSummary?: string
  messages: Array<{ role: 'assistant' | 'user'; text: string }>
}

interface UIState {
  windowState: WindowState
  miniState: MiniState
  dockMode: DockMode
  mainView: MainView
  overlayView: OverlayView
  activeNudge: Nudge
  quickSession: QuickSessionState | null
  setWindowState: (state: WindowState) => Promise<void>
  setMiniState: (state: MiniState) => void
  setDockMode: (mode: DockMode) => void
  setMainView: (view: MainView) => void
  setOverlayView: (view: OverlayView) => void
  beginDockMode: (mode: Exclude<DockMode, 'daily'>) => Promise<void>
  attachQuickSession: (session: QuickSessionState) => void
  openMainView: (view: MainView, overlay?: OverlayView) => Promise<void>
  ignoreNudge: () => void
  showQuickReplies: () => void
}

const sampleNudge: Nudge = {
  id: 'q001',
  message: '第一部分学完了吗？',
  quickReplies: [
    { label: '学完了，抽查我', value: '我学完第一部分了，请抽查我一题。' },
    { label: '还没，稍后提醒', value: '我还没学完，请稍后再提醒我。' }
  ]
}

export const useUIStore = create<UIState>((set, get) => ({
  windowState: 'mini',
  miniState: 'idle',
  dockMode: 'daily',
  mainView: 'daily',
  overlayView: null,
  activeNudge: sampleNudge,
  quickSession: null,

  setWindowState: async (state) => {
    set({ windowState: state })

    if (window.electron) {
      if (state === 'mini') {
        await window.electron.setMiniDock()
      } else {
        await window.electron.setMainPanel()
      }
    }
  },

  setMiniState: (state) => set({ miniState: state }),
  setDockMode: (mode) => set({ dockMode: mode }),
  setMainView: (view) => set({ mainView: view, overlayView: null }),
  setOverlayView: (view) => set({ overlayView: view }),

  beginDockMode: async (mode) => {
    const current = get()
    if (current.dockMode === mode && current.miniState === 'drag_wait') {
      set({
        dockMode: 'daily',
        miniState: 'idle',
        overlayView: null,
        quickSession: null
      })
      return
    }

    set({
      dockMode: mode,
      miniState: 'drag_wait',
      overlayView: mode === 'learn' ? 'learn-board' : 'office-board',
      quickSession: null
    })
    await window.electron?.openOverlayWindow(mode === 'learn' ? 'learn-board' : 'office-board')
  },

  attachQuickSession: (session) => {
    void window.electron?.setMiniDockSize('quick-session')
    set({
      dockMode: session.kind,
      miniState: 'quick_session',
      quickSession: session
    })
  },

  openMainView: async (view, overlay = null) => {
    set({ mainView: view, overlayView: overlay })
    await get().setWindowState('main')
  },

  ignoreNudge: () => set({ miniState: 'idle', dockMode: 'daily', quickSession: null }),
  showQuickReplies: () => set({ miniState: 'quickReply' })
}))
