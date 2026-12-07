// ai.js — the brains off the ball: pressing, support runs, goalkeeping, and AI passing.
import { PITCH, GOAL, SPEEDS } from './config.js';
import { movePlayer, nearestPlayer } from './players.js';
import { ballSpeed, kickBall } from './ball.js';

function toward(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function anchorOf(p) {
  return {
    x: PITCH.x + p.anchor.x * PITCH.w,
    y: PITCH.y + p.anchor.y * PITCH.h,
  };
}

/** Where an outfield player stands when play is elsewhere: formation, shifted toward the ball. */
export function supportSpot(p, ball) {
  const a = anchorOf(p);
  const shift = p.team === 'home' ? 0.28 : -0.28;
  const ballPull = ((ball.x - (PITCH.x + PITCH.w / 2)) / (PITCH.w / 2)) * 90;
  return {
    x: a.x + ballPull * shift * 2.2,
    y: a.y + (ball.y - a.y) * 0.22,
  };
}

/**
 * Decide one AI player's movement for this frame. `controlled` is the human's player;
 * every other outfield player and both goalkeepers run through here.
 */
export function aiMove(p, state, dt) {
  const { ball, home, away } = state;
  const myTeam = p.team === 'home' ? home : away;
  const otherTeam = p.team === 'home' ? away : home;
  const weHaveIt = ball.owner && ball.owner.team === p.team;
  const theyHaveIt = ball.owner && ball.owner.team !== p.team;
  const loose = !ball.owner;

  // --- Goalkeeper: guard the line, track the ball, dive at shots. ---
  if (p.role === 'GK') {
    const goal = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
    const lineX = p.team === 'home' ? goal + 26 : goal - 26;
    const ballFlyingIn =
      loose && ballSpeed(ball) > 380 && Math.sign(ball.vx) === (p.team === 'home' ? -1 : 1);
    let tx;
    let ty;
    if (ballFlyingIn && Math.abs(ball.x - goal) < 320) {
      // Dive: race the ball's line to cut it off.
      tx = ball.x + ball.vx * 0.12;
      ty = ball.y + ball.vy * 0.12;
      const dir = toward(p, { x: tx, y: ty });
      p.x += dir.x * SPEEDS.gk * 1.35 * dt;
      p.y += dir.y * SPEEDS.gk * 1.35 * dt;
      p.facing = dir;
    } else {
      tx = lineX;
      ty = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.42;
      const dy = ty - p.y;
      const dx = tx - p.x;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        const step = Math.min(d, SPEEDS.gk * dt);
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
        p.facing = { x: dx / d, y: dy / d };
      }
      p.vx = 0;
      p.vy = 0;
    }
    const cy = PITCH.y + PITCH.h / 2;
    p.y = Math.max(cy - GOAL.mouth / 2 - 26, Math.min(cy + GOAL.mouth / 2 + 26, p.y));
    p.x = Math.max(PITCH.x + 8, Math.min(PITCH.x + PITCH.w - 8, p.x));
    return;
  }

  // --- The ball is ours: support the carrier, don't crowd them. ---
  if (weHaveIt) {
    if (ball.owner === p) {
      // AI carrier: dribble upfield, then pass or shoot when the moment is right.
      aiCarrier(p, state, dt);
      return;
    }
    const spot = supportSpot(p, ball);
    const d = Math.hypot(spot.x - p.x, spot.y - p.y);
    if (d > 14) movePlayer(p, toward(p, spot), dt, false, false);
    else {
      p.vx = 0;
      p.vy = 0;
    }
    return;
  }

  // --- The ball is loose: the nearest player chases it, the rest hold shape. ---
  if (loose) {
    const nearest = nearestPlayer(myTeam, ball.x, ball.y);
    if (nearest === p) {
      const dir = toward(p, ball);
      movePlayer(p, dir, dt, true, false);
    } else {
      const spot = supportSpot(p, ball);
      const d = Math.hypot(spot.x - p.x, spot.y - p.y);
      if (d > 14) movePlayer(p, toward(p, spot), dt, false, false);
      else {
        p.vx = 0;
        p.vy = 0;
      }
    }
    return;
  }

  // --- They have it: the nearest presses, the rest drop into shape. ---
  if (theyHaveIt) {
    const nearest = nearestPlayer(myTeam, ball.owner.x, ball.owner.y);
    if (nearest === p) {
      const dir = toward(p, ball.owner);
      movePlayer(p, dir, dt, true, false);
    } else {
      const spot = supportSpot(p, ball);
      // Drop goal-side of the ball.
      spot.x += p.team === 'home' ? -40 : 40;
      const d = Math.hypot(spot.x - p.x, spot.y - p.y);
      if (d > 14) movePlayer(p, toward(p, spot), dt, false, false);
      else {
        p.vx = 0;
        p.vy = 0;
      }
    }
  }
}

