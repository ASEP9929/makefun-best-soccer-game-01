// players.js — the footballers: who they are, where they stand, stamina, and movement.
import { PITCH, PLAYER_R, FORMATION, TEAMS, SPEEDS, STAMINA } from './config.js';

let nextId = 1;

export function makeTeam(side) {
  const team = TEAMS[side];
  return FORMATION.map((spot, i) => ({
    id: nextId++,
    team: side,
    role: spot.role,
    num: i + 1,
    name: team.names[i],
    kit: team.kit,
    trim: team.trim,
    socks: team.socks,
    // Formation anchor, mirrored for the away side.
    anchor: {
      x: side === 'home' ? spot.x : 1 - spot.x,
      y: spot.y,
    },
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: side === 'home' ? { x: 1, y: 0 } : { x: -1, y: 0 },
    stamina: STAMINA.max,
    sprinting: false,
    stealTimer: 0,
    speedBoost: 0, // short burst after a kickoff or a steal
  }));
}

/** Line both teams up in formation for a kickoff; `kickingOff` takes the ball. */
export function resetPositions(home, away, kickingOff) {
  for (const p of [...home, ...away]) {
    p.x = PITCH.x + p.anchor.x * PITCH.w;
    p.y = PITCH.y + p.anchor.y * PITCH.h;
    p.vx = 0;
    p.vy = 0;
    p.facing = p.team === 'home' ? { x: 1, y: 0 } : { x: -1, y: 0 };
    p.stealTimer = 0;
  }
  // The kickoff taker steps up to the centre spot.
  const taker = kickingOff === 'home' ? home[3] : away[3];
  taker.x = PITCH.x + PITCH.w / 2 + (kickingOff === 'home' ? -22 : 22);
  taker.y = PITCH.y + PITCH.h / 2;
  taker.facing = kickingOff === 'home' ? { x: 1, y: 0 } : { x: -1, y: 0 };
  return taker;
}

export function nearestPlayer(players, x, y, excludeGk = true) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (excludeGk && p.role === 'GK') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/**
 * Move a player toward a direction at a speed, draining stamina on a sprint and
 * slowing the player down when the tank runs low. Returns nothing; mutates the player.
 */
export function movePlayer(p, dir, dt, wantSprint, hasBall) {
  const low = p.stamina < STAMINA.lowAt;
  let speed = hasBall ? SPEEDS.withBall : SPEEDS.run;
  p.sprinting = false;
  if (wantSprint && p.stamina > 1 && (dir.x !== 0 || dir.y !== 0)) {
    speed = SPEEDS.sprint;
    p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
    p.sprinting = true;
  } else {
    p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regen * dt);
  }
  if (low) speed *= 0.82;
  if (p.speedBoost > 0) {
    speed *= 1.25;
    p.speedBoost -= dt;
  }
  p.vx = dir.x * speed;
  p.vy = dir.y * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (dir.x !== 0 || dir.y !== 0) {
    p.facing = { x: dir.x, y: dir.y };
  }
  clampToPitch(p);
}

export function clampToPitch(p) {
  const margin = PLAYER_R + 2;
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

/** Keep players from standing on top of each other. The ball carrier is planted: a
 *  defender pressing them gets pushed around, never shoves the carrier backwards. */
export function separatePlayers(all, owner = null) {
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0 && d < min) {
        const push = min - d;
        const nx = dx / d;
        const ny = dy / d;
        if (a === owner) {
          b.x += nx * push;
          b.y += ny * push;
        } else if (b === owner) {
          a.x -= nx * push;
          a.y -= ny * push;
        } else {
          const half = push / 2;
          a.x -= nx * half;
          a.y -= ny * half;
          b.x += nx * half;
          b.y += ny * half;
        }
      }
    }
  }
}

export function drawPlayer(ctx, p, isControlled, hasBall, time) {
  // Sprint puff.
  if (p.sprinting) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(p.x - p.facing.x * 14, p.y - p.facing.y * 14, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Controlled-player ring and arrow.
  if (isControlled) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(time * 6) * 3;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 16 + bob);
    ctx.lineTo(p.x - 7, p.y - PLAYER_R - 26 + bob);
    ctx.lineTo(p.x + 7, p.y - PLAYER_R - 26 + bob);
    ctx.closePath();
    ctx.fill();
  }

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R, PLAYER_R / 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kit: a shirt circle with a trim ring and the player's number.
  ctx.fillStyle = p.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);

  // A small ball-glow when this player has the ball.
  if (hasBall) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}
