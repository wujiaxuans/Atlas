import React, { useEffect, useState, useRef } from 'react';
import { FileText, Folder, Plus, X } from 'lucide-react';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '../ui/context-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';

type FileItem = {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'folder';
  ext?: string;
  lastOpened?: number;
  lastOpenedLabel?: string;
};

type BoardStatus = 'todo' | 'doing' | 'done';

type LearningItem = {
  id: string;
  title: string;
  status: BoardStatus;
  priority: number;
  updated: string;
  aiState: 'idle' | 'generating' | 'needs_reply' | 'ready' | 'error';
  summary: string;
  workDir?: string;
  reviewRound?: number;
};

type CreateDraft = {
  title: string;
  content: string;
  priority: number;
  status: Exclude<BoardStatus, 'done'>;
  materials: string;
};

type SettingsDraft = {
  onboardingCompleted?: boolean;
  chatStyle: string;
  dailyAvgHours: number;
  learningPreference: string;
  outputLanguage: string;
  nickname: string;
  occupation: string;
  userDetails: string;
  todayStatusOptions: string;
  workspacePath: string;
  claudeCliPath: string;
  claudeEnv: string;
  claudeVariables: string;
  claudeModel: string;
  claudeAvailable?: boolean;
  claudeDetectedPath?: string;
};

type ValidationState = {
  status: 'untested' | 'testing' | 'ok' | 'error';
  result?: ClaudeConfigValidationResult;
};

const presetModels = new Set(['default', 'claude-sonnet-4-20250514', 'claude-opus-4-20250514']);

function modelPreset(value: string): string {
  return presetModels.has(value) ? value : 'custom';
}

function updateDraftModel(draft: SettingsDraft, preset: string): SettingsDraft {
  if (preset === 'custom') {
    return { ...draft, claudeModel: presetModels.has(draft.claudeModel) ? '' : draft.claudeModel };
  }
  return { ...draft, claudeModel: preset };
}

function parseEnvError(value: string): string {
  const lines = value.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line || line.startsWith('#')) continue;
    const equals = line.indexOf('=');
    const key = line.slice(0, equals).trim();
    if (equals <= 0 || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return `第 ${index + 1} 行需要 KEY=value`;
  }
  return '';
}

function isOverlayWindow(): boolean {
  return new URLSearchParams(window.location.search).has('overlay');
}

function isElectronRenderer(): boolean {
  return Boolean(window.electron);
}

