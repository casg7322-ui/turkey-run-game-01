// Keyboard and mouse (plus touch) input. Every frame the game reads one plain object:
// { left, right, jump, duck, dash, confirm, pause, restart, mute, pointer }
// `jump`/`dash`/`confirm` are edge-triggered (true only on the frame the key went down);
// the rest are held states. Clickable on-screen buttons report through `pointer`.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'duck',
  KeyS: 'duck',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  Enter: 'confirm',
  KeyP: 'pause',
  KeyR: 'restart',
  KeyM: 'mute',
};

export function createInput(canvas) {
  const held = { left: false, right: false, jump: false, duck: false, dash: false };
  const pressed = { jump: false, dash: false, confirm: false, pause: false, restart: false, mute: false };
  let pointer = null; // { x, y, clicked } in canvas CSS pixels, consumed each frame
  let pointerDown = null;

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (action === 'jump' || action === 'dash' || action === 'confirm' || action === 'pause' || action === 'restart' || action === 'mute') {
      if (!event.repeat) pressed[action] = true;
    } else {
      held[action] = true;
    }
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action && action in held) held[action] = false;
  }

  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, clicked: true };
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    pointerDown = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onPointer);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Read and clear this frame's input. */
    read() {
      const frame = {
        left: held.left,
        right: held.right,
        duck: held.duck,
        jump: pressed.jump,
        dash: pressed.dash,
        confirm: pressed.confirm,
        pause: pressed.pause,
        restart: pressed.restart,
        mute: pressed.mute,
        pointer,
        pointerDown,
      };
      pressed.jump = false;
      pressed.dash = false;
      pressed.confirm = false;
      pressed.pause = false;
      pressed.restart = false;
      pressed.mute = false;
      pointer = null;
      pointerDown = null;
      return frame;
    },
    /** Test-only helper: press a key as if the player did. */
    press(action) {
      if (action in held) held[action] = true;
      else pressed[action] = true;
    },
    release(action) {
      if (action in held) held[action] = false;
    },
  };
}
