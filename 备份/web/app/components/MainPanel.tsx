import React, { useState } from 'react';
import { Archive, PanelLeftClose, ArrowUp, Check } from 'lucide-react';

function MainPanelTopBar({ onClose, onOpenBoard }: any) {
  return (
    <div className="mp-top">
      <div className="ws">
        <div className="glyph" style={{color: 'var(--accent)'}}>★</div>
        <span style={{textTransform:'uppercase', letterSpacing:'0.05em'}}>SYSTEM.CORE</span>
      </div>
      <span className="mode" style={{letterSpacing:'0.05em'}}>LOCAL_NODE</span>
      <div className="lock">
        <span style={{textTransform:'uppercase'}}>SECURE</span>
        <div className="toggle" />
      </div>
      <div className="spacer" />
      <button className="top-btn" style={{textTransform:'uppercase'}} onClick={onOpenBoard}>DASHBOARD</button>
      <button className="top-btn" style={{textTransform:'uppercase'}}>ARCHIVE</button>
      <button className="iconbtn" title="CONFIG">S</button>
      <button className="iconbtn" title="MINIMIZE" onClick={onClose}>—</button>
    </div>
  );
}

function MainPanelTabs({ tab, onTab }: any) {
  const tabs = [
    { id: "files",  label: "FILES", g: "F" },
    { id: "learn",  label: "LEARN", g: "L" },
    { id: "office", label: "OFFICE", g: "O" },
  ];
  return (
    <div className="mp-tabs">
      {tabs.map(t => (
        <div key={t.id} className={`mp-tab ${tab === t.id ? "active" : ""}`}
             onClick={() => onTab(t.id)}>
          {tab === t.id && <span style={{color: 'var(--accent)', fontSize: '10px', marginRight: '6px'}}>★</span>}
          {!tab && <span className="glyph">{t.g}</span>}
          <span style={{letterSpacing:'0.05em', fontWeight: tab===t.id?500:400}}>{t.label}</span>
        </div>
      ))}
    </div>
  );
}

