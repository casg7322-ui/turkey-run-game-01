// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Gobble or Gone: a side-scrolling turkey escape runner.
// The turkey runs right toward the forest gate 1200 m away; the farmer chases from
// behind, and ovens, fences and carving knives block the way.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One metre of escape distance, in world pixels. The gate sits at 1200 m. */
export const METRES_PER_PX = 1 / 12;
export const GATE_METRES = 1200;

export const TURKEY = {
  /** Screen x of the turkey; the world scrolls past it. */
  screenX: 360,
  width: 96,
  height: 78,
  /** Base running speed (px/s). Holding right pushes toward maxSpeed. */
  baseSpeed: 300,
  minSpeed: 240,
  maxSpeed: 380,
  /** Dash burst speed and length. */
  dashSpeed: 560,
  dashTime: 0.55,
  dashCooldown: 2.2,
  jumpVelocity: -900,
  gravity: 1800,
  /** Seconds of mercy after a hit. */
  invulnerable: 1.6,
  /** Speed lost while stumbling after a hit. */
  stumbleTime: 0.6,
};

export const FARMER = {
  /** Gap (px) behind the turkey when a run starts. */
  startGap: 260,
  /** The gap the chase settles around: the farmer matches the turkey's speed
   * and gains or loses ground in proportion to how far off this he is. */
  targetGap: 280,
  /** Extra speed once the turkey is past half the escape. */
  angryBonus: 20,
  angryAtMetres: 600,
  /** Gap at which the farmer grabs the turkey. */
  catchGap: 0,
};

export const LIVES = 3;

export const HAZARD = {
  oven: { width: 92, height: 96, minGap: 320 },
  fence: { width: 70, height: 64, minGap: 300 },
  /** A carving knife the farmer hurls: arcs in from the left, must be jumped or ducked. */
  knife: { width: 64, height: 22, throwInterval: 7.5, throwAfterMetres: 250 },
  hay: { width: 84, height: 58, minGap: 280 },
};

export const PICKUP = {
  corn: { size: 34, points: 25, speedBonus: 14, interval: 2.1 },
  feather: { size: 36, interval: 13.0 },
};

/** Score: 10 points per metre plus pickups. */
export const SCORE = { perMetre: 10, corn: 25, feather: 50, escapeBonus: 1000 };

export const PALETTE = {
  skyTop: '#3b1f4d',
  skyMid: '#c65a2e',
  skyLow: '#f2a541',
  sun: '#ffd98a',
  sunGlow: 'rgba(255, 190, 90, 0.35)',
  hillFar: '#7a4a2b',
  hillNear: '#5d3a22',
  ground: '#6b4423',
  groundTop: '#8a5a2e',
  grass: '#c98f3f',
  barn: '#4a2c17',
  barnRoof: '#33200f',
  fence: '#7c4f27',
  tree: '#2e4d1f',
  treeDark: '#223d18',
  gate: '#8a5a2e',
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  turkeyLight: '#b07a45',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c65a2e', '#8a5230'],
  head: '#d8c9a8',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerHat: '#d9b64a',
  farmerSkin: '#e8b98a',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#2e4a6b',
  ovenBrick: '#7a3b26',
  ovenGlow: '#ff9a2e',
  knifeBlade: '#d7dde6',
  knifeHandle: '#5d3a22',
  corn: '#f2c94c',
  cornHusk: '#4d7a2e',
  featherGold: '#ffd94d',
  panel: 'rgba(24, 12, 6, 0.96)',
  panelEdge: '#f2a541',
  text: '#fff6e6',
  textDark: '#2a1608',
  muted: '#e8c98f',
  danger: '#ff5a3c',
  good: '#7ee787',
  hudBar: 'rgba(24, 12, 6, 0.72)',
};

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-or-gone.best';
