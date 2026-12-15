// Twinlight Harbor — a spot-the-difference hunt across three painted scenes.
// Click (or steer the ring with the arrow keys and press Space) on either
// picture where it differs from its twin. Find them all before the lamp
// burns down; wrong guesses cost time, hints cost score.
import { W, H, PANEL_W, PANEL_H, PANEL_Y, PANEL_X, HIT_R, START_TIME,
  HINT_COST, MISS_TIME, FONT, INK, PAPER, GOLD, TEAL, CORAL } from './config.js';
import { LEVELS, rightItems } from './scenes.js';
import { drawPanel } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title', // title | play | clear | done | over
  level: 0, found: new Set(), score: 0, combo: 0, misses: 0,
  time: START_TIME[0], hintAt: -9, hintDiff: -1, shake: 0,
  cursor: { panel: 0, x: 280, y: 250 }, mouse: null,
  particles: [], rings: [], toast: '', toastAt: -9, now: 0,
  totalFound: 0,
};

function level() { return LEVELS[state.level]; }
function remaining() { return level().diffs.length - state.found.size; }

function startLevel(i, keepScore = true) {
  state.level = i; state.found = new Set(); state.combo = 0; state.misses = 0;
  state.time = START_TIME[i]; state.hintDiff = -1; state.screen = 'play';
  if (!keepScore) { state.score = 0; state.totalFound = 0; }
  toast(`${level().name} — find ${level().diffs.length} differences`);
}
function toast(msg) { state.toast = msg; state.toastAt = state.now; }

function diffPos(d) {
  const o = level().items[d.i];
  const changed = { ...o, ...d.change };
  return { x: (o.x + changed.x) / 2, y: (o.y + changed.y) / 2 };
}

function guess(panel, x, y) {
  if (state.screen !== 'play') return;
  const diffs = level().diffs;
  let best = -1, bestDist = HIT_R;
  diffs.forEach((d, idx) => {
    if (state.found.has(idx)) return;
    const p = diffPos(d);
    const dist = Math.hypot(p.x - x, p.y - y);
    if (dist < bestDist) { bestDist = dist; best = idx; }
  });
  if (best >= 0) {
    state.found.add(best); state.combo += 1; state.totalFound += 1;
    const gained = 200 + state.combo * 50 + Math.round(state.time);
    state.score += gained;
    const p = diffPos(diffs[best]);
    state.rings.push({ x: p.x, y: p.y, at: state.now });
    burst(panel, p.x, p.y);
    toast(`Found: ${diffs[best].label}  (+${gained})`);
    sfx.found(state.combo);
    if (remaining() === 0) {
      state.score += Math.round(state.time) * 5;
      state.screen = state.level === LEVELS.length - 1 ? 'done' : 'clear';
      sfx.win();
    }
  } else {
    state.combo = 0; state.misses += 1; state.time -= MISS_TIME;
    state.shake = state.now;
    toast(`Not there — the lamp loses ${MISS_TIME} seconds`);
    sfx.miss();
    if (state.time <= 0) { state.time = 0; state.screen = 'over'; sfx.lose(); }
  }
}

function burst(panel, x, y) {
  const colors = [GOLD, TEAL, CORAL, '#fff6e3'];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 130;
    state.particles.push({
      x: PANEL_X[panel] + x, y: PANEL_Y + y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      life: 0.9, color: colors[i % colors.length],
    });
  }
}

function hint() {
  if (state.screen !== 'play' || remaining() === 0) return;
  const open = level().diffs.map((d, i) => i).filter((i) => !state.found.has(i));
  state.hintDiff = open[Math.floor(Math.random() * open.length)];
  state.hintAt = state.now;
  state.score = Math.max(0, state.score - HINT_COST);
  toast(`The lamp glows near one difference (−${HINT_COST})`);
  sfx.hint();
}

// ---------- drawing ----------
function roundRect(x, y, w, h, r, fill) {
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
}
function text(str, x, y, size, color = PAPER, align = 'left', weight = 'bold') {
  g.fillStyle = color; g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(str, x, y);
}

function drawHeader() {
  roundRect(0, 0, W, 96, 0, '#17233b');
  text('TWINLIGHT HARBOR', 36, 34, 30, GOLD);
  text(`${level().name} · ${level().sub}`, 38, 68, 17, '#c9d6ea', 'left', 'normal');
  // remaining counter, the number the whole game hangs on
  roundRect(512, 16, 256, 64, 32, CORAL);
  text(`${remaining()} LEFT`, 640, 49, 36, '#ffffff', 'center');
  // found dots
  level().diffs.forEach((d, i) => {
    g.beginPath(); g.arc(548 + i * 26, 92, 7, 0, Math.PI * 2);
    g.fillStyle = state.found.has(i) ? TEAL : 'rgba(255,255,255,0.25)'; g.fill();
  });
  // timer lamp bar
  const frac = Math.max(0, state.time / START_TIME[state.level]);
  roundRect(812, 26, 250, 18, 9, 'rgba(255,255,255,0.16)');
  roundRect(812, 26, 250 * frac, 18, 9, frac < 0.22 ? CORAL : GOLD);
  const mm = Math.floor(state.time / 60), ss = String(Math.floor(state.time % 60)).padStart(2, '0');
  text(`⏱ ${mm}:${ss}`, 812, 64, 20, PAPER);
  text(`Score ${state.score}`, 1244, 34, 22, PAPER, 'right');
  text(state.combo > 1 ? `Combo ×${state.combo}` : `Misses ${state.misses}`,
    1244, 66, 17, '#c9d6ea', 'right', 'normal');
}

