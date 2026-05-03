import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  FileText,
  Folder,
  FolderPlus,
  Lock,
  Minimize2,
  MoreHorizontal,
  Plus,
  Settings as SettingsIcon,
  Unlock,
  X,
} from 'lucide-react';
import { SettingsPanel } from '../settings/SettingsPanel';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Textarea } from '../ui/textarea';

type MainTab = 'daily' | 'files' | 'learn' | 'office' | 'settings';
type DockSide = 'left' | 'right' | null;
type FileEntry = {
  id: string;
  name: string;
  path: string;
  type: string;
  kind: 'file' | 'folder';
  lastOpened: string;
};

const tabMeta: Record<MainTab, { label: string; short: string; icon: React.ReactNode }> = {
  daily: { label: '日常', short: 'D', icon: <Coffee size={14} /> },
  files: { label: '文件', short: 'F', icon: <Folder size={14} /> },
  learn: { label: '学习', short: 'L', icon: <BookOpen size={14} /> },
  office: { label: '办公', short: 'O', icon: <BriefcaseBusiness size={14} /> },
  settings: { label: '设置', short: 'S', icon: <SettingsIcon size={14} /> },
};

const learningItems = [
  { id: 'l1', title: 'WebGPU 着色器入门', status: 'doing', priority: 'P1', updated: '2026-04-30', review: '复盘0', ai: 'ready' },
  { id: 'l2', title: 'Rust 异步运行时', status: 'doing', priority: 'P2', updated: '2026-04-30', review: '复盘0', ai: 'needs reply' },
  { id: 'l3', title: '腾讯AI产品', status: 'todo', priority: 'P1', updated: '2026-04-30', review: '复盘0', ai: 'generating' },
  { id: 'l4', title: '信息架构 / IA 基础', status: 'todo', priority: 'P3', updated: '2026-04-30', review: '复盘0', ai: 'idle' },
  { id: 'l5', title: 'OKLCH 色彩空间', status: 'done', priority: 'P4', updated: '2026-04-28', review: '复盘1', ai: 'ready' },
];

const officeItems = [
  { id: 'w1', title: 'Atlas v0.7 发布筹备', status: 'doing', priority: 'P1', updated: '2026-04-30', workDir: '~/atlas/release', ai: 'generating' },
  { id: 'w2', title: 'Mini Dock 稳定性回归', status: 'doing', priority: 'P2', updated: '2026-04-30', workDir: '~/atlas/web', ai: 'ready' },
  { id: 'w3', title: '季度 OKR 整理', status: 'todo', priority: 'P3', updated: '2026-04-29', workDir: '~/work/okr', ai: 'idle' },
  { id: 'w4', title: '招聘设计师 JD', status: 'todo', priority: 'P4', updated: '2026-04-29', workDir: '~/work/hiring', ai: 'idle' },
  { id: 'w5', title: 'v0.6 上线复盘', status: 'done', priority: 'P5', updated: '2026-04-24', workDir: '~/atlas/retro', ai: 'ready' },
];

const builtinOrganizeRules: FileOrganizeRule[] = [
  { id: 'type', name: '按文件类型', prompt: '按文档、设计稿、代码、PDF 等文件类型整理。', readonly: true },
  { id: 'business', name: '按业务分类', prompt: '按产品、设计、工程、研究等业务上下文整理。', readonly: true },
];

