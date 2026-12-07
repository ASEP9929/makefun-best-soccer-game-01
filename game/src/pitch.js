// pitch.js — draws the ground: striped grass, marked lines, goals, and the crowd in the stands.
import { PITCH, GOAL, CANVAS_W, CANVAS_H } from './config.js';

// A tiny deterministic RNG so the crowd looks the same every load.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CROWD_COLORS = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#e7e5e4', '#a78bfa', '#fb923c'];

// Crowd dots placed once, in the stands ringing the pitch.
function buildCrowd() {
  const rng = mulberry32(20261207);
  const dots = [];
  const zones = [
    { x0: 20, y0: 84, x1: CANVAS_W - 20, y1: 100, rows: 1 }, // top stand
    { x0: 20, y0: 736, x1: CANVAS_W - 20, y1: 786, rows: 2 }, // bottom stand
    { x0: 8, y0: 120, x1: 72, y1: 720, rows: 1 }, // left stand
    { x0: CANVAS_W - 72, y0: 120, x1: CANVAS_W - 8, y1: 720, rows: 1 }, // right stand
  ];
  for (const z of zones) {
    for (let r = 0; r < z.rows; r++) {
      const y = z.y0 + 8 + r * 14 + rng() * 6;
      for (let x = z.x0 + 6; x < z.x1 - 6; x += 11) {
        dots.push({
          x: x + rng() * 6,
          y,
          r: 2.6 + rng() * 1.8,
          color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
          phase: rng() * Math.PI * 2,
          speed: 6 + rng() * 5,
        });
      }
    }
  }
  return dots;
}

const CROWD = buildCrowd();

export function pitchCenter() {
  return { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };
}

export function goalCenter(side) {
  const y = PITCH.y + PITCH.h / 2;
  return side === 'home' ? { x: PITCH.x, y } : { x: PITCH.x + PITCH.w, y };
}

export function drawPitch(ctx, time, cheer) {
  // Night stands around the pitch.
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Mown stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }

  // Crowd: dots that bounce higher while the crowd cheers.
  for (const d of CROWD) {
    const bounce = cheer > 0 ? Math.abs(Math.sin(time * d.speed + d.phase)) * 7 * cheer : 0;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y - bounce, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Chalk lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, PITCH.y);
  ctx.lineTo(cx, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(
      dir === 1 ? x0 : x0 - 150,
      PITCH.y + 118,
      150,
      PITCH.h - 236,
    );
    ctx.strokeRect(
      dir === 1 ? x0 : x0 - 62,
      PITCH.y + 208,
      62,
      PITCH.h - 416,
    );
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(x0 + dir * 104, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy2 of [PITCH.y, PITCH.y + PITCH.h]) {
      ctx.beginPath();
      ctx.arc(side === 0 ? PITCH.x : PITCH.x + PITCH.w, cy2, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Goals: white frames with net mesh, standing just outside each end line.
  drawGoal(ctx, 'home');
  drawGoal(ctx, 'away');
}

function drawGoal(ctx, side) {
  const cy = PITCH.y + PITCH.h / 2;
  const top = cy - GOAL.mouth / 2;
  const depth = GOAL.depth;
  const xOuter = side === 'home' ? PITCH.x - depth : PITCH.x + PITCH.w + depth;
  const xInner = side === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const x0 = Math.min(xOuter, xInner);

  // Net, drawn as a light mesh.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x0, top, depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let gx = x0 + 6; gx < x0 + depth; gx += 7) {
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx, top + GOAL.mouth);
    ctx.stroke();
  }
  for (let gy = top + 7; gy < top + GOAL.mouth; gy += 7) {
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x0 + depth, gy);
    ctx.stroke();
  }

  // Frame posts and crossbar.
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(xInner, top);
  ctx.lineTo(xOuter, top);
  ctx.lineTo(xOuter, top + GOAL.mouth);
  ctx.lineTo(xInner, top + GOAL.mouth);
  ctx.stroke();
}
