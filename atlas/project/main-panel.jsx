/* global React */
// main-panel.jsx — P03/P04/P05/P06

const { useState: useStateMP } = React;

function MainPanelTopBar({ onClose, onOpenBoard }) {
  return (
    <div className="mp-top">
      <div className="ws">
        <div className="glyph">A</div>
        <span>atlas</span>
      </div>
      <span className="mode">workspace</span>
      <div className="lock">
        <span>锁定</span>
        <div className="toggle" />
      </div>
      <div className="spacer" />
      <button className="top-btn" onClick={onOpenBoard}>打开看板</button>
      <button className="top-btn">打开档案</button>
      <button className="iconbtn" title="设置">S</button>
      <button className="iconbtn" title="折叠" onClick={onClose}>—</button>
    </div>
  );
}

function MainPanelTabs({ tab, onTab }) {
  const tabs = [
    { id: "files",  label: "文件", g: "F" },
    { id: "learn",  label: "学习", g: "L" },
    { id: "office", label: "办公", g: "O" },
  ];
  return (
    <div className="mp-tabs">
      {tabs.map(t => (
        <div key={t.id} className={`mp-tab ${tab === t.id ? "active" : ""}`}
             onClick={() => onTab(t.id)}>
          <span className="glyph">{t.g}</span>
          <span>{t.label}</span>
        </div>
      ))}
    </div>
  );
}

// ── P04 Files page ──────────────────────────────────────────────
function FilesPage() {
  return (
    <div className="work" style={{flex:1}}>
      <div className="file-bar">
        <button className="btn-sm">+ 添加文件</button>
        <button className="btn-sm">+ 添加文件夹</button>
        <button className="btn-sm">整理 ▾</button>
        <span className="crumb" style={{marginLeft:14}}>
          <b>workspace</b> / atlas / <b style={{color:"var(--ink)"}}>项目根</b>
        </span>
      </div>
      <div className="file-search">› 搜索 / 过滤文件…</div>
      <div className="tree">
        <div className="tree-section-h">最近打开</div>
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

        <div className="tree-section-h">项目根</div>
        <div className="tree-row">
          <span className="caret">▾</span><span className="ico folder">/</span>
          <span className="name">atlas</span><span className="meta">12 项</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">▸</span><span className="ico folder">/</span>
          <span className="name">design</span><span className="meta">7 项</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">▾</span><span className="ico folder">/</span>
          <span className="name">docs</span><span className="meta">5 项</span>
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
          <span className="name">User Research.pdf</span><span className="meta">昨天</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">▸</span><span className="ico folder">/</span>
          <span className="name">src</span><span className="meta">38 项</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">·</span><span className="ico">json</span>
          <span className="name">package.json</span><span className="meta">昨天</span>
        </div>
        <div className="tree-row depth-1">
          <span className="caret">·</span><span className="ico">md</span>
          <span className="name">README.md</span><span className="meta">2d</span>
        </div>

        <div className="tree-section-h">引用</div>
        <div className="tree-row">
          <span className="caret">·</span><span className="ico folder">^</span>
          <span className="name">~/Desktop/参考资料</span><span className="meta">链接</span>
        </div>
      </div>
    </div>
  );
}

