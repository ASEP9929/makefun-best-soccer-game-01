// main.js — the match loop: input, AI, ball, goals, and the clock, wired together.
import { CANVAS_W, CANVAS_H, PITCH, BALL, TEAMS } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { makeBall, updateBall, kickBall, ballSpeed, crossedGoalLine } from './ball.js';
import { makeTeam, resetPositions, nearestPlayer, movePlayer, separatePlayers } from './players.js';
import { aiMove, trySteal, tryPickup, trySave } from './ai.js';
import { makeMatch, resetMatch, awardGoal, tickMatch, endMatch, PHASES } from './scoreboard.js';
import { draw, makeConfetti, updateConfetti } from './render.js';
import { goalCenter } from './pitch.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const state = {
  match: makeMatch(),
  ball: makeBall(),
  home: makeTeam('home'),
  away: makeTeam('away'),
  controlled: null,
  cheer: 0,
  confetti: [],
  paused: false,
  graceT: 0, // seconds after a kickoff during which nobody can steal the ball
  sfx: new SoundBank(),
  input: new Input(canvas),
};
state.controlled = state.home[3];

const status = document.getElementById('status');
function announce(text) {
  if (status) status.textContent = text;
}

/** Kick off: line up, give the ball to the taker, blow the whistle. */
function kickoff(kickingOff) {
  const taker = resetPositions(state.home, state.away, kickingOff);
  state.ball = makeBall();
  state.ball.owner = taker;
  state.ball.lastTouch = taker;
  state.controlled = kickingOff === 'home' ? taker : nearestPlayer(state.home, state.ball.x, state.ball.y);
  state.confetti = [];
  state.cheer = 0;
  state.graceT = 1.2; // a beat to pick a pass before anyone can steal it
  state.match.phase = PHASES.PLAY;
  state.match.phaseT = 0;
  state.sfx.whistle(1);
  announce(`Kick off. ${TEAMS[kickingOff].name} have the ball.`);
}

function startMatch() {
  resetMatch(state.match);
  state.input.clearPressed();
  kickoff('home');
  state.sfx.click();
}

function onGoal(concedingSide) {
  const { match, sfx } = state;
  const scorerSide = concedingSide === 'home' ? 'away' : 'home';
  awardGoal(match, concedingSide);
  state.cheer = 1;
  const goal = goalCenter(concedingSide);
  state.confetti = makeConfetti(goal.x, goal.y);
  sfx.cheer();
  sfx.whistle(1);
  state.ball.owner = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  // The ball rests in the net it just entered.
  state.ball.x = concedingSide === 'home' ? goal.x + 14 : goal.x - 14;
  state.ball.y = goal.y;
  announce(`Goal! ${TEAMS[scorerSide].name} score. ${match.scoreHome} ${match.scoreAway}.`);
}

