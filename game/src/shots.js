// STARLIGHT DRIFT — screenshot scenes. Each scene drives the real rules:
// the ship flies, scans and collects through the same world functions the
// player uses, so every screenshot is the game itself, not a mock-up.
import { RULES } from './config.js';
import { startVoyage, stepWorld, scanPlanet, collectSample, emptyInput } from './world.js';

function flySteps(world, input, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) stepWorld(world, input, 1 / 60);
}

function parkBeside(world, planet, gap) {
  // The scripted hop between worlds counts as distance flown, the same
  // bookkeeping stepWorld does for every pixel the ship actually travels.
  world.distance += Math.hypot(planet.x - world.ship.x, planet.y - world.ship.y);
  world.ship.x = planet.x + planet.r + gap;
  world.ship.y = planet.y;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = Math.atan2(planet.y - world.ship.y, planet.x - world.ship.x);
}

export function stageShot(name, world) {
  if (name === 'title') {
    world.phase = 'title';
    world.time = 1.4;
    return world;
  }

  startVoyage(world);

  if (name === 'play') {
    // Fly out from launch toward the chart's heart, then scan one world.
    const input = emptyInput();
    input.right = true;
    input.up = true;
    flySteps(world, input, 1.6);
    input.right = false;
    input.up = false;
    flySteps(world, input, 0.8);
    const first = world.planets[0];
    parkBeside(world, first, 60);
    scanPlanet(world);
    // Drift on toward a second world so the frame shows motion and intent.
    world.target = { x: world.planets[1].x, y: world.planets[1].y };
    flySteps(world, emptyInput(), 0.7);
    world.time = 12.5;
    return world;
  }

  if (name === 'discovery') {
    // A scan lands mid-voyage: two worlds already logged, one fresh banner.
    const input = emptyInput();
    input.right = true;
    flySteps(world, input, 1.2);
    const first = world.planets[0];
    parkBeside(world, first, 28);
    scanPlanet(world);
    collectSample(world);
    const second = world.planets[3];
    parkBeside(world, second, 55);
    scanPlanet(world);
    world.time = 48.2;
    return world;
  }

  if (name === 'end') {
    // Script a full voyage through the real rules: scan and dock at every
    // world in turn until the voyage completes and the end screen shows.
    for (const planet of world.planets) {
      // The scripted legs take time, so the log stamps spread across the
      // voyage instead of all reading 0:00.
      world.time += 19;
      parkBeside(world, planet, 30);
      scanPlanet(world);
      collectSample(world);
      if (world.phase === 'over') break;
    }
    flySteps(world, emptyInput(), 0.5);
    world.time = 187.4;
    return world;
  }

  return world;
}
