// The Forger's Gallery — a spot-the-difference game about art forgery.
//
// You are the gallery's authenticator. Each case hangs the original
// painting beside a suspect copy; the forger has quietly altered a
// handful of details. Click every altered detail, on either picture,
// before the exhibition opens. Tools: a hint that narrows the search,
// a blink-compare that flickers the original over the copy, and a
// magnifying lens. Five wrong marks, or an empty clock, and the
// forgery goes on the wall.

import { CASES, PICTURE_W, PICTURE_H } from './gallery.js';
import { sfx, unlockAudio, setMuted, isMuted } from './sound.js';

const W = 1280;
const H = 800;
const PANELS = [
  { x: 50, y: 150, label: 'THE ORIGINAL' },
  { x: 670, y: 150, label: 'THE SUSPECT COPY' },
];
const MAX_MISTAKES = 5;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');

// ---------- persistent progress ----------

const SAVE_KEY = 'forgers-gallery-v1';
let save = { unlocked: 0, stars: {}, best: {}, muted: false };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = { ...save, ...JSON.parse(raw) };
} catch { /* storage unavailable: play without saving */ }
setMuted(Boolean(save.muted));

function persist() {
  save.muted = isMuted();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

// ---------- game state ----------

const game = {
  screen: 'menu', // menu | play | complete | failed
  caseIndex: 0,
  found: new Set(),
  mistakes: 0,
  hintsLeft: 3,
  timeLeft: 0,
  caseScore: 0,
  totalScore: 0,
  streak: 0,
  bestStreak: 0,
  message: '',
  messageTone: 'info',
  hint: null, // { diff, started }
  ripples: [], // { panel, x, y, started, ok }
  blinkHeld: false,
  lens: false,
  paused: false,
  pointer: { x: -100, y: -100, panel: -1 },
  reticle: { panel: 1, x: PICTURE_W / 2, y: PICTURE_H / 2, visible: false },
  stampAt: 0,
  bonus: 0,
  starsEarned: 0,
  lastWholeSecond: -1,
  hoverButton: null,
};

let buttons = []; // rebuilt every frame: { id, x, y, w, h, label, disabled }
let menuCards = [];

function currentCase() {
  return CASES[game.caseIndex];
}

function variantSet() {
  return new Set(currentCase().diffs.map((d) => d.id));
}

function remaining() {
  return currentCase().diffs.length - game.found.size;
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function setMessage(text, tone = 'info') {
  game.message = text;
  game.messageTone = tone;
  announce(text);
}

function startCase(index, keepTotal = true) {
  game.caseIndex = index;
  game.screen = 'play';
  game.found = new Set();
  game.mistakes = 0;
  game.hintsLeft = 3;
  game.timeLeft = currentCase().time;
  game.caseScore = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.hint = null;
  game.ripples = [];
  game.blinkHeld = false;
  game.paused = false;
  game.reticle = { panel: 1, x: PICTURE_W / 2, y: PICTURE_H / 2, visible: false };
  if (!keepTotal) game.totalScore = 0;
  setMessage(
    `Case ${index + 1}: “${currentCase().title}” — ${currentCase().diffs.length} forged details hide in the copy.`,
  );
}

function finishCase(now) {
  const c = currentCase();
  game.bonus = Math.round(game.timeLeft) * 5 + (game.mistakes === 0 ? 250 : 0);
  game.caseScore += game.bonus;
  game.totalScore += game.caseScore;
  const ratio = game.mistakes === 0 && game.hintsLeft === 3 ? 3
    : game.mistakes <= 2 ? 2 : 1;
  game.starsEarned = ratio;
  save.stars[c.id] = Math.max(save.stars[c.id] || 0, ratio);
  save.best[c.id] = Math.max(save.best[c.id] || 0, game.caseScore);
  save.unlocked = Math.max(save.unlocked, Math.min(game.caseIndex + 1, CASES.length - 1));
  persist();
  game.screen = 'complete';
  game.stampAt = now;
  sfx.stamp();
  setTimeout(() => sfx.fanfare(), 220);
  setMessage(`Forgery exposed: all ${c.diffs.length} details found in “${c.title}”.`);
}

function failCase(reason) {
  game.screen = 'failed';
  sfx.fail();
  setMessage(reason, 'bad');
}

function markAt(panel, x, y, now) {
  if (game.screen !== 'play' || game.paused) return;
  const c = currentCase();
  let best = null;
  let bestDist = Infinity;
  for (const d of c.diffs) {
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist < bestDist) { bestDist = dist; best = d; }
  }
  if (best && bestDist <= best.r + 12) {
    if (game.found.has(best.id)) {
      setMessage('That detail is already circled in red pencil.');
      return;
    }
    game.found.add(best.id);
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    const gained = 100 + (game.streak - 1) * 25;
    game.caseScore += gained;
    if (game.hint && game.hint.diff.id === best.id) game.hint = null;
    game.ripples.push({ panel, x: best.x, y: best.y, started: now, ok: true });
    sfx.found(game.streak);
    if (remaining() === 0) {
      finishCase(now);
    } else {
      setMessage(
        `Found: ${best.label}. +${gained}${game.streak > 1 ? ` · streak ×${game.streak}` : ''} — ${remaining()} still hiding.`,
        'good',
      );
    }
    return;
  }
  // a wrong mark
  game.mistakes += 1;
  game.streak = 0;
  game.timeLeft = Math.max(0, game.timeLeft - 5);
  game.caseScore = Math.max(0, game.caseScore - 40);
  game.ripples.push({ panel, x, y, started: now, ok: false });
  sfx.wrong();
  if (game.mistakes >= MAX_MISTAKES) {
    failCase('Five wrong marks: the board loses faith and the copy goes on the wall. The red rings show what you missed.');
  } else if (game.timeLeft <= 0) {
    failCase('The exhibition doors open — the forgery hangs unchallenged. The red rings show what you missed.');
  } else {
    setMessage(
      `No — that detail is faithful. −5 seconds, −40 points. ${MAX_MISTAKES - game.mistakes} wrong marks left.`,
      'bad',
    );
  }
}

function useHint(now) {
  if (game.screen !== 'play' || game.paused) return;
  if (game.hintsLeft <= 0) {
    setMessage('No hints left — trust your eyes, authenticator.', 'bad');
    return;
  }
  const hidden = currentCase().diffs.filter((d) => !game.found.has(d.id));
  if (!hidden.length) return;
  const diff = hidden[Math.floor(Math.random() * hidden.length)];
  game.hintsLeft -= 1;
  game.caseScore = Math.max(0, game.caseScore - 50);
  game.streak = 0;
  game.hint = { diff, started: now };
  sfx.hint();
  setMessage(`The restorer whispers: look inside the shrinking circle. −50 points, ${game.hintsLeft} hints left.`);
}

// ---------- drawing helpers ----------

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(str, x, y, size, fill, align = 'left', weight = '600', font = 'Georgia, "Times New Roman", serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

function drawWall() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#22383b');
  g.addColorStop(0.72, '#2c4a4c');
  g.addColorStop(0.73, '#1b2c2e');
  g.addColorStop(1, '#162426');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // damask diamonds, very faint
  ctx.fillStyle = 'rgba(255,240,200,0.035)';
  for (let x = 40; x < W; x += 80) {
    for (let y = 40; y < 580; y += 80) {
      ctx.save();
      ctx.translate(x + ((y / 80) % 2) * 40, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();
    }
  }
  // picture lights glow
  for (const p of PANELS) {
    const glow = ctx.createRadialGradient(p.x + 280, 120, 30, p.x + 280, 330, 430);
    glow.addColorStop(0, 'rgba(255,224,150,0.20)');
    glow.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - 90, 60, 740, 640);
  }
  // floor
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(0, 742, W, 58);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 92) {
    ctx.beginPath();
    ctx.moveTo(x, 742);
    ctx.lineTo(x - 26, 800);
    ctx.stroke();
  }
}