function drawPanels() {
  const shakeX = state.now - state.shake < 0.3
    ? Math.sin((state.now - state.shake) * 70) * 5 : 0;
  const pair = [level().items, rightItems(level())];
  for (let p = 0; p < 2; p++) {
    const x = PANEL_X[p] + shakeX;
    roundRect(x - 6, PANEL_Y - 6, PANEL_W + 12, PANEL_H + 12, 14, '#0d1526');
    g.save(); g.translate(x, PANEL_Y);
    g.beginPath(); g.roundRect(0, 0, PANEL_W, PANEL_H, 9); g.clip();
    drawPanel(g, level(), pair[p], 41 + state.level * 17);
    // found markers on both twins
    for (const idx of state.found) {
      const pos = diffPos(level().diffs[idx]);
      g.strokeStyle = CORAL; g.lineWidth = 5;
      g.beginPath(); g.arc(pos.x, pos.y, 34, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.arc(pos.x, pos.y, 39, 0, Math.PI * 2); g.stroke();
      g.fillStyle = TEAL; g.beginPath();
      g.arc(pos.x + 27, pos.y - 27, 12, 0, Math.PI * 2); g.fill();
      text('✓', pos.x + 27, pos.y - 26, 15, '#ffffff', 'center');
    }
    // hint pulse
    if (state.hintDiff >= 0 && state.now - state.hintAt < 2.4
        && !state.found.has(state.hintDiff)) {
      const pos = diffPos(level().diffs[state.hintDiff]);
      const r = 52 + Math.sin(state.now * 9) * 10;
      g.strokeStyle = GOLD; g.lineWidth = 5; g.setLineDash([10, 8]);
      g.beginPath(); g.arc(pos.x, pos.y, r, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
    }
    // expanding ring on the freshest find
    for (const ring of state.rings) {
      const age = state.now - ring.at;
      if (age > 0.7) continue;
      g.strokeStyle = `rgba(255,183,3,${1 - age / 0.7})`; g.lineWidth = 6;
      g.beginPath(); g.arc(ring.x, ring.y, 34 + age * 90, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
    text(p === 0 ? 'ORIGINAL' : 'TWIN', x + 16, PANEL_Y + 22, 15,
      'rgba(255,255,255,0.92)');
  }
  // versus badge between the twins
  g.beginPath(); g.arc(640, PANEL_Y + PANEL_H / 2, 30, 0, Math.PI * 2);
  g.fillStyle = GOLD; g.fill();
  text('vs', 640, PANEL_Y + PANEL_H / 2 + 1, 24, INK, 'center');
}

function drawFooter() {
  const y = PANEL_Y + PANEL_H + 62;
  if (state.now - state.toastAt < 3.4 && state.toast)
    text(state.toast, 640, y - 26, 21, GOLD, 'center');
  text('Click a difference on either picture · H hint · Arrows + Space mark · R restart · M mute',
    640, y + 8, 16, '#93a7c4', 'center', 'normal');
  // hint button
  roundRect(1096, PANEL_Y + PANEL_H + 18, 148, 42, 21, '#24365e');
  text('💡 HINT (H)', 1170, PANEL_Y + PANEL_H + 40, 17, PAPER, 'center');
}

function overlay(title, lines, prompt) {
  g.fillStyle = 'rgba(10,16,32,0.62)'; g.fillRect(0, 96, W, H - 96);
  roundRect(340, 238, 600, 300, 24, 'rgba(23,35,59,0.96)');
  g.strokeStyle = GOLD; g.lineWidth = 3;
  g.beginPath(); g.roundRect(340, 238, 600, 300, 24); g.stroke();
  text(title, 640, 302, 44, GOLD, 'center');
  lines.forEach((ln, i) => text(ln, 640, 356 + i * 34, 21, PAPER, 'center', 'normal'));
  text(prompt, 640, 496, 22, TEAL, 'center');
}

function draw() {
  g.fillStyle = '#101827'; g.fillRect(0, 0, W, H);
  drawHeader();
  drawPanels();
  drawFooter();
  // keyboard ring
  if (state.screen === 'play' && !state.mouse) {
    const c = state.cursor;
    g.strokeStyle = '#ffffff'; g.lineWidth = 3;
    g.beginPath();
    g.arc(PANEL_X[c.panel] + c.x, PANEL_Y + c.y, 26, 0, Math.PI * 2); g.stroke();
    g.beginPath();
    g.arc(PANEL_X[c.panel] + c.x, PANEL_Y + c.y, 3, 0, Math.PI * 2);
    g.fillStyle = '#ffffff'; g.fill();
  }
  for (const pt of state.particles) {
    g.globalAlpha = Math.max(0, pt.life);
    g.fillStyle = pt.color;
    g.beginPath(); g.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  if (state.screen === 'title') overlay('TWINLIGHT HARBOR', [
    'Two pictures, one harbour, a handful of lies.',
    'Spot every difference before the lamp burns down.',
    'Three scenes: 7, then 9, then 11 differences.',
  ], 'Click or press Enter to begin');
  else if (state.screen === 'clear') overlay('SCENE CLEAR!', [
    `Every difference in ${level().name} found.`,
    `Score ${state.score} · time to spare ${Math.round(state.time)}s`,
    `Next: ${LEVELS[state.level + 1].name} — ${LEVELS[state.level + 1].diffs.length} differences`,
  ], 'Click or press Enter for the next scene');
  else if (state.screen === 'done') overlay('HARBOR MASTER!', [
    'All three scenes swept clean.',
    `Final score ${state.score} · ${state.totalFound} differences found`,
    'The twin lights burn true again.',
  ], 'Click or press Enter to play again');
  else if (state.screen === 'over') overlay('THE LAMP WENT OUT', [
    `${remaining()} difference${remaining() === 1 ? '' : 's'} hid from you in ${level().name}.`,
    `Score ${state.score}`,
  ], 'Click or press Enter to retry the scene');
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', (e) => { state.mouse = canvasPos(e); });
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e);
  if (state.screen === 'title') { startLevel(0, false); sfx.click(); return; }
  if (state.screen === 'clear') { startLevel(state.level + 1); sfx.click(); return; }
  if (state.screen === 'done') { startLevel(0, false); sfx.click(); return; }
  if (state.screen === 'over') { startLevel(state.level); sfx.click(); return; }
  if (p.x > 1096 && p.y > PANEL_Y + PANEL_H + 18) { hint(); return; }
  for (let i = 0; i < 2; i++) {
    const lx = p.x - PANEL_X[i], ly = p.y - PANEL_Y;
    if (lx >= 0 && lx <= PANEL_W && ly >= 0 && ly <= PANEL_H) { guess(i, lx, ly); return; }
  }
});
window.addEventListener('keydown', (e) => {
  const c = state.cursor, step = e.shiftKey ? 42 : 16;
  if (e.key === 'Enter' || (e.key === ' ' && state.screen !== 'play')) {
    if (state.screen === 'title' || state.screen === 'done') startLevel(0, false);
    else if (state.screen === 'clear') startLevel(state.level + 1);
    else if (state.screen === 'over') startLevel(state.level);
    e.preventDefault(); return;
  }
  if (state.screen !== 'play') return;
  state.mouse = null;
  if (e.key === 'ArrowLeft') c.x = Math.max(0, c.x - step);
  else if (e.key === 'ArrowRight') c.x = Math.min(PANEL_W, c.x + step);
  else if (e.key === 'ArrowUp') c.y = Math.max(0, c.y - step);
  else if (e.key === 'ArrowDown') c.y = Math.min(PANEL_H, c.y + step);
  else if (e.key === 'Tab') { c.panel = 1 - c.panel; e.preventDefault(); }
  else if (e.key === ' ') { guess(c.panel, c.x, c.y); e.preventDefault(); }
  else if (e.key.toLowerCase() === 'h') hint();
  else if (e.key.toLowerCase() === 'r') startLevel(state.level);
  else if (e.key.toLowerCase() === 'm') setMuted(!isMuted());
});

// ---------- screenshot staging ----------
if (shot) {
  const stage = (lvl, foundCount, time, score) => {
    startLevel(lvl, false);
    state.score = score; state.time = time; state.combo = 3;
    for (let i = 0; i < foundCount; i++) state.found.add(i);
    state.totalFound = foundCount;
    state.toastAt = -9;
  };
  if (shot === 'cover') stage(0, 3, 128, 1240);
  else if (shot === 'start') { stage(0, 0, START_TIME[0], 0); state.screen = 'title'; }
  else if (shot === 'market') stage(1, 4, 96, 2860);
  else if (shot === 'night') { stage(2, 5, 74, 5120); state.hintDiff = 8; state.hintAt = 0; }
  state.now = 0.4; state.mouse = { x: 0, y: 0 };
  draw();
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    state.now += dt;
    if (state.screen === 'play') {
      state.time -= dt;
      if (state.time <= 0) { state.time = 0; state.screen = 'over'; sfx.lose(); }
    }
    state.particles = state.particles.filter((pt) => (pt.life -= dt) > 0);
    for (const pt of state.particles) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt;
    }
    state.rings = state.rings.filter((r) => state.now - r.at < 0.8);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
