// The simulation: one fixed-step world. The turkey runs right toward the forest
// gate; the farmer chases from behind; ovens, fences, hay bales and hurled knives
// block the way; corn and golden feathers help. Pure logic — no drawing here.
import {
  FARMER, FIELD, GATE_METRES, HAZARD, LIVES, METRES_PER_PX, PICKUP, SCORE, STEP, TURKEY,
} from './config.js';
import { pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1 << 0;
export const EVENT_PICKUP = 1 << 1;
export const EVENT_SHIELD = 1 << 2;
export const EVENT_ESCAPED = 1 << 3;
export const EVENT_CAUGHT = 1 << 4;
export const EVENT_KNIFE = 1 << 5;
export const EVENT_DASH = 1 << 6;

export const KIND_OVEN = 'oven';
export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';

const GROUND = FIELD.groundY;

/** A spawn pattern: a short readable sequence of obstacles and pickups. */
const PATTERNS = [
  [{ kind: KIND_FENCE }],
  [{ kind: KIND_OVEN }],
  [{ kind: KIND_HAY }],
  [{ kind: KIND_FENCE }, { kind: KIND_CORN, dy: -120 }],
  [{ kind: KIND_OVEN }, { kind: KIND_CORN, dy: -140 }],
  [{ kind: KIND_HAY }, { kind: KIND_HAY, gap: 150 }],
  [{ kind: KIND_FENCE }, { kind: KIND_FENCE, gap: 170 }],
  [{ kind: KIND_CORN, dy: -60 }, { kind: KIND_CORN, dy: -60, gap: 90 }, { kind: KIND_CORN, dy: -60, gap: 90 }],
  [{ kind: KIND_OVEN }, { kind: KIND_HAY, gap: 260 }],
  [{ kind: KIND_FEATHER, dy: -130 }],
];

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0, // metres
    score: 0,
    lives: LIVES,
    /** px of gap between turkey and farmer. */
    gap: FARMER.startGap,
    speed: TURKEY.baseSpeed,
    dashTime: 0,
    dashCooldown: 0,
    shield: false,
    escaped: false,
    caught: false,
    caughtReason: '',
    corn: 0,
    feathers: 0,
    hits: 0,
    player: {
      x: TURKEY.screenX,
      y: GROUND - TURKEY.height,
      vy: 0,
      onGround: true,
      ducking: false,
      stumble: 0,
      invulnerable: 0,
      phase: 0,
    },
    obstacles: [], // { kind, x, y, w, h, passed }
    knives: [], // { x, y, vx, vy, angle, spin }
    pickups: [], // { kind, x, y, taken }
    particles: [], // { x, y, vx, vy, life, maxLife, size, colour }
    leaves: [], // ambient falling leaves { x, y, vy, sway, size }
    nextSpawnX: 900,
    nextCornAt: 2.0,
    nextFeatherAt: 11.0,
    nextKnifeAt: HAZARD.knife.throwInterval,
    gateX: null, // screen x of the forest gate; null until the run nears the end
    worldX: 0,
    message: '',
    messageTime: 0,
  };

  function spawnLeaves() {
    state.leaves = [];
    for (let i = 0; i < 26; i += 1) {
      state.leaves.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        vy: range(random, 18, 42),
        sway: range(random, 0.4, 1.4),
        size: range(random, 5, 11),
        hue: pick(random, ['#e8a33c', '#c65a2e', '#d2691e', '#f2c94c']),
      });
    }
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = range(random, speed * 0.4, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 60,
        life: 0, maxLife: range(random, 0.4, 0.9),
        size: range(random, 3, 7),
        colour,
      });
    }
  }

  function spawnPattern() {
    const pattern = pick(random, PATTERNS);
    let cursor = state.nextSpawnX;
    for (const part of pattern) {
      const x = cursor + (part.gap ?? 0);
      if (part.kind === KIND_CORN || part.kind === KIND_FEATHER) {
        state.pickups.push({ kind: part.kind, x, y: GROUND - 60 + (part.dy ?? 0), taken: false });
      } else {
        const spec = HAZARD[part.kind];
        state.obstacles.push({
          kind: part.kind, x, y: GROUND - spec.height, w: spec.width, h: spec.height, passed: false,
        });
      }
      cursor = x + (part.kind === KIND_CORN || part.kind === KIND_FEATHER ? 60 : HAZARD[part.kind]?.width ?? 60);
    }
    const metres = state.distance;
    const minGap = Math.max(230, 420 - metres * 0.12);
    state.nextSpawnX = cursor + range(random, minGap, minGap + 260);
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.gap = FARMER.startGap;
    state.speed = TURKEY.baseSpeed;
    state.dashTime = 0;
    state.dashCooldown = 0;
    state.shield = false;
    state.escaped = false;
    state.caught = false;
    state.caughtReason = '';
    state.corn = 0;
    state.feathers = 0;
    state.hits = 0;
    state.player.x = TURKEY.screenX;
    state.player.y = GROUND - TURKEY.height;
    state.player.vy = 0;
    state.player.onGround = true;
    state.player.ducking = false;
    state.player.stumble = 0;
    state.player.invulnerable = 0;
    state.player.phase = 0;
    state.obstacles = [];
    state.knives = [];
    state.pickups = [];
    state.particles = [];
    state.nextSpawnX = 980;
    state.nextCornAt = 1.6;
    state.nextFeatherAt = 11.0;
    state.nextKnifeAt = HAZARD.knife.throwInterval;
    state.gateX = null;
    state.worldX = 0;
    state.message = '';
    state.messageTime = 0;
    spawnLeaves();
    // A gentle opening: one fence, then corn, so the first seconds teach the jump.
    state.obstacles.push({ kind: KIND_FENCE, x: 980, y: GROUND - HAZARD.fence.height, w: HAZARD.fence.width, h: HAZARD.fence.height, passed: false });
    state.pickups.push({ kind: KIND_CORN, x: 760, y: GROUND - 120, taken: false });
    state.pickups.push({ kind: KIND_CORN, x: 830, y: GROUND - 120, taken: false });
  }

  function hitPlayer(events, reason) {
    const player = state.player;
    if (player.invulnerable > 0) return events;
    if (state.shield) {
      state.shield = false;
      player.invulnerable = TURKEY.invulnerable;
      burst(player.x + 40, player.y + 30, '#ffd94d', 18, 260);
      state.message = 'FEATHER SHIELD SAVED YOU!';
      state.messageTime = 1.6;
      return events | EVENT_SHIELD;
    }
    state.lives -= 1;
    state.hits += 1;
    state.gap = Math.max(0, state.gap - 150);
    player.stumble = TURKEY.stumbleTime;
    player.invulnerable = TURKEY.invulnerable;
    burst(player.x + 40, player.y + 30, '#e8a33c', 22, 300);
    burst(player.x + 40, player.y + 30, '#fff6e6', 10, 200);
    state.message = reason === 'knife' ? 'SLICED BY THE CARVING KNIFE!' : 'OUCH! THE FARMER GAINS ON YOU!';
    state.messageTime = 1.6;
    if (state.lives <= 0) {
      state.caught = true;
      state.caughtReason = 'lives';
      return events | EVENT_HIT | EVENT_CAUGHT;
    }
    return events | EVENT_HIT;
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /**
   * Advance the world one fixed step.
   * `input` is { left, right, jump, duck, dash } for this step.
   * Returns an EVENT_* bitmask.
   */
  function step(dt, input) {
    if (state.escaped || state.caught) return EVENT_NONE;
    let events = EVENT_NONE;
    const player = state.player;
    state.time += dt;

    // --- Turkey movement ---
    const wantRight = input.right || (!input.left && !input.right);
    let targetSpeed = wantRight ? TURKEY.baseSpeed : TURKEY.minSpeed;
    if (input.left) targetSpeed = TURKEY.minSpeed;
    if (input.right) targetSpeed = TURKEY.maxSpeed;
    // The turkey speeds up as the escape goes on.
    targetSpeed += Math.min(60, state.distance * 0.04);
    if (state.dashTime > 0) {
      targetSpeed = TURKEY.dashSpeed;
      state.dashTime -= dt;
    }
    if (state.dashCooldown > 0) state.dashCooldown -= dt;
    if (input.dash && state.dashCooldown <= 0 && player.onGround) {
      state.dashTime = TURKEY.dashTime;
      state.dashCooldown = TURKEY.dashCooldown;
      burst(player.x, player.y + 60, '#e8c98f', 10, 160);
      events |= EVENT_DASH;
      state.message = 'DASH!';
      state.messageTime = 0.5;
    }
    if (player.stumble > 0) {
      targetSpeed = 0;
      player.stumble -= dt;
    }
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 4);
    const move = state.speed * dt;
    state.worldX += move;
    state.distance = state.worldX * METRES_PER_PX;
    state.score = Math.floor(state.distance) * SCORE.perMetre + state.corn * SCORE.corn + state.feathers * SCORE.feather;

    // Jump / duck / gravity.
    player.ducking = !!input.duck && player.onGround;
    if (input.jump && player.onGround && player.stumble <= 0) {
      player.vy = TURKEY.jumpVelocity;
      player.onGround = false;
    }
    player.vy += TURKEY.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= GROUND - TURKEY.height) {
      player.y = GROUND - TURKEY.height;
      player.vy = 0;
      player.onGround = true;
    }
    player.phase = (player.phase + dt * (0.5 + state.speed / 300)) % 1;
    if (player.invulnerable > 0) player.invulnerable -= dt;

    // Dust puffs while running on the ground.
    if (player.onGround && state.speed > 200 && Math.floor(state.time * 12) !== Math.floor((state.time - dt) * 12)) {
      state.particles.push({
        x: player.x - 20, y: GROUND - 4,
        vx: -range(random, 20, 70), vy: -range(random, 10, 50),
        life: 0, maxLife: 0.5, size: range(random, 3, 6), colour: '#c98f3f',
      });
    }

    // --- Farmer chase ---
    // Proportional chase: the farmer matches the turkey's speed and gains
    // when the gap is wide, loses ground when it is tight, so he hovers about
    // 280 px behind — always visible, always a threat. He gets angry past 600 m.
    let farmerSpeed = state.speed + (state.gap - FARMER.targetGap) * 0.35;
    if (state.distance >= FARMER.angryAtMetres) farmerSpeed += FARMER.angryBonus;
    farmerSpeed = Math.max(200, Math.min(560, farmerSpeed));
    // The gap grows when the turkey outruns the farmer, shrinks when he does.
    state.gap += (state.speed - farmerSpeed) * dt;
    state.gap = Math.min(520, state.gap);
    if (state.gap <= FARMER.catchGap) {
      state.caught = true;
      state.caughtReason = 'caught';
      return events | EVENT_CAUGHT;
    }

    // --- Spawning ---
    // Entity x values are SCREEN coordinates: everything scrolls left by `move`
    // each step, and nextSpawnX is the screen x where the next pattern lands.
    state.nextSpawnX -= move;
    const ahead = FIELD.width + 200;
    while (state.nextSpawnX < ahead) spawnPattern();
    // The gate appears off the right edge once the turkey is 150 m out.
    if (state.gateX === null && state.distance > GATE_METRES - 150) {
      state.gateX = FIELD.width + 320;
    }
    if (state.gateX !== null) state.gateX -= move;

    // Hurled knives: the farmer throws one every few seconds once past 250 m.
    state.nextKnifeAt -= dt;
    if (state.nextKnifeAt <= 0 && state.distance > HAZARD.knife.throwAfterMetres) {
      state.nextKnifeAt = Math.max(4.5, HAZARD.knife.throwInterval - state.distance * 0.003);
      const farmerX = player.x - state.gap;
      state.knives.push({
        x: farmerX + 40, y: player.y - 40,
        vx: state.speed + 260, vy: -260,
        angle: 0, spin: range(random, 9, 13),
      });
      events |= EVENT_KNIFE;
    }

    // Corn drifts in on its own timer so the road is never empty.
    state.nextCornAt -= dt;
    if (state.nextCornAt <= 0) {
      state.nextCornAt = PICKUP.corn.interval + range(random, -0.5, 0.9);
      state.pickups.push({ kind: KIND_CORN, x: FIELD.width + 80, y: GROUND - range(random, 90, 190), taken: false });
    }
    state.nextFeatherAt -= dt;
    if (state.nextFeatherAt <= 0) {
      state.nextFeatherAt = PICKUP.feather.interval + range(random, 0, 6);
      state.pickups.push({ kind: KIND_FEATHER, x: FIELD.width + 80, y: GROUND - 170, taken: false });
    }

    // --- Move everything left past the turkey ---
    const scroll = move;
    for (const obstacle of state.obstacles) obstacle.x -= scroll;
    for (const pickup of state.pickups) pickup.x -= scroll;
    for (const knife of state.knives) {
      knife.x += (knife.vx - state.speed) * dt;
      knife.vy += 1400 * dt;
      knife.y += knife.vy * dt;
      knife.angle += knife.spin * dt;
      if (knife.y > GROUND - 10) {
        knife.y = GROUND - 10;
        knife.vy = 0;
        knife.vx = state.speed * 0.4; // sticks in the dirt, slides with the world
      }
    }

    // --- Collisions ---
    const turkeyBox = {
      x: player.x - TURKEY.width / 2 + 12,
      y: player.y + (player.ducking ? 26 : 0),
      w: TURKEY.width - 24,
      h: TURKEY.height - (player.ducking ? 26 : 0),
    };
    for (const obstacle of state.obstacles) {
      if (obstacle.passed || obstacle.x + obstacle.w < -80) continue;
      if (obstacle.x < player.x - TURKEY.width / 2 && !obstacle.passed) {
        obstacle.passed = true; // cleared it: small reward in the gap
        state.gap = Math.min(520, state.gap + 8);
      }
      // The hitbox is inset a few pixels: near misses feel fair, not cheap.
      const obstacleBox = { x: obstacle.x + 6, y: obstacle.y + 4, w: obstacle.w - 12, h: obstacle.h - 4 };
      if (overlaps(turkeyBox, obstacleBox)) {
        events |= hitPlayer(events, obstacle.kind);
        obstacle.passed = true;
        obstacle.x = -9999; // remove after the hit so it cannot hit twice
        if (state.caught) return events;
      }
    }
    for (const knife of state.knives) {
      if (knife.x < -80 || knife.x > FIELD.width + 80) continue;
      const knifeBox = { x: knife.x - 26, y: knife.y - 10, w: 52, h: 20 };
      if (overlaps(turkeyBox, knifeBox)) {
        events |= hitPlayer(events, 'knife');
        knife.x = -9999;
        if (state.caught) return events;
      }
    }
    for (const pickup of state.pickups) {
      if (pickup.taken || pickup.x < -80) continue;
      const box = { x: pickup.x - 22, y: pickup.y - 22, w: 44, h: 44 };
      if (overlaps(turkeyBox, box)) {
        pickup.taken = true;
        if (pickup.kind === KIND_CORN) {
          state.corn += 1;
          state.gap = Math.min(520, state.gap + 16);
          burst(pickup.x, pickup.y, '#f2c94c', 10, 180);
          events |= EVENT_PICKUP;
        } else {
          state.feathers += 1;
          state.shield = true;
          burst(pickup.x, pickup.y, '#ffd94d', 16, 220);
          state.message = 'GOLDEN FEATHER — ONE FREE HIT!';
          state.messageTime = 1.8;
          events |= EVENT_SHIELD;
        }
      }
    }

    // --- Win: through the gate ---
    if (state.gateX !== null && state.gateX <= player.x + TURKEY.width / 2) {
      state.escaped = true;
      state.score += SCORE.escapeBonus;
      burst(player.x + 40, player.y + 20, '#7ee787', 30, 320);
      burst(player.x + 40, player.y + 20, '#f2c94c', 20, 260);
      return events | EVENT_ESCAPED;
    }

    // --- Particles and leaves ---
    for (const particle of state.particles) {
      particle.life += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
    }
    state.particles = state.particles.filter((p) => p.life < p.maxLife);
    for (const leaf of state.leaves) {
      leaf.y += leaf.vy * dt;
      leaf.x += Math.sin(state.time * leaf.sway + leaf.y * 0.02) * 22 * dt - move * 0.25 * dt;
      if (leaf.y > FIELD.height) {
        leaf.y = -10;
        leaf.x = random() * FIELD.width;
      }
      if (leaf.x < -10) leaf.x = FIELD.width;
    }
    if (state.messageTime > 0) state.messageTime -= dt;

    // Prune what scrolled off.
    state.obstacles = state.obstacles.filter((o) => o.x > -200);
    state.pickups = state.pickups.filter((p) => p.x > -200 && !p.taken);
    state.knives = state.knives.filter((k) => k.x > -200 && k.x < FIELD.width + 200);
    return events;
  }

  reset();
  return { state, reset, step };
}