function drawFrame(x, y, w, h) {
  // gilt frame with a bevel, then the mount
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(x - 10, y - 6, w + 24, h + 24, 8);
  ctx.fill();
  const gold = ctx.createLinearGradient(x, y, x + w, y + h);
  gold.addColorStop(0, '#d9a94f');
  gold.addColorStop(0.5, '#a87c2e');
  gold.addColorStop(1, '#e3bc66');
  ctx.fillStyle = gold;
  rr(x - 14, y - 14, w + 28, h + 28, 7);
  ctx.fill();
  ctx.fillStyle = '#7d5c1f';
  rr(x - 6, y - 6, w + 12, h + 12, 4);
  ctx.fill();
  ctx.fillStyle = '#f3ead6';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
}

function drawPainting(panelIndex, now) {
  const p = PANELS[panelIndex];
  const c = currentCase();
  drawFrame(p.x, p.y, PICTURE_W, PICTURE_H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x, p.y, PICTURE_W, PICTURE_H);
  ctx.clip();
  ctx.translate(p.x, p.y);
  const isCopy = panelIndex === 1;
  // blink-compare: while held, the copy flickers to the original
  const blinkOn = isCopy && game.blinkHeld && (shot === 'blink' || Math.floor(now / 190) % 2 === 0);
  c.paint(ctx, isCopy && !blinkOn ? variantSet() : new Set(), seed + game.caseIndex * 13);
  if (blinkOn) {
    ctx.fillStyle = 'rgba(255,240,200,0.10)';
    ctx.fillRect(0, 0, PICTURE_W, PICTURE_H);
  }
  // found rings, in red pencil, on both pictures
  for (const d of c.diffs) {
    if (game.found.has(d.id)) {
      ctx.strokeStyle = '#d7263d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r + 3.4, 0, Math.PI * 2);
      ctx.stroke();
      // tick
      ctx.strokeStyle = '#d7263d';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(d.x - 9, d.y + 1);
      ctx.lineTo(d.x - 2.5, d.y + 8);
      ctx.lineTo(d.x + 11, d.y - 9);
      ctx.stroke();
    } else if (game.screen === 'failed') {
      const pulse = 0.55 + 0.45 * Math.sin(now / 260);
      ctx.strokeStyle = `rgba(255,190,60,${pulse})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // hint circle, shrinking onto one hidden detail
  if (game.hint && game.screen === 'play') {
    const t = Math.min(1, (now - game.hint.started) / 1700);
    const d = game.hint.diff;
    const radius = 170 - (170 - d.r - 14) * (1 - Math.pow(1 - t, 2));
    ctx.strokeStyle = 'rgba(255,205,80,0.95)';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (t >= 1 && now - game.hint.started > 4200) game.hint = null;
  }
  // ripples for marks
  for (const r of game.ripples) {
    if (r.panel !== panelIndex) continue;
    const age = (now - r.started) / 650;
    if (age > 1) continue;
    ctx.strokeStyle = r.ok
      ? `rgba(46,204,113,${1 - age})`
      : `rgba(215,38,61,${1 - age})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 10 + age * 46, 0, Math.PI * 2);
    ctx.stroke();
    if (!r.ok) {
      ctx.beginPath();
      ctx.moveTo(r.x - 11, r.y - 11);
      ctx.lineTo(r.x + 11, r.y + 11);
      ctx.moveTo(r.x + 11, r.y - 11);
      ctx.lineTo(r.x - 11, r.y + 11);
      ctx.stroke();
    }
  }
  ctx.restore();
  // brass label plate
  const plateW = 230;
  const plateX = p.x + (PICTURE_W - plateW) / 2;
  const plateY = p.y + PICTURE_H + 22;
  const brass = ctx.createLinearGradient(plateX, plateY, plateX, plateY + 30);
  brass.addColorStop(0, '#e3bc66');
  brass.addColorStop(1, '#a87c2e');
  ctx.fillStyle = brass;
  rr(plateX, plateY, plateW, 30, 5);
  ctx.fill();
  text(p.label, p.x + PICTURE_W / 2, plateY + 16, 16, '#3d2c0d', 'center', '700');
  if (isCopy && game.blinkHeld) {
    ctx.fillStyle = 'rgba(20,30,32,0.82)';
    rr(p.x + PICTURE_W - 196, p.y + 14, 182, 34, 17);
    ctx.fill();
    text('◑ BLINK-COMPARE', p.x + PICTURE_W - 105, p.y + 32, 16, '#ffe08a', 'center', '700');
  }
}

