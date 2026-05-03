/* global React */
// capybara.tsx — 像素卡皮巴拉 IP (v3, claude-IP-style)

import React from 'react';
import { SmartSprite } from './SmartSprite';

const CAP_PALETTE: Record<string, string> = {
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

export function PixelSprite({ grid, scale = 4, palette = CAP_PALETTE, style }: { grid: string, scale?: number, palette?: Record<string, string>, style?: React.CSSProperties }) {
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

export function Capybara({ pose = "idle", scale = 4, style }: { pose?: string, scale?: number, style?: React.CSSProperties }) {
  // image-1.png is used for the full body poses (Thinking, Muted, etc)
  const isMuted = pose === 'muted';
  const filter = isMuted ? 'grayscale(100%) opacity(0.7)' : undefined;
  
  return (
    <div style={{ ...style, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', width: 24 * scale, height: 24 * scale }}>
      <SmartSprite src="/src/imports/image-1.png" scale={scale} filter={filter} />
    </div>
  );
}

export function CapybaraHead({ scale = 2, style }: { scale?: number, style?: React.CSSProperties }) {
  // image.png is used for the head/avatar
  return (
    <div style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24 * scale, height: 24 * scale }}>
      <SmartSprite src="/src/imports/image.png" scale={scale} />
    </div>
  );
}

export function CapybaraResting({ scale = 2, style }: { scale?: number, style?: React.CSSProperties }) {
  // image-3.png is used for the resting pose (趴着)
  return (
    <div style={{ ...style, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', width: 32 * scale, height: 24 * scale }}>
      <SmartSprite src="/src/imports/image-3.png" scale={scale} />
    </div>
  );
}

