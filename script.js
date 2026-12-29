const canvas = document.getElementById('pitchCanvas');
const ctx = canvas.getContext('2d');

// Web Audio API sound effects (synthesized, no external files)
let audioCtx = null;

function ensureAudio() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function createNoiseBuffer(ctx, durationSec) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playWhistle() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;

  const osc = ac.createOscillator();
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  const gain = ac.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(2650, now);
  osc.frequency.linearRampToValueAtTime(2550, now + 0.35);

  lfo.frequency.setValueAtTime(38, now);
  lfoGain.gain.setValueAtTime(55, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
  gain.gain.setValueAtTime(0.14, now + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  lfo.start(now);
  osc.stop(now + 0.45);
  lfo.stop(now + 0.45);
}

function playKickThud() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;

  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

  gain.gain.setValueAtTime(0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

function playGloveSlap() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;

  const noise = ac.createBufferSource();
  noise.buffer = createNoiseBuffer(ac, 0.08);
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1800, now);
  filter.Q.setValueAtTime(1.2, now);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.32, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  noise.start(now);
}

function playCrowdCheer() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;

  const noise = ac.createBufferSource();
  noise.buffer = createNoiseBuffer(ac, 0.7);
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, now);
  filter.frequency.linearRampToValueAtTime(1400, now + 0.25);
  filter.Q.setValueAtTime(0.7, now);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  noise.start(now);
}

function playCrowdGroan() {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;

  const noise = ac.createBufferSource();
  noise.buffer = createNoiseBuffer(ac, 0.75);
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(420, now);
  filter.frequency.linearRampToValueAtTime(240, now + 0.65);
  filter.Q.setValueAtTime(1.4, now);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.16, now + 0.1);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  noise.start(now);
}

const W = canvas.width;  // 800
const H = canvas.height; // 600

const GOAL = {
  w: 420,
  h: 155,
  x: (W - 420) / 2, // 190
  y: 75,            // top crossbar
  cols: 3,
  rows: 3,
};

let hoveredCell = null;

function getCellCenter(col, row) {
  const cellW = GOAL.w / GOAL.cols;
  const cellH = GOAL.h / GOAL.rows;
  return {
    x: GOAL.x + (col + 0.5) * cellW,
    y: GOAL.y + (row + 0.5) * cellH,
  };
}

let keeperCell = { col: 1, row: 1 };
let keeperPos = getCellCenter(keeperCell.col, keeperCell.row);
let lastMoveDir = { dc: 1, dr: 0 };
let diveState = null; // { col, row, remainingMs }
let diveCooldownMs = 0;
let animationFrameId = null;

const PENALTY_SPOT = {
  x: W / 2,
  y: 230 + 195, // 425 (matches penalty spot in drawPitch)
};

const PENALTY_ARC_RADIUS = 92;
const KICK_ORIGINS = [
  {
    name: 'left',
    x: PENALTY_SPOT.x + PENALTY_ARC_RADIUS * Math.cos(0.68 * Math.PI),
    y: PENALTY_SPOT.y + PENALTY_ARC_RADIUS * Math.sin(0.68 * Math.PI),
  },
  {
    name: 'center',
    x: PENALTY_SPOT.x,
    y: PENALTY_SPOT.y,
  },
  {
    name: 'right',
    x: PENALTY_SPOT.x + PENALTY_ARC_RADIUS * Math.cos(0.32 * Math.PI),
    y: PENALTY_SPOT.y + PENALTY_ARC_RADIUS * Math.sin(0.32 * Math.PI),
  },
];

let currentOriginIndex = 1; // start at center
let balls = [];
let score = 0;
let saves = 0;
let goals = 0;
let streak = 0;
function getMultiplier() {
  return Math.min(5, 1 + Math.floor(streak / 2));
}
let level = 1;
let phase = 1;
const MAX_PHASE = 8;
const LEVEL_1_SAVES_REQUIRED = 10;
const LEVEL_2_SAVES_REQUIRED = 15;
const HIGH_SCORE_KEY = 'goalkeeper_grid_high_score';
let highScore = Number(localStorage.getItem(HIGH_SCORE_KEY) || 0);
const MAX_LIVES = 3;
let lives = MAX_LIVES;
// Complete state machine: 'start_menu' | 'playing' | 'level_clear' | 'victory' | 'game_over'
let gameState = 'start_menu';
let nextLevelBtnHovered = false;
const NEXT_LEVEL_BTN = {
  w: 300,
  h: 48,
  x: W / 2 - 150,
  y: H / 2 + 54,
};

function updateHighScore() {
  if (score > highScore) {
    highScore = score;
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
    } catch (_) {
      // Ignore storage errors (e.g. private mode)
    }
  }
}
let shotsTaken = 0;
let shotFeedback = null; // { text, color, alpha, yOffset }
let goalNetFlashMs = 0;  // warning net pulse & shake timer when a goal is scored
let particles = [];      // confetti / spark particles on save

function spawnSaveParticles(x, y, isGolden) {
  const palette = isGolden
    ? ['#ffd166', '#fff3b0', '#ffffff', '#ff9f1c']
    : ['#52f28a', '#a8ffcb', '#ffffff', '#ffd166'];

  for (let i = 0; i < 22; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 70 + Math.random() * 170;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      size: 3 + Math.random() * 4,
      color: palette[Math.floor(Math.random() * palette.length)],
      life: 0,
      maxLife: 450 + Math.random() * 350,
      shape: Math.random() < 0.5 ? 'rect' : 'circle',
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 10,
    });
  }
}

