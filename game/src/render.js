// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. Dusk farm at golden hour: gradient sky, low sun, barn, fences,
// pines, falling leaves. Canvas text for the HUD and the panels, all large and
// high-contrast so every word reads at thumbnail size.
import { FIELD, FONT, FONT_TITLE, GATE_METRES, LIVES, PALETTE, TURKEY } from './config.js';
import {
  drawCorn, drawFarmer, drawFeather, drawFence, drawGate, drawHay, drawKnife, drawOven, drawTurkey,
} from './sprites.js';
import { KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_HAY, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GROUND = FIELD.groundY;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, colour, align = 'center') {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, font, fill, stroke, width = 6) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  /** Clickable rects from the last frame: { id, x, y, w, h } in logical pixels. */
  const buttons = [];

  function scaleCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
  }

  function drawBackground(state) {
    const w = FIELD.width;
    const h = FIELD.height;
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.45, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, GROUND);
    // Sun with glow.
    const glow = ctx.createRadialGradient(1060, 128, 10, 1060, 128, 190);
    glow.addColorStop(0, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(860, -70, 400, 400);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1060, 128, 58, 0, Math.PI * 2);
    ctx.fill();
    // Clouds.
    ctx.fillStyle = 'rgba(255, 225, 180, 0.5)';
    for (const [cx, cy, cw] of [[180, 110, 150], [620, 70, 190], [880, 190, 120]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw / 2, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Far hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    ctx.quadraticCurveTo(320, 470, 640, GROUND);
    ctx.quadraticCurveTo(980, 500, 1280, GROUND);
    ctx.closePath();
    ctx.fill();
    // Barn silhouette (parallax: drifts slowly with the world).
    const barnX = 90 - ((state.worldX * 0.15) % 1600);
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(barnX, 470, 150, 150);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(barnX - 12, 472);
    ctx.lineTo(barnX + 75, 420);
    ctx.lineTo(barnX + 162, 472);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1608';
    ctx.fillRect(barnX + 58, 540, 34, 80);
    // Near hill.
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    ctx.quadraticCurveTo(420, 560, 860, GROUND);
    ctx.quadraticCurveTo(1100, 585, 1280, GROUND);
    ctx.closePath();
    ctx.fill();
    // Pines on the near hill, trunks planted on the ground line.
    for (let i = 0; i < 5; i += 1) {
      const px = ((i * 317 + 140 - state.worldX * 0.35) % 1400 + 1400) % 1400 - 60;
      ctx.fillStyle = '#5d3a22';
      ctx.fillRect(px - 3, GROUND - 26, 6, 26);
      ctx.fillStyle = PALETTE.treeDark;
      ctx.beginPath();
      ctx.moveTo(px, GROUND - 96);
      ctx.lineTo(px - 30, GROUND - 26);
      ctx.lineTo(px + 30, GROUND - 26);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px, GROUND - 130);
      ctx.lineTo(px - 22, GROUND - 72);
      ctx.lineTo(px + 22, GROUND - 72);
      ctx.closePath();
      ctx.fill();
    }
    // Birds crossing the dusk sky.
    ctx.strokeStyle = 'rgba(42, 22, 8, 0.8)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i += 1) {
      const bx = ((i * 340 + 200 - state.time * 36 - state.worldX * 0.1) % 1500 + 1500) % 1500 - 110;
      const by = 90 + i * 38 + Math.sin(state.time * 1.3 + i * 2) * 8;
      const flap = Math.sin(state.time * 6 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by + flap);
      ctx.quadraticCurveTo(bx, by - 6, bx, by);
      ctx.quadraticCurveTo(bx, by - 6, bx + 12, by + flap);
      ctx.stroke();
    }
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, GROUND, w, h - GROUND);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, GROUND, w, 10);
    // Fence posts scrolling with the world.
    ctx.fillStyle = PALETTE.fence;
    const spacing = 130;
    const offset = state.worldX % spacing;
    for (let x = -offset; x < w; x += spacing) {
      ctx.fillRect(x, GROUND - 34, 8, 34);
    }
    ctx.fillRect(0, GROUND - 26, w, 5);
    // Grass tufts.
    ctx.strokeStyle = PALETTE.grass;
    ctx.lineWidth = 2;
    for (let x = 20; x < w; x += 47) {
      const sway = Math.sin((x + state.worldX) * 0.05) * 3;
      ctx.beginPath();
      ctx.moveTo(x + sway, GROUND + 26);
      ctx.lineTo(x + sway - 4, GROUND + 14);
      ctx.moveTo(x + sway, GROUND + 26);
      ctx.lineTo(x + sway + 4, GROUND + 14);
      ctx.stroke();
    }
    // Falling leaves.
    for (const leaf of state.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.y * 0.02);
      ctx.fillStyle = leaf.hue;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGateAndWorld(state) {
    // Forest gate (the finish line) when it has appeared.
    if (state.gateX !== null && state.gateX > -400 && state.gateX < FIELD.width + 400) {
      drawGate(ctx, state.gateX, GROUND, 1);
    }
    // Obstacles.
    for (const obstacle of state.obstacles) {
      if (obstacle.x < -140 || obstacle.x > FIELD.width + 140) continue;
      if (obstacle.kind === KIND_OVEN) drawOven(ctx, obstacle.x, obstacle.y, obstacle.w, obstacle.h, state.time);
      else if (obstacle.kind === KIND_FENCE) drawFence(ctx, obstacle.x, obstacle.y, obstacle.w, obstacle.h);
      else if (obstacle.kind === KIND_HAY) drawHay(ctx, obstacle.x, obstacle.y, obstacle.w, obstacle.h);
    }
    // Pickups.
    for (const pickup of state.pickups) {
      if (pickup.taken || pickup.x < -60 || pickup.x > FIELD.width + 60) continue;
      const bob = Math.sin(state.time * 3 + pickup.x * 0.02) * 5;
      if (pickup.kind === KIND_CORN) drawCorn(ctx, pickup.x, pickup.y, 34, bob);
      else if (pickup.kind === KIND_FEATHER) drawFeather(ctx, pickup.x, pickup.y, 36, bob, state.time);
    }
    // Hurled knives.
    for (const knife of state.knives) {
      if (knife.x < -80 || knife.x > FIELD.width + 80) continue;
      drawKnife(ctx, knife.x, knife.y, 64, knife.angle);
    }
    // Particles.
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - particle.life / particle.maxLife);
      ctx.fillStyle = particle.colour;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFarmerChase(state) {
    const player = state.player;
    const farmerX = player.x - state.gap;
    const angry = state.distance >= 600;
    if (farmerX > -90) {
      drawFarmer(ctx, farmerX, GROUND - 50, 110, player.phase * 1.15, { angry });
    } else {
      // Off-screen left: an edge warning so the player always knows he is coming.
      ctx.fillStyle = 'rgba(24, 12, 6, 0.75)';
      ctx.fillRect(0, GROUND - 120, 54, 90);
      ctx.fillStyle = PALETTE.danger;
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 27, GROUND - 72);
    }
    // Farmer-close warning.
    if (state.gap < 130 && !state.caught && !state.escaped) {
      const flash = Math.floor(state.time * 6) % 2 === 0;
      if (flash) {
        outlineText(ctx, 'THE FARMER IS RIGHT BEHIND YOU!', FIELD.width / 2, 108, '900 30px system-ui, sans-serif', '#ffffff', '#8a1a08', 8);
      }
    }
  }

  function drawHud(state, screen) {
    // Top bar.
    ctx.fillStyle = PALETTE.hudBar;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 64, FIELD.width, 3);
    // Score.
    text(ctx, 'SCORE', 24, 20, '900 15px system-ui, sans-serif', PALETTE.muted, 'left');
    text(ctx, String(state.score).padStart(6, '0'), 24, 46, '900 30px system-ui, sans-serif', PALETTE.text, 'left');
    // Distance progress to the forest gate.
    const barX = 330;
    const barW = 620;
    const progress = Math.min(1, state.distance / GATE_METRES);
    text(ctx, 'DISTANCE', barX, 20, '900 15px system-ui, sans-serif', PALETTE.muted, 'left');
    ctx.fillStyle = 'rgba(255, 246, 230, 0.25)';
    roundRect(ctx, barX, 30, barW, 20, 10);
    ctx.fill();
    ctx.fillStyle = progress > 0.8 ? PALETTE.good : PALETTE.corn;
    if (progress > 0) {
      roundRect(ctx, barX, 30, Math.max(20, barW * progress), 20, 10);
      ctx.fill();
    }
    // Turkey marker and gate marker on the bar.
    ctx.fillStyle = '#fff6e6';
    ctx.beginPath();
    ctx.arc(barX + barW * progress, 40, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'FOREST GATE', barX + barW + 10, 40, '900 15px system-ui, sans-serif', PALETTE.good, 'left');
    text(ctx, `${Math.floor(state.distance)} m / ${GATE_METRES} m`, barX + barW / 2, 40, '900 17px system-ui, sans-serif', '#2a1608');
    // Lives hearts.
    let heartX = 1090;
    for (let i = 0; i < LIVES; i += 1) {
      ctx.fillStyle = i < state.lives ? '#ff5a6e' : 'rgba(255, 246, 230, 0.25)';
      const hx = heartX + i * 34;
      ctx.beginPath();
      ctx.moveTo(hx, 46);
      ctx.bezierCurveTo(hx - 12, 34, hx - 22, 44, hx, 58);
      ctx.bezierCurveTo(hx + 22, 44, hx + 12, 34, hx, 46);
      ctx.fill();
    }
    // Shield + dash status, kept clear of each other and of the hearts.
    if (state.shield) {
      text(ctx, 'SHIELD', 1000, 20, '900 14px system-ui, sans-serif', PALETTE.featherGold, 'left');
    }
    text(ctx, state.dashCooldown > 0 ? 'DASH…' : 'DASH READY', 1190, 20, '900 13px system-ui, sans-serif', state.dashCooldown > 0 ? PALETTE.muted : PALETTE.good, 'right');
    // Gap readout.
    text(ctx, `FARMER ${Math.max(0, Math.round(state.gap / 12))} m BEHIND`, 24, 92, '900 16px system-ui, sans-serif', state.gap < 130 ? PALETTE.danger : PALETTE.muted, 'left');
    // Transient message — not over the end screen; the panel tells that story.
    if (screen !== SCREEN_OVER && state.messageTime > 0 && state.message) {
      outlineText(ctx, state.message, FIELD.width / 2, 150, '900 26px system-ui, sans-serif', '#ffffff', '#5d2f1e', 7);
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(24, 12, 6, 0.72)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      outlineText(ctx, 'PAUSED', FIELD.width / 2, 320, `900 72px ${FONT_TITLE}`, PALETTE.text, '#2a1608', 10);
      text(ctx, 'Press P or click RESUME to keep running', FIELD.width / 2, 400, '700 24px system-ui, sans-serif', PALETTE.muted);
      buttons.push({ id: 'resume', x: FIELD.width / 2 - 130, y: 440, w: 260, h: 64 });
      ctx.fillStyle = PALETTE.panelEdge;
      roundRect(ctx, FIELD.width / 2 - 130, 440, 260, 64, 12);
      ctx.fill();
      text(ctx, '▶  RESUME', FIELD.width / 2, 472, '900 26px system-ui, sans-serif', '#2a1608');
    }
  }

  function drawPanel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    // The scene behind the title: turkey centre-stage, farmer lurking left.
    drawTurkey(ctx, 640, 500, 150, 0.1, {});
    drawFarmer(ctx, 250, GROUND - 55, 120, 0.3, { angry: false });
    drawOven(ctx, 1020, GROUND - 96, 92, 96, state.time);
    outlineText(ctx, 'GOBBLE OR GONE', FIELD.width / 2, 108, `900 92px ${FONT_TITLE}`, '#fff6e6', '#2a1608', 12);
    text(ctx, 'THE GREAT THANKSGIVING ESCAPE', FIELD.width / 2, 172, '900 28px system-ui, sans-serif', PALETTE.corn);
    text(ctx, 'Dinner is tonight. Run 1,200 m to the forest gate —', FIELD.width / 2, 216, '600 22px system-ui, sans-serif', PALETTE.text);
    text(ctx, 'past the farmer, the oven and the carving knife.', FIELD.width / 2, 244, '600 22px system-ui, sans-serif', PALETTE.text);

    drawPanel(340, 560, 600, 108);
    text(ctx, '← →  move      SPACE  jump      ↓  duck      SHIFT  dash', FIELD.width / 2, 592, '700 20px system-ui, sans-serif', PALETTE.text);
    text(ctx, 'Corn = speed  •  Golden feather = free hit  •  P pause  •  M mute', FIELD.width / 2, 624, '600 17px system-ui, sans-serif', PALETTE.muted);
    text(ctx, 'Click START or press ENTER', FIELD.width / 2, 652, '700 18px system-ui, sans-serif', PALETTE.corn);

    buttons.push({ id: 'start', x: FIELD.width / 2 - 150, y: 286, w: 300, h: 76 });
    ctx.fillStyle = PALETTE.panelEdge;
    roundRect(ctx, FIELD.width / 2 - 150, 286, 300, 76, 14);
    ctx.fill();
    ctx.strokeStyle = '#fff6e6';
    ctx.lineWidth = 3;
    roundRect(ctx, FIELD.width / 2 - 150, 286, 300, 76, 14);
    ctx.stroke();
    text(ctx, '▶  START THE RUN', FIELD.width / 2, 324, '900 30px system-ui, sans-serif', '#2a1608');
    if (best > 0) {
      text(ctx, `BEST SCORE  ${best.toLocaleString('en-US')}`, FIELD.width / 2, 396, '900 22px system-ui, sans-serif', PALETTE.muted);
    }
  }

  function drawOver(state, best) {
    const escaped = state.escaped;
    const player = state.player;
    // Scene: escaped turkey at the gate, or the farmer holding the turkey.
    if (escaped) {
      drawGate(ctx, 1120, GROUND, 1);
      drawTurkey(ctx, 1120, 580, 130, 0.4, {});
    } else {
      drawFarmer(ctx, 700, GROUND - 59, 130, 0.2, { angry: true });
      drawTurkey(ctx, 830, 583, 110, 0.6, {});
      drawOven(ctx, 240, GROUND - 96, 92, 96, state.time);
    }
    drawPanel(280, 84, 720, 380);
    if (escaped) {
      outlineText(ctx, 'ESCAPED!', FIELD.width / 2, 150, `900 76px ${FONT_TITLE}`, PALETTE.good, '#12351a', 10);
      text(ctx, 'You reached the forest gate — dinner is CANCELLED!', FIELD.width / 2, 210, '700 24px system-ui, sans-serif', PALETTE.text);
    } else {
      outlineText(ctx, 'CAUGHT!', FIELD.width / 2, 150, `900 76px ${FONT_TITLE}`, PALETTE.danger, '#3a0d05', 10);
      text(ctx, state.caughtReason === 'lives'
        ? 'Three strikes — the farmer serves you for dinner.'
        : 'The farmer caught you — dinner is served.', FIELD.width / 2, 210, '700 24px system-ui, sans-serif', PALETTE.text);
    }
    // Stats.
    const stats = [
      ['SCORE', state.score.toLocaleString('en-US')],
      ['DISTANCE', `${Math.floor(state.distance)} m`],
      ['CORN', String(state.corn)],
      ['BEST', best.toLocaleString('en-US')],
    ];
    stats.forEach(([label, value], i) => {
      const x = 360 + i * 180;
      text(ctx, label, x, 272, '900 16px system-ui, sans-serif', PALETTE.muted);
      text(ctx, value, x, 308, '900 32px system-ui, sans-serif', PALETTE.text);
    });
    text(ctx, escaped ? '+1,000 escape bonus included' : `The forest gate was ${Math.max(0, GATE_METRES - Math.floor(state.distance))} m away`, FIELD.width / 2, 352, '600 19px system-ui, sans-serif', PALETTE.muted);
    buttons.push({ id: 'restart', x: FIELD.width / 2 - 170, y: 384, w: 340, h: 62 });
    ctx.fillStyle = escaped ? PALETTE.good : PALETTE.panelEdge;
    roundRect(ctx, FIELD.width / 2 - 170, 384, 340, 62, 12);
    ctx.fill();
    text(ctx, '↻  RUN AGAIN  (R)', FIELD.width / 2, 415, '900 26px system-ui, sans-serif', '#2a1608');
  }

  function draw(state, screen, best) {
    buttons.length = 0;
    scaleCanvas();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (rect.width - FIELD.width * scale) / 2, dpr * (rect.height - FIELD.height * scale) / 2);
    ctx.fillStyle = '#1c0f08';
    ctx.fillRect(-100, -100, FIELD.width + 200, FIELD.height + 200);
    drawBackground(state);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawGateAndWorld(state);
    // The over screen draws its own scene (farmer/turkey at the gate or the
    // capture), so the chase pair is not drawn twice behind the panel.
    if (screen !== SCREEN_OVER) {
      drawFarmerChase(state);
      drawTurkey(ctx, state.player.x, state.player.y + TURKEY.height / 2 + 8, 96, state.player.phase, {
        ducking: state.player.ducking,
        shield: state.shield,
        blink: state.player.invulnerable > 0,
      });
    }
    drawHud(state, screen);
    if (screen === SCREEN_OVER) drawOver(state, best);
    // Bottom hint, play only.
    if (screen === SCREEN_PLAY) {
      text(ctx, 'SPACE jump  •  SHIFT dash  •  ↓ duck  •  P pause  •  M mute', FIELD.width / 2, FIELD.height - 16, '600 15px system-ui, sans-serif', 'rgba(255, 246, 230, 0.75)');
    }
  }

  return { draw, buttons };
}