const groupLabels: Record<string, string> = {
  todo: '待开始',
  doing: '进行中',
  done: '已完成',
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function statusText(status: string) {
  if (status === 'doing') return '进行中';
  if (status === 'done') return '已完成';
  return '待开始';
}

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

function learningProfile(item: any) {
  const title = item?.title || '当前学习项';
  const doing = item?.status === 'doing';
  const done = item?.status === 'done';

  return {
    goal: `围绕「${title}」建立可复述、可练习、可复盘的学习闭环。`,
    mastery: ['能用自己的话解释核心概念', '能完成一个最小实践或案例拆解', '能指出 2-3 个常见误区'],
    progress: done ? '已完成主线学习，等待下一轮复盘。' : doing ? '正在推进第 1 节，当前重点是把概念和例子对齐。' : '尚未开始，等待 Atlas 生成章节计划并进入第一节。',
    next: done ? '进入复盘页，抽取薄弱点并更新下次复盘日期。' : doing ? '继续推进当前章节，结束后触发一次 5 张闪卡抽查。' : '先确认学习目标，再让 Atlas 生成章节计划。',
    summary: `Atlas 会把「${title}」的学习目标、章节计划、闪卡和复盘结果沉淀到同一个 learning item。`,
    chapters: [
      { name: '01 / 建立概念边界', state: done ? 'done' : doing ? 'doing' : 'todo' },
      { name: '02 / 做一个最小练习', state: done ? 'done' : 'todo' },
      { name: '03 / 抽查与复盘', state: done ? 'doing' : 'todo' },
    ],
    resources: ['当前 workspace 引用资料', '用户拖入的文件或链接', 'Atlas 生成的章节摘要'],
    flashScope: ['核心定义', '关键流程', '易错点', '与项目上下文相关的例子'],
    reviewFocus: ['答错闪卡', '解释不顺的概念', '下一次复盘日期'],
  };
}

const flashLevelMeta: Record<string, { label: string; short: string }> = {
  all: { label: '全部', short: 'ALL' },
  known: { label: '熟练', short: 'OK' },
  learning: { label: '了解', short: 'MID' },
  unknown: { label: '不懂', short: 'MISS' },
};

const mockFiles: FileEntry[] = [
  { id: 'mock-prd', name: 'PRD-v0.6.md', path: 'atlas/', type: 'md', kind: 'file', lastOpened: 'mock' },
  { id: 'mock-brand', name: 'Atlas Brand.fig', path: 'design/', type: 'fig', kind: 'file', lastOpened: 'mock' },
  { id: 'mock-dock', name: 'MiniDock.tsx', path: 'web/app/', type: 'tsx', kind: 'file', lastOpened: 'mock' },
  { id: 'mock-research', name: 'User Research.pdf', path: 'docs/', type: 'pdf', kind: 'file', lastOpened: 'mock' },
];

function isElectronRenderer(): boolean {
  return Boolean(window.electron);
}

function fileExt(name: string): string {
  const ext = name.split('.').pop();
  return ext && ext !== name ? ext.toLowerCase() : 'file';
}

function toFileEntry(file: WorkspaceFile): FileEntry {
  return {
    id: file.id,
    name: file.name,
    path: file.path,
    type: file.type === 'folder' ? 'folder' : fileExt(file.name),
    kind: file.type,
    lastOpened: file.lastOpened,
  };
}

function fileSortTime(file: FileEntry): number {
  const parsed = Date.parse(file.lastOpened);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toMainBoardItem(item: WorkspaceBoardItem) {
  return {
    id: item.id,
    title: item.title,
    status: item.status,
    priority: `P${item.priority ?? 3}`,
    updated: item.updatedAt || todayStamp(),
    review: `复盘${item.reviewRound ?? 0}`,
    workDir: item.workDir || '-',
    ai: item.aiState ?? 'idle',
    summary: item.summary,
  };
}

function priorityNumber(priority: string | number): number {
  if (typeof priority === 'number') return priority;
  const parsed = Number(priority.replace(/^P/i, ''));
  return Number.isFinite(parsed) ? parsed : 3;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function officeProfile(item: any) {
  const title = item?.title || '当前任务';

  return {
    goal: `把「${title}」推进到可交付状态。`,
    features: ['明确交付物边界', '拆出当前小目标', '持续记录风险与阻塞'],
    next: '先完成当前小目标，再让 Atlas 更新阶段分析和下一步行动。',
    notes: (item as any)?.workDir ? `工作目录：${(item as any).workDir}` : '工作目录待绑定。',
    summary: `Atlas 会把「${title}」的对话、任务详情和阶段分析沉淀在同一个 task 里。`,
    phases: [
      { name: '小目标 1 / 明确范围', state: 'done' },
      { name: '小目标 2 / 推进当前实现', state: item?.status === 'done' ? 'done' : 'doing' },
      { name: '小目标 3 / 验证交付', state: item?.status === 'done' ? 'doing' : 'todo' },
    ],
    flow: ['确认目标', '拆解小目标', '执行与记录', '验证交付'],
    risks: ['范围继续膨胀', '上下文散落在多个文件', '完成标准不清晰'],
  };
}

function MainTopbar({
  tab,
  onTab,
  onClose,
  muted,
  onMuted,
  locked,
  onLocked,
  onPointerDown,
}: any) {
  return (
    <div className="mp2-topbar" onPointerDown={onPointerDown}>
      <div className="mp2-status">
        <button className={`mp2-dnd ${muted ? 'muted' : ''}`} onClick={onMuted} title="免打扰">
          <span />
        </button>
        <span className="mp2-mode">{tabMeta[tab as MainTab].icon}{tabMeta[tab as MainTab].label}</span>
        <span className="mp2-state-pill">今日 · 悠闲</span>
      </div>

      <div className="mp2-nav">
        {(Object.keys(tabMeta) as MainTab[]).map((id) => (
          <button
            key={id}
            className={tab === id ? 'active app-no-drag' : 'app-no-drag'}
            title={tabMeta[id].label}
            onClick={(event) => {
              event.stopPropagation();
              onTab?.(id);
            }}
          >
            {tabMeta[id].icon}
          </button>
        ))}
      </div>

      <div className="mp2-tools">
        <button className={`mp2-icon ${locked ? 'active' : ''}`} onClick={onLocked} title="贴边锁定">
          {locked ? <Lock size={14} /> : <Unlock size={14} />}
        </button>
        <button className="mp2-icon" onClick={onClose} title="缩小">
          <Minimize2 size={15} />
        </button>
      </div>
    </div>
  );
}

function MainRail({ tab, muted, onExpand, onWheelPassThrough, side = 'right', top = 96 }: any) {
  return (
    <>
      <div className={`mp2-edge-hotspot ${side}`} style={{ top }} onMouseEnter={onExpand} onWheel={onWheelPassThrough} />
      <div className={`mp2-rail ${side}`} style={{ top }} onMouseEnter={onExpand} onWheel={onWheelPassThrough}>
        <div className={`mp2-rail-dot ${muted ? 'muted' : ''}`} />
        <button className="active" onClick={onExpand} title={tabMeta[tab as MainTab].label}>
          {tabMeta[tab as MainTab].icon}
        </button>
      </div>
    </>
  );
}

class PanelErrorBoundary extends React.Component<{ children: React.ReactNode }, { message: string | null }> {
  state = { message: null };

  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : '页面渲染失败' };
  }

  render() {
    if (this.state.message) {
      return (
        <div className="mp2-empty">
          <strong>页面暂时无法显示</strong>
          <span>{this.state.message}</span>
        </div>
      );
    }

    return this.props.children;
  }
}

function DailyPage() {
  const mockSessions: WorkspaceSession[] = [
    { id: 'd1', mode: 'daily', title: '今天的规划', updatedAt: '14:28', file: 'mock', summary: '把今天的学习和办公节奏排出来。' },
    { id: 'd2', mode: 'daily', title: 'PRD 讨论记录', updatedAt: '11:02', file: 'mock', summary: '继续整理 Main Panel、Mini Dock 和看板之间的关系。' },
    { id: 'd3', mode: 'daily', title: '临时问题', updatedAt: '昨天', file: 'mock', summary: '记录一个临时想法，不进入任何看板。' },
  ];
  const [sessions, setSessions] = useState<WorkspaceSession[]>(() => isElectronRenderer() ? [] : mockSessions);
  const [active, setActive] = useState(() => (isElectronRenderer() ? '' : mockSessions[0].id));
  const [creating, setCreating] = useState(false);
  const [listCollapsed, setListCollapsed] = useState(false);
  const [loading, setLoading] = useState(isElectronRenderer());
  const [error, setError] = useState<string | null>(null);
  const current = sessions.find((session) => session.id === active) || sessions[0];

  useEffect(() => {
    if (!window.electron) return;
    let cancelled = false;

    setLoading(true);
    void window.electron.listDailySessions()
      .then((nextSessions) => {
        if (cancelled) return;
        setSessions(nextSessions);
        setActive((value) => (nextSessions.some((session) => session.id === value) ? value : nextSessions[0]?.id || ''));
      })
      .catch(() => {
        if (!cancelled) setError('读取日常会话失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function createDaily(message: string) {
    setError(null);
    setLoading(true);
    try {
      if (window.electron) {
        const result = await window.electron.createDailySession({ message });
        setSessions(result.sessions);
        setActive(result.session.id);
      } else {
        const next: WorkspaceSession = {
          id: `daily-${Date.now()}`,
          mode: 'daily',
          title: message.length > 24 ? `${message.slice(0, 24)}...` : message,
          updatedAt: todayStamp(),
          file: 'mock',
          summary: message,
        };
        setSessions((list) => [next, ...list]);
        setActive(next.id);
      }
      setCreating(false);
    } catch {
      setError('创建日常会话失败');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`mp2-body ${listCollapsed ? 'entity-collapsed' : ''}`}>
      {listCollapsed ? (
        <aside className="mp2-list is-collapsed">
          <button className="mp2-sidebar-toggle" onClick={() => setListCollapsed(false)} title="展开侧栏">
            <ChevronRight size={14} />
          </button>
        </aside>
      ) : (
        <aside className="mp2-list">
          <div className="mp2-list-head">
            <span>日常会话</span>
            <div className="mp2-list-actions">
              <button className={`mp2-head-icon ${creating ? 'active' : ''}`} onClick={() => setCreating(true)} title="新建">
                <Plus size={13} />
              </button>
              <button className="mp2-head-icon" onClick={() => setListCollapsed(true)} title="折叠侧栏">
                <ChevronLeft size={14} />
              </button>
            </div>
          </div>
          {loading && sessions.length === 0 && <div className="mp2-list-empty">syncing...</div>}
          {sessions.map((session) => (
            <button
              key={session.id}
              className={`mp2-list-item ${active === session.id ? 'active' : ''}`}
              onClick={() => {
                setActive(session.id);
                setCreating(false);
              }}
            >
              <span className="mp2-item-title">{session.title}</span>
              <span>{session.updatedAt}</span>
            </button>
          ))}
        </aside>
      )}

      <section className="mp2-workspace">
        {creating || !current ? (
          <DailyComposer
            saving={loading}
            error={error}
            onCreate={(message: string) => void createDaily(message)}
            onCancel={() => setCreating(false)}
          />
        ) : (
          <>
            <div className="mp2-work-head compact">
              <div>
                <strong>{current.title}</strong>
              </div>
            </div>
            <ChatPane kind="daily" item={current} />
          </>
        )}
      </section>
    </div>
  );
}

function DailyComposer({ onCreate, onCancel, saving, error }: any) {
  const [draft, setDraft] = useState('');

  function submit() {
    const message = draft.trim();
    if (!message || saving) return;
    onCreate(message);
  }

  return (
    <div className="mp2-daily-compose">
      <div className="mp2-compose-title">
        <span>✳</span>
        <strong>今天想让 Atlas 帮你做什么？</strong>
      </div>
      <div className="mp2-compose-box">
        <textarea
          value={draft}
          placeholder="可以直接记录、提问，或让 Atlas 帮你整理一个临时想法。"
          rows={3}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <div className="mp2-compose-actions">
          <button disabled={saving || !draft.trim()} onClick={submit}><Plus size={14} /></button>
          <button disabled={saving} onClick={onCancel} title="取消"><X size={14} /></button>
          <span>daily</span>
        </div>
      </div>
      {error && <p className="mp2-compose-error">{error}</p>}
    </div>
  );
}

function FilesPage() {
  const [files, setFiles] = useState<FileEntry[]>(() => isElectronRenderer() ? [] : mockFiles);
  const [loading, setLoading] = useState(isElectronRenderer());
  const [error, setError] = useState<string | null>(null);
  const [organizeOpen, setOrganizeOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [organizing, setOrganizing] = useState(false);
  const [applyingPlan, setApplyingPlan] = useState(false);
  const [organizePlan, setOrganizePlan] = useState<FileOrganizePlanResult | null>(null);
  const [customRules, setCustomRules] = useState<FileOrganizeRule[]>([
    { id: 'custom-1', name: 'Atlas 工作流', prompt: '按 PRD、设计、代码、研究资料分组，优先保留当前工作上下文。' },
  ]);
  const folders = files.filter((file) => file.kind === 'folder');
  const sortedFiles = [...files].sort((a, b) => fileSortTime(b) - fileSortTime(a));
  const projectRootEntries: FileEntry[] = folders.length > 0 ? folders : [
    { id: 'root-atlas', name: 'atlas', path: 'atlas/', type: 'folder', kind: 'folder', lastOpened: 'mock' },
    { id: 'root-design', name: 'design', path: 'design/', type: 'folder', kind: 'folder', lastOpened: 'mock' },
    { id: 'root-docs', name: 'docs', path: 'docs/', type: 'folder', kind: 'folder', lastOpened: 'mock' },
    { id: 'root-web-app', name: 'web/app', path: 'web/app/', type: 'folder', kind: 'folder', lastOpened: 'mock' },
    { id: 'root-default-workspace', name: 'default-workspace', path: 'default-workspace/', type: 'folder', kind: 'folder', lastOpened: 'mock' },
  ];

  useEffect(() => {
    if (!window.electron) return;
    let cancelled = false;

    setLoading(true);
    void window.electron.listWorkspaceFiles()
      .then((workspaceFiles) => {
        if (cancelled) return;
        setFiles(workspaceFiles.map(toFileEntry));
      })
      .catch(() => {
        if (!cancelled) setError('读取文件入口失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!window.electron) return;
    let cancelled = false;

    void window.electron.readFileOrganizePlan()
      .then((plan) => {
        if (!cancelled) setOrganizePlan(plan);
      })
      .catch(() => {
        if (!cancelled) setError('读取整理方案失败');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!window.electron) return;
    let cancelled = false;

    void window.electron.listFileOrganizeRules()
      .then((rules) => {
        if (!cancelled) setCustomRules(rules);
      })
      .catch(() => {
        if (!cancelled) setError('读取整理方式失败');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function replaceWorkspaceFiles(workspaceFiles: WorkspaceFile[]) {
    setFiles(workspaceFiles.map(toFileEntry));
  }

  async function addPaths(kind: WorkspacePathKind) {
    if (!window.electron) return;
    setLoading(true);
    setError(null);
    try {
      replaceWorkspaceFiles(await window.electron.addWorkspacePaths(kind));
    } catch {
      setError(kind === 'folder' ? '添加文件夹失败' : '添加文件失败');
    } finally {
      setLoading(false);
    }
  }

  function openPath(file: FileEntry) {
    if (!window.electron) return;
    void window.electron.openWorkspacePath(file.path)
      .then(() => window.electron.listWorkspaceFiles())
      .then(replaceWorkspaceFiles)
      .catch(() => setError('打开文件入口失败'));
  }

  function renderFileRow(file: FileEntry, keyPrefix = 'file') {
    const Icon = file.kind === 'folder' ? Folder : FileText;
    return (
      <div
        key={`${keyPrefix}-${file.id || file.path}`}
        className={`mp2-tree-row ${file.kind === 'folder' ? 'folder' : ''}`}
        onDoubleClick={() => openPath(file)}
      >
        <Icon size={14} />
        <span>{file.name}</span>
        <em>{file.kind === 'folder' && keyPrefix === 'root' ? <ChevronRight size={13} /> : file.path}</em>
      </div>
    );
  }

  async function runOrganize(rule: FileOrganizeRule) {
    if (files.length === 0) return;
    setOrganizing(true);
    setError(null);
    try {
      if (!window.electron) {
        setOrganizeOpen(false);
        return;
      }
      const plan = await window.electron.generateFileOrganizePlan({ ruleId: rule.id });
      setOrganizePlan(plan);
      setOrganizeOpen(false);
      if (!plan.ok) setError(plan.error || plan.errors[0] || '生成整理方案失败');
    } catch (error) {
      setError(`生成整理方案失败：${errorMessage(error)}`);
    } finally {
      setOrganizing(false);
    }
  }

  async function applyOrganizePlan() {
    if (!window.electron || !organizePlan) return;
    setApplyingPlan(true);
    setError(null);
    try {
      const applied = await window.electron.applyFileOrganizePlan({ planId: organizePlan.planId });
      setOrganizePlan(applied);
      replaceWorkspaceFiles(await window.electron.listWorkspaceFiles());
      if (applied.errors.length > 0) setError(applied.errors.join(' / '));
    } catch (error) {
      setError(`应用整理失败：${errorMessage(error)}`);
    } finally {
      setApplyingPlan(false);
    }
  }

  const plannedGroups = organizePlan?.groups.map((group) => ({
    group,
    items: organizePlan.items.filter((item) => item.groupId === group.id)
  })) ?? [];
  const skippedPlanItems = organizePlan?.items.filter((item) => !item.groupId || item.status === 'skipped' || item.status === 'error') ?? [];

  function renderPlanItem(item: FileOrganizePlanItem) {
    return (
      <div key={`${item.fileId}-${item.targetPath || item.currentPath}`} className={`mp2-tree-row ${item.status === 'error' ? 'is-error' : ''}`}>
        <FileText size={14} />
        <span>{item.fileName || item.fileId}</span>
        <em>{item.error || item.skipReason || item.reason || item.currentPath}</em>
      </div>
    );
  }

  return (
    <div className="mp2-body single">
      <section className="mp2-files">
        <div className="mp2-file-toolbar">
          <div className="mp2-file-actions">
            <button disabled={loading} onClick={() => void addPaths('file')}><FileText size={14} /> 添加文件</button>
            <button disabled={loading} onClick={() => void addPaths('folder')}><FolderPlus size={14} /> 添加文件夹</button>
            <button disabled={loading || files.length === 0} onClick={() => setOrganizeOpen(true)}><MoreHorizontal size={14} /> 整理</button>
          </div>
        </div>
        <div className="mp2-file-path">workspace / atlas / current {loading ? '/ syncing' : ''}</div>
        <div className="mp2-tree">
          {error && <div className="mp2-tree-empty is-error">{error}</div>}
          {organizePlan && (
            <div className="mp2-organized">
              <div className="mp2-tree-section">ORGANIZE PLAN · {organizePlan.status.toUpperCase()}</div>
              <div className="mp2-file-actions">
                <button disabled={applyingPlan || organizePlan.status !== 'draft'} onClick={() => void applyOrganizePlan()}>
                  <Check size={14} /> 应用整理
                </button>
                <button disabled={organizing} onClick={() => setOrganizeOpen(true)}>重新生成</button>
                <button disabled={applyingPlan || organizing} onClick={() => setOrganizePlan(null)}>清除结果</button>
              </div>
              {plannedGroups.map(({ group, items }) => (
                <div className="mp2-organized-group" key={group.id}>
                  <strong>{group.name}</strong>
                  <p>{group.reason}</p>
                  {items.map(renderPlanItem)}
                </div>
              ))}
              {skippedPlanItems.length > 0 && (
                <div className="mp2-organized-group">
                  <strong>跳过 / 错误</strong>
                  {skippedPlanItems.map(renderPlanItem)}
                </div>
              )}
            </div>
          )}
          {!organizePlan && (
            <>
              <div className="mp2-tree-section">RECENTLY OPENED</div>
              {!loading && files.length === 0 ? (
                <div className="mp2-tree-empty">
                  <strong>还没有文件入口</strong>
                  <span>添加文件或文件夹后，Atlas 会把路径写入 files/INDEX.md。</span>
                </div>
              ) : (
                sortedFiles.map((file) => renderFileRow(file))
              )}
            </>
          )}
          <div className="mp2-tree-section">PROJECT ROOT</div>
          {projectRootEntries.map((file) => renderFileRow(file, 'root'))}
        </div>
      </section>

      {organizeOpen && (
        <OrganizeDialog
          rules={[...builtinOrganizeRules, ...customRules]}
          organizing={organizing}
          onPick={(rule: FileOrganizeRule) => void runOrganize(rule)}
          onManage={() => {
            setOrganizeOpen(false);
            setRulesOpen(true);
          }}
          onClose={() => setOrganizeOpen(false)}
        />
      )}

      {rulesOpen && (
        <RulesDialog
          customRules={customRules}
          onSave={async (rules: FileOrganizeRule[]) => {
            try {
              const savedRules = window.electron ? await window.electron.saveFileOrganizeRules(rules) : rules;
              setCustomRules(savedRules);
              setRulesOpen(false);
              setOrganizeOpen(true);
            } catch {
              setError('保存整理方式失败');
            }
          }}
          onClose={() => setRulesOpen(false)}
        />
      )}
    </div>
  );
}

function OrganizeDialog({ rules, organizing, onPick, onManage, onClose }: any) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="mp2-organize-dialog">
        <DialogHeader>
          <div>
            <DialogDescription>FILE ORGANIZE</DialogDescription>
            <DialogTitle>选择整理方式</DialogTitle>
          </div>
        </DialogHeader>
        {organizing ? (
          <div className="mp2-organize-loading">
            <span />
            <strong>Claude 正在生成整理方案</strong>
            <p>方案会写入 workspace 的 files/ORGANIZE.md，应用前不会移动文件。</p>
          </div>
        ) : (
          <>
            <div className="mp2-rule-list">
              {rules.map((rule: any) => (
                <button key={rule.id} onClick={() => onPick(rule)}>
                  <span>{rule.readonly ? 'SYSTEM' : 'CUSTOM'}</span>
                  <strong>{rule.name}</strong>
                  <p>{rule.prompt}</p>
                </button>
              ))}
            </div>
            <div className="mp2-modal-ft">
              <Button variant="ghost" onClick={onManage}>管理整理方式 →</Button>
              <Button variant="ghost" onClick={onClose}>取消</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RulesDialog({ customRules, onSave, onClose }: any) {
  const [rules, setRules] = useState(customRules);

  function addRule() {
    setRules((list: any[]) => [...list, { id: `custom-${Date.now()}`, name: '新整理方式', prompt: '描述这个规则希望 Atlas 如何整理文件。' }]);
  }

  function updateRule(id: string, patch: any) {
    setRules((list: any[]) => list.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)));
  }

  function deleteRule(id: string) {
    setRules((list: any[]) => list.filter((rule) => rule.id !== id));
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="mp2-rules-dialog">
        <DialogHeader>
          <div>
            <DialogDescription>ORGANIZE RULES</DialogDescription>
            <DialogTitle>管理整理方式</DialogTitle>
          </div>
        </DialogHeader>

        <div className="mp2-rules-body">
          <div className="mp2-rules-section">
            <span className="mp2-rules-label">系统内置</span>
            {builtinOrganizeRules.map((rule) => (
              <div className="mp2-rule-card readonly" key={rule.id}>
                <strong>{rule.name}</strong>
                <p>{rule.prompt}</p>
              </div>
            ))}
          </div>

          <div className="mp2-rules-section">
            <div className="mp2-rules-row">
              <span className="mp2-rules-label">用户自定义</span>
              <Button variant="primary" size="sm" onClick={addRule}><Plus size={13} /> 新增整理方式</Button>
            </div>
            {rules.map((rule: any) => (
              <div className="mp2-rule-card editable" key={rule.id}>
                <Input value={rule.name} onChange={(event) => updateRule(rule.id, { name: event.target.value })} />
                <Textarea value={rule.prompt} rows={3} onChange={(event) => updateRule(rule.id, { prompt: event.target.value })} />
                <Button variant="ghost" size="sm" onClick={() => deleteRule(rule.id)}>删除</Button>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>取消</Button>
          <Button variant="primary" onClick={() => onSave(rules)}>保存</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EntityList({ items, active, onPick, kind, collapsed, onToggleCollapsed, onCreate }: any) {
  const order = ['doing', 'todo', 'done'];
  const createLabel = kind === 'learn' ? '新建学习项' : '新建任务';

  if (collapsed) {
    return (
      <aside className="mp2-list entity is-collapsed">
        <button className="mp2-sidebar-toggle" onClick={onToggleCollapsed} title="展开侧栏">
          <ChevronRight size={14} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="mp2-list entity">
      <div className="mp2-list-head">
        <span>{kind === 'learn' ? '学习项' : '任务'}</span>
        <div className="mp2-list-actions">
          <button className="mp2-head-icon" onClick={onCreate} title={createLabel} aria-label={createLabel}>
            <Plus size={13} />
          </button>
          <button className="mp2-head-icon" onClick={onToggleCollapsed} title="折叠侧栏">
            <ChevronLeft size={14} />
          </button>
        </div>
      </div>
      {order.map((status) => {
        const scoped = items.filter((item: any) => item.status === status);
        return (
          <div className="mp2-group" key={status}>
            <div className="mp2-group-title">
              <span>{groupLabels[status]}</span>
              <b>{scoped.length}</b>
            </div>
            {scoped.map((item: any) => (
              <button key={item.id} className={`mp2-list-item ${active === item.id ? 'active' : ''}`} onClick={() => onPick(item.id)}>
                <span className="mp2-priority">{item.priority}</span>
                <span className="mp2-item-title">
                  {item.title}
                  <small>updated {item.updated}</small>
                </span>
                {kind === 'learn' && item.status === 'done' && <em className="mp2-review-mark">{item.review}</em>}
                <i className={`mp2-dot ${item.status}`} />
              </button>
            ))}
          </div>
        );
      })}
    </aside>
  );
}

function WorkPage({ kind, onOpenBoard }: any) {
  const isLearn = kind === 'learn';
  const boardKind: WorkspaceBoardKind = isLearn ? 'learning' : 'work';
  const baseItems = isLearn ? learningItems : officeItems;
  const [items, setItems] = useState<any[]>(() => isElectronRenderer() ? [] : baseItems);
  const [active, setActive] = useState(baseItems[0]?.id ?? '');
  const [tab, setTab] = useState(isLearn ? '对话' : '对话');
  const [listCollapsed, setListCollapsed] = useState(false);
  const [createDraft, setCreateDraft] = useState<any | null>(null);
  const [loading, setLoading] = useState(isElectronRenderer());
  const [error, setError] = useState<string | null>(null);
  const [detailVersion, setDetailVersion] = useState(0);
  const displayItems = [...items].sort((a, b) => priorityNumber(a.priority) - priorityNumber(b.priority));
  const current = displayItems.find((item) => item.id === active) || displayItems[0] || null;
  const tabs = isLearn ? ['对话', '学习详情', '学习计划', 'Quiz', '复盘'] : ['对话', '任务详情', '阶段分析'];

  useEffect(() => {
    if (!window.electron) return;
    let cancelled = false;

    setLoading(true);
    void window.electron.listWorkspaceBoard(boardKind)
      .then((workspaceItems) => {
        if (cancelled) return;
        const next = workspaceItems.map(toMainBoardItem);
        setItems(next);
        setActive((id) => id || next[0]?.id || '');
      })
      .catch(() => {
        if (!cancelled) setError(isLearn ? '读取学习看板失败' : '读取工作看板失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [boardKind, isLearn]);

  function replaceBoardItems(workspaceItems: WorkspaceBoardItem[]) {
    const next = workspaceItems.map(toMainBoardItem);
    setItems(next);
    setActive((id) => next.some((item) => item.id === id) ? id : next[0]?.id || '');
  }

  function triggerBoardGeneration(itemId: string) {
    if (!window.electron) return;
    setItems((list) => list.map((item) => item.id === itemId ? { ...item, ai: 'generating', updated: todayStamp() } : item));
    void window.electron.generateWorkspaceBoardItem({ kind: boardKind, id: itemId })
      .then((result) => {
        replaceBoardItems(result.items);
        if (result.status === 'error') setError(`生成首轮内容失败：${result.error || 'unknown_error'}`);
      })
      .catch((error) => setError(`生成首轮内容失败：${errorMessage(error)}`));
  }

  function completeCurrent() {
    if (!current) return;
    setItems((list) => list.map((item) => item.id === current.id ? { ...item, status: 'done', ai: 'ready', updated: todayStamp() } : item));
    void window.electron?.updateWorkspaceBoardItem(boardKind, current.id, { status: 'done', aiState: 'ready' })
      .then(replaceBoardItems)
      .catch(() => setError('同步完成状态失败'));
  }

  function openWorkDir() {
    const path = current?.workDir;
    if (!path || path === '-') return;
    void window.electron?.openWorkspacePath(path).catch(() => setError('打开工作目录失败'));
  }

  function openCreate() {
    setCreateDraft({
      title: '',
      content: '',
      materials: '',
      priority: 'P2',
      status: 'doing',
    });
  }

  async function createItem() {
    if (!createDraft?.title.trim()) return;
    if (!isLearn && !createDraft.materials.trim()) return;

    if (window.electron) {
      setLoading(true);
      setError(null);
      try {
        const result = await window.electron.createWorkspaceBoardItem(isLearn
          ? {
              kind: 'learning',
              title: createDraft.title.trim(),
              status: createDraft.status,
              priority: priorityNumber(createDraft.priority),
              content: createDraft.content,
              materials: createDraft.materials,
            }
          : {
              kind: 'work',
              title: createDraft.title.trim(),
              status: createDraft.status,
              priority: priorityNumber(createDraft.priority),
              content: createDraft.content,
              workDir: createDraft.materials.trim(),
            });
        replaceBoardItems(result.items);
        setActive(result.item.id);
        setTab('对话');
        setCreateDraft(null);
        triggerBoardGeneration(result.item.id);
      } catch {
        setError(isLearn ? '创建学习项失败' : '创建任务失败');
      } finally {
        setLoading(false);
      }
      return;
    }

    const item = {
      id: `${isLearn ? 'l' : 'w'}-${Date.now()}`,
      title: createDraft.title.trim(),
      status: createDraft.status,
      priority: createDraft.priority,
      updated: todayStamp(),
      review: '复盘0',
      workDir: createDraft.materials.trim() || '~/workspace',
      ai: 'generating',
    };
    setItems((list) => [item, ...list]);
    setActive(item.id);
    setTab('对话');
    setCreateDraft(null);
  }

  return (
    <div className={`mp2-body ${listCollapsed ? 'entity-collapsed' : ''}`}>
      <EntityList
        items={displayItems}
        active={active}
        onPick={setActive}
        kind={kind}
        collapsed={listCollapsed}
        onToggleCollapsed={() => setListCollapsed((value) => !value)}
        onCreate={openCreate}
      />
      {!current ? (
        <section className="mp2-workspace">
          <div className="mp2-tree-empty">
            <strong>{loading ? '正在同步看板' : isLearn ? '还没有学习项' : '还没有任务'}</strong>
            <span>{error || (isLearn ? '新建学习项后会写入 learning/BOARD.md。' : '新建任务后会写入 tasks/BOARD.md。')}</span>
            <button onClick={openCreate}>{isLearn ? '新建学习项' : '新建任务'}</button>
          </div>
        </section>
      ) : (
      <section className="mp2-workspace">
        <div className="mp2-work-head">
          <div>
            <strong>{current.title}</strong>
            <div className="mp2-work-meta">
              <span className="mp2-meta-chip">{current.priority}</span>
              <span className={`mp2-meta-chip status ${current.status}`}>{statusText(current.status)}</span>
              <span className="mp2-meta-chip">updated {current.updated}</span>
              {!isLearn && <button className="mp2-meta-chip path" onClick={openWorkDir}>{(current as any).workDir}</button>}
              {isLearn && current.status === 'done' && <span className="mp2-meta-chip review">{(current as any).review}</span>}
            </div>
            <span>
              {current.priority} · {statusText(current.status)} · updated {current.updated}
              {!isLearn && ` · ${(current as any).workDir}`}
              {isLearn && current.status === 'done' && ` · ${(current as any).review}`}
            </span>
          </div>
          <div className="mp2-work-actions">
            <button onClick={() => onOpenBoard?.(isLearn ? 'learn' : 'office')}>
              {isLearn ? '学习看板' : '工作看板'}
            </button>
            <button
              className={`mp2-complete ${current.status === 'done' ? 'is-done' : ''}`}
              onClick={completeCurrent}
            >
              <Check size={14} /> {current.status === 'done' ? '已完成' : '完成'}
            </button>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mp2-subtabs" aria-label={isLearn ? '学习详情分类' : '任务详情分类'}>
            {tabs.map((name) => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="对话">
            <ChatPane kind={kind} item={current} onBoardItems={replaceBoardItems} onDetailChanged={() => setDetailVersion((value) => value + 1)} />
          </TabsContent>
          {tabs.filter((name) => name !== '对话').map((name) => (
            <TabsContent key={name} value={name}>
              <DocPane tab={name} kind={kind} item={current} onBoardItems={replaceBoardItems} detailVersion={detailVersion} />
            </TabsContent>
          ))}
        </Tabs>
      </section>
      )}

      {createDraft && (
        <div className="mp2-create-overlay">
          <form
            className="board-detail-panel board-create-panel mp2-create-panel"
            onSubmit={(event) => {
              event.preventDefault();
              createItem();
            }}
          >
            <div className="board-detail-hd">
              <div>
                <div className="board-detail-title-row">
                  <input
                    className="board-create-title-input"
                    value={createDraft.title}
                    autoFocus
                    placeholder={isLearn ? '学习项标题' : '任务目标'}
                    onChange={(event) => setCreateDraft((draft: any) => draft ? { ...draft, title: event.target.value } : draft)}
                  />
                  <span className="board-detail-state generating">CREATE</span>
                </div>
                <div className="board-detail-props">
                  <label className="board-detail-prop editable">
                    <span>优先级</span>
                    <select
                      value={createDraft.priority}
                      onChange={(event) => setCreateDraft((draft: any) => draft ? { ...draft, priority: event.target.value } : draft)}
                    >
                      {['P1', 'P2', 'P3', 'P4', 'P5'].map((priority) => (
                        <option key={priority} value={priority}>{priority}</option>
                      ))}
                    </select>
                  </label>
                  <div className="board-detail-prop">
                    <span>更新时间</span>
                    <strong>{todayStamp()}</strong>
                  </div>
                  <div className="board-detail-prop">
                    <span>{isLearn ? '复盘次数' : '状态'}</span>
                    <strong>{isLearn ? 0 : statusText(createDraft.status)}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="board-create-body">
              <label className="board-create-field">
                <span>{isLearn ? '学习内容' : '任务内容'}</span>
                <textarea
                  value={createDraft.content}
                  placeholder={isLearn ? '补充学习目标、范围或背景，可选' : '补充任务背景、交付要求或上下文，可选'}
                  onChange={(event) => setCreateDraft((draft: any) => draft ? { ...draft, content: event.target.value } : draft)}
                />
              </label>
              <label className="board-create-field">
                <span>{isLearn ? '学习资料' : '工作目录'}</span>
                <input
                  value={createDraft.materials}
                  placeholder={isLearn ? '文件、链接或资料说明，可选' : '例如：E:/tx_AIProduct/web，必填'}
                  onChange={(event) => setCreateDraft((draft: any) => draft ? { ...draft, materials: event.target.value } : draft)}
                />
              </label>
              <div className="board-create-field">
                <span>状态</span>
                <div className="board-create-status">
                  {(['todo', 'doing'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={createDraft.status === status ? 'active' : ''}
                      onClick={() => setCreateDraft((draft: any) => draft ? { ...draft, status } : draft)}
                    >
                      {statusText(status)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="board-create-actions">
              <button type="button" onClick={() => setCreateDraft(null)}>取消</button>
              <button type="submit" className="primary" disabled={loading || !createDraft.title.trim() || (!isLearn && !createDraft.materials.trim())}>创建</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function defaultChatMessages(kind: 'daily' | 'learn' | 'office', item: any): { role: 'user' | 'assistant'; text: string }[] {
  return [
    ...(kind === 'daily' && item?.summary ? [{ role: 'user' as const, text: item.summary }] : []),
    {
      role: 'assistant' as const,
      text: kind === 'daily'
        ? '我会把这段作为普通日常会话保留，不绑定学习项或任务。'
        : kind === 'learn'
        ? `当前学习项：${item?.title || '未选择'}。`
        : `当前任务：${item?.title || '未选择'}。`,
    },
  ];
}

function ChatPane({ kind, item, onBoardItems, onDetailChanged }: any) {
  const [activeSession, setActiveSession] = useState('');
  const [activeSessionFile, setActiveSessionFile] = useState('');
  const [sessions, setSessions] = useState<WorkspaceSession[]>([]);
  const [draft, setDraft] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [replying, setReplying] = useState(false);
  const [loadingTimeline, setLoadingTimeline] = useState(isElectronRenderer());
  const [timelineError, setTimelineError] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [pendingQuestion, setPendingQuestion] = useState<WorkspacePendingQuestion | null>(null);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; timestamp?: string }[]>(() => defaultChatMessages(kind, item));

  useEffect(() => {
    let cancelled = false;
    setDraft('');
    setReplyDraft('');
    setTimelineError(null);
    setReplyError(null);
    setPendingQuestion(null);
    setActiveSession('');
    setActiveSessionFile('');

    if (!window.electron) {
      setMessages(defaultChatMessages(kind, item));
      setSessions([]);
      setActiveSession('');
      setActiveSessionFile('');
      setLoadingTimeline(false);
      return;
    }

    setLoadingTimeline(true);
    void window.electron.readSessionTimeline({
      kind,
      parentId: kind === 'daily' ? undefined : item?.id,
      sessionId: kind === 'daily' ? item?.id : undefined,
      sessionFile: kind === 'daily' ? item?.file : undefined,
    })
      .then((result) => {
        if (cancelled) return;
        setSessions(result.session ? [result.session] : []);
        setActiveSession(result.session?.id || '');
        setActiveSessionFile(result.session?.file || '');
        setPendingQuestion(result.pendingQuestion || null);
        setMessages(result.messages.length > 0 ? result.messages : defaultChatMessages(kind, item));
      })
      .catch(() => {
        if (cancelled) return;
        setTimelineError('读取 session 历史失败');
        setPendingQuestion(null);
        setMessages(defaultChatMessages(kind, item));
      })
      .finally(() => {
        if (!cancelled) setLoadingTimeline(false);
      });

    return () => {
      cancelled = true;
    };
  }, [kind, item?.file, item?.id, item?.summary, item?.title]);

  async function sendMessage() {
    const text = draft.trim();
    if (!text || sending || (window.electron && kind !== 'daily' && !activeSession)) return;

    setDraft('');
    setSending(true);
    setMessages((list) => [...list, { role: 'user', text }]);

    try {
      const result = window.electron
        ? await window.electron.sendClaudeMessage({
          kind,
          message: text,
          parentId: kind === 'daily' ? undefined : item?.id,
          sessionId: activeSession || undefined,
          sessionFile: kind === 'daily' ? item?.file : activeSessionFile || undefined,
          itemTitle: item?.title,
          itemSummary: item?.summary,
        })
        : { ok: true, text: '浏览器预览模式不会调用 Claude CLI。' };
      setMessages((list) => [...list, { role: 'assistant', text: result.text }]);
      if (window.electron && kind !== 'daily') {
        const timeline = await window.electron.readSessionTimeline({
          kind,
          parentId: item?.id,
          sessionId: activeSession || undefined,
          sessionFile: activeSessionFile || undefined,
        });
        setSessions(timeline.session ? [timeline.session] : []);
        setActiveSession(timeline.session?.id || activeSession);
        setActiveSessionFile(timeline.session?.file || activeSessionFile);
        if (timeline.messages.length > 0) setMessages(timeline.messages);
        onDetailChanged?.();
      }
    } catch {
      setMessages((list) => [...list, { role: 'assistant', text: 'Claude 调用失败，请检查设置里的 CLI 配置。' }]);
    } finally {
      setSending(false);
    }
  }

  async function submitPendingReply() {
    const text = replyDraft.trim();
    if (!text || replying || kind !== 'learn' || !item?.id) return;

    setReplying(true);
    setReplyError(null);
    setMessages((list) => [...list, { role: 'user', text }]);

    try {
      const result = await window.electron.replyPendingQuestion({ kind: 'learning', id: item.id, message: text });
      onBoardItems?.(result.items);
      if (!result.ok) {
        setReplyError(result.error || 'Claude 没有推进追问，请重试。');
        setMessages((list) => [...list, { role: 'assistant', text: result.error || 'Claude 没有推进追问，请重试。' }]);
        return;
      }

      setReplyDraft('');
      if (result.status === 'ready') setPendingQuestion(null);
      setMessages((list) => [...list, { role: 'assistant', text: result.status === 'ready' ? '已继续推进学习计划。' : 'Claude 提出了新的追问。' }]);

      const timeline = await window.electron.readSessionTimeline({
        kind,
        parentId: item.id,
      });
      setSessions(timeline.session ? [timeline.session] : []);
      setActiveSession(timeline.session?.id || activeSession);
      setActiveSessionFile(timeline.session?.file || activeSessionFile);
      setPendingQuestion(timeline.pendingQuestion || null);
      if (timeline.messages.length > 0) setMessages(timeline.messages);
    } catch {
      setReplyError('追问回复失败，请检查 Claude 配置后重试。');
      setMessages((list) => [...list, { role: 'assistant', text: '追问回复失败，请检查 Claude 配置后重试。' }]);
    } finally {
      setReplying(false);
    }
  }

  return (
    <div className="mp2-chat">
      <div className="mp2-messages">
        {timelineError && <div className="mp2-tree-empty is-error">{timelineError}</div>}
        {kind === 'learn' && item?.ai === 'needs_reply' && pendingQuestion?.active && (
          <div className="mp2-tree-empty">
            <strong>{pendingQuestion.question}</strong>
            {pendingQuestion.options.length > 0 && (
              <div className="mp2-work-actions">
                {pendingQuestion.options.map((option) => (
                  <button key={option} onClick={() => setReplyDraft(option)}>{option}</button>
                ))}
              </div>
            )}
            {replyError && <span>{replyError}</span>}
            <div className="mp2-input">
              <span>&gt;</span>
              <textarea
                rows={1}
                value={replyDraft}
                placeholder="回复 Claude 的追问"
                onChange={(event) => setReplyDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void submitPendingReply();
                  }
                }}
              />
              <button disabled={replying || !replyDraft.trim()} onClick={() => void submitPendingReply()}>
                回复追问
              </button>
            </div>
          </div>
        )}
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} className={`mp2-msg ${message.role === 'user' ? 'user' : ''}`}>
            <span>{message.role === 'user' ? 'You' : 'Atlas'}</span>
            <p>{message.text}</p>
          </div>
        ))}
        {loadingTimeline && (
          <div className="mp2-msg">
            <span>Atlas</span>
            <p>正在读取 session...</p>
          </div>
        )}
        {sending && (
          <div className="mp2-msg">
            <span>Atlas</span>
            <p>Claude 正在处理...</p>
          </div>
        )}
      </div>
      {kind !== 'daily' && (
        <div className="mp2-sessions">
          <span>sessions</span>
          {sessions.map((session) => (
            <button
              key={session.id}
              className={activeSession === session.id ? 'active' : ''}
              onClick={() => {
                setActiveSession(session.id);
                setActiveSessionFile(session.file);
              }}
            >
              {session.id}
            </button>
          ))}
        </div>
      )}
      {window.electron && kind !== 'daily' && !loadingTimeline && !activeSession && (
        <div className="mp2-tree-empty">先创建或打开任务，绑定 session 后再继续对话。</div>
      )}
      <div className="mp2-input">
        <span>&gt;</span>
        <textarea
          rows={1}
          value={draft}
          placeholder={kind === 'office' ? '输入消息，Atlas 会写入当前 session' : '和 Atlas 说点什么'}
          disabled={window.electron && kind !== 'daily' && !activeSession}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              void sendMessage();
            }
          }}
        />
        <button aria-label="发送" disabled={sending || !draft.trim() || (window.electron && kind !== 'daily' && !activeSession)} onClick={() => void sendMessage()}><ArrowUp size={14} /></button>
      </div>
    </div>
  );
}

function FlashcardQuiz({ item }: any) {
  const [cards, setCards] = useState<LearningQuizCard[]>([]);
  const [filter, setFilter] = useState('all');
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newSource, setNewSource] = useState('');
  const filtered = filter === 'all' ? cards : cards.filter((card) => card.level === filter);
  const activeIndex = filtered.length ? clamp(index, 0, filtered.length - 1) : 0;
  const card = filtered[activeIndex];

  async function loadCards() {
    if (!item?.id || item.ai !== 'ready') return;
    if (!window.electron) {
      setError('当前环境不能访问 Workspace Quiz 服务');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await window.electron.ensureLearningQuiz({ kind: 'learning', id: item.id });
      setCards(result.cards || []);
      if (!result.ok) setError(result.error || '加载闪卡失败');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '加载闪卡失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setCards([]);
    setFilter('all');
    setIndex(0);
    setShowAnswer(false);
    setDraftAnswer('');
    setCreating(false);
    setError('');
    void loadCards();
  }, [item?.id, item?.ai]);

  function move(delta: number) {
    if (!filtered.length) return;
    setIndex((value) => (value + delta + filtered.length) % filtered.length);
    setShowAnswer(false);
    setDraftAnswer('');
  }

  async function mark(level: LearningQuizLevel) {
    if (!card || !item?.id || saving) return;
    setSaving(true);
    setError('');
    try {
      const result = await window.electron.saveLearningQuizAttempt({
        kind: 'learning',
        id: item.id,
        cardId: card.id,
        level,
        userAnswer: draftAnswer.trim() || card.userAnswer || ''
      });
      setCards(result.cards || []);
      if (!result.ok) setError('保存练习记录失败');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存练习记录失败');
    } finally {
      setSaving(false);
    }
  }

  async function createCard() {
    if (!item?.id || !newQuestion.trim() || !newAnswer.trim()) return;
    setSaving(true);
    setError('');
    try {
      const result = await window.electron.createLearningQuizCard({
        kind: 'learning',
        id: item.id,
        question: newQuestion.trim(),
        answer: newAnswer.trim(),
        source: newSource.trim()
      });
      setCards(result.cards || []);
      setCreating(false);
      setNewQuestion('');
      setNewAnswer('');
      setNewSource('');
      setFilter('all');
      setIndex(Math.max(0, (result.cards || []).length - 1));
      setShowAnswer(false);
      setDraftAnswer('');
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : '创建闪卡失败');
    } finally {
      setSaving(false);
    }
  }

  function statusMessage() {
    if (item?.ai === 'generating') return '学习内容仍在生成中，Quiz 会在 ready 后按需生成。';
    if (item?.ai === 'needs_reply') return '请先回复 Claude 的追问，再生成 Quiz。';
    if (item?.ai === 'error') return '学习项生成失败，修复后才能生成 Quiz。';
    return '当前学习项尚未 ready，不能生成 Quiz。';
  }

  return (
    <div className="mp2-doc mp2-flashcards">
      <div className="mp2-flash-head">
        <div>
          <span className="mp2-doc-label">FLASHCARDS</span>
          <h3>闪卡练习</h3>
        </div>
        <div className="mp2-flash-actions">
          {Object.keys(flashLevelMeta).map((level) => (
            <button key={level} aria-label={`筛选${flashLevelMeta[level].label}`} className={filter === level ? 'active' : ''} onClick={() => { setFilter(level); setIndex(0); setShowAnswer(false); }}>
              {flashLevelMeta[level].label}
            </button>
          ))}
          <button className="create" onClick={() => setCreating(true)} title="新建闪卡">
            <Plus size={13} />
          </button>
        </div>
      </div>

      {item?.ai !== 'ready' ? (
        <section className="mp2-flash-empty">
          <h3>Quiz 暂不可用</h3>
          <p>{statusMessage()}</p>
        </section>
      ) : loading ? (
        <section className="mp2-flash-empty">
          <h3>正在加载闪卡</h3>
          <p>Atlas 会读取学习项 Markdown；如果题库为空，会让 Claude 写入 Quiz 段。</p>
        </section>
      ) : error ? (
        <section className="mp2-flash-empty is-error">
          <h3>Quiz 加载失败</h3>
          <p>{error}</p>
          <button onClick={() => void loadCards()}>重试</button>
        </section>
      ) : (
      <div className="mp2-flash-stage">
        <button className="mp2-flash-nav" onClick={() => move(-1)} disabled={!filtered.length} title="上一张">
          <ChevronLeft size={18} />
        </button>

        {card ? (
          <section className={`mp2-flash-card ${card.level} ${showAnswer ? 'is-back' : ''}`}>
            <div className="mp2-flash-card-top">
              <span className={`mp2-flash-level ${card.level}`}>{flashLevelMeta[card.level].label}</span>
              <span>{activeIndex + 1} / {filtered.length}</span>
            </div>
            <div className="mp2-flash-question">{card.question}</div>
            {showAnswer ? (
              <div className="mp2-flash-answer">
                <span>正确答案</span>
                <p>{card.answer}</p>
                <em>{card.source}</em>
              </div>
            ) : (
              <textarea
                value={draftAnswer}
                rows={4}
                placeholder={card.userAnswer || '先写下你的答案，再翻面。'}
                onChange={(event) => setDraftAnswer(event.target.value)}
              />
            )}
            <div className="mp2-flash-foot">
              <button onClick={() => setShowAnswer((value) => !value)}>{showAnswer ? '回到问题' : '查看答案'}</button>
              <div>
                {(['unknown', 'learning', 'known'] as const).map((level) => (
                  <button key={level} className={card.level === level ? 'active' : ''} disabled={saving} onClick={() => void mark(level)}>
                    {flashLevelMeta[level].label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <section className="mp2-flash-empty">
            <h3>没有匹配的闪卡</h3>
            <p>切回全部，或用 + 生成一张新的抽查卡。</p>
          </section>
        )}

        <button className="mp2-flash-nav" onClick={() => move(1)} disabled={!filtered.length} title="下一张">
          <ChevronRight size={18} />
        </button>
      </div>
      )}

      {creating && item?.ai === 'ready' && (
        <div className="mp2-flash-create">
          <div>
            <span className="mp2-doc-label">NEW CARD</span>
            <strong>新增真实闪卡</strong>
          </div>
          <textarea
            value={newQuestion}
            rows={2}
            placeholder="问题"
            onChange={(event) => setNewQuestion(event.target.value)}
          />
          <textarea
            value={newAnswer}
            rows={3}
            placeholder="标准答案"
            onChange={(event) => setNewAnswer(event.target.value)}
          />
          <input
            value={newSource}
            placeholder="来源"
            onChange={(event) => setNewSource(event.target.value)}
          />
          <div>
            <button onClick={() => setCreating(false)}>取消</button>
            <button className="primary" onClick={() => void createCard()} disabled={saving || !newQuestion.trim() || !newAnswer.trim()}>创建闪卡</button>
          </div>
        </div>
      )}
    </div>
  );
}

function LearningReviewPanel({ item, onBoardItems }: any) {
  const diagnosisOptions = ['概念没懂', '边界混淆', '不会迁移', '表达不完整', '粗心'];
  const [review, setReview] = useState<LearningReviewResult | null>(null);
  const [diagnoses, setDiagnoses] = useState<Record<string, string>>({});
  const [recallText, setRecallText] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CompleteLearningReviewResult | null>(null);
  const stats = review?.stats || { known: 0, learning: 0, unknown: 0, unanswered: 0 };
  const weakCards = review?.weakCards || [];
  const canComplete = Boolean(recallText.trim()) && review?.status !== 'not_ready' && review?.status !== 'no_quiz_cards' && !saving && !loading;

  function loadReview() {
    if (!item?.id || !window.electron) return;
    setLoading(true);
    setError('');
    setResult(null);
    void window.electron.getLearningReview({ kind: 'learning', id: item.id })
      .then((response) => {
        setReview(response);
        if (response.error) setError(response.error);
      })
      .catch((loadError) => {
        setError(errorMessage(loadError));
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(() => {
    let cancelled = false;
    if (!item?.id || !window.electron) return;
    setLoading(true);
    setError('');
    setResult(null);
    void window.electron.getLearningReview({ kind: 'learning', id: item.id })
      .then((response) => {
        if (cancelled) return;
        setReview(response);
        if (response.error) setError(response.error);
      })
      .catch((loadError) => {
        if (!cancelled) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [item?.id]);

  async function completeReview() {
    if (!item?.id || !canComplete) return;
    setSaving(true);
    setError('');
    try {
      const response = await window.electron.completeLearningReview({
        kind: 'learning',
        id: item.id,
        recallText: recallText.trim(),
        diagnoses: Object.entries(diagnoses).map(([cardId, reason]) => ({ cardId, reason })),
        notes: notes.trim()
      });
      setResult(response);
      if (response.ok) onBoardItems?.(response.items);
      else setError(response.error || '完成复盘失败');
    } catch (completeError) {
      setError(errorMessage(completeError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mp2-doc">
      {error && <div className="mp2-tree-empty is-error">{error}</div>}
      <section className="mp2-doc-block wide">
        <span className="mp2-doc-label">REVIEW ROUND</span>
        <h3>复盘{result?.reviewRound ?? review?.reviewRound ?? 0}</h3>
        <p>{result?.summary || '基于 Quiz 检索结果做一次主动回忆，记录薄弱点并安排下一次复盘。'}</p>
        <em>
          {saving ? '保存中...' : result ? `已保存，下次复盘：${result.nextReviewDate}` : loading ? '读取 Review 数据' : `预计下次复盘：${review?.nextReviewDate || '-'}`}
        </em>
      </section>

      {loading && <div className="mp2-tree-empty">读取 Review 数据</div>}
      {review?.status === 'not_ready' && <div className="mp2-tree-empty">先完成学习内容生成，再进入复盘。</div>}
      {review?.status === 'no_quiz_cards' && <div className="mp2-tree-empty">先进入 Quiz 生成/创建闪卡。</div>}
      {review?.status === 'no_attempts' && <div className="mp2-tree-empty">没有有效检索记录，下次复盘设为明天</div>}

      <div className="mp2-doc-grid">
        <section className="mp2-doc-block">
          <span className="mp2-doc-label">QUIZ STATS</span>
          <strong>熟练 {stats.known}</strong>
          <strong>了解 {stats.learning}</strong>
          <strong>不懂 {stats.unknown}</strong>
          <strong>未作答 {stats.unanswered}</strong>
        </section>
        <section className="mp2-doc-block wide">
          <span className="mp2-doc-label">WEAK CARDS</span>
          {weakCards.length ? (
            <div className="mp2-doc-list">
              {weakCards.map((card) => (
                <div key={card.id}>
                  <strong>{card.question}</strong>
                  <p>你的答案：{card.userAnswer || '未作答'}</p>
                  <details>
                    <summary>正确答案</summary>
                    <p>{card.answer}</p>
                  </details>
                  <div>
                    {diagnosisOptions.map((option) => (
                      <button
                        key={option}
                        className={diagnoses[card.id] === option ? 'active' : ''}
                        disabled={saving}
                        onClick={() => setDiagnoses((current) => ({ ...current, [card.id]: option }))}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>当前没有薄弱或未作答闪卡。</p>
          )}
        </section>
        <section className="mp2-doc-block wide">
          <span className="mp2-doc-label">ACTIVE RECALL</span>
          <textarea
            rows={7}
            value={recallText}
            disabled={saving}
            placeholder="> 用自己的话重建这个主题..."
            onChange={(event) => setRecallText(event.target.value)}
          />
        </section>
        <section className="mp2-doc-block wide">
          <span className="mp2-doc-label">NOTES</span>
          <textarea
            rows={4}
            value={notes}
            disabled={saving}
            placeholder="补充学习策略或上下文"
            onChange={(event) => setNotes(event.target.value)}
          />
          <div>
            <button disabled={saving} onClick={() => loadReview()}>重新加载</button>
            <button className="primary" disabled={!canComplete} onClick={() => void completeReview()}>
              完成本轮复盘
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function stripFrontmatter(markdown: string): string {
  return markdown.replace(/^---\s*[\s\S]*?\s*---\s*/, '').trim();
}

function markdownSection(markdown: string, heading: string): string {
  const body = stripFrontmatter(markdown);
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return body.match(new RegExp(`## ${escaped}\\s*\\n+([\\s\\S]*?)(?=\\n## |$)`))?.[1]?.trim() || '';
}

function markdownSubsection(section: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return section.match(new RegExp(`### ${escaped}\\s*\\n+([\\s\\S]*?)(?=\\n### |$)`))?.[1]?.trim() || '';
}

function stripMarkdownCodeFence(value: string): string {
  return value.trim().replace(/^```[^\n]*\n?/, '').replace(/\n?```$/, '').trim();
}

function MarkdownValue({ value, fallback }: { value?: string; fallback: React.ReactNode }) {
  const text = value?.trim();
  if (!text) return <div className="mp2-doc-list">{fallback}</div>;

  return (
    <div className="mp2-doc-list">
      {text.split(/\r?\n/).filter(Boolean).map((line, index) => {
        const clean = line
          .replace(/^[-*]\s+\[[ xX]\]\s+/, '')
          .replace(/^[-*]\s+/, '')
          .replace(/^\d+\.\s+/, '');
        return <span key={`${clean}-${index}`}>{clean}</span>;
      })}
    </div>
  );
}

function DocPane({ tab, kind, item, onBoardItems, detailVersion }: any) {
  const isLearnView = kind === 'learn';
  const profile: any = isLearnView ? learningProfile(item) : officeProfile(item);
  const [detail, setDetail] = useState<WorkspaceBoardItemDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    if (!item?.id || !window.electron) return;
    let cancelled = false;
    setDetailError(null);
    setDetail(null);

    window.electron.readWorkspaceBoardItemDetail({ kind: isLearnView ? 'learning' : 'work', id: item.id })
      .then((next) => {
        if (!cancelled) setDetail(next);
      })
      .catch(() => {
        if (!cancelled) {
          setDetail(null);
          setDetailError(isLearnView ? '读取学习详情失败' : '读取任务详情失败');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLearnView, item?.id, item?.ai, detailVersion]);

  const learningDetail = detail ? markdownSection(detail.detailMarkdown, '学习详情') : '';
  const learningPlan = detail ? markdownSection(detail.detailMarkdown, '学习计划') : '';
  const goal = markdownSubsection(learningDetail, '学习目标');
  const mastery = markdownSubsection(learningDetail, '预期掌握点');
  const progress = markdownSubsection(learningDetail, '当前进度');
  const nextAction = markdownSubsection(learningDetail, 'Next Action');
  const summary = markdownSection(detail?.detailMarkdown || '', 'AI Summary');
  const chapters = markdownSubsection(learningPlan, '章节计划');
  const materials = markdownSubsection(learningPlan, '资料');
  const quizScope = markdownSubsection(learningPlan, 'Quiz 范围');
  const reviewFocus = markdownSubsection(learningPlan, '复盘重点');
  const workDetail = detail ? markdownSection(detail.detailMarkdown, '任务详情') : '';
  const workPhase = detail ? markdownSection(detail.detailMarkdown, '阶段分析') : '';
  const workGoal = markdownSubsection(workDetail, 'Goal');
  const workFeatures = markdownSubsection(workDetail, '要实现的功能');
  const workNextAction = markdownSubsection(workDetail, 'Next Action');
  const workNotes = markdownSection(detail?.detailMarkdown || '', 'Notes');
  const workSummary = markdownSection(detail?.detailMarkdown || '', 'AI Summary');
  const workSmallGoals = markdownSubsection(workPhase, '小目标');
  const workProgress = markdownSubsection(workPhase, '进展监控');
  const workRisks = markdownSubsection(workPhase, '风险与阻塞');
  const workFlowchart = markdownSubsection(workPhase, '流程图');

  if (isLearnView && tab === 'Quiz') {
    return <FlashcardQuiz key={item?.id} item={item} profile={profile} />;
  }

  if (isLearnView && tab === '学习详情') {
    return (
      <div className="mp2-doc">
        {detailError && <div className="mp2-tree-empty is-error">{detailError}</div>}
        <div className="mp2-doc-grid">
          <section className="mp2-doc-block wide">
            <span className="mp2-doc-label">LEARNING GOAL</span>
            <h3>学习目标</h3>
            {goal ? <p>{goal}</p> : <p>{profile.goal}</p>}
          </section>
          <section className="mp2-doc-block">
            <span className="mp2-doc-label">PROGRESS</span>
            <h3>当前进度</h3>
            {progress ? <p>{progress}</p> : <p>{profile.progress}</p>}
          </section>
          <section className="mp2-doc-block">
            <span className="mp2-doc-label">NEXT ACTION</span>
            <h3>下一步</h3>
            {nextAction ? <p>{nextAction}</p> : <p>{profile.next}</p>}
          </section>
          <section className="mp2-doc-block wide">
            <span className="mp2-doc-label">MASTERY</span>
            <h3>预期掌握点</h3>
            <MarkdownValue value={mastery} fallback={profile.mastery.map((text: string) => <span key={text}>{text}</span>)} />
          </section>
          <section className="mp2-doc-block wide">
            <span className="mp2-doc-label">AI SUMMARY</span>
            {summary ? <p>{summary}</p> : <p>{profile.summary}</p>}
          </section>
        </div>
      </div>
    );
  }

  if (isLearnView && tab === '学习计划') {
    return (
      <div className="mp2-doc">
        {detailError && <div className="mp2-tree-empty is-error">{detailError}</div>}
        <section className="mp2-doc-block wide">
          <span className="mp2-doc-label">CHAPTER PLAN</span>
          <h3>章节计划</h3>
          <MarkdownValue value={chapters} fallback={profile.chapters.map((chapter: any) => (
            <span className="mp2-doc-row" key={chapter.name}>
              {chapter.name}
              <i className={`mp2-doc-state ${chapter.state}`}>{statusText(chapter.state)}</i>
            </span>
          ))} />
        </section>
        <div className="mp2-doc-grid">
          <section className="mp2-doc-block">
            <span className="mp2-doc-label">MATERIALS</span>
            <h3>资料</h3>
            <MarkdownValue value={materials} fallback={profile.resources.map((text: string) => <span key={text}>{text}</span>)} />
          </section>
          <section className="mp2-doc-block">
            <span className="mp2-doc-label">FLASHCARD SCOPE</span>
            <h3>闪卡范围</h3>
            <MarkdownValue value={quizScope} fallback={profile.flashScope.map((text: string) => <span key={text}>{text}</span>)} />
          </section>
          <section className="mp2-doc-block wide">
            <span className="mp2-doc-label">REVIEW FOCUS</span>
            <h3>复盘重点</h3>
            <MarkdownValue value={reviewFocus} fallback={profile.reviewFocus.map((text: string) => <span key={text}>{text}</span>)} />
          </section>
        </div>
      </div>
    );
  }

  if (isLearnView && tab === '复盘') {
    return <LearningReviewPanel item={item} onBoardItems={onBoardItems} />;
  }

  if (!isLearnView && tab === '任务详情') {
    return (
      <div className="mp2-doc">
        {detailError && <div className="mp2-tree-empty is-error">{detailError}</div>}
        <div className="mp2-doc-grid">
          <section className="mp2-doc-block wide">
            <span className="mp2-doc-label">TASK GOAL</span>
            <h3>目标</h3>
            {workGoal ? <p>{workGoal}</p> : <p>{profile.goal}</p>}
          </section>
          <section className="mp2-doc-block">
            <span className="mp2-doc-label">FEATURES</span>
            <h3>要实现的功能</h3>
            <MarkdownValue value={workFeatures} fallback={profile.features.map((text: string) => <span key={text}>{text}</span>)} />
          </section>
          <section className="mp2-doc-block">
            <span className="mp2-doc-label">NEXT ACTION</span>
            <h3>下一步</h3>
            {workNextAction ? <p>{workNextAction}</p> : <p>{profile.next}</p>}
          </section>
          <section className="mp2-doc-block wide">
            <span className="mp2-doc-label">NOTES</span>
            {workNotes ? <p>{workNotes}</p> : <p>{profile.notes}</p>}
          </section>
          <section className="mp2-doc-block wide">
            <span className="mp2-doc-label">AI SUMMARY</span>
            {workSummary ? <p>{workSummary}</p> : <p>{profile.summary}</p>}
          </section>
        </div>
      </div>
    );
  }

  if (!isLearnView && tab === '阶段分析') {
    return (
      <div className="mp2-doc">
        {detailError && <div className="mp2-tree-empty is-error">{detailError}</div>}
        <section className="mp2-doc-block wide">
          <span className="mp2-doc-label">SMALL GOALS</span>
          <h3>小目标</h3>
          <MarkdownValue value={workSmallGoals} fallback={profile.phases.map((phase: any) => (
              <span className="mp2-doc-row" key={phase.name}>
                {phase.name}
                <i className={`mp2-doc-state ${phase.state}`}>{statusText(phase.state)}</i>
              </span>
            ))} />
        </section>
        <div className="mp2-doc-grid">
          <section className="mp2-doc-block">
            <span className="mp2-doc-label">PROGRESS</span>
            <h3>进展监控</h3>
            <MarkdownValue value={workProgress} fallback={profile.flow.map((text: string) => <span key={text}>{text}</span>)} />
          </section>
          <section className="mp2-doc-block">
            <span className="mp2-doc-label">RISKS</span>
            <h3>风险阻塞</h3>
            <MarkdownValue value={workRisks} fallback={profile.risks.map((text: string) => <span key={text}>{text}</span>)} />
          </section>
        </div>
        <section className="mp2-doc-block wide">
          <span className="mp2-doc-label">FLOWCHART</span>
          <h3>流程图</h3>
          {workFlowchart ? (
            <pre className="mp2-doc-list">{stripMarkdownCodeFence(workFlowchart)}</pre>
          ) : (
            <MarkdownValue value="" fallback={profile.flow.map((text: string) => <span key={text}>{text}</span>)} />
          )}
        </section>
      </div>
    );
  }

  const isPlan = tab === '学习计划' || tab === '阶段分析';

  return (
    <div className="mp2-doc">
      <section>
        <h3>{tab}</h3>
        <p>{kind === 'learn' ? '学习目标、预期掌握点、当前进度、Next Action 和 AI Summary 在这里集中展示。' : '任务目标、要实现的功能、Next Action、Notes 和 AI Summary 在这里集中展示。'}</p>
      </section>
      {isPlan && (
        <section>
          <h3>{kind === 'learn' ? '章节计划' : '小目标 / 流程'}</h3>
          <div className="mp2-steps">
            <span>01 · 准备上下文</span>
            <span>02 · 推进当前阶段</span>
            <span>03 · 验证与复盘</span>
          </div>
        </section>
      )}
      {tab === '复盘' && (
        <section>
          <h3>复盘重点</h3>
          <p>记录薄弱点、错题来源、下一次建议复盘日期和复盘轮次。</p>
        </section>
      )}
    </div>
  );
}

export function MainPanel({ tab = 'daily', onTab, onClose, onOpenBoard }: any) {
  const panelRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const [position, setPosition] = useState({ top: 96, right: 72 });
  const [collapsed, setCollapsed] = useState(false);
  const [dockSide, setDockSide] = useState<DockSide>(null);
  const [locked, setLocked] = useState(false);
  const [muted, setMuted] = useState(false);
  const activeTab = (tab || 'daily') as MainTab;

  function startDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (window.electron) return;
    const target = event.target as HTMLElement;
    if (target.closest('button')) return;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const startTop = rect.top;
    const startRight = window.innerWidth - rect.right;
    const panelWidth = rect.width;

    function move(e: PointerEvent) {
      const nextTop = clamp(startTop + e.clientY - startY, 28, window.innerHeight - 120);
      const nextRight = clamp(startRight - (e.clientX - startX), 0, window.innerWidth - 220);
      const nextLeft = window.innerWidth - nextRight - panelWidth;
      if (nextLeft < 18) {
        setPosition({ top: nextTop, right: window.innerWidth - panelWidth });
        setDockSide('left');
      } else if (nextRight < 18) {
        setPosition({ top: nextTop, right: 0 });
        setDockSide('right');
      } else {
        setPosition({ top: nextTop, right: nextRight });
        setDockSide(null);
      }
    }

    function up() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    }

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  function queueCollapse() {
    if (!dockSide || locked) return;
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setCollapsed(true), 200);
  }

  function cancelCollapse() {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
  }

  useEffect(() => {
    if (!window.electron) return;
    if (collapsed) {
      void window.electron.setMainRail(dockSide || 'right');
      return;
    }
    void window.electron.setMainPanel();
  }, [collapsed, dockSide]);

  if (collapsed) {
    return (
      <MainRail
        tab={activeTab}
        muted={muted}
        side={dockSide || 'right'}
        top={position.top}
        onWheelPassThrough={() => window.electron?.passThroughMouseEvents(1200)}
        onExpand={() => setCollapsed(false)}
      />
    );
  }

  return (
    <div
      ref={panelRef}
      className={`mp2-panel electron-panel ${dockSide ? `is-docked is-docked-${dockSide}` : ''}`}
      style={dockSide === 'left' ? { top: position.top, left: 0, right: 'auto' } : { top: position.top, right: position.right }}
      onMouseEnter={cancelCollapse}
      onMouseLeave={queueCollapse}
    >
      <MainTopbar
        tab={activeTab}
        onTab={onTab}
        onClose={onClose}
        muted={muted}
        onMuted={() => setMuted((v) => !v)}
        locked={locked}
        onLocked={() => setLocked((v) => !v)}
        onPointerDown={startDrag}
      />
      <PanelErrorBoundary>
        {activeTab === 'daily' && <DailyPage />}
        {activeTab === 'files' && <FilesPage />}
        {activeTab === 'learn' && <WorkPage kind="learn" onOpenBoard={onOpenBoard} />}
        {activeTab === 'office' && <WorkPage kind="office" onOpenBoard={onOpenBoard} />}
        {activeTab === 'settings' && <SettingsPanel />}
      </PanelErrorBoundary>
    </div>
  );
}