function updateParticles(dt) {
  if (goalNetFlashMs > 0) {
    goalNetFlashMs = Math.max(0, goalNetFlashMs - dt);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    const sec = dt / 1000;
    p.vy += 320 * sec; // gravity
    p.x += p.vx * sec;
    p.y += p.vy * sec;
    p.rotation += p.rotSpeed * sec;
  }
}

function drawParticles() {
  for (const p of particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    if (p.shape === 'rect') {
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawWarningNetOverlay() {
  if (goalNetFlashMs <= 0) return;
  const t = goalNetFlashMs / 600;
  const pulse = Math.abs(Math.sin(t * Math.PI * 4));
  ctx.save();
  ctx.fillStyle = `rgba(255, 50, 50, ${(t * 0.28 + pulse * 0.14).toFixed(2)})`;
  ctx.fillRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);
  ctx.strokeStyle = `rgba(255, 90, 90, ${(t * 0.85).toFixed(2)})`;
  ctx.lineWidth = 4;
  ctx.strokeRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);
  ctx.restore();
}

function getAdjacentCell(cell) {
  const dirs = [
    { dc: -1, dr: 0 },
    { dc: 1, dr: 0 },
    { dc: 0, dr: -1 },
    { dc: 0, dr: 1 },
  ];
  const valid = dirs
    .map((d) => ({ col: cell.col + d.dc, row: cell.row + d.dr }))
    .filter((c) => c.col >= 0 && c.col < GOAL.cols && c.row >= 0 && c.row < GOAL.rows);
  return valid[Math.floor(Math.random() * valid.length)];
}

function createBall(origin, initialCell, delayMs = 0) {
  const roll = Math.random();
  const shotType = roll < 0.35 ? 'slow' : roll < 0.7 ? 'fast' : 'curve';
  const isFast = shotType === 'fast';
  const isCurve = shotType === 'curve';

  const finalCell = isCurve ? getAdjacentCell(initialCell) : initialCell;
  const initialTarget = getCellCenter(initialCell.col, initialCell.row);
  const finalTarget = getCellCenter(finalCell.col, finalCell.row);

  const duration = isFast
    ? (level === 1 ? 620 : 500)
    : isCurve
      ? (level === 1 ? 1050 : 880)
      : (level === 1 ? 1250 : 1050);

  return {
    startX: origin.x,
    startY: origin.y,
    x: origin.x,
    y: origin.y,
    initialTargetX: initialTarget.x,
    initialTargetY: initialTarget.y,
    initialTargetCell: initialCell,
    targetX: finalTarget.x,
    targetY: finalTarget.y,
    targetCell: finalCell,
    delayMs,
    delayElapsed: 0,
    progress: 0,
    resolved: false,
    shotType,
    isFast,
    isCurve,
    arcHeight: isFast ? 18 : isCurve ? 36 : 65,
    trail: [],
    telegraphMs: level === 1 ? 1000 : 800, // faster telegraph in Championship
    telegraphElapsed: 0,
    kicked: false,
    duration,
    pauseMs: 650,  // ms pause before next shot
    waitingMs: 0,
    angle: 0,
    scale: 1,
  };
}

function pickRandomCell(excludeCell = null) {
  let cell;
  do {
    cell = {
      col: Math.floor(Math.random() * GOAL.cols),
      row: Math.floor(Math.random() * GOAL.rows),
    };
  } while (
    excludeCell &&
    cell.col === excludeCell.col &&
    cell.row === excludeCell.row
  );
  return cell;
}

function spawnBall() {
  // Move kicking origin to left, center, or right along the penalty arc
  currentOriginIndex = Math.floor(Math.random() * KICK_ORIGINS.length);
  const origin1 = KICK_ORIGINS[currentOriginIndex];
  const cell1 = pickRandomCell();

  const isDoubleShot = Math.random() < 0.18;
  if (isDoubleShot) {
    const origin2 = KICK_ORIGINS[Math.floor(Math.random() * KICK_ORIGINS.length)];
    const cell2 = pickRandomCell(cell1);
    balls = [
      createBall(origin1, cell1, 0),
      createBall(origin2, cell2, 890), // 0.89s staggered second ball
    ];
    shotFeedback = { text: 'DOUBLE SHOT!', color: '#ffd166', alpha: 1, yOffset: 0 };
  } else {
    balls = [createBall(origin1, cell1, 0)];
  }
}

function drawPitch() {
  // Base grass fill
  ctx.fillStyle = '#2f8a3e';
  ctx.fillRect(0, 0, W, H);

  // Alternating horizontal mowed grass stripes
  const stripeHeight = 40;
  for (let y = 0; y < H; y += stripeHeight) {
    if ((y / stripeHeight) % 2 === 0) {
      ctx.fillStyle = '#369946';
    } else {
      ctx.fillStyle = '#2b8039';
    }
    ctx.fillRect(0, y, W, stripeHeight);
  }

  // Subtle vignette for depth
  const vignette = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 540);
  vignette.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  // Pitch markings (front-facing penalty box perspective)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Goal line running across behind/under the goal
  const goalLineY = 230;
  ctx.beginPath();
  ctx.moveTo(40, goalLineY);
  ctx.lineTo(W - 40, goalLineY);
  ctx.stroke();

  // Outer touchlines going down toward the viewer
  ctx.beginPath();
  ctx.moveTo(40, goalLineY);
  ctx.lineTo(40, H - 20);
  ctx.moveTo(W - 40, goalLineY);
  ctx.lineTo(W - 40, H - 20);
  ctx.stroke();

  // 6-yard goal area box
  const sixYardW = 460;
  const sixYardH = 95;
  const sixYardX = (W - sixYardW) / 2;
  ctx.strokeRect(sixYardX, goalLineY, sixYardW, sixYardH);

  // 18-yard penalty area box
  const penW = 660;
  const penH = 260;
  const penX = (W - penW) / 2;
  ctx.strokeRect(penX, goalLineY, penW, penH);

  // Penalty spot
  const penSpotY = goalLineY + 195;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.arc(W / 2, penSpotY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty arc ("D") outside the 18-yard box
  ctx.beginPath();
  ctx.arc(W / 2, penSpotY, 92, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawGoal() {
  const goalW = GOAL.w;
  const goalH = GOAL.h;
  const goalX = GOAL.x;
  const goalY = GOAL.y;
  const goalBottom = goalY + goalH; // 230 (sits on goal line)
  const depth = 36;              // back net inset for subtle depth
  const backX = goalX + depth;
  const backW = goalW - depth * 2;
  const backY = goalY + 26;
  const backBottom = goalBottom - 16;

  // Soft shadow cast on the grass behind/around the goal
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.moveTo(goalX - 6, goalBottom + 2);
  ctx.lineTo(goalX + goalW + 6, goalBottom + 2);
  ctx.lineTo(goalX + goalW - 14, goalBottom + 22);
  ctx.lineTo(goalX + 14, goalBottom + 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Shaded interior inside the goal
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.moveTo(goalX, goalY);
  ctx.lineTo(goalX + goalW, goalY);
  ctx.lineTo(goalX + goalW, goalBottom);
  ctx.lineTo(goalX, goalBottom);
  ctx.closePath();
  ctx.fill();

  // Net mesh on the back panel
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.lineWidth = 1.25;
  const cols = 20;
  const rows = 8;

  ctx.beginPath();
  // Vertical back net lines
  for (let i = 0; i <= cols; i++) {
    const t = i / cols;
    const x = backX + t * backW;
    ctx.moveTo(x, backY);
    ctx.lineTo(x, backBottom);
  }
  // Horizontal back net lines
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const y = backY + t * (backBottom - backY);
    ctx.moveTo(backX, y);
    ctx.lineTo(backX + backW, y);
  }

  // Connecting top roof net lines
  for (let i = 0; i <= cols; i++) {
    const t = i / cols;
    const frontX = goalX + t * goalW;
    const rearX = backX + t * backW;
    ctx.moveTo(frontX, goalY);
    ctx.lineTo(rearX, backY);
  }

  // Connecting side net lines (left & right)
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const frontY = goalY + t * goalH;
    const rearY = backY + t * (backBottom - backY);
    ctx.moveTo(goalX, frontY);
    ctx.lineTo(backX, rearY);

    ctx.moveTo(goalX + goalW, frontY);
    ctx.lineTo(backX + backW, rearY);
  }
  ctx.stroke();

  // Back frame stanchions (subtle grey-white)
  ctx.strokeStyle = 'rgba(225, 232, 235, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(backX, backBottom);
  ctx.lineTo(backX, backY);
  ctx.lineTo(backX + backW, backY);
  ctx.lineTo(backX + backW, backBottom);
  ctx.stroke();

  // Large white goal frame (front posts + crossbar)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer shadow border for crisp contrast
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(goalX, goalBottom);
  ctx.lineTo(goalX, goalY);
  ctx.lineTo(goalX + goalW, goalY);
  ctx.lineTo(goalX + goalW, goalBottom);
  ctx.stroke();

  // Main white frame
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(goalX, goalBottom);
  ctx.lineTo(goalX, goalY);
  ctx.lineTo(goalX + goalW, goalY);
  ctx.lineTo(goalX + goalW, goalBottom);
  ctx.stroke();

  // Subtle metallic highlight along crossbar & posts
  ctx.strokeStyle = 'rgba(220, 232, 240, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(goalX - 2, goalBottom - 2);
  ctx.lineTo(goalX - 2, goalY - 2);
  ctx.lineTo(goalX + goalW + 2, goalY - 2);
  ctx.stroke();

  ctx.restore();
}

function drawGoalGrid() {
  const cellW = GOAL.w / GOAL.cols;
  const cellH = GOAL.h / GOAL.rows;

  ctx.save();

  // Highlight hovered cell
  if (hoveredCell) {
    const hx = GOAL.x + hoveredCell.col * cellW;
    const hy = GOAL.y + hoveredCell.row * cellH;

    ctx.fillStyle = 'rgba(255, 235, 110, 0.28)';
    ctx.fillRect(hx + 2, hy + 2, cellW - 4, cellH - 4);

    ctx.strokeStyle = 'rgba(255, 240, 140, 0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(hx + 2, hy + 2, cellW - 4, cellH - 4);
  }

  // Highlight extra adjacent cell covered during a quick dive
  if (diveState) {
    const dx = GOAL.x + diveState.col * cellW;
    const dy = GOAL.y + diveState.row * cellH;
    const alpha = Math.max(0.2, diveState.remainingMs / 400);

    ctx.fillStyle = `rgba(82, 242, 138, ${(alpha * 0.28).toFixed(2)})`;
    ctx.fillRect(dx + 2, dy + 2, cellW - 4, cellH - 4);

    ctx.strokeStyle = `rgba(82, 242, 138, ${(alpha * 0.9).toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(dx + 2, dy + 2, cellW - 4, cellH - 4);
  }

  // Subtle dashed 3x3 grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);

  ctx.beginPath();
  // Vertical dividers
  for (let c = 1; c < GOAL.cols; c++) {
    const x = GOAL.x + c * cellW;
    ctx.moveTo(x, GOAL.y + 4);
    ctx.lineTo(x, GOAL.y + GOAL.h - 4);
  }
  // Horizontal dividers
  for (let r = 1; r < GOAL.rows; r++) {
    const y = GOAL.y + r * cellH;
    ctx.moveTo(GOAL.x + 4, y);
    ctx.lineTo(GOAL.x + GOAL.w - 4, y);
  }
  ctx.stroke();

  ctx.restore();
}

function getCellAtPoint(x, y) {
  if (x < GOAL.x || x > GOAL.x + GOAL.w || y < GOAL.y || y > GOAL.y + GOAL.h) {
    return null;
  }
  const col = Math.min(GOAL.cols - 1, Math.floor((x - GOAL.x) / (GOAL.w / GOAL.cols)));
  const row = Math.min(GOAL.rows - 1, Math.floor((y - GOAL.y) / (GOAL.h / GOAL.rows)));
  return { col, row };
}

function drawGoalkeeper() {
  const cx = keeperPos.x;
  const cy = keeperPos.y;

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle shadow beneath goalkeeper
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 22, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / shorts
  ctx.fillStyle = '#1d2430';
  ctx.fillRect(-9, 8, 7, 9);
  ctx.fillRect(2, 8, 7, 9);

  // Socks & boots
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-8, 17, 5, 4);
  ctx.fillRect(3, 17, 5, 4);
  ctx.fillStyle = '#111111';
  ctx.fillRect(-9, 20, 6, 3);
  ctx.fillRect(3, 20, 6, 3);

  // Arms (ready goalkeeper stance, bent outward)
  ctx.strokeStyle = '#ff9f1c';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(-19, -2);
  ctx.lineTo(-22, -9);
  ctx.moveTo(10, -4);
  ctx.lineTo(19, -2);
  ctx.lineTo(22, -9);
  ctx.stroke();

  // Jersey torso
  ctx.fillStyle = '#ff9f1c';
  ctx.strokeStyle = '#c46f00';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-11, -8, 22, 18, 4);
  ctx.fill();
  ctx.stroke();

  // Jersey stripe accent
  ctx.fillStyle = '#1d2430';
  ctx.fillRect(-4, -8, 8, 18);

  // Collar
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -8, 4, 0, Math.PI);
  ctx.fill();

  // Jersey number "1"
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1', 0, 2);

  // Head
  ctx.fillStyle = '#f1c27d';
  ctx.strokeStyle = '#8d5524';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, -15, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  ctx.fillStyle = '#2c1e16';
  ctx.beginPath();
  ctx.arc(0, -16.5, 6.8, Math.PI, 0);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#1d2430';
  ctx.beginPath();
  ctx.arc(-2.4, -14.5, 1, 0, Math.PI * 2);
  ctx.arc(2.4, -14.5, 1, 0, Math.PI * 2);
  ctx.fill();

  // Goalkeeper gloves (white with dark cuff & palm outline)
  const goldenGlow = streak >= 2;
  const drawGlove = (gx, gy, flip) => {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(flip, 1);

    if (goldenGlow) {
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 14 + Math.sin(performance.now() * 0.01) * 4;
    }

    // Cuff
    ctx.fillStyle = goldenGlow ? '#ffd166' : '#1d2430';
    ctx.fillRect(-3.5, 2, 7, 3);

    // Glove palm
    ctx.fillStyle = goldenGlow ? '#fff3b0' : '#f8f9fa';
    ctx.strokeStyle = goldenGlow ? '#d4a017' : '#2b2d42';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-4.5, -5, 9, 8, 3);
    ctx.fill();
    ctx.stroke();

    // Thumb
    ctx.beginPath();
    ctx.roundRect(3, -1, 3.2, 4, 1.5);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  drawGlove(-22, -10, 1);
  drawGlove(22, -10, -1);

  ctx.restore();
}

function drawBall() {
  for (const ball of balls) {
    if (ball.delayElapsed < ball.delayMs) continue;

    const baseRadius = 14;
    const r = baseRadius * ball.scale;

    ctx.save();

    // Motion trail for fast shots (red) and curveballs (cyan)
    if ((ball.isFast || ball.isCurve) && ball.trail.length > 0) {
      const trailRgb = ball.isCurve ? '64, 224, 255' : '255, 60, 60';
      for (let i = 0; i < ball.trail.length; i++) {
        const p = ball.trail[i];
        const alpha = ((i + 1) / ball.trail.length) * 0.45;
        const tr = baseRadius * p.scale * (0.45 + 0.5 * ((i + 1) / ball.trail.length));
        ctx.fillStyle = `rgba(${trailRgb}, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, tr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle shadow directly below the ball (drops lower when ball is higher in flight)
    const shadowOffsetY = r * 0.9 + (1 - ball.scale) * 18;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.28 * (0.5 + ball.scale * 0.5)})`;
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + shadowOffsetY, r * 0.95, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.angle);

    // Outer white ball sphere
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.75, '#f0f0f0');
    grad.addColorStop(1, '#c8cdd0');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#1b1f23';
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Center pentagon
    ctx.fillStyle = '#1b1f23';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * (r * 0.38);
      const py = Math.sin(a) * (r * 0.38);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Outer patch arcs clipped to the ball
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * (r * 0.92);
      const py = Math.sin(a) * (r * 0.92);
      ctx.beginPath();
      ctx.arc(px, py, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }
}

function drawTargetRing() {
  for (const ball of balls) {
    if (ball.delayElapsed < ball.delayMs || ball.progress >= 1) continue;

    // For curveballs, telegraph the decoy cell until halfway, then switch to the bent destination
    const bent = ball.isCurve && ball.progress >= 0.5;
    const activeCell = (ball.isCurve && !bent) ? ball.initialTargetCell : ball.targetCell;
    const center = getCellCenter(activeCell.col, activeCell.row);
    const maxR = Math.min(GOAL.w / GOAL.cols, GOAL.h / GOAL.rows) * 0.42;

    // Pulse smoothly (faster as the shot gets closer)
    const timeNorm = ball.telegraphElapsed / ball.telegraphMs;
    const pulse = (Math.sin(performance.now() * 0.012) + 1) * 0.5;
    const ringR = maxR * (0.6 + 0.35 * pulse);
    const alpha = 0.45 + 0.45 * pulse;

    const rgb = bent ? '64, 224, 255' : '255, 80, 80';

    ctx.save();
    ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(center.x, center.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Inner dot/crosshair hint
    ctx.fillStyle = `rgba(${rgb}, ${(0.3 + 0.4 * Math.min(1, timeNorm)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(center.x, center.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawMiniGlove(x, y, active) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = active ? 1 : 0.25;

  // Cuff
  ctx.fillStyle = active ? '#ff9f1c' : '#555';
  ctx.fillRect(-3.5, 4, 7, 3);

  // Palm
  ctx.fillStyle = active ? '#f8f9fa' : '#444';
  ctx.strokeStyle = active ? '#1d2430' : '#222';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-4.5, -5, 9, 9, 3);
  ctx.fill();
  ctx.stroke();

  // Thumb
  ctx.beginPath();
  ctx.roundRect(3, -1, 3, 4, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawHUD() {
  // Clean top HUD bar spanning the canvas width
  ctx.save();
  ctx.fillStyle = 'rgba(12, 20, 15, 0.78)';
  ctx.fillRect(0, 0, W, 48);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(W, 48);
  ctx.stroke();

  const items = [
    { label: 'SCORE', value: `${score}`, color: '#ffd166', x: 75 },
    { label: 'SAVES', value: `${saves}`, color: '#52f28a', x: 200 },
    { label: 'CONCEDED', value: `${goals}`, color: '#ff6b6b', x: 340 },
    { label: 'PHASE', value: `L${level} - P${phase}`, color: '#ffffff', x: 695 },
  ];

  // Subtle vertical dividers
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  for (const dx of [138, 265, 420, 600]) {
    ctx.moveTo(dx, 10);
    ctx.lineTo(dx, 38);
  }
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const item of items) {
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillText(item.label, item.x, 16);

    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = item.color;
    ctx.fillText(item.value, item.x, 33);
  }

  // Glove lives section
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillText('LIVES', 510, 16);
  for (let i = 0; i < MAX_LIVES; i++) {
    drawMiniGlove(484 + i * 26, 33, i < lives);
  }

  // Streak & multiplier pill below the top HUD when streak >= 1
  if (streak > 0) {
    const mult = getMultiplier();
    const isGolden = streak >= 2;
    const label = mult > 1 ? `STREAK: ${streak}  (${mult}x)` : `STREAK: ${streak}`;
    ctx.fillStyle = isGolden ? 'rgba(255, 209, 102, 0.22)' : 'rgba(12, 20, 15, 0.68)';
    ctx.strokeStyle = isGolden ? '#ffd166' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(W - 178, 56, 164, 26, 13);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillStyle = isGolden ? '#ffd166' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W - 96, 69);
  }

  ctx.restore();

  // Floating shot outcome banner ("SAVE!" / "GOAL!")
  if (shotFeedback && shotFeedback.alpha > 0) {
    ctx.save();
    ctx.globalAlpha = shotFeedback.alpha;
    ctx.font = '900 48px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const fx = W / 2;
    const fy = H / 2 - 10 + shotFeedback.yOffset;

    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.strokeText(shotFeedback.text, fx, fy);

    ctx.fillStyle = shotFeedback.color;
    ctx.fillText(shotFeedback.text, fx, fy);
    ctx.restore();
  }
}

function drawKickOrigin() {
  for (const ball of balls) {
    if (ball.delayElapsed < ball.delayMs) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ball.startX, ball.startY + 4, 18, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawLevelClearOverlay() {
  if (gameState !== 'level_clear') return;

  ctx.save();
  // Darkened backdrop
  ctx.fillStyle = 'rgba(8, 16, 11, 0.82)';
  ctx.fillRect(0, 0, W, H);

  // Card
  const cardW = 440;
  const cardH = 260;
  const cardX = (W - cardW) / 2;
  const cardY = (H - cardH) / 2 - 8;

  ctx.fillStyle = 'rgba(20, 34, 25, 0.96)';
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Badge label
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#52f28a';
  ctx.fillText('TARGET REACHED: 10 SAVES', W / 2, cardY + 38);

  // Heading
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('LEVEL 1 CLEAR!', W / 2, cardY + 76);

  // Stats line
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText(`SCORE: ${score}   |   SAVES: ${saves}   |   CONCEDED: ${goals}`, W / 2, cardY + 124);

  // Next Level: Championship button
  const b = NEXT_LEVEL_BTN;
  ctx.fillStyle = nextLevelBtnHovered ? '#ffe082' : '#ffd166';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 10);
  ctx.fill();

  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#101813';
  ctx.fillText('NEXT LEVEL: CHAMPIONSHIP', W / 2, b.y + b.h / 2 + 1);

  ctx.restore();
}

function drawGameOverOverlay() {
  if (gameState !== 'game_over') return;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 10, 0.85)';
  ctx.fillRect(0, 0, W, H);

  const cardW = 440;
  const cardH = 260;
  const cardX = (W - cardW) / 2;
  const cardY = (H - cardH) / 2 - 8;

  ctx.fillStyle = 'rgba(28, 18, 18, 0.96)';
  ctx.strokeStyle = 'rgba(255, 92, 92, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#ff6b6b';
  ctx.fillText('ALL 3 GLOVE LIVES LOST', W / 2, cardY + 38);

  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#ff5c5c';
  ctx.fillText('GAME OVER', W / 2, cardY + 76);

  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText(`SCORE: ${score}   |   SAVES: ${saves}   |   L${level} - P${phase}`, W / 2, cardY + 124);

  const b = NEXT_LEVEL_BTN;
  ctx.fillStyle = nextLevelBtnHovered ? '#ff8a8a' : '#ff5c5c';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 10);
  ctx.fill();

  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PLAY AGAIN', W / 2, b.y + b.h / 2 + 1);

  ctx.restore();
}

function drawStartMenuOverlay() {
  if (gameState !== 'start_menu') return;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 11, 0.80)';
  ctx.fillRect(0, 0, W, H);

  const cardW = 460;
  const cardH = 290;
  const cardX = (W - cardW) / 2;
  const cardY = (H - cardH) / 2 - 8;

  ctx.fillStyle = 'rgba(18, 32, 24, 0.96)';
  ctx.strokeStyle = 'rgba(82, 242, 138, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#52f28a';
  ctx.fillText('DEFEND THE GOAL', W / 2, cardY + 38);

  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GOALKEEPER GRID', W / 2, cardY + 76);

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillText('Arrow Keys / WASD / Click to move  •  Space to Dive', W / 2, cardY + 116);

  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`HIGH SCORE: ${highScore}`, W / 2, cardY + 152);

  const b = NEXT_LEVEL_BTN;
  ctx.fillStyle = nextLevelBtnHovered ? '#72f7a0' : '#52f28a';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 10);
  ctx.fill();

  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillStyle = '#101813';
  ctx.fillText('START GAME', W / 2, b.y + b.h / 2 + 1);

  ctx.restore();
}

function drawVictoryOverlay() {
  if (gameState !== 'victory') return;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 11, 0.84)';
  ctx.fillRect(0, 0, W, H);

  const cardW = 460;
  const cardH = 270;
  const cardX = (W - cardW) / 2;
  const cardY = (H - cardH) / 2 - 8;

  ctx.fillStyle = 'rgba(22, 34, 24, 0.96)';
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('CHAMPIONSHIP CLEARED!', W / 2, cardY + 38);

  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#52f28a';
  ctx.fillText('VICTORY!', W / 2, cardY + 76);

  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillText(`SCORE: ${score}   |   SAVES: ${saves}   |   BEST: ${highScore}`, W / 2, cardY + 124);

  const b = NEXT_LEVEL_BTN;
  ctx.fillStyle = nextLevelBtnHovered ? '#ffe082' : '#ffd166';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 10);
  ctx.fill();

  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#101813';
  ctx.fillText('PLAY AGAIN', W / 2, b.y + b.h / 2 + 1);

  ctx.restore();
}