function FilesPage() {
  return (
    <div className="work" style={{flex:1}}>
      <div className="file-bar">
        <button className="btn-sm">+ ADD FILE</button>
        <button className="btn-sm">+ ADD DIR</button>
        <button className="btn-sm">SORT ▾</button>
        <span className="crumb" style={{marginLeft:14, letterSpacing:'0.02em'}}>
          <b>SYSTEM.CORE</b> / atlas / <b style={{color:"var(--ink)"}}>ROOT</b>
        </span>
      </div>
      <div className="file-search">&gt; SEARCH / FILTER FILES...</div>
      <div className="tree">
        <div className="tree-section-h">RECENT_FILES</div>
        <div className="tree-row">
          <span className="caret">·</span><span className="ico">md</span>
          <span className="name">PRD-v0.6.md</span><span className="meta">5m</span>
        </div>
        <div className="tree-row">
          <span className="caret">·</span><span className="ico">fig</span>
          <span className="name">Atlas Brand.fig</span><span className="meta">21m</span>
        </div>
        <div className="tree-row">
          <span className="caret">·</span><span className="ico">tsx</span>
          <span className="name">MiniDock.tsx</span><span className="meta">1h</span>
        </div>

        <div className="tree-section-h">PROJECT_ROOT</div>
        <div className="tree-row">
          <span className="caret">▾</span><span className="ico folder">/</span>
          <span className="name">atlas</span><span className="meta">12 ITEMS</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">▸</span><span className="ico folder">/</span>
          <span className="name">design</span><span className="meta">7 ITEMS</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">▾</span><span className="ico folder">/</span>
          <span className="name">docs</span><span className="meta">5 ITEMS</span>
        </div>
        <div className="tree-row depth-2">
          <span className="caret">·</span><span className="ico">md</span>
          <span className="name">PRD-v0.6.md</span><span className="meta">5m</span>
        </div>
        <div className="tree-row depth-2">
          <span className="caret">·</span><span className="ico">md</span>
          <span className="name">Roadmap-Q2.md</span><span className="meta">3h</span>
        </div>
        <div className="tree-row depth-2">
          <span className="caret">·</span><span className="ico">pdf</span>
          <span className="name">User Research.pdf</span><span className="meta">1d</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">▸</span><span className="ico folder">/</span>
          <span className="name">src</span><span className="meta">38 ITEMS</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">·</span><span className="ico">json</span>
          <span className="name">package.json</span><span className="meta">1d</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">·</span><span className="ico">md</span>
          <span className="name">README.md</span><span className="meta">2d</span>
        </div>

        <div className="tree-section-h">REFERENCES</div>
        <div className="tree-row">
          <span className="caret">·</span><span className="ico folder">^</span>
          <span className="name">~/Desktop/references</span><span className="meta">LINK</span>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ items, activeId, onPick, newLabel, wide, onCollapse }: any) {
  const groups = [
    { id: "todo",  label: "TODO", chip: "todo" },
    { id: "doing", label: "DOING", chip: "doing" },
    { id: "done",  label: "DONE", chip: "done" },
  ];
  return (
    <div className={`side ${wide ? "wide" : ""}`}>
      <div className="side-hd">
        <button className="new-btn">+ {newLabel}</button>
        <button
          onClick={onCollapse}
          title="COLLAPSE SIDEBAR"
          style={{
            flex: "0 0 auto",
            width: 28,
            height: 28,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "1px solid var(--line-2)",
            borderRadius: 6,
            color: "var(--ink-2)",
            cursor: "pointer",
            padding: 0,
            fontFamily: "var(--font-mono)",
          }}
        >
          <PanelLeftClose size={14} strokeWidth={1.5} />
        </button>
      </div>
      <div className="side-list">
        {groups.map(g => {
          const list = items.filter((i: any) => i.status === g.id);
          return (
            <div key={g.id}>
              <div className="side-group">
                <span>{g.label}</span>
                <span className="count">{list.length}</span>
              </div>
              {list.map((it: any) => (
                <div key={it.id}
                     className={`side-item ${activeId === it.id ? "active" : ""}`}
                     onClick={() => onPick(it.id)}>
                  <span className="chip" style={{padding:0,border:0}}>
                    <span className="d" style={{
                      background: g.chip === "doing" ? "#3b9eff"
                        : g.chip === "done" ? "var(--ok, #21c07a)" : "var(--ink-4)",
                      boxShadow: g.chip === "doing"
                        ? "0 0 6px #3b9eff"
                        : g.chip === "done"
                        ? "0 0 6px var(--ok, #21c07a)"
                        : "none"
                    }} />
                  </span>
                  <span className="name">{it.title}</span>
                  {activeId === it.id && (
                    <button
                      className="iconbtn"
                      style={{marginLeft: "auto", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", opacity: 0.6}}
                      title="ARCHIVE"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <Archive size={12} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              ))}
              {list.length === 0 && (
                <div style={{padding:"4px 12px 6px", fontFamily:"var(--font-mono)",
                  fontSize:10, color:"var(--ink-5)"}}>—</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SubTabs({ tabs, active, onPick }: any) {
  return (
    <div className="subtabs">
      {tabs.map((t: string) => (
        <div key={t}
             className={`subtab ${active === t ? "active" : ""}`}
             onClick={() => onPick(t)}>
          {t}
        </div>
      ))}
    </div>
  );
}

function ChatTab({ kind, sessions = ["1","2","3"], activeSession = "2" }: any) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const taRef = React.useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = React.useState("");
  const [maxH, setMaxH] = React.useState<number>(160);

  React.useEffect(() => {
    const compute = () => {
      const h = wrapRef.current?.clientHeight ?? 0;
      setMaxH(Math.max(60, Math.floor(h * 0.4)));
    };
    compute();
    const ro = new ResizeObserver(compute);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    const next = Math.min(ta.scrollHeight, maxH);
    ta.style.height = next + "px";
    ta.style.overflowY = ta.scrollHeight > maxH ? "auto" : "hidden";
  }, [value, maxH]);

  return (
    <div ref={wrapRef} style={{display:"flex", flexDirection:"column", flex:1, minHeight:0}}>
      <div className="chat-stream" style={{flex:1, minHeight:0}}>
        <div className="chat-msg">
          <div className="who">CLAUDE · session #{activeSession}</div>
          <div className="bubble">
            上次我们停在 {kind === "learn" ? "BindGroup 内存对齐" : "v0.7 RC1 回归用例"}。
            <span className="ph mid"></span>
            <span className="ph short"></span>
            要从这里继续吗?
          </div>
        </div>
        <div className="chat-msg user">
          <div className="who">YOU</div>
          <div className="bubble">嗯,继续。先把上下文回顾一下。</div>
        </div>
        <div className="chat-msg">
          <div className="who">CLAUDE</div>
          <div className="bubble">
            <span className="ph mid"></span>
            <span className="ph"></span>
            <span className="ph short"></span>
          </div>
        </div>
      </div>
      <div className="chat-foot">
        <div
          className="chat-input"
          style={{
            height:"auto",
            minHeight:40,
            display:"flex",
            alignItems:"flex-start",
            gap:8,
            padding:"10px 12px",
          }}
        >
          <span style={{color:"var(--accent)", fontFamily:"var(--font-mono)", lineHeight:"20px"}}>›</span>
          <textarea
            ref={taRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                setValue("");
              }
            }}
            placeholder="输入消息或拖入文件…"
            rows={1}
            style={{
              flex:1,
              resize:"none",
              border:"none",
              outline:"none",
              background:"transparent",
              color:"var(--ink)",
              fontFamily:"var(--font-mono)",
              fontSize:13,
              lineHeight:"20px",
              minHeight:20,
              maxHeight:maxH,
              padding:0,
            }}
          />
          <button
            className="send"
            style={{
              alignSelf: "flex-end",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            title="SEND"
          >
            <ArrowUp size={14} strokeWidth={1.75} />
          </button>
        </div>
        <div className="session-row">
          <span className="lab">SESSIONS</span>
          {sessions.map((s: string) => (
            <span key={s} className={`pill ${s === activeSession ? "active" : ""}`}>{s}</span>
          ))}
          <span style={{marginLeft:"auto", fontFamily:"var(--font-mono)", color:"var(--ink-3)", letterSpacing:"0.04em"}}>CWD: ~/atlas</span>
        </div>
      </div>
    </div>
  );
}

function DocTab({ kind }: any) {
  const isPlan = kind === "学习计划" || kind === "阶段分析";
  const isQuiz = kind === "Quiz";

  if (isQuiz) {
    return (
      <div className="doc">
        <div className="block">
          <h2>Quiz · 章节 3</h2>
          <h3>问题 2 / 5</h3>
          <p>WGSL 中 <code>@binding</code> 的作用域是什么?选择最准确的描述。</p>
          <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:6}}>
            {["A. 指定缓冲在 shader 内的绑定槽位",
              "B. 标记该变量为常量",
              "C. 控制变量的可见性",
              "D. 与 GPU 内存对齐有关"].map((o,i)=>(
              <div key={i} style={{
                padding:"10px 12px",
                border:"0.5px solid var(--line)",
                borderRadius:8,
                fontSize:13,
                color: i===0 ? "var(--ink)" : "var(--ink-2)",
                background: i===0 ? "rgba(120,170,220,0.10)" : "transparent"
              }}>{o}</div>
            ))}
          </div>
          <div style={{display:"flex",gap:8,marginTop:10}}>
            <button className="btn-sm">上一题</button>
            <button className="btn-sm primary">提交</button>
            <span style={{marginLeft:"auto",fontFamily:"var(--font-mono)",fontSize:10,color:"var(--ink-4)"}}>02 / 05</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="doc">
      <div className="block">
        <h2>{kind === "任务详情" ? "GOAL" : kind === "学习详情" ? "学习目标" : kind}</h2>
        <p>把 Atlas v0.7 RC1 推到内测,并完成桌面端常驻 Mini Dock 的稳定性回归。</p>
        <div className="ph-line w-90"></div>
        <div className="ph-line w-75"></div>
      </div>

      {isPlan && (
        <div className="block">
          <h2>{kind === "阶段分析" ? "流程" : "章节"}</h2>
          <div className="flow">[ 流程图 / 时间线 占位 ]</div>
          <div className="grid-2" style={{marginTop:6}}>
            <div className="stage">
              <span className="lab">阶段 01 · 准备</span>
              <div className="ph-line w-90"></div>
              <div className="ph-line w-60"></div>
            </div>
            <div className="stage">
              <span className="lab">阶段 02 · 执行</span>
              <div className="ph-line w-75"></div>
              <div className="ph-line w-40"></div>
            </div>
            <div className="stage">
              <span className="lab">阶段 03 · 验收</span>
              <div className="ph-line w-60"></div>
              <div className="ph-line w-40"></div>
            </div>
            <div className="stage">
              <span className="lab">阶段 04 · 收尾</span>
              <div className="ph-line w-40"></div>
              <div className="ph-line w-40"></div>
            </div>
          </div>
        </div>
      )}

      <div className="block">
        <h2>{kind === "任务详情" ? "Next Action" : "要点"}</h2>
        <p>· 与设计同步 P03–P06 的低保真线框</p>
        <p>· 在内测频道发出 RC1 邀请</p>
        <p>· 收集前 24h 的反馈</p>
      </div>

      <div className="block">
        <h2>AI Summary</h2>
        <div className="ph-line w-90"></div>
        <div className="ph-line w-75"></div>
        <div className="ph-line w-60"></div>
      </div>
    </div>
  );
}

function LearnPage() {
  const items = [
    { id:"l1", title:"WebGPU 着色器入门", status:"doing" },
    { id:"l2", title:"Rust 异步运行时", status:"doing" },
    { id:"l3", title:"信息架构 / IA 基础", status:"todo" },
    { id:"l4", title:"系统设计面试题集", status:"todo" },
    { id:"l5", title:"OKLCH 色彩空间", status:"done" },
  ];
  const [active, setActive] = useState("l1");
  const [tab, setTab] = useState("对话");
  const [sideOpen, setSideOpen] = useState(true);
  const cur = items.find(i => i.id === active) || items[0];

  return (
    <div className="mp-body">
      {sideOpen && (
        <Sidebar items={items} activeId={active} onPick={setActive}
                 newLabel="新建学习项"
                 onCollapse={() => setSideOpen(false)} />
      )}
      <div className="work">
        <div className="work-hd">
          {!sideOpen && (
            <button className="btn-sm" onClick={() => setSideOpen(true)} title="EXPAND SIDEBAR">›</button>
          )}
          <span className="t">{cur.title}</span>
          <span className={`chip ${cur.status}`}>
            <span className="d" style={{
              background: cur.status === "doing" ? "#3b9eff"
                : cur.status === "done" ? "var(--ok, #21c07a)" : "var(--ink-4)",
              boxShadow: cur.status === "doing" ? "0 0 6px #3b9eff"
                : cur.status === "done" ? "0 0 6px var(--ok, #21c07a)" : "none",
            }} />
            {cur.status === "doing" ? "进行中" : cur.status === "done" ? "已完成" : "待开始"}
          </span>
          <div className="spacer" />
          {cur.status === "done" && <button className="btn-sm">归档</button>}
          <button
            className="done-btn"
            title="COMPLETE"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 28,
              height: 28,
              padding: 0,
            }}
          >
            <Check size={14} strokeWidth={2} />
          </button>
        </div>
        <SubTabs tabs={["对话","学习详情","学习计划","Quiz","复盘"]}
                 active={tab} onPick={setTab} />
        {tab === "对话" && <ChatTab kind="learn" />}
        {tab !== "对话" && <DocTab kind={tab} />}
      </div>
    </div>
  );
}

function OfficePage() {
  const items = [
    { id:"t1", title:"Atlas v0.7 发布筹备", status:"doing" },
    { id:"t2", title:"Mini Dock 稳定性回归", status:"doing" },
    { id:"t3", title:"季度 OKR 整理", status:"todo" },
    { id:"t4", title:"招聘 · 设计师 JD", status:"todo" },
    { id:"t5", title:"v0.6 上线复盘", status:"done" },
  ];
  const [active, setActive] = useState("t1");
  const [tab, setTab] = useState("对话");
  const [sideOpen, setSideOpen] = useState(true);
  const cur = items.find(i => i.id === active) || items[0];

  return (
    <div className="mp-body">
      {sideOpen && (
        <Sidebar items={items} activeId={active} onPick={setActive}
                 newLabel="新建任务"
                 onCollapse={() => setSideOpen(false)} />
      )}
      <div className="work">
        <div className="work-hd">
          {!sideOpen && (
            <button className="btn-sm" onClick={() => setSideOpen(true)} title="展开任务列表">›</button>
          )}
          <span className="t">{cur.title}</span>
          <span className={`chip ${cur.status}`}>
            <span className="d" style={{
              background: cur.status === "doing" ? "#3b9eff"
                : cur.status === "done" ? "var(--ok, #21c07a)" : "var(--ink-4)",
              boxShadow: cur.status === "doing" ? "0 0 6px #3b9eff"
                : cur.status === "done" ? "0 0 6px var(--ok, #21c07a)" : "none",
            }} />
            {cur.status === "doing" ? "进行中" : cur.status === "done" ? "已完成" : "待开始"}
          </span>
          <div className="spacer" />
          <button
            className="done-btn"
            title="COMPLETE"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 28,
              height: 28,
              padding: 0,
            }}
          >
            <Check size={14} strokeWidth={2} />
          </button>
        </div>
        <SubTabs tabs={["对话","任务详情","阶段分析","审查"]}
                 active={tab} onPick={setTab} />
        {tab === "对话" && <ChatTab kind="office" />}
        {tab === "审查" && (
          <div className="chat-stream">
            <div className="chat-msg">
              <div className="who">REVIEW</div>
              <div className="bubble">
                <span className="ph mid"></span>
                <span className="ph short"></span>
                <span className="ph"></span>
              </div>
            </div>
          </div>
        )}
        {tab !== "对话" && tab !== "审查" && <DocTab kind={tab} />}
      </div>
    </div>
  );
}

export function MainPanel({ tab, onTab, onClose, onOpenBoard }: any) {
  return (
    <div className="main-panel">
      <MainPanelTopBar onClose={onClose} onOpenBoard={onOpenBoard} />
      <MainPanelTabs tab={tab} onTab={onTab} />
      {tab === "files" && <div className="mp-body"><FilesPage /></div>}
      {tab === "learn" && <LearnPage />}
      {tab === "office" && <OfficePage />}
    </div>
  );
}