function drawLens(now) {
  if (!game.lens || game.screen !== 'play') return;
  const { x, y, panel } = game.pointer;
  if (panel < 0) return;
  const p = PANELS[panel];
  const lx = x - p.x;
  const ly = y - p.y;
  const R = 96;
  const zoom = 2.1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(zoom, zoom);
  ctx.translate(-lx, -ly);
  const c = currentCase();
  c.paint(ctx, panel === 1 && !game.blinkHeld ? variantSet() : new Set(), seed + game.caseIndex * 13);
  for (const d of c.diffs) {
    if (!game.found.has(d.id)) continue;
    ctx.strokeStyle = '#d7263d';
    ctx.lineWidth = 4 / zoom + 1.6;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#d9a94f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, R - 6, 0, Math.PI * 2);
  ctx.stroke();
  // handle
  ctx.strokeStyle = '#7d5c1f';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + R * 0.72, y + R * 0.72);
  ctx.lineTo(x + R * 0.72 + 44, y + R * 0.72 + 44);
  ctx.stroke();
  void now;
}

function drawReticle() {
  if (!game.reticle.visible || game.screen !== 'play') return;
  const p = PANELS[game.reticle.panel];
  const x = p.x + game.reticle.x;
  const y = p.y + game.reticle.y;
  ctx.strokeStyle = '#ffe08a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 32, y); ctx.lineTo(x - 14, y);
  ctx.moveTo(x + 14, y); ctx.lineTo(x + 32, y);
  ctx.moveTo(x, y - 32); ctx.lineTo(x, y - 14);
  ctx.moveTo(x, y + 14); ctx.lineTo(x, y + 32);
  ctx.stroke();
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawButton(id, x, y, w, h, label, opts = {}) {
  const disabled = Boolean(opts.disabled);
  const active = Boolean(opts.active);
  const hover = game.hoverButton === id && !disabled;
  ctx.fillStyle = disabled ? 'rgba(90,100,102,0.55)'
    : active ? '#d9a94f'
      : hover ? '#3d6266' : '#2c4a4c';
  rr(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = active ? '#ffe08a' : 'rgba(217,169,79,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 18,
    disabled ? 'rgba(230,230,220,0.5)' : active ? '#3d2c0d' : '#f3ead6',
    'center', '700');
  buttons.push({ id, x, y, w, h, disabled });
}

function drawHud(now) {
  const c = currentCase();
  text("THE FORGER'S GALLERY", 44, 34, 21, '#e3bc66', 'left', '700');
  text(`Case ${game.caseIndex + 1} of ${CASES.length} · “${c.title}” ${c.artist}`,
    44, 66, 19, '#f3ead6', 'left', '600');
  // the counter the whole game turns on
  const pillW = 356;
  ctx.fillStyle = 'rgba(16,28,30,0.88)';
  rr((W - pillW) / 2, 16, pillW, 76, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9a94f';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(`${game.found.size} found`, W / 2 - 88, 46, 27, '#7be3a8', 'center', '700');
  text('·', W / 2, 46, 27, '#f3ead6', 'center', '700');
  const urgent = remaining() <= 2 && game.screen === 'play';
  text(`${remaining()} to go`, W / 2 + 92, 46, 27, urgent ? '#ffb84d' : '#ffd166', 'center', '700');
  // progress pips
  const total = c.diffs.length;
  const pipGap = 26;
  const startX = W / 2 - ((total - 1) * pipGap) / 2;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(startX + i * pipGap, 76, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < game.found.size ? '#d7263d' : 'rgba(243,234,214,0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(243,234,214,0.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // clock, score, mistakes
  const lowTime = game.timeLeft <= 30 && game.screen === 'play';
  text(`⏱ ${fmtTime(game.timeLeft)}`, W - 44, 34, 27,
    lowTime && Math.floor(now / 400) % 2 ? '#ff6b6b' : '#f3ead6', 'right', '700');
  text(`Score ${game.totalScore + (game.screen === 'complete' ? 0 : game.caseScore)}`,
    W - 44, 66, 19, '#e3bc66', 'right', '700');
  let marks = '';
  for (let i = 0; i < MAX_MISTAKES; i++) marks += i < game.mistakes ? '✕ ' : '○ ';
  text(marks.trim(), W - 44, 96, 17, game.mistakes ? '#ff8fa3' : 'rgba(243,234,214,0.55)', 'right', '700');
  if (game.streak >= 2 && game.screen === 'play') {
    text(`🔥 streak ×${game.streak}`, 44, 96, 18, '#ffb84d', 'left', '700');
  }
  // message line under the plates
  const toneCol = { info: '#f3ead6', good: '#7be3a8', bad: '#ff8fa3' }[game.messageTone];
  text(game.message, W / 2, 716, 19, toneCol, 'center', '600');
}

function drawControls() {
  const y = 736;
  const h = 48;
  if (game.screen === 'play') {
    drawButton('hint', 44, y, 196, h, `💡 Hint (${game.hintsLeft}) · H`,
      { disabled: game.hintsLeft <= 0 || game.paused });
    drawButton('blink', 256, y, 262, h, '◑ Hold to blink · B', { active: game.blinkHeld });
    drawButton('lens', 534, y, 216, h, `🔍 Lens ${game.lens ? 'on' : 'off'} · M`,
      { active: game.lens });
    drawButton('pause', 766, y, 150, h, game.paused ? '▶ Resume' : '⏸ Pause');
    drawButton('menu', 932, y, 150, h, '▦ Gallery');
    drawButton('sound', 1098, y, 138, h, isMuted() ? '🔇 Sound' : '🔊 Sound');
  } else if (game.screen === 'complete') {
    const last = game.caseIndex >= CASES.length - 1;
    drawButton('next', W / 2 - 330, y, 300, h,
      last ? '🏆 Final verdict' : `▶ Next case: ${CASES[game.caseIndex + 1].title}`, { size: 18 });
    drawButton('replay', W / 2 - 14, y, 170, h, '↻ Replay');
    drawButton('menu', W / 2 + 172, y, 170, h, '▦ Gallery');
  } else if (game.screen === 'failed') {
    drawButton('replay', W / 2 - 262, y, 250, h, '↻ Examine again');
    drawButton('menu', W / 2 + 12, y, 250, h, '▦ Gallery');
  }
}

function drawMenu(now) {
  drawWall();
  text("THE FORGER'S GALLERY", W / 2, 58, 46, '#e3bc66', 'center', '700');
  text('Six paintings. Six suspect copies. Circle every detail the forger altered — before the exhibition opens.',
    W / 2, 102, 20, '#f3ead6', 'center', '600');
  const totalStars = CASES.reduce((sum, c) => sum + (save.stars[c.id] || 0), 0);
  text(`Campaign score ${game.totalScore}   ·   ★ ${totalStars} / ${CASES.length * 3}   ·   click a painting to open its case`,
    W / 2, 132, 18, '#ffd166', 'center', '700');
  menuCards = [];
  const cardW = 392;
  const cardH = 292;
  const gapX = 24;
  const gapY = 20;
  const startX = (W - (cardW * 3 + gapX * 2)) / 2;
  const startY = 156;
  CASES.forEach((c, i) => {
    const x = startX + (i % 3) * (cardW + gapX);
    const y = startY + Math.floor(i / 3) * (cardH + gapY);
    const locked = i > save.unlocked && !shot;
    const hover = game.pointer.x >= x && game.pointer.x <= x + cardW
      && game.pointer.y >= y && game.pointer.y <= y + cardH;
    ctx.fillStyle = hover && !locked ? 'rgba(61,98,102,0.92)' : 'rgba(22,38,40,0.92)';
    rr(x, y, cardW, cardH, 14);
    ctx.fill();
    ctx.strokeStyle = hover && !locked ? '#ffe08a' : 'rgba(217,169,79,0.7)';
    ctx.lineWidth = hover && !locked ? 3.4 : 2;
    ctx.stroke();
    // thumbnail: the original, framed
    const thumbScale = 0.44;
    const tw = PICTURE_W * thumbScale;
    const th = PICTURE_H * thumbScale;
    const tx = x + (cardW - tw) / 2;
    const ty = y + 10;
    drawFrame(tx, ty, tw, th);
    ctx.save();
    ctx.beginPath();
    ctx.rect(tx, ty, tw, th);
    ctx.clip();
    ctx.translate(tx, ty);
    ctx.scale(thumbScale, thumbScale);
    c.paint(ctx, new Set(), seed + i * 13);
    ctx.restore();
    if (locked) {
      ctx.fillStyle = 'rgba(18,26,28,0.78)';
      rr(x, y, cardW, cardH, 14);
      ctx.fill();
      text('🔒', x + cardW / 2, y + 118, 44, '#f3ead6', 'center', '700');
      text('Expose the previous forgery to unlock', x + cardW / 2, y + 162, 17, '#f3ead6', 'center', '600');
    }
    text(`Case ${i + 1} · “${c.title}”`, x + cardW / 2, y + cardH - 44, 20, '#f3ead6', 'center', '700');
    const stars = save.stars[c.id] || 0;
    const starStr = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
    text(`${c.diffs.length} details · ${fmtTime(c.time)} · ${starStr}${save.best[c.id] ? ` · best ${save.best[c.id]}` : ''}`,
      x + cardW / 2, y + cardH - 17, 16, '#ffd166', 'center', '600');
    menuCards.push({ index: i, x, y, w: cardW, h: cardH, locked });
  });
  text('Click either picture to mark a detail · H hint · hold B to blink-compare · M magnifying lens · arrows + Enter work too',
    W / 2, 772, 17, 'rgba(243,234,214,0.8)', 'center', '600');
  void now;
}

function drawStamp(now) {
  const t = Math.min(1, (now - game.stampAt) / 420);
  const scale = 2.4 - 1.4 * (1 - Math.pow(1 - t, 3));
  ctx.save();
  ctx.translate(W / 2, 392);
  ctx.rotate(-0.14);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, t * 1.6);
  ctx.fillStyle = 'rgba(255,248,230,0.62)';
  rr(-252, -52, 504, 104, 12);
  ctx.fill();
  ctx.strokeStyle = '#d7263d';
  ctx.lineWidth = 5;
  rr(-252, -52, 504, 104, 12);
  ctx.stroke();
  ctx.lineWidth = 2;
  rr(-240, -41, 480, 82, 9);
  ctx.stroke();
  text('FORGERY EXPOSED', 0, -8, 44, '#d7263d', 'center', '700');
  text('· AUTHENTICATOR APPROVED ·', 0, 28, 17, '#d7263d', 'center', '700');
  ctx.restore();
}

function drawOverlay(now) {
  if (game.paused && game.screen === 'play') {
    ctx.fillStyle = 'rgba(14,24,26,0.72)';
    ctx.fillRect(0, 0, W, H);
    text('⏸ Paused', W / 2, 350, 48, '#f3ead6', 'center', '700');
    text('The paintings wait. Press P or Resume when you are ready.',
      W / 2, 402, 20, '#ffd166', 'center', '600');
    return;
  }
  if (game.screen === 'complete') {
    drawStamp(now);
    const c = currentCase();
    const stars = '★★★'.slice(0, game.starsEarned) + '☆☆☆'.slice(0, 3 - game.starsEarned);
    ctx.fillStyle = 'rgba(16,28,30,0.9)';
    rr(W / 2 - 320, 500, 640, 132, 16);
    ctx.fill();
    ctx.strokeStyle = '#d9a94f';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    text(stars, W / 2, 534, 38, '#ffd166', 'center', '700');
    text(`“${c.title}” authenticated · case score ${game.caseScore} (incl. ${game.bonus} time & care bonus)`,
      W / 2, 576, 19, '#f3ead6', 'center', '600');
    text(`Best streak ×${game.bestStreak} · mistakes ${game.mistakes} · campaign total ${game.totalScore}`,
      W / 2, 606, 18, '#e3bc66', 'center', '600');
  }
  if (game.screen === 'failed') {
    ctx.fillStyle = 'rgba(16,28,30,0.9)';
    rr(W / 2 - 340, 512, 680, 110, 16);
    ctx.fill();
    ctx.strokeStyle = '#d7263d';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    text('The copy goes on the wall… this time.', W / 2, 548, 26, '#ff8fa3', 'center', '700');
    text(`You found ${game.found.size} of ${currentCase().diffs.length}. The dashed rings mark the rest — study them, then examine again.`,
      W / 2, 586, 18, '#f3ead6', 'center', '600');
  }
}

function draw(now) {
  buttons = [];
  if (game.screen === 'menu') {
    drawMenu(now);
    return;
  }
  drawWall();
  drawPainting(0, now);
  drawPainting(1, now);
  drawLens(now);
  drawReticle();
  drawHud(now);
  drawControls();
  drawOverlay(now);
  game.ripples = game.ripples.filter((r) => now - r.started < 700);
}

// ---------- input ----------

function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * W;
  const y = ((event.clientY - rect.top) / rect.height) * H;
  return { x, y };
}

function panelAt(x, y) {
  for (let i = 0; i < PANELS.length; i++) {
    const p = PANELS[i];
    if (x >= p.x && x <= p.x + PICTURE_W && y >= p.y && y <= p.y + PICTURE_H) {
      return { panel: i, x: x - p.x, y: y - p.y };
    }
  }
  return null;
}

function pressButton(id, now) {
  unlockAudio();
  if (id === 'hint') useHint(now);
  else if (id === 'lens') { game.lens = !game.lens; sfx.click(); }
  else if (id === 'pause') { game.paused = !game.paused; sfx.click(); }
  else if (id === 'menu') { game.screen = 'menu'; game.blinkHeld = false; sfx.click(); }
  else if (id === 'sound') { setMuted(!isMuted()); persist(); if (!isMuted()) sfx.click(); }
  else if (id === 'replay') { startCase(game.caseIndex, game.screen !== 'complete'); sfx.click(); }
  else if (id === 'next') {
    if (game.caseIndex >= CASES.length - 1) {
      game.screen = 'menu';
      setMessage(`Final verdict: every forgery exposed. Campaign score ${game.totalScore}.`);
    } else {
      startCase(game.caseIndex + 1, true);
    }
    sfx.click();
  }
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toCanvas(event);
  game.pointer.x = x;
  game.pointer.y = y;
  const hit = panelAt(x, y);
  game.pointer.panel = hit ? hit.panel : -1;
  const btn = buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  game.hoverButton = btn ? btn.id : null;
  canvas.style.cursor = btn || hit || game.screen === 'menu' ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  const { x, y } = toCanvas(event);
  const now = performance.now();
  const btn = buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (btn && !btn.disabled) {
    if (btn.id === 'blink') game.blinkHeld = true;
    else pressButton(btn.id, now);
    return;
  }
  if (game.screen === 'menu') {
    const card = menuCards.find((m) => x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h);
    if (card && !card.locked) {
      if (card.index === 0) game.totalScore = 0;
      startCase(card.index, card.index !== 0);
      sfx.click();
    }
    return;
  }
  const hit = panelAt(x, y);
  if (hit) markAt(hit.panel, hit.x, hit.y, now);
});

