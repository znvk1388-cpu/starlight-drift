// STARLIGHT DRIFT — keyboard and mouse input. The browser layer turns DOM
// events into the plain input object world.stepWorld consumes, so the rules
// never touch the DOM and the screenshot scripts can drive the same rules.
import { emptyInput } from './world.js';

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

// Attach listeners to a canvas and call the hooks when the player acts.
// Returns the live input object; the game loop reads it every frame.
export function attachInput(canvas, hooks) {
  const input = emptyInput();
  const held = new Set();

  function refreshDirections() {
    input.up = held.has('up');
    input.down = held.has('down');
    input.left = held.has('left');
    input.right = held.has('right');
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const dir = KEYMAP[event.code];
    if (dir) {
      held.add(dir);
      refreshDirections();
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyE') {
      input.scan = true;
      hooks.onScan();
    }
    if (event.code === 'Enter' || event.code === 'Space') hooks.onConfirm();
    if (event.code === 'KeyR') hooks.onRestart();
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) {
      held.delete(dir);
      refreshDirections();
    }
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    input.click = point;
    hooks.onClick(point);
  });

  return {
    input,
    // One-shot flags are consumed by the game loop after each step.
    consumeOneShots() {
      input.scan = false;
      input.click = null;
    },
  };
}