/** Pick the teammate the pass should go to: best aligned with the click, weighted by space. */
function choosePassTarget(click) {
  const { ball, home } = state;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of home) {
    if (mate === ball.owner || mate.role === 'GK') continue;
    const toMate = { x: mate.x - ball.x, y: mate.y - ball.y };
    const toClick = { x: click.x - ball.x, y: click.y - ball.y };
    const dMate = Math.hypot(toMate.x, toMate.y) || 1;
    const dClick = Math.hypot(toClick.x, toClick.y) || 1;
    const alignment = (toMate.x * toClick.x + toMate.y * toClick.y) / (dMate * dClick);
    const foe = nearestPlayer(state.away, mate.x, mate.y, false);
    const space = foe ? Math.hypot(foe.x - mate.x, foe.y - mate.y) : 200;
    const score = alignment * 2 + Math.min(space, 200) / 200 + (dMate < 420 ? 0.3 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function passBall(click) {
  const { ball, sfx } = state;
  if (!ball.owner || ball.owner.team !== 'home') return;
  const target = choosePassTarget(click);
  if (!target) return;
  const dist = Math.hypot(target.x - ball.x, target.y - ball.y);
  // Lead the receiver slightly along their run.
  const leadX = target.x + target.vx * 0.25;
  const leadY = target.y + target.vy * 0.25;
  kickBall(ball, leadX, leadY, Math.min(BALL.passMax, Math.max(BALL.passMin, 300 + dist * 0.9)), 0);
  ball.lastTouch = state.controlled;
  sfx.kick(0.7);
}

function shootBall() {
  const { ball, sfx, input } = state;
  if (!ball.owner || ball.owner.team !== 'home') return;
  const goal = goalCenter('away');
  // Aim at the goal mouth, nudged toward the mouse so a player can pick a corner.
  const aimY = goal.y + Math.max(-1, Math.min(1, (input.mouse.y - goal.y) / 140)) * 52;
  kickBall(ball, goal.x, aimY, BALL.shotSpeed, BALL.shotLift);
  ball.lastTouch = state.controlled;
  sfx.kick(1);
}

/** Keep the human on the right player: the owner when we have it, nearest when loose. */
function updateControlled() {
  const { ball, home } = state;
  if (ball.owner && ball.owner.team === 'home') {
    state.controlled = ball.owner;
    return;
  }
  if (!ball.owner) {
    const nearest = nearestPlayer(home, ball.x, ball.y);
    if (nearest && nearest !== state.controlled) {
      const dNew = Math.hypot(nearest.x - ball.x, nearest.y - ball.y);
      const dOld = state.controlled ? Math.hypot(state.controlled.x - ball.x, state.controlled.y - ball.y) : Infinity;
      if (dNew < dOld - 30) state.controlled = nearest;
    }
  }
}

function update(dt) {
  const { match, ball, home, away, input, sfx } = state;

  if (input.pressed('m')) sfx.setMuted(!sfx.muted);

  if (match.phase === PHASES.TITLE) {
    const clicked = input.takeClick();
    if (input.pressed('enter') || clicked) {
      sfx.ensure();
      startMatch();
    }
    return;
  }

  if (match.phase === PHASES.FULLTIME) {
    if (input.pressed('r') || input.pressed('enter')) {
      sfx.ensure();
      startMatch();
    }
    return;
  }

  if (match.phase === PHASES.GOAL) {
    match.phaseT += dt;
    state.confetti = updateConfetti(state.confetti, dt);
    state.cheer = Math.max(0, state.cheer - dt * 0.35);
    if (match.phaseT > 2.8) {
      // The team that conceded kicks off again.
      kickoff(match.lastScorer === 'home' ? 'away' : 'home');
      if (match.clock <= 0) endMatch(match);
    }
    return;
  }

  // PLAY
  if (input.pressed('p')) {
    state.paused = !state.paused;
    return;
  }
  if (state.paused) return;

  tickMatch(match, dt);
  if (match.phase !== PHASES.PLAY) {
    if (match.phase === PHASES.FULLTIME) sfx.whistle(3);
    return;
  }

  // Human input: move, pass, shoot.
  const me = state.controlled;
  if (me) {
    const dir = input.moveVector();
    const sprint = input.down('shift');
    movePlayer(me, dir, dt, sprint, ball.owner === me);
  }
  const click = input.takeClick();
  if (click) {
    sfx.ensure();
    if (ball.owner === me) passBall(click);
  }
  if (input.pressed(' ') || input.pressed('spacebar')) {
    if (ball.owner === me) shootBall();
  }

  // Everyone else thinks for themselves.
  for (const p of [...home, ...away]) {
    if (p !== me) aiMove(p, state, dt);
  }

  // Steals: defenders pressing the carrier pop the ball loose (not during kickoff grace).
  if (state.graceT > 0) state.graceT -= dt;
  if (ball.owner && state.graceT <= 0) {
    const carrier = ball.owner;
    const defenders = carrier.team === 'home' ? away : home;
    const stealer = trySteal(carrier, defenders, ball, dt);
    if (stealer) {
      sfx.kick(0.5);
      announce(`${stealer.name} wins it back.`);
    }
  }

  updateBall(ball, dt);
  if (trySave(ball, [home[0], away[0]])) sfx.kick(0.8);
  tryPickup(ball, [...home, ...away]);
  separatePlayers([...home, ...away], ball.owner);
  updateControlled();

  // A goal?
  const conceded = crossedGoalLine(ball);
  if (conceded) {
    onGoal(conceded);
    return;
  }

  // The crowd settles.
  state.cheer = Math.max(0, state.cheer - dt * 0.2);
}

// Screenshot scenes (?scene=kickoff|attack|goal|fulltime) jump the match to a real
// state of its own state machine, so the screenshots are renders of the game itself.
function applyScene() {
  const scene = new URLSearchParams(location.search).get('scene');
  if (!scene) return;
  resetMatch(state.match);
  if (scene === 'kickoff') {
    kickoff('home');
  } else if (scene === 'attack') {
    kickoff('home');
    state.match.scoreHome = 1;
    state.match.scoreAway = 0;
    state.match.clock = 72;
    // A winger driving at the box, defenders closing in.
    const winger = state.home[4];
    winger.x = PITCH.x + PITCH.w * 0.78;
    winger.y = PITCH.y + PITCH.h * 0.38;
    state.ball.owner = winger;
    state.controlled = winger;
    const chaser = state.away[3];
    chaser.x = winger.x - 70;
    chaser.y = winger.y + 40;
    const gk = state.away[0];
    gk.x = PITCH.x + PITCH.w - 40;
    gk.y = PITCH.y + PITCH.h * 0.42;
  } else if (scene === 'goal') {
    kickoff('away');
    state.match.scoreHome = 1;
    state.match.scoreAway = 1;
    state.match.clock = 47;
    onGoal('away'); // Sunset Strikers just scored to lead 2-1; the crowd erupts.
    state.match.clock = 47;
  } else if (scene === 'fulltime') {
    resetMatch(state.match);
    state.match.scoreHome = 2;
    state.match.scoreAway = 1;
    state.match.clock = 0;
    state.match.winner = 'home';
    state.match.phase = PHASES.FULLTIME;
    state.match.phaseT = 0;
    resetPositions(state.home, state.away, 'home');
  }
}

applyScene();

// Expose a little of the state for play-testing from the console.
window.__sunset = state;

let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  time += dt;
  update(dt);
  draw(ctx, state, time);
  state.input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