window.addEventListener('pointerup', () => {
  game.blinkHeld = false;
});

window.addEventListener('keydown', (event) => {
  const now = performance.now();
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  unlockAudio();
  if (game.screen === 'menu') {
    const n = Number.parseInt(key, 10);
    if (n >= 1 && n <= CASES.length && (n - 1 <= save.unlocked || shot)) {
      if (n === 1) game.totalScore = 0;
      startCase(n - 1, n !== 1);
    }
    return;
  }
  if (key === 'b') { game.blinkHeld = true; return; }
  if (key === 'h') { useHint(now); return; }
  if (key === 'm') { game.lens = !game.lens; return; }
  if (key === 'p' || key === 'escape') {
    if (game.screen === 'play') game.paused = !game.paused;
    return;
  }
  if (key === 'tab') {
    event.preventDefault();
    game.reticle.panel = game.reticle.panel === 0 ? 1 : 0;
    game.reticle.visible = true;
    return;
  }
  const step = event.shiftKey ? 42 : 16;
  if (key.startsWith('arrow')) {
    game.reticle.visible = true;
    if (key === 'arrowleft') game.reticle.x -= step;
    if (key === 'arrowright') game.reticle.x += step;
    if (key === 'arrowup') game.reticle.y -= step;
    if (key === 'arrowdown') game.reticle.y += step;
    game.reticle.x = Math.max(0, Math.min(PICTURE_W, game.reticle.x));
    game.reticle.y = Math.max(0, Math.min(PICTURE_H, game.reticle.y));
    // mirror the pointer so the lens can follow the reticle too
    const p = PANELS[game.reticle.panel];
    game.pointer = { x: p.x + game.reticle.x, y: p.y + game.reticle.y, panel: game.reticle.panel };
    return;
  }
  if (key === 'enter' || key === ' ') {
    if (game.screen === 'play') {
      game.reticle.visible = true;
      markAt(game.reticle.panel, game.reticle.x, game.reticle.y, now);
    } else if (game.screen === 'complete') {
      pressButton('next', now);
    } else if (game.screen === 'failed') {
      pressButton('replay', now);
    }
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key.toLowerCase() === 'b') game.blinkHeld = false;
});

