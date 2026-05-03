import React, { useRef, useState, useCallback } from 'react';

import {
  useTweaks,
  TweaksPanel,
  TweakSection,
  TweakRow,
  TweakSlider,
  TweakToggle,
  TweakRadio,
  TweakSelect,
  TweakText,
  TweakNumber,
  TweakColor,
  TweakButton,
} from './components/TweaksPanel';

import { Capybara, CapybaraHead } from './components/Capybara';
import { MiniDock, DockCardIdle, DockCardMessage, DockCardDrag, DockCardQuickSession, DockCardThinking, DockCardMuted, DockCardFlashcard, DraggableDockWrapper } from './components/MiniDock';
import { LearningBoardWindow, MiniViewFiles, QuickSession, SettingsWindow, WorkBoardWindow } from './components/MiniViews';
import { MainPanel } from './components/MainPanel';

const TWEAK_DEFAULTS = {
  // Mini Dock (F02)
  dockState: "idle",               // idle | message | drag_wait | quick_session | thinking | muted
  quickSessionMode: "dialogue",    // dialogue | flashcard
  muted: false,
  dockMode: "daily",               // daily | learn | office
  pendingQuestion: "",             // Pending Question 文本
  hasPendingOptions: false,        // Pending Question 是否带选项

  // Main Panel (F03)
  mainPanelVisible: false,
  mainPanelTab: "daily",           // daily | files | learn | office
  mainPanelCollapsed: false,
  mainPanelLocked: false,

  // Board (F06)
  learnBoardVisible: false,
  officeBoardVisible: false,

  // Settings / Onboarding (F01, F04)
  onboardingCompleted: false,
  chatStyle: "直接",               // AI 对话风格
  outputLanguage: "简体中文",
  nickname: "",
  occupation: "",
  userDetails: "",
  dailyAvgHours: 4,
  todayLevel: 1,                     // 1-5
  todayLabels: ["悠闲", "放松", "小忙", "紧张", "崩溃"],

  // Claude Config (F04)
  claudeCliPath: "",
  claudeModel: "claude-sonnet-4-20250514",
  workspacePath: "./default-workspace",
};

const PENDING = [
  { name: "RC1 回归用例核对", tone: "cool", when: "5m" },
  { name: "WebGPU BindGroup 笔记", tone: "warm", when: "1h" },
  { name: "User Research 摘要", tone: "", when: "昨天" },
];