function fileTimeRank(label?: string): number {
  if (!label || label === '-') return 0;
  const parsed = Date.parse(label);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function toFileItem(file: WorkspaceFile): FileItem {
  return {
    id: file.id,
    name: file.name,
    path: file.path,
    type: file.type,
    ext: file.type === 'folder' ? undefined : file.name.split('.').pop(),
    lastOpened: fileTimeRank(file.lastOpened),
    lastOpenedLabel: file.lastOpened,
  };
}

function toLearningItem(item: WorkspaceBoardItem): LearningItem {
  return {
    id: item.id,
    title: item.title,
    status: item.status,
    priority: item.priority ?? 3,
    updated: item.updatedAt || dateStamp(),
    aiState: item.aiState ?? 'idle',
    summary: item.summary || '暂无摘要',
    workDir: item.workDir,
    reviewRound: item.reviewRound ?? 0,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function boardKindFromWorkFlag(isWork: boolean): WorkspaceBoardKind {
  return isWork ? 'work' : 'learning';
}

const mockFiles: FileItem[] = [
  { id: 'f1', name: 'PRD-v0.6.md', path: 'atlas/', type: 'file', ext: 'md', lastOpened: Date.now() - 1000 },
  { id: 'f2', name: 'Atlas Brand.fig', path: 'design/', type: 'file', ext: 'fig', lastOpened: Date.now() - 5000 },
  { id: 'f3', name: 'MiniDock.tsx', path: 'src/dock/', type: 'file', ext: 'tsx', lastOpened: Date.now() - 30000 },
  { id: 'f4', name: 'User Research.pdf', path: 'docs/', type: 'file', ext: 'pdf', lastOpened: Date.now() - 120000 },
  { id: 'f5', name: 'Roadmap-Q2.md', path: 'atlas/', type: 'file', ext: 'md', lastOpened: Date.now() - 240000 },
];

function getExtColor(ext?: string): string {
  if (ext === 'md') return 'var(--accent)';
  if (ext === 'pdf') return 'var(--warn)';
  return 'var(--ink-3)';
}

function dateStamp(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const learningItemsSeed: LearningItem[] = [
  {
    id: 'l1',
    title: 'WebGPU 着色器入门',
    status: 'doing',
    priority: 1,
    updated: dateStamp(),
    aiState: 'ready',
    summary: '已生成章节计划，下一步学习 bind group 与 pipeline layout。',
  },
  {
    id: 'l2',
    title: 'Rust 异步运行时',
    status: 'doing',
    priority: 2,
    updated: dateStamp(),
    aiState: 'needs_reply',
    summary: 'Claude 正在等待你确认是否先学 tokio task 调度。',
  },
  {
    id: 'l3',
    title: '信息架构 / IA 基础',
    status: 'todo',
    priority: 3,
    updated: dateStamp(),
    aiState: 'idle',
    summary: '待拆解学习详情与学习计划。',
  },
  {
    id: 'l4',
    title: '系统设计面试题集',
    status: 'todo',
    priority: 2,
    updated: dateStamp(-1),
    aiState: 'generating',
    summary: '正在整理题型范围与复习顺序。',
  },
  {
    id: 'l5',
    title: 'OKLCH 色彩空间',
    status: 'done',
    priority: 4,
    updated: dateStamp(-2),
    aiState: 'ready',
    summary: '已完成，建议下一轮复盘关注明度与色度的边界。',
    reviewRound: 1,
  },
];

const workItemsSeed: LearningItem[] = [
  {
    id: 'w1',
    title: 'Atlas 设置页联调',
    status: 'doing',
    priority: 1,
    updated: dateStamp(),
    aiState: 'ready',
    summary: '确认设置项写入 profile/preferences.md，并补齐缺失状态。',
    workDir: 'E:/tx_AIProduct/web',
  },
  {
    id: 'w2',
    title: 'Mini Dock 拖拽续接',
    status: 'doing',
    priority: 2,
    updated: dateStamp(),
    aiState: 'needs_reply',
    summary: '需要确认无 active session 时是否直接引导到 Main Panel。',
    workDir: 'E:/tx_AIProduct/web',
  },
  {
    id: 'w3',
    title: '文件入口拖拽接收',
    status: 'todo',
    priority: 2,
    updated: dateStamp(-1),
    aiState: 'generating',
    summary: 'Claude 正在整理文件入口的最小交互和边界状态。',
    workDir: 'E:/tx_AIProduct/web',
  },
  {
    id: 'w4',
    title: 'PRD v0.7 发布检查',
    status: 'done',
    priority: 3,
    updated: dateStamp(-2),
    aiState: 'ready',
    summary: '已完成主流程检查，剩余视觉一致性复核。',
    workDir: 'E:/tx_AIProduct',
  },
];

const boardGroups: { id: BoardStatus; label: string }[] = [
  { id: 'doing', label: '进行中' },
  { id: 'todo', label: '待开始' },
  { id: 'done', label: '已完成' },
];

export function MiniViewFiles({ onClose, position, onPositionChange }: any) {
  const [files, setFiles] = useState<FileItem[]>(() => isElectronRenderer() ? [] : mockFiles);
  const [isDragging, setIsDragging] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  const windowDragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startTop: 0,
    startRight: 0,
  });
  const recentFiles = files
    .filter(f => f.type === 'file' || f.type === 'folder')
    .sort((a, b) => (b.lastOpened || 0) - (a.lastOpened || 0))
    .slice(0, 5);

  useEffect(() => {
    void window.electron?.listWorkspaceFiles().then((workspaceFiles) => {
      setFiles(workspaceFiles.map(toFileItem));
    });
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const items = Array.from(e.dataTransfer.items);
    const droppedPaths: string[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) {
          const localPath = (file as File & { path?: string }).path;
          if (localPath) droppedPaths.push(localPath);
        }
      }
    }

    if (window.electron && droppedPaths.length > 0) {
      void window.electron.addWorkspacePathEntries(droppedPaths).then((workspaceFiles) => {
        setFiles(workspaceFiles.map(toFileItem));
      });
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) {
          const newFile: FileItem = {
            id: `new-${Date.now()}-${i}`,
            name: file.name,
            path: 'dropped/',
            type: 'file',
            ext: file.name.split('.').pop(),
            lastOpened: Date.now(),
          };
          setFiles(prev => [...prev, newFile]);
        }
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleFileDoubleClick = (file: FileItem) => {
    void window.electron?.openWorkspacePath(file.path);
  };

  const handleOpenInExplorer = (item: FileItem) => {
    void window.electron?.openWorkspacePath(item.path);
  };

  const handleWindowDragStart = (e: React.PointerEvent) => {
    if (isOverlayWindow()) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    windowDragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startTop: position?.top ?? 120,
      startRight: position?.right ?? 80,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleWindowDragMove = (e: React.PointerEvent) => {
    if (!windowDragRef.current.active) return;
    const dx = e.clientX - windowDragRef.current.startX;
    const dy = e.clientY - windowDragRef.current.startY;
    const nextTop = Math.max(32, Math.min(windowDragRef.current.startTop + dy, window.innerHeight - 56));
    const nextRight = Math.max(8, Math.min(windowDragRef.current.startRight - dx, window.innerWidth - 80));
    onPositionChange?.({ top: nextTop, right: nextRight });
  };

  const handleWindowDragEnd = (e: React.PointerEvent) => {
    if (!windowDragRef.current.active) return;
    windowDragRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <div className={`mini-view files-view ${isDragging ? 'is-dragging' : ''}`}
         ref={dropRef}
         style={{
           position: 'fixed',
           top: position?.top ?? 120,
           right: position?.right ?? 80,
           left: 'auto',
           transform: 'none',
           zIndex: 150,
         }}
         onDrop={handleDrop}
         onDragOver={handleDragOver}
         onDragLeave={handleDragLeave}>
      <div className="mv-hd"
           onPointerDown={handleWindowDragStart}
           onPointerMove={handleWindowDragMove}
           onPointerUp={handleWindowDragEnd}
           onPointerCancel={handleWindowDragEnd}>
        <span className="title" style={{textTransform:'uppercase', letterSpacing:'0.05em'}}>FILES</span>
        <button className="mv-close-btn" onClick={onClose}>
          <X size={20} />
        </button>
      </div>


      <div className="mv-section-h">RECENT</div>
      <div className="mv-list">
        {recentFiles.length === 0 && (
          <div className="mv-empty">DROP FILES HERE</div>
        )}
        {recentFiles.map((it) => (
          <ContextMenu key={it.id}>
            <ContextMenuTrigger asChild>
              <div className="mv-item"
                   onDoubleClick={() => handleFileDoubleClick(it)}>
                <span className="ico">
                  {it.type === 'folder'
                    ? <Folder size={16} style={{ color: getExtColor(it.ext) }} />
                    : <FileText size={16} style={{ color: getExtColor(it.ext) }} />}
                </span>
                <span className="name">{it.name}</span>
                <span className="path">{it.path}</span>
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem onClick={() => handleFileDoubleClick(it)}>
                Open
              </ContextMenuItem>
              <ContextMenuItem onClick={() => handleOpenInExplorer(it)}>
                Show in Explorer
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </div>

      {isDragging && (
        <div className="mv-drop-overlay">
          <div className="mv-drop-title">DROP TO ATTACH</div>
          <div className="mv-drop-sub">RELEASE INTO WORKSPACE</div>
        </div>
      )}
    </div>
  );
}

export function LearningBoardWindow({ onClose, position, onPositionChange, kind = 'learning' }: any) {
  const isWork = kind === 'work';
  const boardKind = boardKindFromWorkFlag(isWork);
  const [items, setItems] = useState<LearningItem[]>(() => isElectronRenderer() ? [] : isWork ? workItemsSeed : learningItemsSeed);
  const [selected, setSelected] = useState<LearningItem | null>(null);
  const [detailTab, setDetailTab] = useState<'detail' | 'plan'>('detail');
  const [createDraft, setCreateDraft] = useState<CreateDraft | null>(null);
  const [loading, setLoading] = useState(isElectronRenderer());
  const [error, setError] = useState<string | null>(null);
  const dragKey = isWork ? 'text/work-task-id' : 'text/learning-item-id';
  const createDisabled = loading || !createDraft || !createDraft.title.trim() || (isWork && !createDraft.materials.trim());
  const windowDragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startTop: 0,
    startRight: 0,
  });

  useEffect(() => {
    if (!window.electron) return;
    let cancelled = false;

    setLoading(true);
    void window.electron.listWorkspaceBoard(boardKind)
      .then((workspaceItems) => {
        if (cancelled) return;
        setItems(workspaceItems.map(toLearningItem));
      })
      .catch(() => {
        if (!cancelled) setError(isWork ? '读取工作看板失败' : '读取学习看板失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [boardKind, isWork]);

  function replaceBoardItems(workspaceItems: WorkspaceBoardItem[]) {
    const next = workspaceItems.map(toLearningItem);
    setItems(next);
    setSelected((current) => current ? next.find((item) => item.id === current.id) ?? null : current);
  }

  function triggerBoardGeneration(itemId: string, retry = false) {
    if (!window.electron) return;

    setItems(prev => prev.map(item => item.id === itemId ? { ...item, aiState: 'generating' } : item));
    setSelected(prev => prev?.id === itemId ? { ...prev, aiState: 'generating' } : prev);
    const request = { kind: boardKind, id: itemId };
    const generation = retry
      ? window.electron.retryWorkspaceBoardGeneration(request)
      : window.electron.generateWorkspaceBoardItem(request);

    void generation
      .then((result) => {
        replaceBoardItems(result.items);
        if (result.status === 'error') {
          setError(`${retry ? '重试生成失败' : '生成首轮内容失败'}：${result.error || 'unknown_error'}`);
        }
      })
      .catch((error) => setError(`${retry ? '重试生成失败' : '生成首轮内容失败'}：${errorMessage(error)}`));
  }

  const handleWindowDragStart = (e: React.PointerEvent) => {
    if (isOverlayWindow()) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    windowDragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startTop: position?.top ?? 40,
      startRight: position?.right ?? 80,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleWindowDragMove = (e: React.PointerEvent) => {
    if (!windowDragRef.current.active) return;
    const dx = e.clientX - windowDragRef.current.startX;
    const dy = e.clientY - windowDragRef.current.startY;
    const nextTop = Math.max(32, Math.min(windowDragRef.current.startTop + dy, window.innerHeight - 80));
    const nextRight = Math.max(8, Math.min(windowDragRef.current.startRight - dx, window.innerWidth - 120));
    onPositionChange?.({ top: nextTop, right: nextRight });
  };

  const handleWindowDragEnd = (e: React.PointerEvent) => {
    if (!windowDragRef.current.active) return;
    windowDragRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const sortedItems = [...items].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return String(b.updated).localeCompare(String(a.updated));
  });

  const moveItem = (itemId: string, status: BoardStatus) => {
    setItems(prev => prev.map(item => item.id === itemId ? { ...item, status, updated: dateStamp() } : item));
    if (!window.electron) return;

    void window.electron.updateWorkspaceBoardItem(boardKind, itemId, { status })
      .then(replaceBoardItems)
      .catch(() => setError('同步看板状态失败'));
  };

  const updateSelectedPriority = (priority: number) => {
    if (!selected) return;
    setItems(prev => prev.map(item => item.id === selected.id ? { ...item, priority, updated: dateStamp() } : item));
    setSelected(prev => prev ? { ...prev, priority, updated: dateStamp() } : prev);
    if (!window.electron) return;

    void window.electron.updateWorkspaceBoardItem(boardKind, selected.id, { priority })
      .then(replaceBoardItems)
      .catch(() => setError('同步优先级失败'));
  };

  const openCreateWindow = (status: BoardStatus) => {
    setSelected(null);
    setCreateDraft({
      title: '',
      content: '',
      priority: 2,
      status: status === 'doing' ? 'doing' : 'todo',
      materials: '',
    });
  };

  const createLearningItem = async () => {
    if (!createDraft) return;
    const title = createDraft.title.trim();
    if (!title) return;
    const materials = createDraft.materials.trim();
    if (isWork && !materials) return;

    if (window.electron) {
      setLoading(true);
      setError(null);
      try {
        const result = await window.electron.createWorkspaceBoardItem(isWork
          ? {
              kind: 'work',
              title,
              status: createDraft.status,
              priority: createDraft.priority,
              content: createDraft.content,
              workDir: materials,
            }
          : {
              kind: 'learning',
              title,
              status: createDraft.status,
              priority: createDraft.priority,
              content: createDraft.content,
              materials,
            });
        replaceBoardItems(result.items);
        setSelected(toLearningItem(result.item));
        setCreateDraft(null);
        triggerBoardGeneration(result.item.id);
      } catch {
        setError(isWork ? '创建任务失败' : '创建学习项失败');
      } finally {
        setLoading(false);
      }
      return;
    }

    const item: LearningItem = {
      id: `${isWork ? 'w' : 'l'}-${Date.now()}`,
      title,
      status: createDraft.status,
      priority: createDraft.priority,
      updated: dateStamp(),
      aiState: 'generating',
      summary: createDraft.content.trim()
        ? createDraft.content.trim()
        : materials
          ? isWork
            ? `工作目录：${materials}。Claude 正在生成任务详情与阶段分析。`
            : `已记录资料：${materials}。Claude 正在生成学习详情与学习计划。`
          : isWork
            ? 'Claude 正在生成任务详情与阶段分析。'
            : 'Claude 正在生成学习详情与学习计划。',
      workDir: isWork ? materials : undefined,
      reviewRound: isWork ? undefined : 0,
    };
    setItems(prev => [item, ...prev]);
    setCreateDraft(null);
  };

  return (
    <div className={`board-window ${isWork ? 'work-board-window' : 'learning-board-window'}`}
         style={{
           position: 'fixed',
           top: position?.top ?? 40,
           right: position?.right ?? 80,
           left: 'auto',
           transform: 'none',
           zIndex: 140,
         }}>
      <div className="board-hd"
           onPointerDown={handleWindowDragStart}
           onPointerMove={handleWindowDragMove}
           onPointerUp={handleWindowDragEnd}
           onPointerCancel={handleWindowDragEnd}>
        <div>
          <div className="board-title">{isWork ? 'WORK BOARD' : 'LEARNING BOARD'}</div>
        </div>
        <button className="mv-close-btn" onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      {error && <div className="board-error">{error}</div>}

      <div className="board-columns">
        {boardGroups.map(group => {
          const groupItems = sortedItems.filter(item => item.status === group.id);
          return (
            <div key={group.id}
                 className="board-col"
                 onDragOver={(e) => e.preventDefault()}
                 onDrop={(e) => {
                   e.preventDefault();
                   const itemId = e.dataTransfer.getData(dragKey);
                   if (itemId) moveItem(itemId, group.id);
                 }}>
              <div className="board-col-hd">
                <span>{group.label}</span>
                <span className="board-col-actions">
                  <b>{groupItems.length}</b>
                  {group.id !== 'done' && (
                    <button className="board-col-add" onClick={() => openCreateWindow(group.id)}>
                      <Plus size={12} />
                    </button>
                  )}
                </span>
              </div>
              <div className="board-card-stack">
                {groupItems.length === 0 && (
                  <div className="board-empty">{loading ? 'SYNCING' : 'EMPTY'}</div>
                )}
                {groupItems.map(item => (
                  <div key={item.id}
                       className={`board-card ai-${item.aiState}`}
                       draggable
                       title={item.summary}
                       onClick={() => {
                         setSelected(item);
                         setDetailTab('detail');
                       }}
                       onDragStart={(e) => {
                         e.dataTransfer.setData(dragKey, item.id);
                         e.dataTransfer.setData('text/plain', item.id);
                         e.dataTransfer.setData('application/x-atlas-card-kind', isWork ? 'office' : 'learn');
                         e.dataTransfer.setData('application/x-atlas-card-title', item.title);
                         e.dataTransfer.effectAllowed = 'move';
                       }}>
                    <div className="board-card-top">
                      <span className="board-priority">P{item.priority}</span>
                      <span className={`board-ai ${item.aiState}`}>{item.aiState.replace('_', ' ')}</span>
                    </div>
                    <div className="board-card-title">{item.title}</div>
                    <div className="board-card-meta">
                      <span>updated {item.updated}</span>
                      {!isWork && item.status === 'done' && <span>复盘{item.reviewRound ?? 0}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {createDraft && (
        <div className="board-detail">
          <form className="board-detail-panel board-create-panel"
                onSubmit={(e) => {
                  e.preventDefault();
                  createLearningItem();
                }}>
            <div className="board-detail-hd">
              <div>
                <div className="board-detail-title-row">
                  <input className="board-create-title-input"
                         value={createDraft.title}
                         autoFocus
                         placeholder={isWork ? '任务标题' : '标题'}
                         onChange={(e) => setCreateDraft(prev => prev ? { ...prev, title: e.target.value } : prev)} />
                  <span className="board-detail-state generating">CREATE</span>
                </div>
                <div className="board-detail-props">
                  <label className="board-detail-prop editable">
                    <span>优先级</span>
                    <select value={createDraft.priority}
                            onChange={(e) => setCreateDraft(prev => prev ? { ...prev, priority: Number(e.target.value) } : prev)}>
                      {[1, 2, 3, 4, 5].map(priority => (
                        <option key={priority} value={priority}>P{priority}</option>
                      ))}
                    </select>
                  </label>
                  <div className="board-detail-prop">
                    <span>更新时间</span>
                    <strong>{dateStamp()}</strong>
                  </div>
                  <div className="board-detail-prop">
                    <span>{isWork ? '工作目录' : '复盘次数'}</span>
                    <strong>{isWork ? (createDraft.materials.trim() || '待填写') : 0}</strong>
                  </div>
                </div>
              </div>
              <button type="button" className="mv-close-btn" onClick={() => setCreateDraft(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="board-create-body">
              <label className="board-create-field">
                <span>{isWork ? '任务内容' : '学习内容'}</span>
                <textarea value={createDraft.content}
                          placeholder={isWork ? '补充任务背景、交付要求或上下文，可选' : '补充学习目标、范围或背景，可选'}
                          onChange={(e) => setCreateDraft(prev => prev ? { ...prev, content: e.target.value } : prev)} />
              </label>
              <label className="board-create-field">
                <span>{isWork ? '工作目录' : '学习资料'}</span>
                <input value={createDraft.materials}
                       placeholder={isWork ? '例如：E:/tx_AIProduct/web（必填）' : '文件、链接或资料说明，可选'}
                       onChange={(e) => setCreateDraft(prev => prev ? { ...prev, materials: e.target.value } : prev)} />
              </label>
              <div className="board-create-field">
                <span>状态</span>
                <div className="board-create-status">
                  {(['todo', 'doing'] as const).map(status => (
                    <button key={status}
                            type="button"
                            className={createDraft.status === status ? 'active' : ''}
                            onClick={() => setCreateDraft(prev => prev ? { ...prev, status } : prev)}>
                      {status === 'todo' ? '待开始' : '进行中'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="board-create-actions">
              <button type="button" onClick={() => setCreateDraft(null)}>取消</button>
              <button type="button"
                      className="primary"
                      disabled={createDisabled}
                      onClick={createLearningItem}>
                创建
              </button>
            </div>
          </form>
        </div>
      )}

      {selected && (
        <div className="board-detail">
          <div className="board-detail-panel">
            <div className="board-detail-hd">
              <div>
                <div className="board-detail-title-row">
                  <div className="board-detail-title">{selected.title}</div>
                  <span className={`board-detail-state ${selected.aiState}`}>{selected.aiState.replace('_', ' ')}</span>
                </div>
                <div className="board-detail-props">
                  <label className="board-detail-prop editable">
                    <span>优先级</span>
                    <select value={selected.priority} onChange={(e) => updateSelectedPriority(Number(e.target.value))}>
                      {[1, 2, 3, 4, 5].map(priority => (
                        <option key={priority} value={priority}>P{priority}</option>
                      ))}
                    </select>
                  </label>
                  <div className="board-detail-prop">
                    <span>更新时间</span>
                    <strong>{selected.updated}</strong>
                  </div>
                  <div className="board-detail-prop">
                    <span>{isWork ? '工作目录' : '复盘次数'}</span>
                    <strong>{isWork ? (selected.workDir || '-') : (selected.reviewRound ?? 0)}</strong>
                  </div>
                </div>
              </div>
              <button className="mv-close-btn" onClick={() => setSelected(null)}>
                <X size={18} />
              </button>
            </div>
            <Tabs value={detailTab} onValueChange={(value) => setDetailTab(value as 'detail' | 'plan')}>
              <TabsList className="board-detail-tabs" aria-label={isWork ? '任务详情分类' : '学习详情分类'}>
                <TabsTrigger value="detail">
                  {isWork ? '任务详情' : '学习详情'}
                </TabsTrigger>
                <TabsTrigger value="plan">
                  {isWork ? '阶段分析' : '学习计划'}
                </TabsTrigger>
              </TabsList>
              <div className="board-detail-body">
                <TabsContent value="detail">
                  <div className="board-detail-section">
                  <div>
                    <span>{isWork ? '任务目标' : '学习目标'}</span>
                    <p>{selected.title}</p>
                  </div>
                  <div>
                    <span>{isWork ? '当前进展' : '当前进度'}</span>
                    <p>{selected.summary}</p>
                  </div>
                  <div>
                    <span>Next Action</span>
                    <p>{isWork ? '继续推进当前任务，完整对话请进入 Main Panel 办公页。' : '继续推进当前学习项，完整对话请进入 Main Panel 学习页。'}</p>
                  </div>
                  </div>
                </TabsContent>
                <TabsContent value="plan">
                  <div className="board-detail-section">
                  <div>
                    <span>{isWork ? '小目标' : '章节计划'}</span>
                    <p>{isWork ? '把当前任务拆成 3 个可执行小目标，并持续更新完成状态。' : '根据当前主题拆成 3 个学习小节，并按优先级推进。'}</p>
                  </div>
                  <div>
                    <span>{isWork ? '流程图' : '资料'}</span>
                    <p>{isWork ? '生成阶段分析时补充 mermaid 流程图，帮助判断阻塞点。' : '待从文件窗口或 Main Panel 关联学习资料。'}</p>
                  </div>
                  <div>
                    <span>{isWork ? '风险阻塞' : '复盘重点'}</span>
                    <p>{isWork ? '记录依赖、风险和需要用户确认的问题。' : '完成后记录卡点、关键概念与下一轮复盘问题。'}</p>
                  </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
            {selected.aiState === 'error' && (
              <div className="board-create-actions">
                <button type="button" className="primary" onClick={() => triggerBoardGeneration(selected.id, true)}>
                  重试生成
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function WorkBoardWindow(props: any) {
  return <LearningBoardWindow {...props} kind="work" />;
}

const settingsDefaults: SettingsDraft = {
  onboardingCompleted: false,
  chatStyle: '直接',
  dailyAvgHours: 4,
  learningPreference: '先拆目标，再用问题检查理解',
  outputLanguage: '简体中文',
  nickname: '',
  occupation: '',
  userDetails: '',
  todayStatusOptions: '悠闲 / 放松 / 小忙 / 累了 / 快寄了',
  workspacePath: './default-workspace',
  claudeCliPath: 'auto-detect',
  claudeEnv: '系统环境变量',
  claudeVariables: '',
  claudeModel: 'default',
};

export function SettingsWindow({ onClose, position, onPositionChange }: any) {
  const [tab, setTab] = useState<'profile' | 'config'>('profile');
  const [draft, setDraft] = useState<SettingsDraft>(settingsDefaults);
  const [status, setStatus] = useState<'idle' | 'detecting' | 'saving' | 'saved' | 'error'>('idle');
  const [validation, setValidation] = useState<ValidationState>({ status: 'untested' });
  const windowDragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startTop: 0,
    startRight: 0,
  });
  const requiredReady = draft.chatStyle.trim() && draft.dailyAvgHours > 0;

  useEffect(() => {
    if (!window.electron) return;
    let cancelled = false;

    void window.electron.getWorkspaceSettings()
      .then((settings) => {
        if (!cancelled) setDraft(settings);
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const update = (key: keyof SettingsDraft, value: string | number) => {
    setStatus('idle');
    if (key === 'claudeCliPath' || key === 'claudeModel' || key === 'claudeVariables') {
      setValidation({ status: 'untested' });
    }
    setDraft(prev => ({ ...prev, [key]: value }));
  };

  const updateModelPreset = (value: string) => {
    setStatus('idle');
    setValidation({ status: 'untested' });
    setDraft(prev => updateDraftModel(prev, value));
  };

  const detectClaude = async () => {
    if (!window.electron) return;
    setStatus('detecting');
    try {
      const settings = await window.electron.detectClaudeConfig();
      setDraft(settings);
      setStatus('idle');
    } catch {
      setStatus('error');
    }
  };

  const validateClaude = async () => {
    if (!window.electron) return;
    const envError = parseEnvError(draft.claudeVariables);
    if (envError) {
      setValidation({ status: 'error', result: { ok: false, error: envError } });
      return;
    }

    setValidation({ status: 'testing' });
    try {
      const result = await window.electron.validateClaudeConfig(draft);
      setValidation({ status: result.ok ? 'ok' : 'error', result });
    } catch (error) {
      setValidation({ status: 'error', result: { ok: false, error: errorMessage(error) } });
    }
  };

  const save = async () => {
    if (!requiredReady) return;
    if (!window.electron) {
      setStatus('saved');
      return;
    }

    setStatus('saving');
    try {
      setDraft(await window.electron.saveWorkspaceSettings(draft));
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  const handleWindowDragStart = (e: React.PointerEvent) => {
    if (isOverlayWindow()) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    windowDragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startTop: position?.top ?? 72,
      startRight: position?.right ?? 92,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleWindowDragMove = (e: React.PointerEvent) => {
    if (!windowDragRef.current.active) return;
    const dx = e.clientX - windowDragRef.current.startX;
    const dy = e.clientY - windowDragRef.current.startY;
    const nextTop = Math.max(32, Math.min(windowDragRef.current.startTop + dy, window.innerHeight - 80));
    const nextRight = Math.max(8, Math.min(windowDragRef.current.startRight - dx, window.innerWidth - 120));
    onPositionChange?.({ top: nextTop, right: nextRight });
  };

  const handleWindowDragEnd = (e: React.PointerEvent) => {
    if (!windowDragRef.current.active) return;
    windowDragRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <div className="settings-window"
         style={{
           top: position?.top ?? 72,
           right: position?.right ?? 92,
         }}>
      <div className="settings-hd"
           onPointerDown={handleWindowDragStart}
           onPointerMove={handleWindowDragMove}
           onPointerUp={handleWindowDragEnd}
           onPointerCancel={handleWindowDragEnd}>
        <div>
          <div className="settings-title">SETTINGS</div>
        </div>
        <button className="mv-close-btn" onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as 'profile' | 'config')} className="settings-shell">
        <TabsList className="settings-tabs" aria-label="设置分类">
          <TabsTrigger value="profile">
            个性化
          </TabsTrigger>
          <TabsTrigger value="config">
            配置
          </TabsTrigger>
        </TabsList>

        <div className="settings-body">
          <TabsContent value="profile">
            <div className="settings-grid">
              <label className="settings-field">
                <span>AI 对话风格 *</span>
                <select value={draft.chatStyle} onChange={(e) => update('chatStyle', e.target.value)}>
                  <option>直接</option>
                  <option>温和</option>
                  <option>苏格拉底式</option>
                </select>
              </label>
              <label className="settings-field">
                <span>平均每日学习/办公时长 *</span>
                <input type="number" min={1} max={16} value={draft.dailyAvgHours}
                       onChange={(e) => update('dailyAvgHours', Number(e.target.value))} />
              </label>
              <label className="settings-field">
                <span>输出语言</span>
                <select value={draft.outputLanguage} onChange={(e) => update('outputLanguage', e.target.value)}>
                  <option>简体中文</option>
                  <option>English</option>
                </select>
              </label>
              <label className="settings-field">
                <span>昵称</span>
                <input value={draft.nickname} placeholder="用户昵称" onChange={(e) => update('nickname', e.target.value)} />
              </label>
              <label className="settings-field">
                <span>职业</span>
                <input value={draft.occupation} placeholder="职业" onChange={(e) => update('occupation', e.target.value)} />
              </label>
              <label className="settings-field span-2">
                <span>学习偏好</span>
                <input value={draft.learningPreference} onChange={(e) => update('learningPreference', e.target.value)} />
              </label>
              <label className="settings-field span-2">
                <span>用户详情</span>
                <textarea value={draft.userDetails}
                          placeholder="兴趣、价值观、偏好，作为 Atlas 长期协作上下文"
                          onChange={(e) => update('userDetails', e.target.value)} />
              </label>
              <label className="settings-field span-2">
                <span>今日状态选项</span>
                <input value={draft.todayStatusOptions} onChange={(e) => update('todayStatusOptions', e.target.value)} />
              </label>
            </div>
          </TabsContent>
          <TabsContent value="config">
            <div className="settings-grid">
              <label className="settings-field span-2">
                <span>Workspace 路径</span>
                <input value={draft.workspacePath} onChange={(e) => update('workspacePath', e.target.value)} />
              </label>
              <div className="settings-config-card">
                <div>
                  <strong>Runtime</strong>
                  <span>{draft.claudeAvailable ? draft.claudeDetectedPath || 'Claude CLI 已配置' : 'CLI path / SDK runtime'}</span>
                </div>
                <button onClick={detectClaude} disabled={status === 'detecting'}>{status === 'detecting' ? '检测中' : '自动检测'}</button>
              </div>
              <label className="settings-field span-2">
                <span>Claude CLI path</span>
                <input value={draft.claudeCliPath} onChange={(e) => update('claudeCliPath', e.target.value)} />
              </label>
              <label className="settings-field">
                <span>Model preset</span>
                <select value={modelPreset(draft.claudeModel)} onChange={(e) => updateModelPreset(e.target.value)}>
                  <option value="default">default</option>
                  <option value="claude-sonnet-4-20250514">claude-sonnet-4-20250514</option>
                  <option value="claude-opus-4-20250514">claude-opus-4-20250514</option>
                  <option value="custom">custom</option>
                </select>
              </label>
              {modelPreset(draft.claudeModel) === 'custom' && (
                <label className="settings-field">
                  <span>Custom model</span>
                  <input value={draft.claudeModel} placeholder="例如 deepseek-v4-pro" onChange={(e) => update('claudeModel', e.target.value)} />
                </label>
              )}
              <label className="settings-field span-2">
                <span>Claude 自定义环境变量</span>
                <textarea value={draft.claudeVariables}
                          placeholder="KEY=value，每行一条"
                          onChange={(e) => update('claudeVariables', e.target.value)} />
              </label>
              <div className="settings-config-card">
                <div>
                  <strong>测试连接</strong>
                  <span>
                    {validation.status === 'testing'
                      ? 'SDK query testing'
                      : validation.status === 'ok'
                        ? `${validation.result?.resolvedPath || 'resolved'} / ${validation.result?.model || 'default'} / ${validation.result?.sdkSessionId || 'session ok'}`
                        : validation.status === 'error'
                          ? validation.result?.error || '测试失败'
                          : '未验证'}
                  </span>
                </div>
                <button onClick={validateClaude} disabled={validation.status === 'testing'}>
                  {validation.status === 'testing' ? '测试中' : '测试连接'}
                </button>
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>

      <div className="settings-actions">
        <span>{status === 'error' ? '保存失败' : status === 'saving' ? 'saving' : requiredReady ? 'ready' : '必填项未完成'}</span>
        <button onClick={save} disabled={!requiredReady || status === 'saving'}>
          {status === 'saved' ? '已保存' : status === 'saving' ? '保存中' : '保存'}
        </button>
      </div>
    </div>
  );
}

export function QuickSession({ kind, onClose }: any) {
  const isLearn = kind === "learn";
  const title = isLearn ? "LEARN" : "OFFICE";
  const itemTitle = isLearn ? "WEBGPU SHADERS INTRO" : "ATLAS V0.7 PREP";
  const placeholder = isLearn
    ? "CONTINUE NOTES 路 ASK A QUESTION..."
    : "UPDATE TASK 路 ENTER CMD...";
  return (
    <div className="mini-view session">
      <div className="mv-hd">
        <span className="title" style={{textTransform:'uppercase', letterSpacing:'0.05em'}}>{title}</span>
        
        <span className="x" onClick={onClose}>脳</span>
      </div>
      <div className="qs-status">
        <span className="t" style={{textTransform:'uppercase'}}>{itemTitle}</span>
        <span className="chip doing" style={{textTransform:'uppercase'}}><span className="d" />IN PROGRESS</span>
      </div>
      <div className="qs-stream">
        <div className="msg bot">
          <div style={{fontFamily:"var(--font-mono)",fontSize:10,color:"var(--ink-4)",marginBottom:4,letterSpacing:".04em"}}>
            SYS 路 {isLearn ? "LEARN" : "OFFICE"} SESSION #2
          </div>
          LAST TIME WE STOPPED AT {isLearn ? "BINDGROUP MEMORY ALIGNMENT" : "V0.7 RC1 REGRESSION TESTS"}.
          CONTINUE FROM HERE?
        </div>
        <div className="msg user" style={{textTransform:'uppercase'}}>YES, PROCEED.</div>
        <div className="msg bot">
          <span style={{display:"inline-block",height:7,width:"60%",background:"rgba(255,255,255,0.06)",borderRadius:4}} />
          <br/>
          <span style={{display:"inline-block",height:7,width:"80%",background:"rgba(255,255,255,0.06)",borderRadius:4,marginTop:6}} />
        </div>
      </div>
      <div className="qs-input">
        <div className="field" style={{textTransform:'uppercase'}}>&gt; {placeholder}</div>
      </div>
    </div>
  );
}