function render() {
  drawPitch();
  drawGoal();
  drawWarningNetOverlay();
  drawGoalGrid();
  drawTargetRing();
  drawKickOrigin();
  drawGoalkeeper();
  drawBall();
  drawParticles();
  drawHUD();
  drawStartMenuOverlay();
  drawLevelClearOverlay();
  drawVictoryOverlay();
  drawGameOverOverlay();
}

canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;

  const isOverlay = gameState !== 'playing';
  if (isOverlay) {
    nextLevelBtnHovered = isPointInNextLevelBtn(x, y);
    canvas.style.cursor = nextLevelBtnHovered ? 'pointer' : 'default';
    return;
  }

  const nextCell = getCellAtPoint(x, y);
  const changed =
    (nextCell?.col ?? -1) !== (hoveredCell?.col ?? -1) ||
    (nextCell?.row ?? -1) !== (hoveredCell?.row ?? -1);

  if (changed) {
    hoveredCell = nextCell;
    canvas.style.cursor = hoveredCell ? 'pointer' : 'default';
  }
});

canvas.addEventListener('mouseleave', () => {
  if (hoveredCell) {
    hoveredCell = null;
    canvas.style.cursor = 'default';
  }
});

function updateKeeper(dt) {
  if (diveCooldownMs > 0) {
    diveCooldownMs = Math.max(0, diveCooldownMs - dt);
  }
  if (diveState) {
    diveState.remainingMs -= dt;
    if (diveState.remainingMs <= 0) {
      diveState = null;
    }
  }

  const target = getCellCenter(keeperCell.col, keeperCell.row);
  const dx = target.x - keeperPos.x;
  const dy = target.y - keeperPos.y;
  const distance = Math.hypot(dx, dy);

  if (distance < 0.5) {
    keeperPos.x = target.x;
    keeperPos.y = target.y;
  } else {
    // Faster goalkeeper snap animation in Level 2
    const speed = level === 1 ? 0.25 : 0.38;
    keeperPos.x += dx * speed;
    keeperPos.y += dy * speed;
  }
}

