// config.js — every number that tunes Sunset Strikers lives here, in one place.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const HUD_H = 64;

// The pitch rect on the canvas. Stands and crowd fill the margin around it.
export const PITCH = { x: 84, y: 108, w: 1112, h: 612 };
export const GOAL = { mouth: 150, depth: 30 };

export const MATCH_SECONDS = 180; // a 3:00 match, one half, arcade pace
export const PLAYER_R = 13;
export const BALL_R = 8;

export const TEAMS = {
  home: {
    name: 'Sunset Strikers',
    short: 'SUNSET',
    kit: '#ff7a1a',
    trim: '#fff7ed',
    socks: '#9a3412',
    names: ['Mara', 'Juno', 'Kip', 'Sable', 'Rook'],
  },
  away: {
    name: 'Harbor Waves',
    short: 'HARBOR',
    kit: '#0e7490',
    trim: '#e0f2fe',
    socks: '#155e75',
    names: ['Finn', 'Bram', 'Tess', 'Otto', 'Wren'],
  },
};

// Formation anchors as fractions of the pitch; home attacks to the right.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.26 },
  { role: 'DF', x: 0.24, y: 0.74 },
  { role: 'MF', x: 0.46, y: 0.5 },
  { role: 'FW', x: 0.64, y: 0.5 },
];

export const SPEEDS = {
  run: 218,
  sprint: 308,
  withBall: 196,
  ai: 208,
  gk: 250,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 26, // per second while sprinting
  regen: 9, // per second while not sprinting
  lowAt: 25, // below this, the player slows down
};

export const BALL = {
  passMin: 380,
  passMax: 640,
  shotSpeed: 780,
  shotLift: 300,
  friction: 0.55, // velocity kept per second while rolling
  bounce: 0.55, // wall bounce keeps this much speed
  zGravity: 950,
  zBounce: 0.45,
};
