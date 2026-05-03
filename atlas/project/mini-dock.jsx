/* global React */
const { useState, useEffect, useRef } = React;

// ─────────────────────────────────────────────────────────────────────
// Mini Dock — P02 v3
// 所有状态尺寸统一: 240 × 320
// 大图标改为 SVG 线性图标 (非像素风); 卡皮巴拉 IP 仅出现在: 聊天框头像 / message / quick_reply / thinking / muted
// ─────────────────────────────────────────────────────────────────────

const DOCK_W = 240;
const DOCK_H = 320;

// 边贴的 dock 本身
function MiniDock({ shape = "strip", state = "idle", muted = false, onExpand, onIconClick, activeEntry }) {
  const map = { files: "F", learn: "L", office: "O", board: "B", settings: "S" };
  return (
    <div className={`dock ${shape}`} data-state={state}>
      <div className={`stat-dot ${state === "thinking" ? "thinking" : ""} ${muted ? "muted" : ""}`} />
      {Object.entries(map).map(([k, g]) => (
        <div key={k}
             className={`dock-icon ${activeEntry === k ? "active" : ""}`}
             title={k}
             onClick={() => onIconClick && onIconClick(k)}>
          <span>{g}</span>
        </div>
      ))}
      <div className="dock-divider" />
      <div className="dock-icon" title="展开" onClick={onExpand}><span>↗</span></div>
    </div>
  );
}

