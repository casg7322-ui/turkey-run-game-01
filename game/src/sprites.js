// Drawing only the characters and props: every sprite is canvas paths, no image
// files. Each function draws centred on (x, y) at the given size and, for the
// runners, a run-cycle phase in [0, 1).
import { PALETTE } from './config.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leg(ctx, x, y, phase, colour) {
  const swing = Math.sin(phase * Math.PI * 2) * 10;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + swing, y + 16);
  ctx.stroke();
}

/** The hero: a plump brown turkey mid-stride, tail fanned, wattle bouncing. */
export function drawTurkey(ctx, x, y, size, phase, opts = {}) {
  const s = size / 96; // design size 96 wide
  const ducking = !!opts.ducking;
  const shield = !!opts.shield;
  const blink = opts.blink === true;
  ctx.save();
  ctx.translate(x, y);
  if (ducking) ctx.scale(1.15, 0.72);
  if (blink && Math.floor(performance.now() / 90) % 2 === 0) ctx.globalAlpha = 0.35;

  // Tail fan: five feathers.
  ctx.save();
  ctx.translate(-34 * s, -6 * s);
  for (let i = 0; i < 5; i += 1) {
    const angle = -1.15 + i * 0.55;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.tail[i];
    ctx.beginPath();
    ctx.ellipse(0, -26 * s, 9 * s, 26 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 140, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -40 * s, 4 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, 0, 34 * s, 26 * s);
  ctx.fillStyle = PALETTE.turkeyLight;
  ellipse(ctx, 8 * s, 8 * s, 20 * s, 14 * s);

  // Wing, mid-flap.
  const flap = Math.sin(phase * Math.PI * 2) * 6 * s;
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4 * s, -2 * s + flap, 20 * s, 11 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Legs.
  const legY = 22 * s;
  leg(ctx, -10 * s, legY - 4 * s, phase, '#e8a33c');
  leg(ctx, 10 * s, legY - 4 * s, phase + 0.5, '#e8a33c');

  // Neck and head.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.fillRect(22 * s, -34 * s, 10 * s, 22 * s);
  ctx.fillStyle = PALETTE.head;
  ellipse(ctx, 30 * s, -38 * s, 12 * s, 11 * s);
  // Beak.
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(40 * s, -40 * s);
  ctx.lineTo(54 * s, -36 * s);
  ctx.lineTo(40 * s, -33 * s);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(36 * s, -28 * s, 4 * s, 8 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1210';
  ellipse(ctx, 33 * s, -41 * s, 2.6 * s, 2.6 * s);

  if (shield) {
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -6 * s, 52 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.35)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, -6 * s, 56 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The villain: a farmer in a straw hat and overalls, pitchfork in hand, sprinting. */
export function drawFarmer(ctx, x, y, size, phase, opts = {}) {
  const s = size / 110;
  const angry = !!opts.angry;
  ctx.save();
  ctx.translate(x, y);

  // Legs (overalls).
  const legY = 34 * s;
  leg(ctx, -8 * s, legY - 6 * s, phase, PALETTE.farmerOveralls);
  leg(ctx, 8 * s, legY - 6 * s, phase + 0.5, PALETTE.farmerOveralls);
  // Torso: plaid shirt + overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-16 * s, -6 * s, 32 * s, 40 * s);
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-14 * s, 12 * s, 28 * s, 22 * s);
  ctx.fillStyle = '#d9b64a';
  ctx.fillRect(-14 * s, 12 * s, 4 * s, 8 * s);
  ctx.fillRect(10 * s, 12 * s, 4 * s, 8 * s);
  // Arms: one pumping, one holding the pitchfork.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const pump = Math.sin(phase * Math.PI * 2) * 8 * s;
  ctx.beginPath();
  ctx.moveTo(-14 * s, 2 * s);
  ctx.lineTo(-26 * s, 12 * s + pump);
  ctx.stroke();
  // Pitchfork.
  ctx.strokeStyle = '#8a6a3f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18 * s, 20 * s);
  ctx.lineTo(30 * s, -52 * s);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(30 * s + i * 6 * s, -52 * s);
    ctx.lineTo(30 * s + i * 6 * s, -64 * s);
    ctx.stroke();
  }
  // Head.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 0, -22 * s, 13 * s, 13 * s);
  // Moustache and angry brows.
  ctx.fillStyle = '#5d3a22';
  ctx.fillRect(-9 * s, -16 * s, 18 * s, 3 * s);
  ctx.strokeStyle = '#5d3a22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9 * s, -30 * s);
  ctx.lineTo(-2 * s, -27 * s);
  ctx.moveTo(9 * s, -30 * s);
  ctx.lineTo(2 * s, -27 * s);
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = '#1c1210';
  ellipse(ctx, -5 * s, -24 * s, 2 * s, 2 * s);
  ellipse(ctx, 5 * s, -24 * s, 2 * s, 2 * s);
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -32 * s, 24 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -38 * s, 13 * s, 10 * s, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(-13 * s, -36 * s, 26 * s, 4 * s);

  if (angry) {
    ctx.fillStyle = '#fff6e6';
    ctx.font = `900 ${Math.round(26 * s)}px ${'system-ui, sans-serif'}`;
    ctx.textAlign = 'center';
    ctx.fillText('!', 34 * s, -58 * s);
  }
  ctx.restore();
}

/** The oven: a brick oven with a glowing door and a smoking chimney. Jump it. */
export function drawOven(ctx, x, y, w, h, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.ovenBrick;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let row = 0; row < 3; row += 1) {
    ctx.fillRect(0, (row + 1) * (h / 4) - 2, w, 3);
  }
  // Chimney with drifting smoke.
  ctx.fillStyle = '#5d2f1e';
  ctx.fillRect(w * 0.62, -h * 0.42, w * 0.2, h * 0.45);
  for (let i = 0; i < 3; i += 1) {
    const age = ((t * 0.5 + i / 3) % 1);
    ctx.fillStyle = `rgba(230, 220, 210, ${0.5 * (1 - age)})`;
    ellipse(ctx, w * 0.72 + Math.sin(age * 5 + i) * 8, -h * 0.42 - age * 46, 10 + age * 8, 8 + age * 6);
  }
  // Glowing door.
  ctx.fillStyle = '#2a1608';
  ctx.fillRect(w * 0.18, h * 0.42, w * 0.64, h * 0.5);
  ctx.fillStyle = PALETTE.ovenGlow;
  ctx.fillRect(w * 0.24, h * 0.5, w * 0.52, h * 0.34);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(w * 0.3, h * 0.56, w * 0.4, h * 0.1);
  // Warning sign.
  ctx.fillStyle = '#fff6e6';
  ctx.font = `900 ${Math.round(h * 0.16)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', w / 2, h * 0.3);
  ctx.restore();
}

/** A wooden fence panel. Jump it. */
export function drawFence(ctx, x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(2, 0, 8, h);
  ctx.fillRect(w - 10, 0, 8, h);
  ctx.fillRect(0, h * 0.18, w, 8);
  ctx.fillRect(0, h * 0.55, w, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(0, h * 0.18, w, 3);
  ctx.fillRect(0, h * 0.55, w, 3);
  ctx.restore();
}

/** A hay bale. Jump it. */
export function drawHay(ctx, x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#d9a441';
  ellipse(ctx, w / 2, h / 2, w / 2, h / 2);
  ctx.strokeStyle = '#a87a22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w / 4, h / 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** A spinning carving knife, hurled by the farmer. */
export function drawKnife(ctx, x, y, size, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-size / 2, -5);
  ctx.lineTo(size * 0.28, -7);
  ctx.lineTo(size / 2, 0);
  ctx.lineTo(size * 0.28, 7);
  ctx.lineTo(-size / 2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(-size * 0.1, -2, size * 0.25, 2);
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-size / 2 - 16, -7, 18, 14);
  ctx.restore();
}

/** A corn cob pickup. */
export function drawCorn(ctx, x, y, size, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.32, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98f1e';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * size * 0.16, -size * 0.42);
    ctx.lineTo(i * size * 0.16, size * 0.42);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, size * 0.3);
  ctx.lineTo(-size * 0.45, size * 0.62);
  ctx.lineTo(size * 0.1, size * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A golden feather: one free hit. */
export function drawFeather(ctx, x, y, size, bob, t) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(t * 2) * 0.15);
  ctx.fillStyle = PALETTE.featherGold;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.22, size * 0.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.5);
  ctx.lineTo(0, size * 0.55);
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(-size * 0.05, -size * 0.2, size * 0.08, size * 0.2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The forest gate: two pines and a wooden arch — the finish line. */
export function drawGate(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.treeDark;
    ctx.beginPath();
    ctx.moveTo(side * 150, 0);
    ctx.lineTo(side * 150 - 46, -90);
    ctx.lineTo(side * 150 + 46, -90);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(side * 150, -70);
    ctx.lineTo(side * 150 - 38, -150);
    ctx.lineTo(side * 150 + 38, -150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3a22';
    ctx.fillRect(side * 150 - 7, -30, 14, 30);
  }
  ctx.fillStyle = PALETTE.gate;
  ctx.fillRect(-150, -190, 14, 190);
  ctx.fillRect(136, -190, 14, 190);
  ctx.fillRect(-160, -205, 320, 18);
  ctx.fillStyle = '#fff6e6';
  ctx.font = '900 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST GATE', 0, -214);
  ctx.fillStyle = '#7ee787';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.fillText('FREEDOM →', 0, -176);
  ctx.restore();
}
