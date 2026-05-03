import { BrowserWindow, ipcMain } from 'electron'
import {
  closeWindow,
  getWindowPosition,
  hideMiniDockIfNearEdge,
  openOverlayWindow,
  passThroughMouseEvents,
  setChatPanelState,
  setInfoCardState,
  setMainPanelState,
  setMainRailState,
  setMousePassthrough,
  setMiniDockSize,
  setMiniDockState,
  setOrbState,
  setWindowPosition,
  type OverlayWindowKind
} from './window-manager'
import { ensureLearningQuiz, generateFileOrganizePlan, generateWorkspaceBoardItem, replyPendingQuestion, sendClaudeChat, validateClaudeConfig } from './claude'
import {
  isWorkspaceBoardKind,
  normalizeCreateLearningQuizCardInput,
  normalizeCompleteLearningReviewInput,
  normalizeEnsureLearningQuizInput,
  normalizeApplyFileOrganizePlanInput,
  normalizeGenerateFileOrganizePlanInput,
  normalizeGetLearningReviewInput,
  normalizeBoardGenerationInput,
  normalizeBoardCreateInput,
  normalizeBoardUpdateInput,
  normalizeClaudeChatInput,
  normalizePathKind,
  normalizePathList,
  normalizeReplyPendingQuestionInput,
  normalizeSaveLearningQuizAttemptInput,
  normalizeSessionLookupInput,
  normalizeSettingsInput
} from './ipc-guards'
import {
  addWorkspacePathEntries,
  addWorkspacePaths,
  applyFileOrganizePlan,
  completeLearningReview,
  createDailySession,
  createLearningQuizCard,
  createWorkspaceBoardItem,
  detectClaudeConfig,
  getLearningReview,
  listDailySessions,
  readActiveSessionTimeline,
  readFileOrganizePlan,
  readWorkspaceBoardItemDetail,
  listWorkspaceBoard,
  listWorkspaceFiles,
  listWorkspaceTasks,
  openWorkspacePath,
  readFileOrganizeRules,
  readWorkspaceSettings,
  saveFileOrganizeRules,
  saveWorkspaceSettings,
  saveLearningQuizAttempt,
  updateWorkspaceBoardItem
} from './workspace'

const overlayKinds = new Set<OverlayWindowKind>(['mini-files', 'learn-board', 'office-board', 'settings-window'])

function isOverlayKind(kind: unknown): kind is OverlayWindowKind {
  return typeof kind === 'string' && overlayKinds.has(kind as OverlayWindowKind)
}

