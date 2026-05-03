import React, { useEffect, useRef, useState } from 'react';
import { Capybara, CapybaraHead, CapybaraResting } from './Capybara';
import {
  Coffee, Maximize2, Minimize2, ArrowUp, X as XIcon, Sparkles,
  Folder, BookOpen, PanelsTopLeft,
  BriefcaseBusiness, LayoutDashboard, Settings as SettingsIcon,
  ChevronLeft,
} from 'lucide-react';
import sittingIp from '../../imports/assets/picture-ip-sitting.png';
import thinkingIp from '../../imports/assets/picture-ip-thinking.png';
import workingIp from '../../imports/assets/picture-ip-working.png';
import avatarIp from '../../imports/assets/picture-ip-avatar.png';
import bubbleThinkingImg from '../../imports/assets/bubble-thinking1.png';
import bubbleStopImg from '../../imports/assets/bubble-stop1.png';

type ModeKind = 'DAY' | 'LRN' | 'WRK' | 'AI' | 'DND';
type TodayKind = 'level-1' | 'level-2' | 'level-3' | 'level-4' | 'level-5';

function MDTopbar({ mode = 'DAY', today, todayKind = 'level-1', dndOn = false, onDndToggle, onDragStart, onExpand, toolVariant = 'expand' }:
  { mode?: ModeKind; today: string; todayKind?: TodayKind; dndOn?: boolean; onDndToggle?: () => void; onDragStart?: (e: React.PointerEvent) => void; onExpand?: () => void; toolVariant?: 'expand' | 'shrink' }) {
  const Icon =
    mode === 'LRN' ? BookOpen :
    mode === 'WRK' ? BriefcaseBusiness :
    mode === 'AI'  ? Sparkles :
                     Coffee;
  return (
    <div className="md-topbar" onPointerDown={onDragStart} style={{ touchAction: 'none' }}>
      <div className="md-mode">
        <button className={`md-dnd ${dndOn ? 'off' : 'on'}`} aria-label="DND" onClick={onDndToggle} />
        <Icon size={14} strokeWidth={1.6} className="md-mode-icon" />
        <span className="md-mode-code">{mode}</span>
      </div>
      <div className={`md-today ${todayKind}`}>{today}</div>
      <div className="md-tools">
        <button className="md-icon-button" aria-label={toolVariant === 'shrink' ? 'SHRINK' : 'EXPAND'} onClick={onExpand}>
          {toolVariant === 'shrink'
            ? <Minimize2 size={14} strokeWidth={1.5} />
            : <Maximize2 size={14} strokeWidth={1.5} />
          }
        </button>
      </div>
    </div>
  );
}

const DOCK_W = 240;
const DOCK_H = 320;

export function MiniDock({ shape = "strip", state = "idle", muted = false, onDndToggle, dockMode = 'daily', onIconClick, onExpand, activeEntry }: any) {
  const icons: { key: string; iconKey: string }[] = [
    { key: 'files', iconKey: 'folder' },
    { key: 'learn-board', iconKey: 'panels' },
    { key: 'office-board', iconKey: 'dashboard' },
  ];
  const modeIconKey = dockMode === 'learn' ? 'book' : dockMode === 'office' ? 'briefcase' : 'coffee';
  return (
    <div className={`dock ${shape}`} data-state={state}>
      <button className={`dock-dnd ${muted ? 'off' : 'on'}`} aria-label="DND" onClick={onDndToggle} />
      <div className="dock-mode"><MDIcon kind={modeIconKey} size={16} /></div>
      <div className="dock-divider" />
      {icons.map(({ key, iconKey }) => (
        <div key={key}
             className={`dock-icon ${activeEntry === key ? "active" : ""}`}
             title={key}
             onClick={() => onIconClick && onIconClick(key)}>
          <MDIcon kind={iconKey} size={15} />
        </div>
      ))}
      <button className="dock-expand" aria-label="展开" onClick={onExpand}>
        <ChevronLeft size={14} strokeWidth={1.5} />
      </button>
    </div>
  );
}

