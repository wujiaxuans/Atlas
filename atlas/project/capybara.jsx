/* global React */
// capybara.jsx — 像素卡皮巴拉 IP (v3, claude-IP-style)
// 参考 Claude IP 像素图: 简洁圆头 + 大眼睛 + 表情. 用 CSS box-shadow 渲染.
// 调色板:
//   a 深棕轮廓 / c 主体棕 / d 浅棕高光 / e 亮高光 / k 黑(眼/嘴) /
//   p 腮红 / w 鼻线/牙 / t 配饰青 / T 高光青 / z 桌面深色 / G 工作板深绿
//
// 所有 grid 必须是 16×16 (chat/think/work/sleep poses)。
// 用 . 做透明位。

const CAP_PALETTE = {
  ".": "transparent",
  o: "transparent",
  a: "#5a3d22", // outline
  c: "#a87a4d", // body main
  d: "#c89868", // body hi
  e: "#e3b88a", // body bright
  k: "#1a1410", // ink
  p: "#d98c8c", // cheek
  w: "#f5ecd9", // tooth/whiskers
  t: "#3d6e80", // teal accent
  T: "#5a8fa3", // teal hi
  z: "#2a2520", // dark prop (desk)
  Z: "#3d3530", // mid prop (desk surface)
  G: "#6b9b7a", // green (board)
  y: "#e8c861", // yellow (lamp)
};

function PixelSprite({ grid, scale = 4, palette = CAP_PALETTE, style }) {
  const rows = grid.trim().split("\n").map(r => r.replace(/\s/g, ""));
  const h = rows.length;
  const w = rows[0].length;
  const shadows = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (ch === "." || ch === "o") continue;
      const color = palette[ch];
      if (!color || color === "transparent") continue;
      // Each pixel: place box at exactly that position via box-shadow on a 0,0 anchor
      shadows.push(`${x * scale}px ${y * scale}px 0 0 ${color}`);
    }
  }
  return (
    <div style={{
      position: "relative",
      width: w * scale,
      height: h * scale,
      ...style,
    }}>
      <div style={{
        position: "absolute",
        top: 0, left: 0,
        width: scale, height: scale,
        boxShadow: shadows.join(","),
        background: "transparent",
      }} />
    </div>
  );
}

// ── Sprites — Claude-IP-style: 圆头, 大眼, 简洁 ─────────────────
// 16×16 网格.

// IDLE — 平静站姿, 大眼直视
const CAP_IDLE = `
................
....aaaaaaaa....
...acccccccca...
..acccdddddcca..
.acceedddddccca.
.acceedddddccca.
.acckcccccckca..
.acckcccccckca..
.acceddpdpccca..
.accceewwecccca.
.acccewkkweccca.
.acccceeeeeccca.
..accccccccca...
...aaaaaaaaa....
....a......a....
................
`;

// CHAT — 微张嘴, 偏头招呼
const CAP_CHAT = `
................
....aaaaaaaa....
...accccccca....
..accccddccca...
.acccddeeddcca..
.aekccdeedccca..
.aceeckkkckcca..
.acccdkkkkdccca.
.acccddpdpdccca.
.acccewwwwecca..
.aceckkwkkccca..
.aceeccwwccccca.
..accccccccca...
...aaaaaaaaa....
....a......a....
................
`;

// THINK — 已批准, 保留: 眼睛朝上 + 头顶问号
const CAP_THINK = `
....k...........
...kkk.k........
....k.kk........
.....kk.........
....aaaaaaaa....
...acccccccca...
..acccccddccca..
.acckckkkckcca..
.aceckkkkkckca..
.acccdpddpdcca..
.acccewwwwecca..
.accccwkkwcccca.
.acccceeeeecca..
..accccccccca...
...aaaaaaaaa....
....a......a....
`;

// WORK — 戴耳机, 趴桌前
const CAP_WORK = `
................
....TttttttT....
...Taaaaaaaa T..
..taccccccccat..
.taccddddddccat.
.tacceedddccccat
.tacckcccccckca.
.tacckcccccckca.
.taceddpdpcccca.
.tacceewwwecccca
.tacccewkkwccca.
.taccceeeeeccca.
..accccccccca...
.zzzzzzzzzzzzzz.
ZZZZZZZZZZZZZZZZ
zzzzzzzzzzzzzzzz
`;

// MUTED — 戴耳机闭眼, 工作姿
const CAP_MUTED = `
................
....TttttttT....
...Taaaaaaaa T..
..taccccccccat..
.taccddddddccat.
.taccedddddcccat
.tacckkckckkkca.
.taccccccccccca.
.taceddpdpcccca.
.tacceewwwecccca
.tacccewkkwccca.
.taccceeeeeccca.
..accccccccca...
.zzzzzzzzzzzzzz.
ZZZZZZZZZZZZZZZZ
zzzzzzzzzzzzzzzz
`;

function Capybara({ pose = "idle", scale = 4, style }) {
  const grid = {
    idle: CAP_IDLE,
    chat: CAP_CHAT,
    think: CAP_THINK,
    work: CAP_WORK,
    muted: CAP_MUTED,
  }[pose] || CAP_IDLE;
  return <PixelSprite grid={grid} scale={scale} style={style} />;
}

// 头像 — 用 CHAT 的上半部分裁切作为 avatar (小尺寸用)
const CAP_HEAD = `
................
....aaaaaaaa....
...accccccca....
..accccddccca...
.acccddeeddcca..
.aekccdeedccca..
.aceeckkkckcca..
.acccdkkkkdccca.
.acccddpdpdccca.
.acccewwwwecca..
..accccccccca...
...aaaaaaaaa....
`;

function CapybaraHead({ scale = 2, style }) {
  return <PixelSprite grid={CAP_HEAD} scale={scale} style={style} />;
}

window.Capybara = Capybara;
window.CapybaraHead = CapybaraHead;
window.PixelSprite = PixelSprite;