function triggerDive() {
  if (gameState !== 'playing' || diveState || diveCooldownMs > 0) return;

  const targetCol = keeperCell.col + lastMoveDir.dc;
  const targetRow = keeperCell.row + lastMoveDir.dr;
  if (
    targetCol < 0 ||
    targetCol >= GOAL.cols ||
    targetRow < 0 ||
    targetRow >= GOAL.rows
  ) {
    return;
  }

  diveState = {
    col: targetCol,
    row: targetRow,
    remainingMs: 400, // 0.4s dive coverage
  };
  diveCooldownMs = 300;
}

function startNextLevel() {
  level = 2;
  phase = 1;
  shotsTaken = 0;
  shotFeedback = null;

  // Upgrade goal to wider 4x3 grid with slightly smaller target cells
  GOAL.w = 480;
  GOAL.x = (W - GOAL.w) / 2; // 160
  GOAL.cols = 4;
  GOAL.rows = 3;

  keeperCell = { col: 1, row: 1 };
  keeperPos = getCellCenter(keeperCell.col, keeperCell.row);
  gameState = 'playing';
  nextLevelBtnHovered = false;
  playWhistle();
  spawnBall();
}

function restartGame() {
  score = 0;
  saves = 0;
  goals = 0;
  streak = 0;
  lives = MAX_LIVES;
  level = 1;
  phase = 1;
  shotsTaken = 0;
  shotFeedback = null;

  GOAL.w = 420;
  GOAL.x = (W - GOAL.w) / 2;
  GOAL.cols = 3;
  GOAL.rows = 3;

  keeperCell = { col: 1, row: 1 };
  keeperPos = getCellCenter(keeperCell.col, keeperCell.row);
  gameState = 'playing';
  nextLevelBtnHovered = false;
  playWhistle();
  spawnBall();
}

