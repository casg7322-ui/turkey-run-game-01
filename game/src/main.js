// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=title|run|escaped|caught (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?autopilot=win|lose plays the game itself
// (a demo mode, also used by the play-test) instead of waiting for keys.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CAUGHT, EVENT_DASH, EVENT_ESCAPED, EVENT_HIT, EVENT_KNIFE, EVENT_PICKUP, EVENT_SHIELD } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilotInput, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const autopilotMode = params.get('autopilot'); // 'win' | 'lose' | null
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    announce(`Playing. 3 lives. Run ${1200} metres to the forest gate.`);
  }

  function endGame(escaped) {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (escaped) audio.win();
    else audio.caught();
    announce(escaped
      ? `Escaped! Score ${world.state.score}. Best ${best}.`
      : `Caught. Score ${world.state.score}. Best ${best}.`);
  }

  /** Convert a pointer click (CSS px) to logical field px and find the button it hit. */
  function buttonAt(pointer) {
    if (!pointer) return null;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    const x = (pointer.x - offsetX) / scale;
    const y = (pointer.y - offsetY) / scale;
    for (const button of renderer.buttons) {
      if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) return button.id;
    }
    return null;
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const frameInput = input.read();

    if (frameInput.mute) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }

    // Autopilot (demo / play-test mode): the game plays itself.
    let auto = null;
    if (autopilotMode === 'win') auto = autopilotInput(world.state, 1);
    else if (autopilotMode === 'lose') auto = { left: false, right: false, jump: false, duck: false, dash: false };

    if (screen === SCREEN_TITLE) {
      const clicked = buttonAt(frameInput.pointer);
      if (frameInput.confirm || clicked === 'start' || auto) {
        startGame();
      }
    } else if (screen === SCREEN_PLAY) {
      if (frameInput.pause) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    } else if (screen === SCREEN_PAUSED) {
      const clicked = buttonAt(frameInput.pointer);
      if (frameInput.pause || frameInput.confirm || clicked === 'resume') {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      const clicked = buttonAt(frameInput.pointer);
      if (frameInput.restart || frameInput.confirm || clicked === 'restart') {
        startGame();
      }
      // In demo/autopilot mode the run stops on the end screen so the result
      // can be read; a human restarts with R, Enter or a click.
    }

    if (screen === SCREEN_PLAY) {
      const playInput = auto ?? {
        left: frameInput.left,
        right: frameInput.right,
        jump: frameInput.jump,
        duck: frameInput.duck,
        dash: frameInput.dash,
      };
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, playInput);
        if (events & EVENT_HIT) audio.hit();
        if (events & EVENT_PICKUP) audio.pickup();
        if (events & EVENT_SHIELD) audio.shield();
        if (events & EVENT_KNIFE) audio.knife();
        if (events & EVENT_DASH) audio.dash();
        if (events & EVENT_ESCAPED) {
          endGame(true);
          break;
        }
        if (events & EVENT_CAUGHT) {
          endGame(false);
          break;
        }
      }
      // A held jump re-triggers only on landing: edge input is consumed by the loop.
      if (frameInput.jump) {
        // (kept for clarity: jump is an edge; holding space does not bunny-hop)
      }
    }

    renderer.draw(world.state, screen, best);
    requestAnimationFrame(frame);
  }

  // Test and automation hooks: the play-test reads state through these.
  window.__game = {
    get state() {
      return world.state;
    },
    get screen() {
      return screen;
    },
    get best() {
      return best;
    },
    start: startGame,
    world,
  };

  if (autopilotMode) {
    // Demo mode starts the run on its own.
    startGame();
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
