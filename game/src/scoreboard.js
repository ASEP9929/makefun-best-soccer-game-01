// scoreboard.js — the match itself: score, clock, and the phases a match moves through.
import { MATCH_SECONDS } from './config.js';

export const PHASES = {
  TITLE: 'title',
  PLAY: 'play',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
};

export function makeMatch() {
  return {
    scoreHome: 0,
    scoreAway: 0,
    clock: MATCH_SECONDS, // counts down to 0:00
    phase: PHASES.TITLE,
    phaseT: 0, // seconds spent in the current phase
    lastScorer: null, // 'home' | 'away' | null
    winner: null,
  };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function resetMatch(match) {
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.clock = MATCH_SECONDS;
  match.phase = PHASES.PLAY;
  match.phaseT = 0;
  match.lastScorer = null;
  match.winner = null;
}

/** A goal goes in: the score moves, the crowd erupts, the match pauses to celebrate. */
export function awardGoal(match, concedingSide) {
  // concedingSide is the goal the ball entered: 'home' means the home goal was scored on.
  if (concedingSide === 'home') match.scoreAway += 1;
  else match.scoreHome += 1;
  match.lastScorer = concedingSide === 'home' ? 'away' : 'home';
  match.phase = PHASES.GOAL;
  match.phaseT = 0;
}

/** After the celebration, either kick off again or blow for full time. */
export function afterGoal(match) {
  if (match.clock <= 0) {
    endMatch(match);
  } else {
    match.phase = PHASES.PLAY;
    match.phaseT = 0;
  }
}

export function endMatch(match) {
  match.phase = PHASES.FULLTIME;
  match.phaseT = 0;
  match.clock = 0;
  if (match.scoreHome > match.scoreAway) match.winner = 'home';
  else if (match.scoreAway > match.scoreHome) match.winner = 'away';
  else match.winner = 'draw';
}

/** Tick the clock down while the ball is in play. */
export function tickMatch(match, dt) {
  if (match.phase !== PHASES.PLAY) return;
  match.phaseT += dt;
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    endMatch(match);
  }
}
