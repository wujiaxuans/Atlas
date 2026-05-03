/* global React */
// mini-views.jsx — P10 mini_view_files + P11/P12 Quick Session shells

function MiniViewFiles({ onOpenMain, onClose }) {
  const items = [
    { ico: "md", name: "PRD-v0.6.md", path: "atlas/" },
    { ico: "fig", name: "Atlas Brand.fig", path: "design/" },
    { ico: "tsx", name: "MiniDock.tsx", path: "src/dock/" },
    { ico: "pdf", name: "User Research.pdf", path: "docs/" },
    { ico: "md", name: "Roadmap-Q2.md", path: "atlas/" },
  ];
  return (
    <div className="mini-view">
      <div className="mv-hd">
        <span className="title">文件</span>
        <span className="link" onClick={onOpenMain}>在 Main Panel 中查看 →</span>
        <span className="x" onClick={onClose}>×</span>
      </div>
      <div className="mv-actions">
        <button className="btn-sm">+ 添加文件</button>
        <button className="btn-sm">+ 文件夹</button>
        <button className="btn-sm" style={{marginLeft:"auto"}}>整理 ▾</button>
      </div>
      <div className="mv-search">› 搜索文件…</div>
      <div className="mv-section-h">最近打开</div>
      <div className="mv-list">
        {items.map((it, i) => (
          <div key={i} className="mv-item">
            <span className="ico">{it.ico}</span>
            <span className="name">{it.name}</span>
            <span className="path">{it.path}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuickSession({ kind, onOpenMain, onClose }) {
  // kind: "learn" | "office"
  const isLearn = kind === "learn";
  const title = isLearn ? "学习" : "办公";
  const itemTitle = isLearn ? "WebGPU 着色器入门" : "Atlas v0.7 发布筹备";
  const placeholder = isLearn
    ? "继续上一段笔记 · 输入提问…"
    : "续写任务进度 · 输入命令…";
  return (
    <div className="mini-view session">
      <div className="mv-hd">
        <span className="title">{title}</span>
        <span className="link" onClick={onOpenMain}>在 Main Panel 中查看 →</span>
        <span className="x" onClick={onClose}>×</span>
      </div>
      <div className="qs-status">
        <span className="t">{itemTitle}</span>
        <span className="chip doing"><span className="d" />进行中</span>
      </div>
      <div className="qs-stream">
        <div className="msg bot">
          <div style={{fontFamily:"var(--font-mono)",fontSize:10,color:"var(--ink-4)",marginBottom:4,letterSpacing:".04em"}}>
            CLAUDE · {isLearn ? "学习" : "办公"} session #2
          </div>
          上次我们停在 {isLearn ? "BindGroup 的内存对齐" : "v0.7 RC1 的回归用例核对"}。
          要从这里继续吗?
        </div>
        <div className="msg user">嗯,继续。</div>
        <div className="msg bot">
          <span style={{display:"inline-block",height:7,width:"60%",background:"rgba(255,255,255,0.06)",borderRadius:4}} />
          <br/>
          <span style={{display:"inline-block",height:7,width:"80%",background:"rgba(255,255,255,0.06)",borderRadius:4,marginTop:6}} />
        </div>
      </div>
      <div className="qs-input">
        <div className="field">› {placeholder}</div>
      </div>
    </div>
  );
}

window.MiniViewFiles = MiniViewFiles;
window.QuickSession = QuickSession;