// ---------- sizing ----------

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// ---------- screenshot scenes (real renders, frozen state) ----------

function setupShot() {
  if (!shot) return false;
  const now = performance.now();
  if (shot === 'menu') {
    game.screen = 'menu';
    game.totalScore = 1840;
    save.stars = { harbour: 3, alpine: 2 };
    save.best = { harbour: 1125, alpine: 940 };
    game.pointer = { x: 640, y: 300, panel: -1 };
  } else if (shot === 'play') {
    startCase(1, false);
    game.found = new Set(['cabin', 'clock', 'scarf']);
    game.caseScore = 350;
    game.streak = 2;
    game.bestStreak = 2;
    game.timeLeft = 107;
    game.hintsLeft = 2;
    setMessage("Found: the snowman's scarf changed colour. +125 · streak ×2 — 5 still hiding.", 'good');
  } else if (shot === 'blink') {
    startCase(0, false);
    game.found = new Set(['sail', 'window']);
    game.caseScore = 225;
    game.timeLeft = 138;
    game.blinkHeld = true;
    game.lens = true;
    const p = PANELS[1];
    game.pointer = { x: p.x + 505, y: p.y + 345, panel: 1 };
    setMessage('Blink-compare flickers the original over the copy — watch what jumps. Lens on: M to toggle.');
  } else if (shot === 'complete') {
    startCase(5, false);
    game.found = new Set(currentCase().diffs.map((d) => d.id));
    game.caseScore = 940;
    game.bestStreak = 5;
    game.mistakes = 1;
    game.timeLeft = 63;
    game.screen = 'complete';
    game.bonus = 315;
    game.caseScore = 1255;
    game.totalScore = 1255;
    game.starsEarned = 2;
    game.stampAt = now - 900;
    setMessage('Forgery exposed: all 8 details found in “The Coral Reef”.', 'good');
  } else {
    return false;
  }
  draw(now);
  return true;
}

// ---------- main loop ----------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!shot && game.screen === 'play' && !game.paused) {
    game.timeLeft -= dt;
    const whole = Math.ceil(game.timeLeft);
    if (whole !== game.lastWholeSecond) {
      game.lastWholeSecond = whole;
      if (whole <= 10 && whole > 0) sfx.tick();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      failCase('The exhibition doors open — the forgery hangs unchallenged. The red rings show what you missed.');
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

if (!setupShot()) {
  announce("The Forger's Gallery: choose a painting to open its case.");
}
requestAnimationFrame(frame);