// ── SVG 大图标 (非像素风) ──────────────────────────────────────
function LineIcon({ kind, size = 56 }) {
  const s = size;
  const stroke = "rgba(230,237,243,0.85)";
  const fill = "none";
  const sw = 1.6;
  const common = { width: s, height: s, viewBox: "0 0 32 32", fill, stroke, strokeWidth: sw, strokeLinecap: "round", strokeLinejoin: "round" };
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

function BigIcon({ kind, size = 56, delay = 0 }) {
  return (
    <div className="bigicon-bubble" style={{animationDelay: `${delay}s`}}>
      <LineIcon kind={kind} size={size} />
    </div>
  );
}

// ── idle deck ─────────────────────────────────────────────────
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

function DockShell({ children, variant }) {
  return (
    <div className="dock-card-v2" data-variant={variant}
         style={{
           width: DOCK_W,
           height: DOCK_H,
           background: 'rgba(22, 27, 34, 0.85)',
           backdropFilter: 'blur(24px) saturate(160%)',
           WebkitBackdropFilter: 'blur(24px) saturate(160%)',
           border: '0.5px solid rgba(255,255,255,0.10)',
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

function IdleScreen({ screen, completed, doing, onChatClick, onIconClick }) {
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
          {screen.icons.map((ic, i) => (
            <div key={ic.key} className="bigicon-cell"
                 onClick={() => onIconClick && onIconClick(ic.key)}>
              <BigIcon kind={ic.key} size={screen.icons.length > 1 ? 40 : 56} delay={i * 0.3} />
              <div className="bigicon-label">{ic.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="idle-chat" onClick={onChatClick}>
        <div className="idle-chat-avatar">
          <CapybaraHead scale={2} />
        </div>
        <div className="idle-chat-text">
          <span style={{opacity:.55}}>›</span> 跟卡皮聊聊…
        </div>
        <div className="idle-chat-send">↵</div>
      </div>
    </div>
  );
}

function DockCardIdle({ onChatClick, onIconClick }) {
  const [idx, setIdx] = useState(0);
  const ref = useRef(null);
  const lockRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    function handleWheel(e) {
      e.preventDefault();
      if (lockRef.current) return;
      if (Math.abs(e.deltaY) < 6) return;
      lockRef.current = true;
      setIdx(prev => e.deltaY > 0
        ? Math.min(IDLE_SCREENS.length - 1, prev + 1)
        : Math.max(0, prev - 1));
      setTimeout(() => { lockRef.current = false; }, 320);
    }
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  return (
    <DockShell variant="idle">
      <div className="idle-deck" ref={ref}>
        <div className="idle-track" style={{transform: `translateY(${-idx * 25}%)`}}>
          {IDLE_SCREENS.map((s) => (
            <IdleScreen key={s.id} screen={s}
                        completed={4} doing={2}
                        onChatClick={onChatClick}
                        onIconClick={onIconClick} />
          ))}
        </div>
      </div>
      <div className="idle-dots">
        {IDLE_SCREENS.map((_, i) => (
          <span key={i} className={`d ${i === idx ? "on" : ""}`}
                onClick={() => setIdx(i)} />
        ))}
      </div>
    </DockShell>
  );
}

// ── message — Apple Watch 通知 ────────────────────────────────
function DockCardMessage({ text, source = "PRD-v0.6.md", time = "刚刚" }) {
  return (
    <DockShell variant="message">
      <div className="watch-notif">
        <div className="watch-notif-hd">
          <div className="watch-notif-avatar"><CapybaraHead scale={2} /></div>
          <div className="watch-notif-app">
            <div className="t">卡皮 · ATLAS</div>
            <div className="m">{time}</div>
          </div>
        </div>
        <div className="watch-notif-source">{source}</div>
        <div className="watch-notif-body">{text}</div>
        <div className="watch-notif-actions">
          <button className="watch-btn ghost">忽略</button>
          <button className="watch-btn primary">展开 →</button>
        </div>
      </div>
    </DockShell>
  );
}

// ── quick_reply ───────────────────────────────────────────────
function DockCardQuickReply({ text, options }) {
  return (
    <DockShell variant="quick_reply">
      <div className="watch-reply">
        <div className="watch-reply-bubble">
          <div className="watch-reply-avatar"><CapybaraHead scale={2} /></div>
          <div className="watch-reply-text">{text}</div>
        </div>
        <div className="watch-reply-options">
          {options.map((o, i) => (
            <button key={i} className="watch-reply-btn">
              <span className="num">{i + 1}</span>
              <span className="lab">{o}</span>
            </button>
          ))}
          <button className="watch-reply-btn custom">
            <span className="num">✎</span>
            <span className="lab">自定义回复</span>
          </button>
        </div>
      </div>
    </DockShell>
  );
}

// ── thinking ──────────────────────────────────────────────────
function DockCardThinking() {
  return (
    <DockShell variant="thinking">
      <div className="cap-scene" style={{display:'flex',alignItems:'center',justifyContent:'center'}}>
        <div className="cap-scene-bg" />
        <div className="cap-pose think" style={{position:'relative',zIndex:1,width:96,height:96,flex:'0 0 auto',display:'flex',alignItems:'center',justifyContent:'center'}}>
          <Capybara pose="think" scale={6} />
        </div>
      </div>
      <div className="cap-caption">
        <div className="ring" />
        <div>
          <div className="t">卡皮思考中…</div>
          <div className="m">读取 3 个文件 · 整理上下文</div>
        </div>
      </div>
    </DockShell>
  );
}

// ── muted ─────────────────────────────────────────────────────
function DockCardMuted() {
  return (
    <DockShell variant="muted">
      <div className="cap-scene work" style={{display:'flex',alignItems:'center',justifyContent:'center'}}>
        <div className="cap-scene-bg" />
        <div className="cap-pose work" style={{position:'relative',zIndex:1,width:96,height:96,flex:'0 0 auto',display:'flex',alignItems:'center',justifyContent:'center'}}>
          <Capybara pose="muted" scale={6} />
        </div>
      </div>
      <div className="cap-caption">
        <div className="muted-glyph">M</div>
        <div>
          <div className="t">专注模式 · 不打扰</div>
          <div className="m">2h 32m 后自动恢复</div>
        </div>
      </div>
    </DockShell>
  );
}

window.MiniDock = MiniDock;
window.DockCardIdle = DockCardIdle;
window.DockCardMessage = DockCardMessage;
window.DockCardQuickReply = DockCardQuickReply;
window.DockCardThinking = DockCardThinking;
window.DockCardMuted = DockCardMuted;
