import { contextBridge, ipcRenderer } from 'electron'

type MiniDockHiddenResult = { hidden: boolean; edge: 'left' | 'right' | null }

contextBridge.exposeInMainWorld('electron', {
  setMiniDock: () => ipcRenderer.invoke('window:set-mini-dock'),
  setMiniDockSize: (kind: string) => ipcRenderer.invoke('window:set-mini-dock-size', kind),
  setMainPanel: () => ipcRenderer.invoke('window:set-main-panel'),
  setMainRail: (side: string) => ipcRenderer.invoke('window:set-main-rail', side),
  hideMiniDockIfNearEdge: () => ipcRenderer.invoke('window:hide-mini-dock-if-near-edge'),
  passThroughMouseEvents: (durationMs?: number) => ipcRenderer.invoke('window:pass-through-mouse-events', durationMs),
  setMousePassthrough: (enabled: boolean) => ipcRenderer.invoke('window:set-mouse-passthrough', enabled),
  onMiniDockHidden: (callback: (result: MiniDockHiddenResult) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, result: MiniDockHiddenResult) => callback(result)
    ipcRenderer.on('window:mini-dock-hidden', listener)
    return () => ipcRenderer.removeListener('window:mini-dock-hidden', listener)
  },
  getPosition: () => ipcRenderer.invoke('window:get-position'),
  setPosition: (x: number, y: number) => ipcRenderer.invoke('window:set-position', x, y),
  openOverlayWindow: (kind: string) => ipcRenderer.invoke('window:open-overlay', kind),
  closeCurrentWindow: () => ipcRenderer.invoke('window:close-current'),
  listWorkspaceFiles: () => ipcRenderer.invoke('workspace:list-files'),
  listWorkspaceTasks: () => ipcRenderer.invoke('workspace:list-tasks'),
  listWorkspaceBoard: (kind: string) => ipcRenderer.invoke('workspace:list-board', kind),
  createWorkspaceBoardItem: (input: unknown) => ipcRenderer.invoke('workspace:create-board-item', input),
  generateWorkspaceBoardItem: (input: unknown) => ipcRenderer.invoke('workspace:generate-board-item', input),
  retryWorkspaceBoardGeneration: (input: unknown) => ipcRenderer.invoke('workspace:retry-board-generation', input),
  replyPendingQuestion: (input: unknown) => ipcRenderer.invoke('workspace:reply-pending-question', input),
  ensureLearningQuiz: (input: unknown) => ipcRenderer.invoke('workspace:ensure-learning-quiz', input),
  saveLearningQuizAttempt: (input: unknown) => ipcRenderer.invoke('workspace:save-learning-quiz-attempt', input),
  createLearningQuizCard: (input: unknown) => ipcRenderer.invoke('workspace:create-learning-quiz-card', input),
  getLearningReview: (input: unknown) => ipcRenderer.invoke('workspace:get-learning-review', input),
  completeLearningReview: (input: unknown) => ipcRenderer.invoke('workspace:complete-learning-review', input),
  readWorkspaceBoardItemDetail: (input: unknown) => ipcRenderer.invoke('workspace:read-board-item-detail', input),
  updateWorkspaceBoardItem: (kind: string, id: string, patch: unknown) => ipcRenderer.invoke('workspace:update-board-item', kind, id, patch),
  listDailySessions: () => ipcRenderer.invoke('workspace:list-daily-sessions'),
  createDailySession: (input: unknown) => ipcRenderer.invoke('workspace:create-daily-session', input),
  readSessionTimeline: (input: unknown) => ipcRenderer.invoke('workspace:read-session-timeline', input),
  getWorkspaceSettings: () => ipcRenderer.invoke('workspace:get-settings'),
  saveWorkspaceSettings: (settings: unknown) => ipcRenderer.invoke('workspace:save-settings', settings),
  detectClaudeConfig: () => ipcRenderer.invoke('workspace:detect-claude'),
  validateClaudeConfig: (settings: unknown) => ipcRenderer.invoke('workspace:validate-claude-config', settings),
  listFileOrganizeRules: () => ipcRenderer.invoke('workspace:list-file-organize-rules'),
  saveFileOrganizeRules: (rules: unknown) => ipcRenderer.invoke('workspace:save-file-organize-rules', rules),
  generateFileOrganizePlan: (input: unknown) => ipcRenderer.invoke('workspace:generate-file-organize-plan', input),
  readFileOrganizePlan: () => ipcRenderer.invoke('workspace:read-file-organize-plan'),
  applyFileOrganizePlan: (input: unknown) => ipcRenderer.invoke('workspace:apply-file-organize-plan', input),
  openWorkspacePath: (path: string) => ipcRenderer.invoke('workspace:open-path', path),
  addWorkspacePaths: (kind: string = 'both') => ipcRenderer.invoke('workspace:add-paths', kind),
  addWorkspacePathEntries: (paths: string[]) => ipcRenderer.invoke('workspace:add-path-entries', paths),
  sendClaudeMessage: (input: unknown) => ipcRenderer.invoke('claude:send-message', input),

  // Temporary aliases for old renderer code paths.
  setOrb: () => ipcRenderer.invoke('window:set-orb'),
  setInfoCard: () => ipcRenderer.invoke('window:set-info-card'),
  setChatPanel: () => ipcRenderer.invoke('window:set-chat-panel'),

  platform: process.platform
})