function isPointInNextLevelBtn(x, y) {
  const b = NEXT_LEVEL_BTN;
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function updateBall(dt) {
  if (gameState !== 'playing') return;

  if (balls.length === 0) {
    spawnBall();
    return;
  }

  // Fade active feedback banner smoothly
  if (shotFeedback) {
    shotFeedback.alpha = Math.max(0, shotFeedback.alpha - dt / 650);
    shotFeedback.yOffset -= dt * 0.04;
    if (shotFeedback.alpha <= 0) {
      shotFeedback = null;
    }
  }

  let allDone = true;

  for (const ball of balls) {
    if (ball.delayElapsed < ball.delayMs) {
      ball.delayElapsed = Math.min(ball.delayMs, ball.delayElapsed + dt);
      allDone = false;
      continue;
    }

    if (ball.telegraphElapsed < ball.telegraphMs) {
      ball.telegraphElapsed = Math.min(ball.telegraphMs, ball.telegraphElapsed + dt);
      allDone = false;
      continue;
    }

    if (ball.progress < 1) {
      allDone = false;
      if (!ball.kicked) {
        ball.kicked = true;
        playKickThud();
      }
      ball.progress = Math.min(1, ball.progress + dt / ball.duration);
      const t = ball.progress;
      // Slight ease-out for a natural kick feel
      const eased = 1 - Math.pow(1 - t, 2);

      // Curveballs aim toward the decoy cell first, then bend smoothly into the adjacent cell after halfway
      let aimX = ball.targetX;
      let aimY = ball.targetY;
      if (ball.isCurve) {
        const bendT = t < 0.5 ? 0 : (t - 0.5) / 0.5;
        const smoothBend = bendT * bendT * (3 - 2 * bendT);
        aimX = ball.initialTargetX + (ball.targetX - ball.initialTargetX) * smoothBend;
        aimY = ball.initialTargetY + (ball.targetY - ball.initialTargetY) * smoothBend;
      }

      ball.x = ball.startX + (aimX - ball.startX) * eased;
      // Higher arc for slow lobs, flatter arc for fast shots
      const arcLift = Math.sin(t * Math.PI) * ball.arcHeight;
      ball.y = ball.startY + (aimY - ball.startY) * eased - arcLift;

      // Shrink slightly as it travels toward the goal for depth
      ball.scale = 1 - 0.35 * eased;
      ball.angle += dt * (ball.isFast ? 0.02 : ball.isCurve ? 0.026 : 0.008);

      if (ball.isFast || ball.isCurve) {
        ball.trail.push({ x: ball.x, y: ball.y, scale: ball.scale });
        if (ball.trail.length > 10) {
          ball.trail.shift();
        }
      }

      if (ball.progress >= 1 && !ball.resolved) {
        ball.resolved = true;
        const onKeeperCell =
          keeperCell.col === ball.targetCell.col &&
          keeperCell.row === ball.targetCell.row;
        const onDiveCell =
          diveState !== null &&
          diveState.col === ball.targetCell.col &&
          diveState.row === ball.targetCell.row;
        const isSave = onKeeperCell || onDiveCell;

        if (isSave) {
          saves += 1;
          streak += 1;
          const mult = getMultiplier();
          const points = 100 * mult;
          score += points;
          updateHighScore();
          playGloveSlap();
          playCrowdCheer();
          spawnSaveParticles(ball.targetX, ball.targetY, streak >= 2);
          shotFeedback = {
            text: mult > 1 ? `SAVE! +${points} (${mult}x)` : `SAVE! +${points}`,
            color: mult > 1 ? '#ffd166' : '#52f28a',
            alpha: 1,
            yOffset: 0,
          };
        } else {
          goals += 1;
          streak = 0;
          lives = Math.max(0, lives - 1);
          goalNetFlashMs = 600;
          playCrowdGroan();
          shotFeedback = { text: 'GOAL!', color: '#ff5c5c', alpha: 1, yOffset: 0 };
        }

        shotsTaken += 1;
        if (shotsTaken % 3 === 0 && phase < MAX_PHASE) {
          phase += 1;
        }

        if (lives <= 0) {
          updateHighScore();
          gameState = 'game_over';
          shotFeedback = null;
          return;
        } else if (level === 1 && saves >= LEVEL_1_SAVES_REQUIRED) {
          updateHighScore();
          gameState = 'level_clear';
          shotFeedback = null;
          return;
        } else if (level === 2 && saves >= LEVEL_1_SAVES_REQUIRED + LEVEL_2_SAVES_REQUIRED) {
          updateHighScore();
          gameState = 'victory';
          shotFeedback = null;
          return;
        }
      }
    } else {
      ball.waitingMs += dt;
      if (ball.waitingMs < ball.pauseMs) {
        allDone = false;
      }
    }
  }

  if (allDone) {
    spawnBall();
  }
}

let lastTimestamp = null;

function gameLoop(timestamp) {
  const dt = lastTimestamp === null ? 16 : Math.min(64, timestamp - lastTimestamp);
  lastTimestamp = timestamp;

  updateKeeper(dt);
  updateBall(dt);
  updateParticles(dt);
  render();

  animationFrameId = requestAnimationFrame(gameLoop);
}

function moveKeeperTo(col, row) {
  const nextCol = Math.max(0, Math.min(GOAL.cols - 1, col));
  const nextRow = Math.max(0, Math.min(GOAL.rows - 1, row));

  if (nextCol === keeperCell.col && nextRow === keeperCell.row) {
    return;
  }

  lastMoveDir = {
    dc: Math.sign(nextCol - keeperCell.col),
    dr: Math.sign(nextRow - keeperCell.row),
  };
  keeperCell = { col: nextCol, row: nextRow };
}

canvas.addEventListener('click', (event) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;

  if (gameState !== 'playing') {
    if (isPointInNextLevelBtn(x, y)) {
      if (gameState === 'level_clear') startNextLevel();
      else restartGame();
    }
    return;
  }

  const clickedCell = getCellAtPoint(x, y);
  if (clickedCell) {
    moveKeeperTo(clickedCell.col, clickedCell.row);
  }
});

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();

  if (gameState !== 'playing') {
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      if (gameState === 'level_clear') startNextLevel();
      else restartGame();
    }
    return;
  }

  if (key === ' ') {
    event.preventDefault();
    triggerDive();
    return;
  }

  let dCol = 0;
  let dRow = 0;

  if (key === 'arrowleft' || key === 'a') {
    dCol = -1;
  } else if (key === 'arrowright' || key === 'd') {
    dCol = 1;
  } else if (key === 'arrowup' || key === 'w') {
    dRow = -1;
  } else if (key === 'arrowdown' || key === 's') {
    dRow = 1;
  } else {
    return;
  }

  event.preventDefault();
  moveKeeperTo(keeperCell.col + dCol, keeperCell.row + dRow);
});

spawnBall();
animationFrameId = requestAnimationFrame(gameLoop);
