export {}

declare global {
  interface WorkspaceFile {
    id: string
    name: string
    type: 'file' | 'folder'
    path: string
    lastOpened: string
  }

  interface WorkspaceTask {
    id: string
    title: string
    status: 'todo' | 'doing' | 'done'
    nextAction: string
    files: number
    updatedAt: string
    summary: string
    priority?: number
    aiState?: 'idle' | 'generating' | 'needs_reply' | 'ready' | 'error'
  }

  type WorkspaceBoardKind = 'learning' | 'work'

  interface WorkspaceBoardItem extends WorkspaceTask {
    kind: WorkspaceBoardKind
    file: string
    workDir?: string
    reviewRound?: number
  }

  type WorkspaceBoardCreateInput = {
    kind: 'learning'
    title: string
    status: 'todo' | 'doing'
    priority: number
    content?: string
    materials?: string
  } | {
    kind: 'work'
    title: string
    status: 'todo' | 'doing'
    priority: number
    workDir: string
    content?: string
  }

  interface WorkspaceBoardCreateResult {
    item: WorkspaceBoardItem
    items: WorkspaceBoardItem[]
  }

  interface WorkspaceBoardGenerationResult {
    status: 'generating' | 'needs_reply' | 'ready' | 'error'
    items: WorkspaceBoardItem[]
    text?: string
    error?: string
    sdkSessionId?: string
  }

  interface WorkspacePendingQuestion {
    active: boolean
    question: string
    options: string[]
    raw: string
  }

  interface ReplyPendingQuestionInput {
    kind: 'learning'
    id: string
    message: string
  }

  interface ReplyPendingQuestionResult {
    ok: boolean
    status: 'needs_reply' | 'ready'
    items: WorkspaceBoardItem[]
    error?: string
    sdkSessionId?: string
  }

  type LearningQuizLevel = 'unknown' | 'learning' | 'known'

  interface LearningQuizCard {
    id: string
    question: string
    answer: string
    source: string
    createdAt: string
    level: LearningQuizLevel
    userAnswer: string
    answeredAt?: string
  }

  interface EnsureLearningQuizResult {
    ok: boolean
    generated: boolean
    cards: LearningQuizCard[]
    error?: string
    sdkSessionId?: string
  }

  interface SaveLearningQuizAttemptResult {
    ok: boolean
    card?: LearningQuizCard
    cards: LearningQuizCard[]
  }

  interface CreateLearningQuizCardResult {
    ok: boolean
    card: LearningQuizCard
    cards: LearningQuizCard[]
  }

  type LearningReviewStatus = 'ready' | 'not_ready' | 'no_quiz_cards' | 'no_attempts'

  interface LearningReviewStats {
    known: number
    learning: number
    unknown: number
    unanswered: number
  }

  interface LearningReviewResult {
    ok: boolean
    status: LearningReviewStatus
    reviewRound: number
    nextReviewDate: string
    stats: LearningReviewStats
    weakCards: LearningQuizCard[]
    reviewMarkdown: string
    error?: string
  }

  interface LearningReviewDiagnosis {
    cardId: string
    reason: string
  }

  interface CompleteLearningReviewResult {
    ok: boolean
    items: WorkspaceBoardItem[]
    reviewRound: number
    nextReviewDate: string
    summary: string
    error?: string
  }

  interface WorkspaceBoardItemDetail {
    item: WorkspaceBoardItem
    detailMarkdown: string
    sessionMarkdown: string
  }

  interface ClaudeConfigValidationResult {
    ok: boolean
    resolvedPath?: string
    model?: string
    sdkSessionId?: string
    error?: string
  }

  interface WorkspaceSession {
    id: string
    mode: 'daily' | 'study' | 'work'
    title: string
    updatedAt: string
    file: string
    itemId?: string
    taskId?: string
    summary?: string
  }

  interface WorkspaceChatMessage {
    role: 'user' | 'assistant'
    text: string
    timestamp: string
  }

  interface WorkspaceSessionTimeline {
    session: WorkspaceSession | null
    messages: WorkspaceChatMessage[]
    pendingQuestion?: WorkspacePendingQuestion
  }

  interface CreateDailySessionResult {
    session: WorkspaceSession
    sessions: WorkspaceSession[]
  }

  interface WorkspaceSettings {
    onboardingCompleted?: boolean
    chatStyle: string
    dailyAvgHours: number
    learningPreference: string
    outputLanguage: string
    nickname: string
    occupation: string
    userDetails: string
    todayStatusOptions: string
    workspacePath: string
    claudeCliPath: string
    claudeEnv: string
    claudeVariables: string
    claudeModel: string
    claudeAvailable?: boolean
    claudeDetectedPath?: string
  }

  interface FileOrganizeRule {
    id: string
    name: string
    prompt: string
    readonly?: boolean
  }

  type FileOrganizePlanStatus = 'draft' | 'applied' | 'error'
  type FileOrganizeItemStatus = 'planned' | 'skipped' | 'moved' | 'error'

  interface FileOrganizePlanGroup {
    id: string
    name: string
    reason: string
  }

  interface FileOrganizePlanItem {
    fileId: string
    fileName: string
    currentPath: string
    groupId?: string
    groupName?: string
    targetPath?: string
    reason?: string
    skipReason?: string
    error?: string
    status: FileOrganizeItemStatus
  }

  interface FileOrganizePlanResult {
    ok: boolean
    planId: string
    ruleId: string
    ruleName: string
    status: FileOrganizePlanStatus
    generatedAt: string
    appliedAt?: string
    groups: FileOrganizePlanGroup[]
    items: FileOrganizePlanItem[]
    errors: string[]
    error?: string
    sdkSessionId?: string
  }

  interface ClaudeChatInput {
    kind: 'daily' | 'learn' | 'office'
    message: string
    parentId?: string
    sessionId?: string
    sessionFile?: string
    itemTitle?: string
    itemSummary?: string
  }

  interface ClaudeChatResult {
    ok: boolean
    text: string
    error?: string
    sessionUpdatedAt?: string
  }

  type WorkspacePathKind = 'file' | 'folder' | 'both'

  interface Window {
    electron: {
      setMiniDock: () => Promise<void>
      setMiniDockSize: (kind: 'default' | 'quick-session') => Promise<void>
      setMainPanel: () => Promise<void>
      setMainRail: (side: 'left' | 'right') => Promise<void>
      hideMiniDockIfNearEdge: () => Promise<{ hidden: boolean; edge: 'left' | 'right' | null }>
      passThroughMouseEvents: (durationMs?: number) => Promise<void>
      setMousePassthrough: (enabled: boolean) => Promise<void>
      onMiniDockHidden: (callback: (result: { hidden: boolean; edge: 'left' | 'right' | null }) => void) => () => void
      getPosition: () => Promise<{ x: number; y: number }>
      setPosition: (x: number, y: number) => Promise<void>
      openOverlayWindow: (kind: 'mini-files' | 'learn-board' | 'office-board' | 'settings-window') => Promise<void>
      closeCurrentWindow: () => Promise<void>
      listWorkspaceFiles: () => Promise<WorkspaceFile[]>
      listWorkspaceTasks: () => Promise<WorkspaceTask[]>
      listWorkspaceBoard: (kind: WorkspaceBoardKind) => Promise<WorkspaceBoardItem[]>
      createWorkspaceBoardItem: (input: WorkspaceBoardCreateInput) => Promise<WorkspaceBoardCreateResult>
      generateWorkspaceBoardItem: (input: { kind: WorkspaceBoardKind; id: string }) => Promise<WorkspaceBoardGenerationResult>
      retryWorkspaceBoardGeneration: (input: { kind: WorkspaceBoardKind; id: string }) => Promise<WorkspaceBoardGenerationResult>
      replyPendingQuestion: (input: ReplyPendingQuestionInput) => Promise<ReplyPendingQuestionResult>
      ensureLearningQuiz: (input: { kind: 'learning'; id: string }) => Promise<EnsureLearningQuizResult>
      saveLearningQuizAttempt: (input: { kind: 'learning'; id: string; cardId: string; level: LearningQuizLevel; userAnswer: string }) => Promise<SaveLearningQuizAttemptResult>
      createLearningQuizCard: (input: { kind: 'learning'; id: string; question: string; answer: string; source?: string }) => Promise<CreateLearningQuizCardResult>
      getLearningReview: (input: { kind: 'learning'; id: string }) => Promise<LearningReviewResult>
      completeLearningReview: (input: { kind: 'learning'; id: string; recallText: string; diagnoses: LearningReviewDiagnosis[]; notes?: string }) => Promise<CompleteLearningReviewResult>
      readWorkspaceBoardItemDetail: (input: { kind: WorkspaceBoardKind; id: string }) => Promise<WorkspaceBoardItemDetail>
      updateWorkspaceBoardItem: (kind: WorkspaceBoardKind, id: string, patch: Partial<Pick<WorkspaceBoardItem, 'status' | 'priority' | 'aiState'>>) => Promise<WorkspaceBoardItem[]>
      listDailySessions: () => Promise<WorkspaceSession[]>
      createDailySession: (input: { message: string }) => Promise<CreateDailySessionResult>
      readSessionTimeline: (input: Pick<ClaudeChatInput, 'kind' | 'parentId' | 'sessionId' | 'sessionFile'>) => Promise<WorkspaceSessionTimeline>
      getWorkspaceSettings: () => Promise<WorkspaceSettings>
      saveWorkspaceSettings: (settings: WorkspaceSettings) => Promise<WorkspaceSettings>
      detectClaudeConfig: () => Promise<WorkspaceSettings>
      validateClaudeConfig: (settings: WorkspaceSettings) => Promise<ClaudeConfigValidationResult>
      listFileOrganizeRules: () => Promise<FileOrganizeRule[]>
      saveFileOrganizeRules: (rules: FileOrganizeRule[]) => Promise<FileOrganizeRule[]>
      generateFileOrganizePlan: (input: { ruleId: string }) => Promise<FileOrganizePlanResult>
      readFileOrganizePlan: () => Promise<FileOrganizePlanResult | null>
      applyFileOrganizePlan: (input: { planId: string }) => Promise<FileOrganizePlanResult>
      openWorkspacePath: (path: string) => Promise<string>
      addWorkspacePaths: (kind?: WorkspacePathKind) => Promise<WorkspaceFile[]>
      addWorkspacePathEntries: (paths: string[]) => Promise<WorkspaceFile[]>
      sendClaudeMessage: (input: ClaudeChatInput) => Promise<ClaudeChatResult>
      setOrb: () => Promise<void>
      setInfoCard: () => Promise<void>
      setChatPanel: () => Promise<void>
      platform: string
    }
  }
}