function LineIcon({ kind, size = 56 }: any) {
  const s = size;
  const stroke = "var(--ink)";
  const fill = "none";
  const sw = 1.6;
  const common = { width: s, height: s, viewBox: "0 0 32 32", fill, stroke, strokeWidth: sw, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (kind) {
    case "files":
      return (
        <svg {...common}>
          <path d="M7 6h10l4 4v16H7z" />
          <path d="M17 6v4h4" />
          <path d="M11 16h10M11 20h10M11 24h7" />
        </svg>
      );
    case "learn":
      return (
        <svg {...common}>
          <path d="M4 11l12-5 12 5-12 5z" />
          <path d="M9 13.5v6c0 1.5 3 3 7 3s7-1.5 7-3v-6" />
          <path d="M28 11v7" />
        </svg>
      );
    case "learn-board":
      return (
        <svg {...common}>
          <rect x="5" y="6" width="22" height="16" rx="1.5" />
          <path d="M5 10h22" />
          <path d="M16 22v4M11 26h10" />
          <path d="M9 14h6M9 17h4" />
        </svg>
      );
    case "office":
      return (
        <svg {...common}>
          <rect x="5" y="10" width="22" height="14" rx="1.5" />
          <path d="M11 10V6h10v4" />
          <path d="M5 16h22" />
          <circle cx="16" cy="16" r="0.8" fill={stroke} stroke="none" />
        </svg>
      );
    case "office-board":
      return (
        <svg {...common}>
          <rect x="5" y="6" width="22" height="20" rx="1.5" />
          <path d="M10 11h4M10 15h6M10 19h3" />
          <path d="M19 11h3M19 15h3M19 19h3" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="3.5" />
          <path d="M16 5v3M16 24v3M5 16h3M24 16h3M8.5 8.5l2 2M21.5 21.5l2 2M23.5 8.5l-2 2M10.5 21.5l-2 2" />
        </svg>
      );
    default:
      return null;
  }
}

function BigIcon({ kind, size = 56, delay = 0 }: any) {
  return (
    <div className="bigicon-bubble" style={{animationDelay: `${delay}s`}}>
      <LineIcon kind={kind} size={size} />
    </div>
  );
}

const IDLE_SCREENS = [
  { id: "files",    label: "文件", icons: [{ key: "files", label: "文件" }] },
  { id: "learn",    label: "学习", icons: [
      { key: "learn",       label: "学习模式" },
      { key: "learn-board", label: "学习看板" },
  ]},
  { id: "office",   label: "办公", icons: [
      { key: "office",       label: "办公模式" },
      { key: "office-board", label: "工作看板" },
  ]},
  { id: "settings", label: "设置", icons: [{ key: "settings", label: "设置" }] },
];

function DockShell({ children, variant }: any) {
  return (
    <div className="dock-card-v2" data-variant={variant}
         style={{
           width: DOCK_W,
           height: DOCK_H,
           background: 'var(--glass-1)',
           backdropFilter: 'none',
           WebkitBackdropFilter: 'none',
           border: '0.5px solid var(--line)',
           borderRadius: 18,
           boxShadow: '0 1px 0 rgba(255,255,255,0.06) inset, 0 12px 40px rgba(0,0,0,0.55)',
           overflow: 'hidden',
           display: 'flex',
           flexDirection: 'column',
           position: 'relative',
           flex: '0 0 auto',
         }}>
      {children}
    </div>
  );
}

function IdleScreen({ screen, completed, doing, onChatClick, onIconClick }: any) {
  return (
    <div className="idle-screen">
      <div className="idle-top">
        <div className="idle-state">
          <span className="dot" /><span>{screen.label}</span>
        </div>
        <div className="idle-counts">
          <span>今日完成 <b>{completed}</b></span>
          <span className="sep">·</span>
          <span>进行中 <b>{doing}</b></span>
        </div>
      </div>

      <div className="idle-stage">
        <div className={`bigicon-row ${screen.icons.length > 1 ? "two" : "one"}`}>
          {screen.icons.map((ic: any, i: number) => (
            <div key={ic.key} className="bigicon-cell"
                 onClick={() => onIconClick && onIconClick(ic.key)}>
              <BigIcon kind={ic.key} size={screen.icons.length > 1 ? 40 : 56} delay={i * 0.3} />
              <div className="bigicon-label">{ic.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="idle-chat" onClick={onChatClick} style={{ position: 'relative', overflow: 'visible', marginTop: 20 }}>
        <div className="idle-chat-avatar" style={{ position: 'absolute', bottom: '100%', left: 16, marginBottom: -6, zIndex: 10 }}>
          <CapybaraResting scale={4.5} style={{ transform: "translateY(10px)", zIndex: -1, position: "relative", filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.25))" }} />
        </div>
        <div className="idle-chat-text" style={{ paddingLeft: 8 }}>
          <span style={{opacity:.55}}>›</span> 跟卡皮聊聊…
        </div>
        <div className="idle-chat-send">↵</div>
      </div>
    </div>
  );
}

type IdlePage =
  | { kind: 'one'; entries: { key: string; label: string; iconKey: string; active?: boolean }[] }
  | { kind: 'two'; entries: { key: string; label: string; iconKey: string }[] };

const MD_PAGES: IdlePage[] = [
  { kind: 'one', entries: [{ key: 'files', label: 'FILES', iconKey: 'folder' }] },
  { kind: 'two', entries: [
    { key: 'learn', label: 'LEARN', iconKey: 'book' },
    { key: 'learn-board', label: 'BOARD', iconKey: 'panels' },
  ]},
  { kind: 'two', entries: [
    { key: 'office', label: 'OFFICE', iconKey: 'briefcase' },
    { key: 'office-board', label: 'BOARD', iconKey: 'dashboard' },
  ]},
  { kind: 'one', entries: [{ key: 'settings', label: 'SETTINGS', iconKey: 'settings' }] },
];

function MDIcon({ kind, size = 27 }: { kind: string; size?: number }) {
  const props = { size, strokeWidth: 1.5 };
  switch (kind) {
    case 'folder':    return <Folder {...props} />;
    case 'book':      return <BookOpen {...props} />;
    case 'panels':    return <PanelsTopLeft {...props} />;
    case 'briefcase': return <BriefcaseBusiness {...props} />;
    case 'dashboard': return <LayoutDashboard {...props} />;
    case 'settings':  return <SettingsIcon {...props} />;
    case 'coffee':    return <Coffee {...props} />;
    default: return null;
  }
}

export function DockCardIdle({ onChatClick, onIconClick, onOpenMain, muted = false, dockMode = 'daily', todayStatus = '悠闲', todayLevel = 1, idlePage = 0, onIdlePageChange, onToggleMuted }: any) {
  const todayKind = `level-${Math.min(5, Math.max(1, todayLevel))}` as const;
  const cardRef = useRef<HTMLDivElement>(null);
  const lockRef = useRef(false);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      if (lockRef.current) return;
      if (Math.abs(e.deltaY) < 6) return;
      lockRef.current = true;
      onIdlePageChange?.((prev: number) => e.deltaY > 0
        ? Math.min(MD_PAGES.length - 1, prev + 1)
        : Math.max(0, prev - 1));
      setTimeout(() => { lockRef.current = false; }, 320);
    }

    card.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      card.removeEventListener("wheel", handleWheel);
    };
  }, []);

  const cur = MD_PAGES[idlePage];

  return (
    <div className="mdv2" ref={cardRef} style={{ touchAction: 'none' }}>
      <div className="md-inner">
        <MDTopbar mode={dockMode === 'daily' ? 'DAY' : dockMode === 'learn' ? 'LRN' : 'WRK'} today={todayStatus} todayKind={todayKind} dndOn={muted} onDndToggle={onToggleMuted} onExpand={onOpenMain} />
        <div className="md-carousel">
          {cur.kind === 'one' ? (
            <div className="md-page" key={idlePage}>
              <div className="md-entry" onClick={() => onIconClick && onIconClick(cur.entries[0].key)}>
                <div className={`md-bubble kind-${cur.entries[0].key} icon-${cur.entries[0].iconKey} ${cur.entries[0].active ? 'active' : ''}`}>
                  <MDIcon kind={cur.entries[0].iconKey} size={34} />
                  <div className="md-mode-label">{cur.entries[0].label}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="md-page two" key={idlePage}>
              {cur.entries.map((en) => (
                <div key={en.key} className="md-entry" onClick={() => onIconClick && onIconClick(en.key)}>
                  <div className={`md-bubble small kind-${en.key} icon-${en.iconKey}`}>
                    <MDIcon kind={en.iconKey} size={27} />
                    <div className="md-mode-label">{en.label}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="md-page-tabs">
          {MD_PAGES.map((_, i) => (
            <button key={i}
                    className={`md-page-tab ${i === idlePage ? 'active' : ''}`}
                    onClick={() => onIdlePageChange?.(i)}
                    aria-label={`page ${i + 1}`} />
          ))}
        </div>

        <img
          className="md-idle-ip"
          src={sittingIp}
          alt="Atlas sitting"
          style={{
            position: 'absolute',
            left: 8,
            bottom: 32,
            width: 64,
            height: 'auto',
            objectFit: 'contain',
            imageRendering: 'pixelated',
            pointerEvents: 'none',
          }}
        />

        <div className="md-chat-input" onClick={onChatClick}>
          <div className="md-placeholder">&gt; 和 Atlas 说点什么</div>
          <button className="md-send" aria-label="SEND">
            <ArrowUp size={15} strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function DockCardMessage({
  text = "第 1 节学完了吗？要不要现在抽查一下重点？",
  primary = "学完了，抽查我",
  secondary = "还没，稍后提醒",
  dockMode = 'daily',
  muted = false,
  todayStatus = '小忙',
  todayLevel = 3,
}: any) {
  const mode = dockMode === 'daily' ? 'LRN' : dockMode === 'learn' ? 'LRN' : 'WRK';
  const kind = `level-${Math.min(5, Math.max(1, todayLevel))}` as const;
  return (
    <div className="mdv2">
      <div className="md-inner">
        <MDTopbar mode={mode} today={todayStatus} todayKind={kind} dndOn={muted} />
        <div className="md-message-box">
          {text}
          <button className="md-ignore" aria-label="IGNORE">
            <XIcon size={13} strokeWidth={1.6} />
          </button>
        </div>
        <div className="md-actions">
          <button className="md-reply primary">{primary}</button>
          <button className="md-reply">{secondary}</button>
          <button className="md-reply with-send">
            <span>其他回答</span>
            <button className="md-send" aria-label="SEND">
              <ArrowUp size={12} strokeWidth={2} />
            </button>
          </button>
        </div>
      </div>
    </div>
  );
}

export function DockCardQuickReply({ text, options = [] }: any) {
  const [primary, secondary] = [options[0] ?? '看失败用例', options[1] ?? '发群里'];
  return <DockCardMessage text={text} primary={primary} secondary={secondary} />;
}

export function DockCardDrag({ dockMode = 'daily', muted = false, todayStatus = '专注', todayLevel = 3, onOpenMain, onCancel, onTaskDrop }: any) {
  const kind = `level-${Math.min(5, Math.max(1, todayLevel))}` as const;
  const isLearn = dockMode === 'learn';
  const isOffice = dockMode === 'office';
  const mode = dockMode === 'daily' ? 'DAY' : isLearn ? 'LRN' : 'WRK';
  const title = isLearn ? '要开启哪个学习？' : isOffice ? '要开启哪个任务？' : '拖入要继续的项目';
  const hint = isLearn ? '拖入学习项，或从学习看板选择' : isOffice ? '拖入办公任务，或从工作看板选择' : 'DROP ITEM TO CONTINUE';
  const acceptsDrag = (event: React.DragEvent<HTMLDivElement>) => {
    const types = Array.from(event.dataTransfer.types);
    return isLearn ? types.includes('text/learning-item-id') : isOffice ? types.includes('text/work-task-id') : false;
  };
  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (!acceptsDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';
  };
  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (!acceptsDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const itemId = event.dataTransfer.getData(isOffice ? 'text/work-task-id' : 'text/learning-item-id');
    if (!itemId) return;
    onTaskDrop?.({
      id: itemId,
      kind: isOffice ? 'office' : 'learn',
      title: event.dataTransfer.getData('application/x-atlas-card-title') || itemId,
    });
  };
  return (
    <div className="mdv2" onDragOver={handleDragOver} onDrop={handleDrop}>
      <div className="md-inner">
        <MDTopbar mode={mode} today={todayStatus} todayKind={kind} dndOn={muted} onExpand={onOpenMain} />
        <div className="md-drag-target" onClick={onOpenMain} onDragOver={handleDragOver} onDrop={handleDrop}>
          <div>
            <strong>{title}</strong>
            <span>{hint}</span>
          </div>
        </div>
        {onCancel && <button className="md-drag-cancel" onClick={onCancel}>取消</button>}
      </div>
    </div>
  );
}

export function DockCardThinking({ dockMode = 'daily', muted = false, todayStatus = '处理中', todayLevel = 3, onToggleMuted }: any) {
  const kind = `level-${Math.min(5, Math.max(1, todayLevel))}` as const;
  const mode = dockMode === 'daily' ? 'DAY' : dockMode === 'learn' ? 'LRN' : 'WRK';
  return (
    <div className="mdv2">
      <div className="md-inner">
        <MDTopbar mode={mode} today={todayStatus} todayKind={kind} dndOn={muted} onDndToggle={onToggleMuted} />
        <div className="md-state-stage">
          <div className="md-thinking-art">
            <img className="md-state-ip" src={thinkingIp} alt="thinking" />
            <button className="md-interrupt-bubble" aria-label="STOP">
              <img className="bubble-thinking" src={bubbleThinkingImg} alt="thinking" />
              <img className="bubble-stop" src={bubbleStopImg} alt="stop" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DockCardMuted({ dockMode = 'daily', muted = false, todayStatus = '快寄了', todayLevel = 5, onToggleMuted }: any) {
  const kind = `level-${Math.min(5, Math.max(1, todayLevel))}` as const;
  const mode = dockMode === 'daily' ? 'DAY' : dockMode === 'learn' ? 'LRN' : 'WRK';
  return (
    <div className="mdv2">
      <div className="md-inner">
        <MDTopbar mode={mode} today={todayStatus} todayKind={kind} dndOn={muted} onDndToggle={onToggleMuted} />
        <div className="md-state-stage">
          <img className="md-state-ip" src={workingIp} alt="muted" />
        </div>
        <p className="md-state-note">免打扰中，交互后恢复</p>
      </div>
    </div>
  );
}

export function DockCardCollapsed({ activeKey = 'dnd', onIconClick }: any) {
  const items: { key: string; Icon: any }[] = [
    { key: 'dnd', Icon: Coffee },
    { key: 'files', Icon: Folder },
    { key: 'learn-board', Icon: PanelsTopLeft },
    { key: 'office-board', Icon: LayoutDashboard },
  ];
  return (
    <div className="md-collapsed">
      <button className="md-dnd" aria-label="DND" />
      {items.map(({ key, Icon }) => (
        <button key={key}
                className={`md-rail-button ${activeKey === key ? 'active' : ''}`}
                onClick={() => onIconClick && onIconClick(key)}
                aria-label={key}>
          <Icon size={15} strokeWidth={1.5} />
        </button>
      ))}
    </div>
  );
}

export function DockCardQuickSession({ messages, dockMode = 'daily', muted = false, todayStatus = '小忙', todayLevel = 3, onOpenMain }: { messages?: { who: 'ai' | 'user'; text: string }[]; dockMode?: string; muted?: boolean; todayStatus?: string; todayLevel?: number; onOpenMain?: () => void }) {
  const [reply, setReply] = useState('');
  const items = messages ?? [
    { who: 'ai',   text: '上次你在做「Mini Dock 状态设计」，继续把 quick session 的交互整理完吗？' },
    { who: 'user', text: '继续，先给我一个可执行清单。' },
    { who: 'ai',   text: '可以。先锁定状态持久 UI，再处理拖拽接续和快速回复。' },
  ] as const;
  const kind = `level-${Math.min(5, Math.max(1, todayLevel))}` as const;
  return (
    <div className="mdv2 large">
      <div className="md-inner">
        <MDTopbar mode={dockMode === 'daily' ? 'WRK' : dockMode === 'learn' ? 'LRN' : 'WRK'} today={todayStatus} todayKind={kind} dndOn={muted} onExpand={onOpenMain} toolVariant="shrink" />
        <div className="md-quick-shell">
          <div className="md-session-line">
            <span className="md-avatar"><img src={avatarIp} alt="avatar" /></span>
            <span>resume session</span>
          </div>
          <div className="md-chat-log">
            {items.map((m, i) => (
              <div key={i} className={`md-bubble-msg ${m.who === 'user' ? 'user' : ''}`}>{m.text}</div>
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
                  event.preventDefault();
                  setReply('');
                }
              }}
              placeholder="输入轻量回复"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DockCardFlashcard({ question = '哈希冲突有哪些常见处理方式？', dockMode = 'daily', muted = false, todayStatus = '学习中', todayLevel = 3, onOpenMain }: any) {
  const kind = `level-${Math.min(5, Math.max(1, todayLevel))}` as const;
  return (
    <div className="mdv2 large">
      <div className="md-inner">
        <MDTopbar mode={dockMode === 'daily' ? 'LRN' : dockMode === 'learn' ? 'LRN' : 'WRK'} today={todayStatus} todayKind={kind} dndOn={muted} onExpand={onOpenMain} toolVariant="shrink" />
        <div className="md-flash-stage">
          <div className="md-src-stack" aria-label="learning card stack">
            <div className="md-src-card md-src-card-3" />
            <div className="md-src-card md-src-card-2" />
            <div className="md-src-card md-src-card-1" />
            <div className="md-src-card md-src-card-0">
              <div className="md-src-card-content">
                <div className="md-flash-question">{question}</div>
                <div className="md-flash-answer">&gt; 在这里输入你的回答</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DraggableDockWrapper({
  children,
  position = { x: 0, y: 0 },
  onPositionChange,
  onDockEdge,
}: {
  children: React.ReactNode;
  position?: { x: number; y: number };
  onPositionChange?: (pos: { x: number; y: number }) => void;
  onDockEdge?: (side: 'left' | 'right', centerY: number) => void;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const startMouse = useRef({ x: 0, y: 0 });
  const startPos = useRef({ x: 0, y: 0 });
  const startRect = useRef({ left: 0, right: 0, top: 0, bottom: 0 });

  function handleDragStart(e: React.PointerEvent) {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    dragging.current = true;
    startMouse.current = { x: e.clientX, y: e.clientY };
    startPos.current = { x: position.x, y: position.y };
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (rect) startRect.current = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    (e.target as Element).setPointerCapture(e.pointerId);
  }

  function handleDragMove(e: React.PointerEvent) {
    if (!dragging.current) return;
    let dx = e.clientX - startMouse.current.x;
    let dy = e.clientY - startMouse.current.y;
    const margin = 8;
    if (startRect.current.left + dx < margin) dx = margin - startRect.current.left;
    if (startRect.current.right + dx > window.innerWidth - margin) dx = window.innerWidth - margin - startRect.current.right;
    if (startRect.current.top + dy < 32) dy = 32 - startRect.current.top;
    if (startRect.current.bottom + dy > window.innerHeight - margin) dy = window.innerHeight - margin - startRect.current.bottom;
    onPositionChange?.({ x: startPos.current.x + dx, y: startPos.current.y + dy });
  }

  function handleDragEnd(e: React.PointerEvent) {
    if (!dragging.current) return;
    dragging.current = false;
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerY = rect.top + rect.height / 2;
    if (rect.right >= window.innerWidth - 8) {
      onDockEdge?.('right', centerY);
    } else if (rect.left <= 8) {
      onDockEdge?.('left', centerY);
    }
  }

  return (
    <div
      ref={wrapperRef}
      className="dock-card-drag-host"
      style={{
        position: 'fixed',
        top: 80,
        right: 60,
        zIndex: 40,
        transform: `translate(${position.x}px, ${position.y}px)`,
      }}
      onPointerDown={handleDragStart}
      onPointerMove={handleDragMove}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
    >
      {children}
    </div>
  );
}
