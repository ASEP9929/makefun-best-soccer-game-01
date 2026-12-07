// ball.js — the ball: rolling, bouncing, rising on shots, and sticking to its owner on a dribble.
import { PITCH, GOAL, BALL_R, BALL } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0, // height above the grass; shots rise, passes stay low
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null, // the player dribbling it, or null when loose
    lastTouch: null,
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

/** Kick the ball toward a point with a speed, and optionally lift it off the grass. */
export function kickBall(ball, tx, ty, speed, lift = 0) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = lift;
  ball.owner = null;
}

export function updateBall(ball, dt) {
  if (ball.owner) {
    // Dribble: the ball rides just ahead of its owner, on the grass.
    const o = ball.owner;
    const fx = o.facing.x;
    const fy = o.facing.y;
    ball.x = o.x + fx * (BALL_R + 13);
    ball.y = o.y + fy * (BALL_R + 13);
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    return;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Height: gravity pulls it down, the grass bounces it once.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.zGravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (ball.vz < -60) ball.vz = -ball.vz * BALL.zBounce;
      else ball.vz = 0;
    }
  }

  // Rolling friction.
  const keep = Math.pow(BALL.friction, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  if (ballSpeed(ball) < 6) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Bounce off the touchlines and the end lines, except through a goal mouth.
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL.mouth / 2 - BALL_R;
  const left = PITCH.x + BALL_R;
  const right = PITCH.x + PITCH.w - BALL_R;
  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;
  if (ball.x < left && !inMouth) {
    ball.x = left;
    ball.vx = Math.abs(ball.vx) * BALL.bounce;
  }
  if (ball.x > right && !inMouth) {
    ball.x = right;
    ball.vx = -Math.abs(ball.vx) * BALL.bounce;
  }
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * BALL.bounce;
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * BALL.bounce;
  }
}

/** Which goal, if any, the ball has crossed into: 'home' (left) or 'away' (right). */
export function crossedGoalLine(ball) {
  const cy = PITCH.y + PITCH.h / 2;
  if (Math.abs(ball.y - cy) >= GOAL.mouth / 2 - 2) return null;
  if (ball.x < PITCH.x - 4) return 'home';
  if (ball.x > PITCH.x + PITCH.w + 4) return 'away';
  return null;
}

export function drawBall(ctx, ball) {
  const drawY = ball.y - ball.z;
  // Shadow stays on the grass and shrinks as the ball rises.
  const shadowScale = Math.max(0.35, 1 - ball.z / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_R * shadowScale, (BALL_R * shadowScale) / 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // The ball: white with dark patches, so it reads at speed.
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(ball.x - 2, drawY - 2, 2.6, 0, Math.PI * 2);
  ctx.arc(ball.x + 3.5, drawY + 2.5, 2, 0, Math.PI * 2);
  ctx.fill();
  // A motion streak when it flies.
  const speed = ballSpeed(ball);
  if (speed > 420) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x, drawY);
    ctx.lineTo(ball.x - (ball.vx / speed) * 26, drawY - (ball.vy / speed) * 26);
    ctx.stroke();
  }
}
