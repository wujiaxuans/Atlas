import React from 'react';

export function MiniViewFiles({ onOpenMain, onClose }: any) {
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
        <span className="title" style={{textTransform:'uppercase', letterSpacing:'0.05em'}}>FILES</span>
        <span className="link" onClick={onOpenMain} style={{textTransform:'uppercase'}}>OPEN IN MAIN PAN -&gt;</span>
        <span className="x" onClick={onClose}>×</span>
      </div>
      <div className="mv-actions">
        <button className="btn-sm" style={{textTransform:'uppercase'}}>+ ADD FILE</button>
        <button className="btn-sm" style={{textTransform:'uppercase'}}>+ ADD DIR</button>
        <button className="btn-sm" style={{marginLeft:"auto", textTransform:'uppercase'}}>SORT ▾</button>
      </div>
      <div className="mv-search">&gt; SEARCH FILES...</div>
      <div className="mv-section-h">RECENTLY OPENED</div>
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

export function QuickSession({ kind, onOpenMain, onClose }: any) {
  // kind: "learn" | "office"
  const isLearn = kind === "learn";
  const title = isLearn ? "LEARN" : "OFFICE";
  const itemTitle = isLearn ? "WEBGPU SHADERS INTRO" : "ATLAS V0.7 PREP";
  const placeholder = isLearn
    ? "CONTINUE NOTES · ASK A QUESTION..."
    : "UPDATE TASK · ENTER CMD...";
  return (
    <div className="mini-view session">
      <div className="mv-hd">
        <span className="title" style={{textTransform:'uppercase', letterSpacing:'0.05em'}}>{title}</span>
        <span className="link" onClick={onOpenMain} style={{textTransform:'uppercase'}}>OPEN IN MAIN PAN -&gt;</span>
        <span className="x" onClick={onClose}>×</span>
      </div>
      <div className="qs-status">
        <span className="t" style={{textTransform:'uppercase'}}>{itemTitle}</span>
        <span className="chip doing" style={{textTransform:'uppercase'}}><span className="d" />IN PROGRESS</span>
      </div>
      <div className="qs-stream">
        <div className="msg bot">
          <div style={{fontFamily:"var(--font-mono)",fontSize:10,color:"var(--ink-4)",marginBottom:4,letterSpacing:".04em"}}>
            SYS · {isLearn ? "LEARN" : "OFFICE"} SESSION #2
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
