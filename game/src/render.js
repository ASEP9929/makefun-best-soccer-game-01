// render.js — everything the eye sees: the match, the scoreboard, the banners, the screens.
import { CANVAS_W, CANVAS_H, HUD_H, PITCH, TEAMS } from './config.js';
import { drawPitch } from './pitch.js';
import { drawPlayer } from './players.js';
import { drawBall } from './ball.js';
import { formatClock, PHASES } from './scoreboard.js';

const CONFETTI_COLORS = ['#fde047', '#fb923c', '#38bdf8', '#f472b6', '#34d399', '#ffffff'];

export function makeConfetti(x, y, count = 130) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 320;
    parts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      w: 5 + Math.random() * 6,
      h: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 12,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      life: 1.6 + Math.random() * 0.9,
    });
  }
  return parts;
}

export function updateConfetti(parts, dt) {
  for (const p of parts) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.rot += p.vr * dt;
    p.life -= dt;
  }
  return parts.filter((p) => p.life > 0 && p.y < CANVAS_H + 20);
}

function drawConfetti(ctx, parts) {
  for (const p of parts) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, match) {
  // Top bar.
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, HUD_H - 2, CANVAS_W, 2);

  // Team chips.
  const cy = HUD_H / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chip = (x, team) => {
    ctx.fillStyle = team.kit;
    ctx.beginPath();
    ctx.arc(x, cy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(team.short.slice(0, 2), x, cy + 0.5);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(team.short, x + 24, cy + 0.5);
    ctx.textAlign = 'center';
    return x;
  };
  chip(300, TEAMS.home);
  chip(CANVAS_W - 300, TEAMS.away);

  // The score, big in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${match.scoreHome}  –  ${match.scoreAway}`, CANVAS_W / 2, cy - 4);

  // The clock under the score.
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 15px system-ui, monospace';
  ctx.fillText(formatClock(match.clock), CANVAS_W / 2, cy + 22);

  // Small labels at the bar's edges.
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SUNSET STRIKERS  •  5-A-SIDE', 16, cy);
  ctx.textAlign = 'right';
  ctx.fillText(match.phase === PHASES.FULLTIME ? 'FULL TIME' : '1ST HALF', CANVAS_W - 16, cy);
  ctx.textAlign = 'center';
}

function drawStaminaBar(ctx, player) {
  if (!player) return;
  const x = 16;
  const y = CANVAS_H - 44;
  const w = 220;
  const h = 12;
  ctx.fillStyle = 'rgba(15,23,42,0.8)';
  ctx.fillRect(x - 8, y - 22, w + 16, 54);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`#${player.num} ${player.name}  —  stamina`, x, y - 8);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, w, h);
  const frac = player.stamina / 100;
  ctx.fillStyle = frac > 0.5 ? '#22c55e' : frac > 0.25 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(x, y, w * frac, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(player.sprinting ? 'SPRINTING' : 'Hold SHIFT to sprint', x, y + 24);
  ctx.textAlign = 'center';
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(15,23,42,0.8)';
  const text = 'WASD / arrows move  •  Click = pass  •  SPACE = shoot  •  SHIFT = sprint  •  P pause  •  M mute';
  ctx.font = '12px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 20;
  ctx.fillRect(CANVAS_W - w - 12, CANVAS_H - 30, w, 22);
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_W - 22, CANVAS_H - 19);
  ctx.textAlign = 'center';
}

function drawGoalBanner(ctx, match, time) {
  const scorer = match.lastScorer === 'home' ? TEAMS.home : TEAMS.away;
  const pop = 1 + Math.sin(Math.min(1, match.phaseT * 4) * Math.PI) * 0.08;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 300);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.fillRect(-260, -58, 520, 116);
  ctx.strokeStyle = scorer.kit;
  ctx.lineWidth = 4;
  ctx.strokeRect(-260, -58, 520, 116);
  ctx.fillStyle = scorer.kit;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', 0, -14);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${scorer.name}  •  ${match.scoreHome} – ${match.scoreAway}`, 0, 30);
  ctx.restore();
}

function drawTitleScreen(ctx, time) {
  ctx.fillStyle = 'rgba(8,12,28,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pulse = 0.75 + Math.sin(time * 3) * 0.25;

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('5-A-SIDE ARCADE SOCCER', CANVAS_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('SUNSET', CANVAS_W / 2, 280);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillText('STRIKERS', CANVAS_W / 2, 368);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Sunset Strikers vs Harbor Waves — three minutes, one winner.', CANVAS_W / 2, 448);
  ctx.fillText('Dribble, pass, press and shoot. Watch your stamina.', CANVAS_W / 2, 478);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move     Click — pass to a teammate', CANVAS_W / 2, 540);
  ctx.fillText('SPACE — shoot at goal     SHIFT — sprint (drains stamina)', CANVAS_W / 2, 566);

  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', CANVAS_W / 2, 640);
  ctx.globalAlpha = 1;
}

function drawFullTimeScreen(ctx, match, time) {
  ctx.fillStyle = 'rgba(8,12,28,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(`${match.scoreHome}  –  ${match.scoreAway}`, CANVAS_W / 2, 300);

  let result;
  if (match.winner === 'home') result = 'Sunset Strikers take the night!';
  else if (match.winner === 'away') result = 'Harbor Waves steal it at the death!';
  else result = 'Dead level — a draw under the lights.';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(result, CANVAS_W / 2, 392);

  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to play again', CANVAS_W / 2, 480);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,12,28,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Press P to resume', CANVAS_W / 2, CANVAS_H / 2 + 44);
}

/** Draw one frame of the game. */
export function draw(ctx, state, time) {
  const { match, ball, home, away, controlled, confetti } = state;
  drawPitch(ctx, time, state.cheer);
  drawScoreboard(ctx, match);

  // Players, sorted so the ones lower on the pitch draw on top.
  const all = [...home, ...away].sort((a, b) => a.y - b.y);
  for (const p of all) {
    drawPlayer(ctx, p, p === controlled, ball.owner === p, time);
  }
  drawBall(ctx, ball);
  drawConfetti(ctx, confetti);

  if (match.phase === PHASES.PLAY || match.phase === PHASES.GOAL) {
    drawStaminaBar(ctx, controlled);
    drawControlsHint(ctx);
  }
  if (match.phase === PHASES.GOAL) drawGoalBanner(ctx, match, time);
  if (match.phase === PHASES.TITLE) drawTitleScreen(ctx, time);
  if (match.phase === PHASES.FULLTIME) drawFullTimeScreen(ctx, match, time);
  if (state.paused && match.phase === PHASES.PLAY) drawPaused(ctx);
}
