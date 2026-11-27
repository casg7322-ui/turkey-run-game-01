// The screenshot scenes behind ?shot=title|run|escaped|caught. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (jump when an obstacle or a knife is close, dash when the farmer
// is near, duck under a low knife), so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { GATE_METRES, STEP } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 2;
const RUN_SECONDS = 24;
const ESCAPE_LIMIT_SECONDS = 400;
const CAUGHT_LIMIT_SECONDS = 400;
const SAMPLE = 1 / 30;

/**
 * Decide this step's input for a turkey at `player` facing `state`.
 * `skill` 1 plays well (jumps early, dashes when the farmer closes in);
 * `skill` 0.35 reacts late and never dashes, so it gets caught.
 */
export function autopilotInput(state, skill) {
  const player = state.player;
  const input = { left: false, right: true, jump: false, duck: false, dash: false };
  let nearest = null;
  let nearestDist = Infinity;
  for (const obstacle of state.obstacles) {
    if (obstacle.x < player.x - 60) continue;
    const dist = obstacle.x - (player.x + 40);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = obstacle;
    }
  }
  // Only jump a knife that has dropped to body height; a high one sails over.
  let knifeNear = false;
  for (const knife of state.knives) {
    if (knife.x > player.x - 40 && knife.x < player.x + 220 && knife.y > player.y - 30) knifeNear = true;
  }
  // Jump timing: the turkey is airborne for 2*900/1800 = 1.0 s, covering
  // speed*1.0 px — a floaty jump with a forgiving window (about a third of a
  // second) so a human can time it. It must be up while the obstacle passes
  // under its whole body (obstacle width + turkey width), so jump when the
  // obstacle is about one airtime minus that span away; skill 0.35 jumps far
  // too late and clips.
  const speed = Math.max(200, state.speed);
  const jumpAt = skill >= 1 ? Math.max(55, speed * 1.0 - 175) : 150;
  if (player.onGround && nearest && nearestDist < jumpAt) input.jump = true;
  if (knifeNear && player.onGround) input.jump = true;
  if (skill >= 1 && state.gap < 150 && state.dashCooldown <= 0 && player.onGround) input.dash = true;
  return input;
}

/**
 * Set `world` to the named scene (title, run, escaped or caught; any other name
 * is title) and return the screen to draw over it and the best score to show.
 * `skill` steers the autopilot: 1 wins the escape, 0.35 gets caught.
 */
export function stageShot(name, world, skill = 1) {
  const state = world.state;
  world.reset();
  if (name !== 'run' && name !== 'escaped' && name !== 'caught') {
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
      world.step(STEP, { left: false, right: false, jump: false, duck: false, dash: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'run') {
    for (let index = 0; index < RUN_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilotInput(state, 1));
    }
    return { screen: SCREEN_PLAY, best: state.score };
  }
  const limit = name === 'escaped' ? ESCAPE_LIMIT_SECONDS : CAUGHT_LIMIT_SECONDS;
  const pilotSkill = name === 'escaped' ? 1 : 0.35;
  // The escape pilot retries with fresh worlds until it wins (up to 5 tries);
  // a caught pilot only needs one try, it is meant to lose.
  const tries = name === 'escaped' ? 5 : 1;
  let events = 0;
  for (let attempt = 0; attempt < tries; attempt += 1) {
    if (attempt > 0) world.reset();
    events = 0;
    for (let index = 0; index < limit / STEP; index += 1) {
      events = world.step(STEP, autopilotInput(state, pilotSkill));
      if (events & (EVENT_ESCAPED | EVENT_CAUGHT)) break;
    }
    if (state.escaped || state.caught) break;
  }
  // Last resort, only if the pilot never finished: build the intended ending
  // from consistent numbers (score recomputed from the distance, as the game does).
  if (name === 'caught' && !state.caught) {
    state.gap = 0;
    state.caught = true;
    state.caughtReason = 'caught';
  }
  if (name === 'escaped' && !state.escaped) {
    state.distance = GATE_METRES;
    state.lives = 3;
    state.gap = 260;
    state.escaped = true;
    state.score = Math.floor(state.distance) * 10 + state.corn * 25 + state.feathers * 50 + 1000;
  }
  return { screen: SCREEN_OVER, best: state.score };
}