// ── Sidebar (学习/办公 共用) ────────────────────────────────────
function Sidebar({ items, activeId, onPick, newLabel, wide, onCollapse }) {
  const groups = [
    { id: "todo",  label: "待开始", chip: "todo" },
    { id: "doing", label: "进行中", chip: "doing" },
    { id: "done",  label: "已完成", chip: "done" },
  ];
  return (
    <div className={`side ${wide ? "wide" : ""}`}>
      <div className="side-hd">
        <button className="new-btn">+ {newLabel}</button>
        <button className="collapse" onClick={onCollapse} title="折叠侧栏">‹</button>
      </div>
      <div className="side-list">
        {groups.map(g => {
          const list = items.filter(i => i.status === g.id);
          return (
            <div key={g.id}>
              <div className="side-group">
                <span>{g.label}</span>
                <span className="count">{list.length}</span>
              </div>
              {list.map(it => (
                <div key={it.id}
                     className={`side-item ${activeId === it.id ? "active" : ""}`}
                     onClick={() => onPick(it.id)}>
                  <span className="chip" style={{padding:0,border:0}}>
                    <span className="d" style={{
                      background: g.chip === "doing" ? "var(--accent)"
                        : g.chip === "done" ? "var(--ok)" : "var(--ink-4)"
                    }} />
                  </span>
                  <span className="name">{it.title}</span>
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

// ── Sub-tabs row (对话/详情/计划/Quiz/复盘 等) ─────────────────
function SubTabs({ tabs, active, onPick }) {
  return (
    <div className="subtabs">
      {tabs.map(t => (
        <div key={t}
             className={`subtab ${active === t ? "active" : ""}`}
             onClick={() => onPick(t)}>
          {t}
        </div>
      ))}
    </div>
  );
}

// ── Chat tab content (学习 / 办公 共用) ────────────────────────
function ChatTab({ kind, sessions = ["1","2","3"], activeSession = "2" }) {
  return (
    <>
      <div className="chat-stream">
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
        <div className="session-row">
          <span className="lab">SESSIONS</span>
          {sessions.map(s => (
            <span key={s} className={`pill ${s === activeSession ? "active" : ""}`}>{s}</span>
          ))}
          <span style={{marginLeft:"auto"}}>↳ 拖入文件可作为上下文</span>
        </div>
        <div className="chat-input">
          <span>›</span>
          <span>输入消息或拖入文件…</span>
          <button className="send">↵</button>
        </div>
      </div>
    </>
  );
}

// ── Doc tab — generic, with optional layouts ───────────────────
function DocTab({ kind }) {
  // kind: 学习详情 | 学习计划 | Quiz | 复盘 | 任务详情 | 阶段分析 | 审查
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

// ── P05 Learn page ──────────────────────────────────────────────
function LearnPage() {
  const items = [
    { id:"l1", title:"WebGPU 着色器入门", status:"doing" },
    { id:"l2", title:"Rust 异步运行时", status:"doing" },
    { id:"l3", title:"信息架构 / IA 基础", status:"todo" },
    { id:"l4", title:"系统设计面试题集", status:"todo" },
    { id:"l5", title:"OKLCH 色彩空间", status:"done" },
  ];
  const [active, setActive] = useStateMP("l1");
  const [tab, setTab] = useStateMP("对话");
  const cur = items.find(i => i.id === active) || items[0];

  return (
    <div className="mp-body">
      <Sidebar items={items} activeId={active} onPick={setActive}
               newLabel="新建学习项" />
      <div className="work">
        <div className="work-hd">
          <span className="t">{cur.title}</span>
          <span className={`chip ${cur.status}`}>
            <span className="d" />
            {cur.status === "doing" ? "进行中" : cur.status === "done" ? "已完成" : "待开始"}
          </span>
          <div className="spacer" />
          {cur.status === "done" && <button className="btn-sm">归档</button>}
          <button className="done-btn">完成</button>
        </div>
        <SubTabs tabs={["对话","学习详情","学习计划","Quiz","复盘"]}
                 active={tab} onPick={setTab} />
        {tab === "对话" && <ChatTab kind="learn" />}
        {tab !== "对话" && <DocTab kind={tab} />}
      </div>
    </div>
  );
}

// ── P06 Office page ─────────────────────────────────────────────
function OfficePage() {
  const items = [
    { id:"t1", title:"Atlas v0.7 发布筹备", status:"doing" },
    { id:"t2", title:"Mini Dock 稳定性回归", status:"doing" },
    { id:"t3", title:"季度 OKR 整理", status:"todo" },
    { id:"t4", title:"招聘 · 设计师 JD", status:"todo" },
    { id:"t5", title:"v0.6 上线复盘", status:"done" },
  ];
  const [active, setActive] = useStateMP("t1");
  const [tab, setTab] = useStateMP("对话");
  const [sideOpen, setSideOpen] = useStateMP(true);
  const cur = items.find(i => i.id === active) || items[0];

  return (
    <div className="mp-body">
      {sideOpen && (
        <Sidebar items={items} activeId={active} onPick={setActive}
                 newLabel="新建任务" wide
                 onCollapse={() => setSideOpen(false)} />
      )}
      <div className="work">
        <div className="work-hd">
          {!sideOpen && (
            <button className="btn-sm" onClick={() => setSideOpen(true)} title="展开任务列表">›</button>
          )}
          <span className="t">{cur.title}</span>
          <span className={`chip ${cur.status}`}>
            <span className="d" />
            {cur.status === "doing" ? "进行中" : cur.status === "done" ? "已完成" : "待开始"}
          </span>
          <div className="spacer" />
          <span className="link-btn">在工作看板查看 →</span>
          <button className="done-btn">完成</button>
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

// ── P03 Main Panel container ────────────────────────────────────
function MainPanel({ tab, onTab, onClose, onOpenBoard }) {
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

window.MainPanel = MainPanel;