export default function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  // Workspace state
  // mode: "desktop" (only dock) | "mini" (dock + mini view) | "main" (dock + main panel)
  const [mode, setMode] = useState("desktop");
  const [activeView, setActiveView] = useState<string | null>(null); // "files" | "learn" | "office"
  const [filesViewOpen, setFilesViewOpen] = useState(false);
  const [filesViewPos, setFilesViewPos] = useState({ top: 120, right: 80 });
  const [learnBoardOpen, setLearnBoardOpen] = useState(false);
  const [learnBoardPos, setLearnBoardPos] = useState({ top: 40, right: 320 });
  const [officeBoardOpen, setOfficeBoardOpen] = useState(false);
  const [officeBoardPos, setOfficeBoardPos] = useState({ top: 72, right: 320 });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPos, setSettingsPos] = useState({ top: 72, right: 92 });
  const [mainTab, setMainTab] = useState("daily");
  const [idlePage, setIdlePage] = useState(0);
  const [dockPosition, setDockPosition] = useState({ x: 0, y: 0 });
  const [dockReturnState, setDockReturnState] = useState("idle");
  const [quickSessionMessages, setQuickSessionMessages] = useState<{ who: 'ai' | 'user'; text: string }[] | undefined>();
  const [dockHiddenSide, setDockHiddenSide] = useState<'left' | 'right' | null>(null);
  const [dockRailOffsetY, setDockRailOffsetY] = useState(0);
  const dockRailDragRef = useRef({ active: false, startY: 0, startOffsetY: 0, startCenterY: 0, height: 0 });
  const dockRailRef = useRef<HTMLDivElement>(null);

  const dockState = t.dockState;
  const muted = t.muted || dockState === "muted";
  const todayStatus = t.todayLabels[(t.todayLevel ?? 1) - 1] || "悠闲";

  React.useEffect(() => {
    if (dockState === "drag_wait") {
      openBoardForDockMode(t.dockMode);
    }
  }, [dockState, t.dockMode]);

  function openMini(kind: string) {
    if (kind === "settings" || kind === "board") {
      return;
    }
    setDockHiddenSide(null);
    setActiveView(kind);
    setMode("mini");
  }
  function openMain(tabId?: string) {
    if (tabId) setMainTab(tabId);
    setDockHiddenSide(null);
    setMode("main");
    setActiveView(tabId || null);
  }
  function closeMain() {
    setMode("desktop");
    setActiveView(null);
  }
  function closeMini() {
    setMode("desktop");
    setActiveView(null);
  }

  const [dockWrapperRef, setDockWrapperRef] = useState<HTMLDivElement | null>(null);

  function hideDockAtEdge(side: 'left' | 'right', centerY: number) {
    setDockHiddenSide(side);
    setDockRailOffsetY(centerY - window.innerHeight / 2);
    setDockPosition({ x: 0, y: 0 });
  }

  function restoreMiniDock() {
    const side = dockHiddenSide || 'right';
    const railRect = dockRailRef.current?.getBoundingClientRect();
    const cardWidth = dockState === 'quick_session' ? 380 : 220;
    const cardHeight = dockState === 'quick_session' ? 500 : 260;
    const gap = 12;
    const baseLeft = window.innerWidth - 60 - cardWidth;
    const rawLeft = side === 'right'
      ? (railRect?.left ?? window.innerWidth - 35) - gap - cardWidth
      : (railRect?.right ?? 35) + gap;
    const targetLeft = Math.max(8, Math.min(rawLeft, window.innerWidth - cardWidth - 8));
    const targetCenterY = railRect ? railRect.top + railRect.height / 2 : window.innerHeight / 2 + dockRailOffsetY;
    const targetTop = Math.max(32, Math.min(targetCenterY - cardHeight / 2, window.innerHeight - cardHeight - 8));
    setDockPosition({ x: targetLeft - baseLeft, y: targetTop - 80 });
    setDockHiddenSide(null);
    setMode("desktop");
    setActiveView(null);
  }

  function shrinkQuickSession() {
    const nextState = dockReturnState || "idle";
    setMode("desktop");
    setActiveView(null);
    setTweak("dockState", nextState);
    if (nextState === "drag_wait") {
      openBoardForDockMode(t.dockMode);
    }
  }

  function openBoardForDockMode(nextMode: string) {
    if (nextMode === "learn") {
      placeLearnBoardBesideDock();
      setLearnBoardOpen(true);
      setOfficeBoardOpen(false);
    } else if (nextMode === "office") {
      placeOfficeBoardBesideDock();
      setOfficeBoardOpen(true);
      setLearnBoardOpen(false);
    }
  }

  function enterDockMode(nextMode: "learn" | "office") {
    if (t.dockMode === nextMode) {
      setTweak("dockMode", "daily");
      setTweak("dockState", "idle");
      return;
    }

    setDockHiddenSide(null);
    setMode("desktop");
    setActiveView(null);
    setQuickSessionMessages(undefined);
    setTweak("dockMode", nextMode);
    setTweak("dockState", "drag_wait");

    openBoardForDockMode(nextMode);
  }

  function startDraggedTaskSession(card: { id: string; kind: "learn" | "office"; title: string }) {
    setDockHiddenSide(null);
    setMode("desktop");
    setActiveView(null);
    setDockReturnState("drag_wait");
    setTweak("dockMode", card.kind);
    setTweak("quickSessionMode", "dialogue");
    setLearnBoardOpen(false);
    setOfficeBoardOpen(false);
    setQuickSessionMessages([
      {
        who: "ai",
        text: card.kind === "learn"
          ? `已接入学习项「${card.title}」，我们继续推进这张学习卡。`
          : `已接入任务「${card.title}」，我们继续推进这张任务卡。`,
      },
    ]);
    setTweak("dockState", "quick_session");
  }

  function handleDockRailDragStart(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    dockRailDragRef.current = {
      active: true,
      startY: e.clientY,
      startOffsetY: dockRailOffsetY,
      startCenterY: rect.top + rect.height / 2,
      height: rect.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleDockRailDragMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dockRailDragRef.current.active) return;
    const { startY, startOffsetY, startCenterY, height } = dockRailDragRef.current;
    const minCenter = height / 2 + 12;
    const maxCenter = window.innerHeight - height / 2 - 12;
    const nextCenter = Math.max(minCenter, Math.min(maxCenter, startCenterY + e.clientY - startY));
    setDockRailOffsetY(startOffsetY + nextCenter - startCenterY);
  }

  function handleDockRailDragEnd(e: React.PointerEvent<HTMLDivElement>) {
    if (!dockRailDragRef.current.active) return;
    dockRailDragRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  }

  function placeFilesViewBesideDock() {
    const el = document.querySelector('.dock-card-drag-host .mdv2, .dock-card-drag-host .dock-card-v2, .dock-anchor .mdv2, .dock-anchor .dock-card-v2, .dock-anchor .dock.strip');
    if (!el) {
      setFilesViewPos({ top: 80 + dockPosition.y, right: 100 - dockPosition.x });
      return;
    }

    const r = el.getBoundingClientRect();
    const gap = 12;
    const viewHeight = 360;
    const top = Math.max(40, Math.min(r.top, window.innerHeight - viewHeight - 16));
    setFilesViewPos({
      top,
      right: Math.max(12, window.innerWidth - r.left + gap),
    });
  }

  function placeLearnBoardBesideDock() {
    const el = document.querySelector('.dock-card-drag-host .mdv2, .dock-card-drag-host .dock-card-v2, .dock-anchor .mdv2, .dock-anchor .dock-card-v2, .dock-anchor .dock.strip');
    if (!el) {
      setLearnBoardPos({ top: 40, right: 320 - dockPosition.x });
      return;
    }

    const r = el.getBoundingClientRect();
    const gap = 12;
    const viewHeight = 560;
    const top = Math.max(32, Math.min(r.top, window.innerHeight - viewHeight - 16));
    setLearnBoardPos({
      top,
      right: Math.max(12, window.innerWidth - r.left + gap),
    });
  }

  function placeOfficeBoardBesideDock() {
    const el = document.querySelector('.dock-card-drag-host .mdv2, .dock-card-drag-host .dock-card-v2, .dock-anchor .mdv2, .dock-anchor .dock-card-v2, .dock-anchor .dock.strip');
    if (!el) {
      setOfficeBoardPos({ top: 72, right: 320 - dockPosition.x });
      return;
    }

    const r = el.getBoundingClientRect();
    const gap = 12;
    const viewHeight = 560;
    const top = Math.max(32, Math.min(r.top, window.innerHeight - viewHeight - 16));
    setOfficeBoardPos({
      top,
      right: Math.max(12, window.innerWidth - r.left + gap),
    });
  }

  function onDockEntry(kind: string) {
    if (kind === "files") {
      placeFilesViewBesideDock();
      setFilesViewOpen(true);
    } else if (kind === "learn-board") {
      placeLearnBoardBesideDock();
      setLearnBoardOpen(true);
    } else if (kind === "office-board") {
      placeOfficeBoardBesideDock();
      setOfficeBoardOpen(true);
    } else if (kind === "learn" || kind === "office") {
      enterDockMode(kind);
    } else if (kind === "settings") {
      setSettingsOpen(true);
    } else if (kind === "board") {
      // out of scope
    }
  }

  return (
    <div className="desktop">
      <div className="menu-bar">
        <span className="apple" style={{ color: 'var(--accent)' }}>▶</span>
        <span className="item" style={{fontWeight:600}}>ATLAS.SYS</span>
        <span className="item">FILE</span>
        <span className="item">VIEW</span>
        <span className="item">PROC</span>
        <span className="item">NET</span>
        <span className="right" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'var(--accent)', fontSize: '10px', letterSpacing: '0.1em' }}>LIVE • 142ms</span>
          <span>CPU [||||||  ] 60%</span>
          <span>{new Date().toLocaleDateString("en-US", {month:"short", day:"numeric"}).toUpperCase()}</span>
          <span>14:32:05</span>
        </span>
      </div>

      <div className="desk-icons">
        <div className="icon"><div className="glyph folder" /><span>PRJ_01</span></div>
        <div className="icon"><div className="glyph folder" /><span>MEDIA</span></div>
        <div className="icon"><div className="glyph" /><span>LOG.MD</span></div>
      </div>

      <div className="fake-dock">
        <div className="app" /><div className="app" /><div className="app" />
        <div className="app" /><div className="app" /><div className="app" />
        <div className="app" /><div className="app" />
      </div>

      {mode === "main" && (
        <MainPanel
          tab={mainTab}
          onTab={setMainTab}
          onClose={closeMain}
          onOpenBoard={(kind: string) => {
            if (kind === "learn") {
              placeLearnBoardBesideDock();
              setLearnBoardOpen(true);
            } else if (kind === "office") {
              placeOfficeBoardBesideDock();
              setOfficeBoardOpen(true);
            }
          }}
        />
      )}

      {filesViewOpen && (
        <MiniViewFiles
          onOpenMain={() => openMain("files")}
          onClose={() => setFilesViewOpen(false)}
          position={filesViewPos}
          onPositionChange={setFilesViewPos}
        />
      )}

      {learnBoardOpen && (
        <LearningBoardWindow
          onClose={() => setLearnBoardOpen(false)}
          position={learnBoardPos}
          onPositionChange={setLearnBoardPos}
        />
      )}

      {officeBoardOpen && (
        <WorkBoardWindow
          onClose={() => setOfficeBoardOpen(false)}
          position={officeBoardPos}
          onPositionChange={setOfficeBoardPos}
        />
      )}

      {settingsOpen && (
        <SettingsWindow
          onClose={() => setSettingsOpen(false)}
          position={settingsPos}
          onPositionChange={setSettingsPos}
        />
      )}

      {!dockHiddenSide && (
        <DraggableDockWrapper position={dockPosition} onPositionChange={setDockPosition} onDockEdge={hideDockAtEdge}>
          {mode === "desktop" && dockState === "idle" && (
            <DockCardIdle
              muted={muted}
              dockMode={t.dockMode}
              todayStatus={todayStatus}
              todayLevel={t.todayLevel}
              idlePage={idlePage}
              onIdlePageChange={setIdlePage}
              onToggleMuted={() => setTweak("muted", !t.muted)}
              onChatClick={() => {
                setMode("desktop");
                setActiveView(null);
                setQuickSessionMessages(undefined);
                setDockReturnState(dockState === "quick_session" ? "idle" : dockState);
                setTweak("dockState", "quick_session");
              }}
              onOpenMain={() => openMain("daily")}
              onIconClick={(k: string) => {
                if (k === "files") {
                  placeFilesViewBesideDock();
                  setFilesViewOpen(true);
                }
                else if (k === "learn-board") {
                  placeLearnBoardBesideDock();
                  setLearnBoardOpen(true);
                }
                else if (k === "office-board") {
                  placeOfficeBoardBesideDock();
                  setOfficeBoardOpen(true);
                }
                else if (k === "learn") enterDockMode("learn");
                else if (k === "office") enterDockMode("office");
                else if (k === "settings") setSettingsOpen(true);
              }} />
          )}
          {mode === "desktop" && dockState === "message" && (
            <DockCardMessage text="检测到你在编辑 PRD-v0.6.md。需要我把昨天的研究结论整理成段落补进去吗?" dockMode={t.dockMode} muted={muted} todayStatus={todayStatus} todayLevel={t.todayLevel} />
          )}
          {mode === "desktop" && dockState === "drag_wait" && (
            <DockCardDrag
              dockMode={t.dockMode}
              muted={muted}
              todayStatus={todayStatus}
              todayLevel={t.todayLevel}
              onOpenMain={() => openMain(t.dockMode === "office" ? "office" : "learn")}
              onCancel={() => {
                setTweak("dockMode", "daily");
                setTweak("dockState", "idle");
                setLearnBoardOpen(false);
                setOfficeBoardOpen(false);
              }}
              onTaskDrop={startDraggedTaskSession}
            />
          )}
          {mode === "desktop" && dockState === "quick_session" && (
            <>
              {t.quickSessionMode === "flashcard" ? (
                <DockCardFlashcard
                  dockMode={t.dockMode}
                  muted={muted}
                  todayStatus={todayStatus}
                  todayLevel={t.todayLevel}
                  onOpenMain={shrinkQuickSession}
                />
              ) : (
                <DockCardQuickSession
                  messages={quickSessionMessages}
                  dockMode={t.dockMode}
                  muted={muted}
                  todayStatus={todayStatus}
                  todayLevel={t.todayLevel}
                  onOpenMain={shrinkQuickSession}
                />
              )}
            </>
          )}
          {mode === "desktop" && dockState === "thinking" && <DockCardThinking dockMode={t.dockMode} muted={muted} todayStatus={todayStatus} todayLevel={t.todayLevel} onToggleMuted={() => setTweak("muted", !t.muted)} />}
          {mode === "desktop" && dockState === "muted" && <DockCardMuted dockMode={t.dockMode} muted={muted} todayStatus={todayStatus} todayLevel={t.todayLevel} onToggleMuted={() => { if (t.muted) setTweak("muted", false); setTweak("dockState", "idle"); }} />}
        </DraggableDockWrapper>
      )}

      <div className={`dock-anchor ${dockHiddenSide ? `is-hidden-${dockHiddenSide}` : ''}`} ref={setDockWrapperRef}>

        {mode === "mini" && activeView === "learn" && (
          <QuickSession kind="learn"
            onOpenMain={() => openMain("learn")}
            onClose={closeMini}
          />
        )}
        {mode === "mini" && activeView === "office" && (
          <QuickSession kind="office"
            onOpenMain={() => openMain("office")}
            onClose={closeMini}
          />
        )}

        {dockHiddenSide && (
        <div
          ref={dockRailRef}
          className="dock-strip-drag"
          style={{ transform: `translateY(${dockRailOffsetY}px)` }}
          onPointerDown={handleDockRailDragStart}
          onPointerMove={handleDockRailDragMove}
          onPointerUp={handleDockRailDragEnd}
          onPointerCancel={handleDockRailDragEnd}
        >
          <MiniDock
            shape="strip"
            state={dockState}
            activeEntry={mode === "main" ? mainTab : activeView}
            muted={muted}
            dockMode={t.dockMode}
            onDndToggle={() => setTweak("muted", !t.muted)}
            onExpand={restoreMiniDock}
            onIconClick={onDockEntry}
          />
        </div>
        )}
      </div>

      <div className="note" style={{top: 36, left: 16}}>
        ▸ 桌面占位 · 真实场景下贴在用户的工作背景之上
      </div>
      {mode === "desktop" && (
        <div className="note" style={{top: 36, right: 16}}>
          ▸ Mini Dock 贴右边缘 · 当前状态: {dockState}
        </div>
      )}
      {mode === "main" && (
        <div className="note" style={{top: "10%", left: "50%", transform:"translateX(-50%)"}}>
          ▸ Main Panel · 屏幕宽 40% · 默认贴右居中 · 可拖动
        </div>
      )}

      <TweaksPanel>
        {/* ===== Mini Dock ===== */}
        <TweakSection label="Mini Dock" />
        <TweakSelect label="Dock 模式" value={t.dockMode}
                     options={["daily","learn","office"]}
                     onChange={(v: string) => setTweak("dockMode", v)} />
        <TweakSelect label="Dock 状态" value={t.dockState}
                     options={["idle","message","drag_wait","quick_session","thinking","muted"]}
                     onChange={(v: string) => setTweak("dockState", v)} />
        <TweakRadio label="Quick Session 模式" value={t.quickSessionMode}
                    options={["dialogue","flashcard"]}
                    onChange={(v: string) => setTweak("quickSessionMode", v)} />
        <TweakToggle label="免打扰" value={t.muted}
                     onChange={(v: boolean) => setTweak("muted", v)} />

        {/* ===== Main Panel ===== */}
        <TweakSection label="Main Panel" />
        <TweakToggle label="可见" value={t.mainPanelVisible}
                     onChange={(v: boolean) => setTweak("mainPanelVisible", v)} />
        <TweakSelect label="页面" value={t.mainPanelTab}
                     options={["daily","files","learn","office"]}
                     onChange={(v: string) => setTweak("mainPanelTab", v)} />
        <TweakToggle label="折叠" value={t.mainPanelCollapsed}
                     onChange={(v: boolean) => setTweak("mainPanelCollapsed", v)} />
        <TweakToggle label="锁定(贴边不隐藏)" value={t.mainPanelLocked}
                     onChange={(v: boolean) => setTweak("mainPanelLocked", v)} />

        {/* ===== Board ===== */}
        <TweakSection label="Board (F06)" />
        <TweakToggle label="学习看板" value={t.learnBoardVisible}
                     onChange={(v: boolean) => setTweak("learnBoardVisible", v)} />
        <TweakToggle label="工作看板" value={t.officeBoardVisible}
                     onChange={(v: boolean) => setTweak("officeBoardVisible", v)} />

        {/* ===== Pending Question (F10) ===== */}
        <TweakSection label="Pending Question (F10)" />
        <TweakText label="问题文本" value={t.pendingQuestion}
                   placeholder="这个阶段学完了吗?"
                   onChange={(v: string) => setTweak("pendingQuestion", v)} />
        <TweakToggle label="带选项" value={t.hasPendingOptions}
                     onChange={(v: boolean) => setTweak("hasPendingOptions", v)} />

        {/* ===== Onboarding (F01) ===== */}
        <TweakSection label="Onboarding (F01)" />
        <TweakToggle label="引导完成" value={t.onboardingCompleted}
                     onChange={(v: boolean) => setTweak("onboardingCompleted", v)} />
        <TweakSelect label="对话风格" value={t.chatStyle}
                     options={["直接","温和","幽默","严谨","苏格拉底"]}
                     onChange={(v: string) => setTweak("chatStyle", v)} />
        <TweakSelect label="输出语言" value={t.outputLanguage}
                     options={["简体中文","繁体中文","English","日本語"]}
                     onChange={(v: string) => setTweak("outputLanguage", v)} />
        <TweakText label="昵称" value={t.nickname}
                   placeholder="用户昵称"
                   onChange={(v: string) => setTweak("nickname", v)} />
        <TweakText label="职业" value={t.occupation}
                   placeholder="职业"
                   onChange={(v: string) => setTweak("occupation", v)} />
        <TweakText label="用户详情" value={t.userDetails}
                   placeholder="兴趣/价值观/偏好"
                   onChange={(v: string) => setTweak("userDetails", v)} />
        <TweakNumber label="日均时长" value={t.dailyAvgHours}
                     min={1} max={16} step={1} unit="h"
                     onChange={(v: number) => setTweak("dailyAvgHours", v)} />
        <TweakNumber label="今日状态等级" value={t.todayLevel}
                     min={1} max={5} step={1} unit="级"
                     onChange={(v: number) => setTweak("todayLevel", v)} />
        <TweakText label="状态1文字" value={t.todayLabels[0]}
                   onChange={(v: string) => { const labels = [...t.todayLabels]; labels[0] = v; setTweak("todayLabels", labels); }} />
        <TweakText label="状态2文字" value={t.todayLabels[1]}
                   onChange={(v: string) => { const labels = [...t.todayLabels]; labels[1] = v; setTweak("todayLabels", labels); }} />
        <TweakText label="状态3文字" value={t.todayLabels[2]}
                   onChange={(v: string) => { const labels = [...t.todayLabels]; labels[2] = v; setTweak("todayLabels", labels); }} />
        <TweakText label="状态4文字" value={t.todayLabels[3]}
                   onChange={(v: string) => { const labels = [...t.todayLabels]; labels[3] = v; setTweak("todayLabels", labels); }} />
        <TweakText label="状态5文字" value={t.todayLabels[4]}
                   onChange={(v: string) => { const labels = [...t.todayLabels]; labels[4] = v; setTweak("todayLabels", labels); }} />

        {/* ===== Claude Config (F04) ===== */}
        <TweakSection label="Claude 配置 (F04)" />
        <TweakText label="CLI 路径" value={t.claudeCliPath}
                   placeholder="/usr/local/bin/claude"
                   onChange={(v: string) => setTweak("claudeCliPath", v)} />
        <TweakSelect label="模型" value={t.claudeModel}
                     options={["claude-sonnet-4-20250514","claude-opus-4-20250514","claude-haiku-4-20250514"]}
                     onChange={(v: string) => setTweak("claudeModel", v)} />
        <TweakText label="Workspace 路径" value={t.workspacePath}
                   placeholder="./default-workspace"
                   onChange={(v: string) => setTweak("workspacePath", v)} />

        {/* ===== 导航快捷入口 ===== */}
        <TweakSection label="导航" />
        <TweakButton label="桌面态(只剩 Dock)"
                     onClick={() => { setMode("desktop"); setActiveView(null); }} />
        <TweakButton label="打开 mini_view 文件"
                     onClick={() => openMini("files")} />
        <TweakButton label="打开 Quick Session 学习"
                     onClick={() => openMini("learn")} />
        <TweakButton label="打开 Quick Session 办公"
                     onClick={() => openMini("office")} />
        <TweakButton label="展开 Main Panel · 文件"
                     onClick={() => openMain("files")} />
        <TweakButton label="展开 Main Panel · 学习"
                     onClick={() => openMain("learn")} />
        <TweakButton label="展开 Main Panel · 办公"
                     onClick={() => openMain("office")} />
      </TweaksPanel>
    </div>
  );
}
