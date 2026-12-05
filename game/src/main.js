// STARLIGHT DRIFT — browser entry: boot the canvas, run the game loop, and
// render a single screenshot scene when the page is opened with ?shot=.
import { CANVAS } from './config.js';
import { createWorld, startVoyage, stepWorld } from './world.js';
import { attachInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '11', 10) || 11;
const shot = params.get('shot');
const world = createWorld(seed);

if (shot) {
  // Screenshot mode: stage the named scene with the real rules and paint
  // one still frame, no loop.
  stageShot(shot, world);
  drawWorld(ctx, world, false);
} else {
  const hooks = {
    onScan() { /* the loop consumes input.scan each step */ },
    onConfirm() {
      if (world.phase === 'title') startVoyage(world);
    },
    onRestart() {
      if (world.phase === 'over') startVoyage(world);
    },
    onClick(point) {
      if (world.phase === 'title') startVoyage(world);
    },
  };
  const { input, consumeOneShots } = attachInput(canvas, hooks);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (world.phase === 'play') {
      // stepWorld advances world.time itself.
      stepWorld(world, input, dt);
      consumeOneShots();
    } else {
      // Title and end screens still twinkle and blink.
      world.time += dt;
    }
    const thrusting = world.phase === 'play' && (input.up || input.down || input.left || input.right || !!world.target);
    drawWorld(ctx, world, thrusting);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