export function registerIpcHandlers(): void {
  ipcMain.handle('window:set-mini-dock', () => setMiniDockState())
  ipcMain.handle('window:set-mini-dock-size', (_e, kind) => setMiniDockSize(kind === 'quick-session' ? 'quick-session' : 'default'))
  ipcMain.handle('window:set-main-panel', () => setMainPanelState())
  ipcMain.handle('window:set-main-rail', (_e, side) => setMainRailState(side === 'left' ? 'left' : 'right'))
  ipcMain.handle('window:hide-mini-dock-if-near-edge', () => hideMiniDockIfNearEdge())
  ipcMain.handle('window:pass-through-mouse-events', (event, durationMs) => {
    passThroughMouseEvents(BrowserWindow.fromWebContents(event.sender), typeof durationMs === 'number' ? durationMs : 900)
  })
  ipcMain.handle('window:set-mouse-passthrough', (event, enabled) => {
    setMousePassthrough(BrowserWindow.fromWebContents(event.sender), Boolean(enabled))
  })
  ipcMain.handle('window:get-position', () => getWindowPosition())
  ipcMain.handle('window:set-position', (_e, x: number, y: number) => setWindowPosition(x, y))
  ipcMain.handle('window:open-overlay', (_e, kind: unknown) => {
    if (!isOverlayKind(kind)) {
      throw new Error(`Unknown overlay window kind: ${String(kind)}`)
    }
    return openOverlayWindow(kind)
  })
  ipcMain.handle('window:close-current', (event) => closeWindow(BrowserWindow.fromWebContents(event.sender)))
  ipcMain.handle('workspace:list-files', () => listWorkspaceFiles())
  ipcMain.handle('workspace:list-tasks', () => listWorkspaceTasks())
  ipcMain.handle('workspace:list-board', (_e, kind) => {
    if (!isWorkspaceBoardKind(kind)) throw new Error(`Unknown board kind: ${String(kind)}`)
    return listWorkspaceBoard(kind)
  })
  ipcMain.handle('workspace:create-board-item', (_e, input) => createWorkspaceBoardItem(normalizeBoardCreateInput(input)))
  ipcMain.handle('workspace:generate-board-item', (_e, input) => generateWorkspaceBoardItem(normalizeBoardGenerationInput(input)))
  ipcMain.handle('workspace:retry-board-generation', (_e, input) => generateWorkspaceBoardItem(normalizeBoardGenerationInput(input)))
  ipcMain.handle('workspace:reply-pending-question', (_e, input) => replyPendingQuestion(normalizeReplyPendingQuestionInput(input)))
  ipcMain.handle('workspace:ensure-learning-quiz', (_e, input) => ensureLearningQuiz(normalizeEnsureLearningQuizInput(input)))
  ipcMain.handle('workspace:save-learning-quiz-attempt', (_e, input) => saveLearningQuizAttempt(normalizeSaveLearningQuizAttemptInput(input)))
  ipcMain.handle('workspace:create-learning-quiz-card', (_e, input) => createLearningQuizCard(normalizeCreateLearningQuizCardInput(input)))
  ipcMain.handle('workspace:get-learning-review', (_e, input) => getLearningReview(normalizeGetLearningReviewInput(input)))
  ipcMain.handle('workspace:complete-learning-review', (_e, input) => completeLearningReview(normalizeCompleteLearningReviewInput(input)))
  ipcMain.handle('workspace:read-board-item-detail', (_e, input) => {
    const request = normalizeBoardGenerationInput(input)
    return readWorkspaceBoardItemDetail(request.kind, request.id)
  })
  ipcMain.handle('workspace:update-board-item', (_e, kind, id, patch) => {
    if (!isWorkspaceBoardKind(kind)) throw new Error(`Unknown board kind: ${String(kind)}`)
    if (typeof id !== 'string' || !id.trim()) throw new Error('Board item id is required')
    return updateWorkspaceBoardItem(kind, id.trim(), normalizeBoardUpdateInput(patch))
  })
  ipcMain.handle('workspace:list-daily-sessions', () => listDailySessions())
  ipcMain.handle('workspace:create-daily-session', (_e, input) => createDailySession(input))
  ipcMain.handle('workspace:read-session-timeline', (_e, input) => readActiveSessionTimeline(normalizeSessionLookupInput(input)))
  ipcMain.handle('workspace:get-settings', () => readWorkspaceSettings())
  ipcMain.handle('workspace:save-settings', async (_e, settings) => saveWorkspaceSettings({
    ...await readWorkspaceSettings(),
    ...normalizeSettingsInput(settings)
  }))
  ipcMain.handle('workspace:detect-claude', () => detectClaudeConfig())
  ipcMain.handle('workspace:validate-claude-config', async (_e, settings) => validateClaudeConfig({
    ...await readWorkspaceSettings(),
    ...normalizeSettingsInput(settings)
  }))
  ipcMain.handle('workspace:list-file-organize-rules', () => readFileOrganizeRules())
  ipcMain.handle('workspace:save-file-organize-rules', (_e, rules) => saveFileOrganizeRules(rules))
  ipcMain.handle('workspace:generate-file-organize-plan', (_e, input) => generateFileOrganizePlan(normalizeGenerateFileOrganizePlanInput(input)))
  ipcMain.handle('workspace:read-file-organize-plan', () => readFileOrganizePlan())
  ipcMain.handle('workspace:apply-file-organize-plan', (_e, input) => applyFileOrganizePlan(normalizeApplyFileOrganizePlanInput(input)))
  ipcMain.handle('workspace:open-path', (_e, path) => {
    if (typeof path !== 'string' || !path.trim()) throw new Error('Path is required')
    return openWorkspacePath(path)
  })
  ipcMain.handle('workspace:add-paths', (_e, kind) => addWorkspacePaths(normalizePathKind(kind)))
  ipcMain.handle('workspace:add-path-entries', (_e, paths) => addWorkspacePathEntries(normalizePathList(paths)))
  ipcMain.handle('claude:send-message', (_e, input) => sendClaudeChat(normalizeClaudeChatInput(input)))

  // Temporary aliases for old renderer code paths.
  ipcMain.handle('window:set-orb', () => setOrbState())
  ipcMain.handle('window:set-info-card', () => setInfoCardState())
  ipcMain.handle('window:set-chat-panel', () => setChatPanelState())
}