/** What an AI ball-carrier does: dribble, pass to a freer teammate, or shoot. */
function aiCarrier(p, state, dt) {
  const { ball, home, away } = state;
  const myTeam = p.team === 'home' ? home : away;
  const otherTeam = p.team === 'home' ? away : home;
  const attackGoal = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  const distGoal = Math.hypot(attackGoal - p.x, goalY - p.y);
  const nearestFoe = nearestPlayer(otherTeam, p.x, p.y, false);
  const foeDist = nearestFoe ? Math.hypot(nearestFoe.x - p.x, nearestFoe.y - p.y) : 999;

  // Shoot when close and the lane is open.
  if (distGoal < 300 && foeDist > 42) {
    const aimY = goalY + (Math.random() - 0.5) * (GOAL.mouth - 44);
    kickBall(ball, attackGoal, aimY, 740, 280);
    ball.lastTouch = p;
    state.sfx.kick(1);
    return;
  }

  // Pass when pressed: to the teammate with the most space toward goal.
  if (foeDist < 52) {
    let best = null;
    let bestScore = -Infinity;
    for (const mate of myTeam) {
      if (mate === p || mate.role === 'GK') continue;
      const upfield = p.team === 'home' ? mate.x - p.x : p.x - mate.x;
      const foeNear = nearestPlayer(otherTeam, mate.x, mate.y, false);
      const space = foeNear ? Math.hypot(foeNear.x - mate.x, foeNear.y - mate.y) : 999;
      const score = upfield * 0.6 + space;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (best) {
      const dist = Math.hypot(best.x - p.x, best.y - p.y);
      kickBall(ball, best.x, best.y, Math.min(640, 340 + dist), 0);
      ball.lastTouch = p;
      state.sfx.kick(0.7);
      return;
    }
  }

  // Otherwise dribble upfield, steering away from the nearest opponent.
  let dir = toward(p, { x: attackGoal, y: goalY + (p.y - goalY) * 0.4 });
  if (nearestFoe && foeDist < 70) {
    const away = toward(nearestFoe, p);
    dir = { x: dir.x + away.x * 0.7, y: dir.y + away.y * 0.7 };
    const len = Math.hypot(dir.x, dir.y) || 1;
    dir = { x: dir.x / len, y: dir.y / len };
  }
  movePlayer(p, dir, dt, foeDist < 90, true);
}

/**
 * Steal attempts: a defender glued to the carrier for a beat pops the ball loose.
 * Returns the player who stole it, or null.
 */
export function trySteal(carrier, defenders, ball, dt) {
  if (!carrier) return null;
  for (const d of defenders) {
    if (d.role === 'GK') continue;
    const dist = Math.hypot(d.x - carrier.x, d.y - carrier.y);
    if (dist < 26) {
      d.stealTimer += dt;
      if (d.stealTimer > 0.32) {
        d.stealTimer = 0;
        const angle = Math.atan2(d.y - carrier.y, d.x - carrier.x) + (Math.random() - 0.5) * 1.2;
        kickBall(ball, carrier.x + Math.cos(angle) * 120, carrier.y + Math.sin(angle) * 120, 300, 0);
        ball.lastTouch = d;
        d.speedBoost = 0.5;
        return d;
      }
    } else {
      d.stealTimer = Math.max(0, d.stealTimer - dt * 2);
    }
  }
  return null;
}

/** A goalkeeper parries a fast shot that reaches them: the ball deflects away, loose. */
export function trySave(ball, gks) {
  if (ball.owner) return false;
  if (ballSpeed(ball) < 420 || ball.z > 40) return false;
  for (const gk of gks) {
    const d = Math.hypot(gk.x - ball.x, gk.y - ball.y);
    if (d < 30) {
      // Parry it out wide and up: reverse the shot, add lift.
      ball.vx = -ball.vx * 0.45 + (Math.random() - 0.5) * 120;
      ball.vy = -ball.vy * 0.45 + (Math.random() < 0.5 ? -160 : 160);
      ball.vz = 220;
      return true;
    }
  }
  return false;
}

/** A loose ball is picked up by the first player close enough and slow enough to trap it. */
export function tryPickup(ball, allPlayers) {
  if (ball.owner) return null;
  // A pass arrives fast; a player standing in its path still traps it.
  if (ballSpeed(ball) > 460 || ball.z > 26) return null;
  let best = null;
  let bestD = Infinity;
  for (const p of allPlayers) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && bestD < 22) {
    ball.owner = best;
    ball.lastTouch = best;
    return best;
  }
  return null;
}
