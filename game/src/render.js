// Panel renderer: sky, backdrop, then every item as a small vector drawing.
// Deterministic sparkle/grain comes from a seeded hash so both pictures
// share identical texture and only the planted differences differ.
import { PANEL_W, PANEL_H } from './config.js';

function hash(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

function circle(g, x, y, r, fill) {
  g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
function tri(g, x1, y1, x2, y2, x3, y3, fill) {
  g.fillStyle = fill; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.lineTo(x3, y3); g.closePath(); g.fill();
}
function rect(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
function line(g, x1, y1, x2, y2, stroke, w = 3) {
  g.strokeStyle = stroke; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}

function backdrop(g, level, seed) {
  const grad = g.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, level.sky[0]); grad.addColorStop(0.55, level.sky[1]);
  grad.addColorStop(1, level.sky[2]);
  rect(g, 0, 0, PANEL_W, PANEL_H, grad);
  // distant ridge
  g.fillStyle = level.far; g.beginPath(); g.moveTo(0, 300);
  for (let x = 0; x <= PANEL_W; x += 40) g.lineTo(x, 268 + hash(seed + x) * 44);
  g.lineTo(PANEL_W, PANEL_H); g.lineTo(0, PANEL_H); g.closePath(); g.fill();
  // nearer hill band
  g.fillStyle = level.mid; g.beginPath(); g.moveTo(0, 356);
  for (let x = 0; x <= PANEL_W; x += 56) g.lineTo(x, 330 + hash(seed + 900 + x) * 30);
  g.lineTo(PANEL_W, PANEL_H); g.lineTo(0, PANEL_H); g.closePath(); g.fill();
  // water / meadow strip with shared sparkle
  rect(g, 0, 404, PANEL_W, PANEL_H - 404, level.water);
  for (let i = 0; i < 90; i++) {
    const x = hash(seed + i * 3) * PANEL_W, y = 410 + hash(seed + i * 7) * 82;
    g.fillStyle = `rgba(255,255,255,${0.10 + hash(i) * 0.22})`;
    g.fillRect(x, y, 8 + hash(i * 11) * 16, 2);
  }
  // foreground shore / path
  g.fillStyle = level.ground; g.beginPath(); g.moveTo(0, PANEL_H);
  g.lineTo(0, 462); g.quadraticCurveTo(280, 438, PANEL_W, 466);
  g.lineTo(PANEL_W, PANEL_H); g.closePath(); g.fill();
  for (let i = 0; i < 60; i++) {
    const x = hash(seed + 500 + i * 5) * PANEL_W, y = 458 + hash(seed + i * 13) * 38;
    g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x, y, 5, 2);
  }
}

const DRAW = {
  sun(g, o) {
    circle(g, 0, 0, 30, 'rgba(255,223,107,0.35)');
    circle(g, 0, 0, 21, o.c);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      line(g, Math.cos(a) * 26, Math.sin(a) * 26, Math.cos(a) * 36, Math.sin(a) * 36, o.c, 4);
    }
  },
  moon(g, o) {
    circle(g, 0, 0, 24, o.c); circle(g, 11, -7, 20, '#141c3d');
    circle(g, -9, 8, 4, 'rgba(0,0,0,0.12)'); circle(g, -14, -6, 3, 'rgba(0,0,0,0.12)');
  },
  star(g, o) {
    g.fillStyle = o.c; g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6 : 15, a = -Math.PI / 2 + i * Math.PI / 5;
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fill();
  },
  cloud(g, o) {
    g.fillStyle = o.c;
    for (const [x, y, r] of [[-26, 6, 17], [0, -6, 24], [28, 7, 18], [2, 10, 22]])
      { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  },
  bird(g, o) {
    g.strokeStyle = o.c; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.arc(-11, 0, 12, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.beginPath(); g.arc(11, 0, 12, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    circle(g, 0, 2, 3.4, o.c);
  },
  butterfly(g, o) {
    for (const s of [-1, 1]) {
      g.fillStyle = o.c; g.beginPath();
      g.ellipse(s * 12, -7, 13, 9, s * -0.6, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(s * 10, 8, 10, 7, s * 0.6, 0, Math.PI * 2); g.fill();
    }
    line(g, 0, -13, 0, 14, '#2b2d42', 4);
  },
  lighthouse(g, o) {
    tri(g, -24, 66, 24, 66, 15, -58, '#f8f9fa'); tri(g, -20, 30, 20, 30, 17, 2, o.c);
    tri(g, -17, -16, 17, -16, 15, -44, o.c);
    rect(g, -13, -76, 26, 20, '#2b2d42'); circle(g, 0, -66, 7, '#ffe66d');
    tri(g, -16, -76, 16, -76, 0, -94, o.c); rect(g, -6, 40, 12, 26, '#2b2d42');
  },
  house(g, o) {
    rect(g, -34, -6, 68, 52, o.c);
    tri(g, -42, -6, 42, -6, 0, -44, '#5c4033');
    rect(g, 16, -52, 11, 24, '#8d6e63');
    rect(g, -8, 16, 17, 30, '#4a3226');
    rect(g, -28, 8, 15, 15, o.v ? '#ffe66d' : '#33415c');
    rect(g, 15, 8, 15, 15, o.v ? '#33415c' : '#ffe66d');
    line(g, -28, 15, -13, 15, 'rgba(0,0,0,0.25)', 2);
  },
  observatory(g, o) {
    rect(g, -46, 6, 92, 58, o.c);
    g.fillStyle = '#8e9aaf'; g.beginPath(); g.arc(0, 8, 48, Math.PI, 0); g.fill();
    if (o.v) { g.save(); g.beginPath(); g.arc(0, 8, 48, Math.PI, 0); g.clip();
      rect(g, 8, -48, 17, 58, '#141c3d'); g.restore();
      line(g, 16, -34, 58, -58, '#ffd166', 7); }
    rect(g, -10, 30, 20, 34, '#4a3226');
    rect(g, -36, 24, 15, 15, '#ffe66d'); rect(g, 23, 24, 15, 15, '#33415c');
  },
  tree(g, o) {
    rect(g, -5, 8, 10, 44, '#6d4c41');
    for (const [x, y, r] of [[-24, -6, 24], [0, -30, 30], [25, -4, 23], [0, 2, 26]])
      circle(g, x, y, r, o.c);
    for (const [x, y] of [[-18, -22], [14, -36], [24, 2], [-4, -6]]) circle(g, x, y, 4.5, '#ef476f');
  },
  pine(g, o) {
    rect(g, -4, 26, 8, 26, '#5c4033');
    tri(g, -30, 32, 30, 32, 0, -16, o.c);
    tri(g, -24, 6, 24, 6, 0, -42, o.c);
    tri(g, -17, -18, 17, -18, 0, -62, o.c);
  },
  lamp(g, o) {
    line(g, 0, 44, 0, -26, '#2b2d42', 5);
    circle(g, 0, -34, 17, 'rgba(255,209,102,0.35)');
    circle(g, 0, -34, 10, o.c); tri(g, -13, -42, 13, -42, 0, -56, '#2b2d42');
  },
  boat(g, o) {
    g.fillStyle = o.c; g.beginPath();
    g.moveTo(-46, 8); g.lineTo(46, 8); g.lineTo(32, 30); g.lineTo(-30, 30);
    g.closePath(); g.fill();
    rect(g, -46, 0, 92, 9, '#6d4c41');
    line(g, 0, 0, 0, -58, '#5c4033', 5);
    tri(g, 3, -56, 3, -6, 38, -6, '#fff6e3');
    tri(g, -3, -50, -3, -6, -30, -6, o.v ? '#ffd166' : '#f1faee');
    circle(g, -20, 18, 5, '#fff6e3'); circle(g, 2, 18, 5, '#fff6e3');
    circle(g, 24, 18, 5, '#fff6e3');
  },
  buoy(g, o) {
    tri(g, -16, 18, 16, 18, 8, -20, o.c); rect(g, -11, -4, 22, 9, '#f8f9fa');
    circle(g, 0, -26, 6, '#ffe66d');
  },
  crate(g, o) {
    rect(g, -24, -24, 48, 48, o.c);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4; g.strokeRect(-24, -24, 48, 48);
    line(g, -24, -24, 24, 24, 'rgba(0,0,0,0.25)', 4);
    line(g, 24, -24, -24, 24, 'rgba(0,0,0,0.25)', 4);
  },
  cat(g, o) {
    g.fillStyle = o.c; g.beginPath(); g.ellipse(0, 8, 26, 17, 0, 0, Math.PI * 2); g.fill();
    circle(g, 24, -8, 15, o.c);
    tri(g, 13, -18, 20, -32, 25, -17, o.c); tri(g, 27, -19, 36, -31, 38, -14, o.c);
    g.strokeStyle = o.c; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-24, 4); g.quadraticCurveTo(-44, -6, -40, -28); g.stroke();
    circle(g, 29, -10, 2.6, '#ffe66d'); circle(g, 19, -10, 2.6, '#ffe66d');
    line(g, -12, 22, -12, 32, o.c, 6); line(g, 14, 22, 14, 32, o.c, 6);
  },
  flag(g, o) {
    line(g, 0, 40, 0, -40, '#5c4033', 5);
    tri(g, 0, -40, 42, -29, 0, -17, o.c); circle(g, 0, -43, 5, '#ffd166');
  },
  fish(g, o) {
    g.fillStyle = o.c; g.beginPath(); g.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2); g.fill();
    tri(g, -20, 0, -38, -13, -38, 13, o.c);
    circle(g, 13, -3, 3.4, '#17233b');
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 3;
    g.beginPath(); g.arc(4, 0, 10, -1.1, 1.1); g.stroke();
  },
  shell(g, o) {
    g.fillStyle = o.c; g.beginPath(); g.arc(0, 8, 22, Math.PI, 0); g.fill();
    for (let i = -2; i <= 2; i++) line(g, 0, 10, i * 9, -12 + Math.abs(i) * 3, 'rgba(0,0,0,0.18)', 3);
  },
  sign(g, o) {
    line(g, 0, 42, 0, -16, '#5c4033', 6);
    g.fillStyle = o.c; g.beginPath();
    g.moveTo(-30, -38); g.lineTo(22, -38); g.lineTo(34, -26); g.lineTo(22, -14);
    g.lineTo(-30, -14); g.closePath(); g.fill();
    g.fillStyle = '#fff6e3'; g.font = 'bold 17px sans-serif';
    g.textAlign = 'center'; g.fillText(['⚓', '✿', '★'][o.v] || '⚓', -2, -19);
  },
  kite(g, o) {
    tri(g, 0, -34, 24, 0, 0, 0, o.c); tri(g, 0, -34, -24, 0, 0, 0, '#ffd166');
    tri(g, 0, 0, 24, 0, 0, 40, '#2ec4b6'); tri(g, 0, 0, -24, 0, 0, 40, o.c);
    g.strokeStyle = 'rgba(23,35,59,0.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 40); g.quadraticCurveTo(16, 66, 2, 92); g.stroke();
    for (const [x, y] of [[8, 58], [10, 76]]) tri(g, x - 7, y, x + 7, y, x, y + 9, '#ef476f');
  },
  stall(g, o) {
    rect(g, -42, -2, 84, 46, '#a98467');
    for (let i = 0; i < 5; i++)
      rect(g, -48 + i * 20, -34, 20, 24, i % 2 ? '#fff6e3' : o.c);
    tri(g, -52, -10, 52, -10, 40, -34, 'rgba(0,0,0,0)'); // keep silhouette simple
    line(g, -42, -10, -42, 46, '#5c4033', 5); line(g, 42, -10, 42, 46, '#5c4033', 5);
    const goods = ['#ef476f', '#ffd166', '#2ec4b6'];
    for (let i = 0; i < 6; i++) circle(g, -30 + i * 12, 12 + (i % 2) * 9, 6.5, goods[(i + o.v) % 3]);
    rect(g, -42, 26, 84, 6, '#7f5539');
  },
  balloon(g, o) {
    g.fillStyle = o.c; g.beginPath(); g.ellipse(0, -16, 21, 27, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath(); g.ellipse(-8, -26, 6, 11, -0.4, 0, Math.PI * 2); g.fill();
    tri(g, -5, 10, 5, 10, 0, 18, o.c);
    g.strokeStyle = 'rgba(23,35,59,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 18); g.quadraticCurveTo(8, 36, 0, 54); g.stroke();
  },
  flower(g, o) {
    line(g, 0, 30, 0, 2, '#2d6a4f', 4);
    g.fillStyle = '#40916c'; g.beginPath();
    g.ellipse(-9, 18, 10, 5, -0.6, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      circle(g, Math.cos(a) * 13, -12 + Math.sin(a) * 13, 9, o.c);
    }
    circle(g, 0, -12, 8, '#ffe66d');
  },
  mushroom(g, o) {
    rect(g, -8, -2, 16, 26, '#f1e3d3');
    g.fillStyle = o.c; g.beginPath(); g.arc(0, 0, 27, Math.PI, 0); g.fill();
    for (const [x, y, r] of [[-14, -12, 5], [4, -20, 6], [16, -8, 4]])
      circle(g, x, y, r, 'rgba(255,255,255,0.85)');
  },
  telescope(g, o) {
    line(g, -6, 6, -26, 48, '#5c4033', 6); line(g, 8, 6, 28, 48, '#5c4033', 6);
    line(g, 0, 8, 2, 48, '#5c4033', 5);
    g.save(); g.rotate(-0.62);
    rect(g, -12, -16, 76, 24, o.c); rect(g, 56, -19, 16, 30, '#2b2d42');
    rect(g, -26, -11, 16, 14, '#2b2d42'); circle(g, 72, -4, 8, '#90e0ef');
    g.restore();
  },
};

export function drawPanel(g, level, items, seed) {
  g.save();
  g.beginPath(); g.rect(0, 0, PANEL_W, PANEL_H); g.clip();
  backdrop(g, level, seed);
  const sorted = [...items].filter((o) => !o.hide).sort((a, b) => a.y - b.y);
  for (const o of sorted) {
    g.save(); g.translate(o.x, o.y); g.scale(o.s * o.flip, o.s);
    (DRAW[o.kind] || DRAW.star)(g, o);
    g.restore();
  }
  g.restore();
}
