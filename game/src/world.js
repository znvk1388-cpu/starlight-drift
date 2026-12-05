// STARLIGHT DRIFT — the world: chart generation, ship physics, scanning,
// sample collection, asteroid collisions, fuel and hull, the discovery log
// and the end of a voyage. Every rule the screenshots show lives here.
import { CANVAS, PHYSICS, RULES, PLANETS } from './config.js';
import { createRandom } from './random.js';

const CHART = { left: 30, top: 92, right: CANVAS.width - 320, bottom: CANVAS.height - 30 };
const LAUNCH = { x: 150, y: 400 };

export function createWorld(seed) {
  const rng = createRandom(seed);

  const stars = [];
  for (let i = 0; i < RULES.starCount; i++) {
    stars.push({
      x: rng.range(0, CANVAS.width),
      y: rng.range(0, CANVAS.height),
      r: rng.range(0.6, 2.2),
      twinkle: rng.range(0, Math.PI * 2),
      warm: rng.next() < 0.25,
    });
  }
  const nebulas = [];
  for (let i = 0; i < RULES.nebulaCount; i++) {
    nebulas.push({
      x: rng.range(80, CANVAS.width - 80),
      y: rng.range(80, CANVAS.height - 80),
      r: rng.range(150, 320),
      hue: rng.pick(['#27408f', '#5a2a7a', '#1f5f6e', '#7a2a4d']),
    });
  }

  const planets = [];
  const placed = [];
  for (let i = 0; i < RULES.planetCount; i++) {
    const def = PLANETS[i];
    let x = 0;
    let y = 0;
    let ok = false;
    let tries = 0;
    while (!ok && tries < 200) {
      tries++;
      x = rng.range(CHART.left + 180, CHART.right - 40);
      y = rng.range(CHART.top + 60, CHART.bottom - 60);
      ok = placed.every((p) => Math.hypot(p.x - x, p.y - y) > 170)
        && Math.hypot(x - LAUNCH.x, y - LAUNCH.y) > 150;
    }
    placed.push({ x, y });
    planets.push({
      name: def.name,
      kind: def.kind,
      color: def.color,
      glow: def.glow,
      value: def.value,
      x,
      y,
      r: rng.range(26, 44),
      ring: def.name === 'GILDED RING',
      scanned: false,
      collected: false,
      spin: rng.range(0, Math.PI * 2),
    });
  }

  const asteroids = [];
  for (let i = 0; i < RULES.asteroidCount; i++) {
    asteroids.push({
      x: rng.range(CHART.left + 60, CHART.right - 20),
      y: rng.range(CHART.top + 30, CHART.bottom - 20),
      vx: rng.range(-26, 26),
      vy: rng.range(-18, 18),
      r: rng.range(9, 20),
      rot: rng.range(0, Math.PI * 2),
      spin: rng.range(-0.6, 0.6),
    });
  }

  return {
    seed,
    phase: 'title',
    time: 0,
    ship: { x: LAUNCH.x, y: LAUNCH.y, vx: 0, vy: 0, angle: 0, fuel: PHYSICS.fuelStart, hull: PHYSICS.hullStart },
    planets,
    asteroids,
    stars,
    nebulas,
    samples: 0,
    score: 0,
    log: [],
    banner: null,
    target: null,
    endReason: null,
    collisionTimer: 0,
    distance: 0,
    scans: 0,
    hits: 0,
  };
}

export function addLog(world, text) {
  world.log.push({ time: world.time, text });
  if (world.log.length > 24) world.log.shift();
}

export function setBanner(world, text, sub) {
  world.banner = { text, sub: sub || '', until: world.time + RULES.bannerSeconds };
}

export function startVoyage(world) {
  world.phase = 'play';
  world.time = 0;
  world.score = 0;
  world.samples = 0;
  world.scans = 0;
  world.hits = 0;
  world.distance = 0;
  world.endReason = null;
  world.target = null;
  world.log = [];
  world.ship.x = LAUNCH.x;
  world.ship.y = LAUNCH.y;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = 0;
  world.ship.fuel = PHYSICS.fuelStart;
  world.ship.hull = PHYSICS.hullStart;
  for (const p of world.planets) {
    p.scanned = false;
    p.collected = false;
  }
  addLog(world, 'Voyage started — survey the chart, collect 8 samples.');
  setBanner(world, 'SURVEY BEGUN', 'Scan planets with E — dock to collect samples');
}

export function nearestPlanet(world, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best ? { planet: best, dist: bestDist } : null;
}

// Reveal a planet's sample value when the ship is close enough. Returns the
// planet scanned, or null when nothing is in scan range.
export function scanPlanet(world) {
  if (world.phase !== 'play') return null;
  const found = nearestPlanet(world, RULES.scanRange);
  if (!found) return null;
  const p = found.planet;
  if (p.scanned) return null;
  p.scanned = true;
  world.scans++;
  world.score += 25;
  addLog(world, `Scanned ${p.name} — ${p.kind}, sample worth ${p.value}.`);
  setBanner(world, `DISCOVERY: ${p.name}`, `${p.kind} world — sample value ${p.value} — dock to collect`);
  return p;
}

// Dock with a scanned planet and take its sample. Returns the planet, or
// null when the ship is not docked with a scanned, uncollected planet.
export function collectSample(world) {
  if (world.phase !== 'play') return null;
  for (const p of world.planets) {
    if (!p.scanned || p.collected) continue;
    const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y);
    if (d <= p.r + RULES.dockRange) {
      p.collected = true;
      world.samples++;
      world.score += p.value;
      addLog(world, `Sample secured on ${p.name} — +${p.value} pts.`);
      setBanner(world, `SAMPLE SECURED: ${p.name}`, `+${p.value} pts — ${world.samples} of ${RULES.planetCount} samples`);
      if (world.samples >= RULES.planetCount) endVoyage(world, 'complete');
      return p;
    }
  }
  return null;
}

export function endVoyage(world, reason) {
  if (world.phase !== 'play') return;
  world.phase = 'over';
  world.endReason = reason;
  if (reason === 'complete') {
    world.score += 150;
    addLog(world, `Voyage complete — all ${RULES.planetCount} samples aboard. +150 bonus.`);
    setBanner(world, 'VOYAGE COMPLETE', 'Every sample secured');
  } else if (reason === 'stranded') {
    addLog(world, 'Fuel exhausted — the drift ends here.');
  } else if (reason === 'destroyed') {
    addLog(world, 'Hull breached — the ship is lost.');
  }
}

function applyThrust(world, dirX, dirY, dt) {
  const ship = world.ship;
  if (ship.fuel <= 0) return false;
  const len = Math.hypot(dirX, dirY);
  if (len < 0.01) return false;
  const ax = (dirX / len) * PHYSICS.thrustAccel;
  const ay = (dirY / len) * PHYSICS.thrustAccel;
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > PHYSICS.maxSpeed) {
    ship.vx = (ship.vx / speed) * PHYSICS.maxSpeed;
    ship.vy = (ship.vy / speed) * PHYSICS.maxSpeed;
  }
  ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.fuel = Math.max(0, ship.fuel - PHYSICS.fuelDrain * dt);
  return true;
}

function steerAutopilot(world, dt) {
  const ship = world.ship;
  const t = world.target;
  if (!t) return;
  const dx = t.x - ship.x;
  const dy = t.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < PHYSICS.autopilotArrive) {
    world.target = null;
    return;
  }
  applyThrust(world, dx, dy, dt);
}

// One simulation step. `input` carries the keys held this frame, a click
// target, and one-shot scan/collect flags the input layer sets.
export function stepWorld(world, input, dt) {
  if (world.phase !== 'play') return;
  const step = Math.min(dt, 0.05);
  world.time += step;
  const ship = world.ship;

  let dirX = 0;
  let dirY = 0;
  if (input.up) dirY -= 1;
  if (input.down) dirY += 1;
  if (input.left) dirX -= 1;
  if (input.right) dirX += 1;
  if (dirX !== 0 || dirY !== 0) {
    world.target = null;
    applyThrust(world, dirX, dirY, step);
  } else if (world.target) {
    steerAutopilot(world, step);
  }

  const beforeX = ship.x;
  const beforeY = ship.y;
  ship.x += ship.vx * step;
  ship.y += ship.vy * step;
  world.distance += Math.hypot(ship.x - beforeX, ship.y - beforeY);

  // Drag bleeds speed when no thruster fires; the drift is the feel.
  const keep = Math.pow(PHYSICS.drag, step);
  ship.vx *= keep;
  ship.vy *= keep;

  // Soft bounce off the chart edges.
  if (ship.x < CHART.left) { ship.x = CHART.left; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CHART.right) { ship.x = CHART.right; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < CHART.top) { ship.y = CHART.top; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CHART.bottom) { ship.y = CHART.bottom; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Asteroids drift and spin; a hit costs hull and knocks the ship away.
  world.collisionTimer = Math.max(0, world.collisionTimer - step);
  for (const a of world.asteroids) {
    a.x += a.vx * step;
    a.y += a.vy * step;
    a.rot += a.spin * step;
    if (a.x < CHART.left || a.x > CHART.right) a.vx *= -1;
    if (a.y < CHART.top || a.y > CHART.bottom) a.vy *= -1;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + 14 && world.collisionTimer <= 0) {
      world.collisionTimer = PHYSICS.collisionCooldown;
      ship.hull = Math.max(0, ship.hull - PHYSICS.asteroidDamage);
      world.hits++;
      const push = Math.hypot(ship.vx, ship.vy) + 120;
      const away = Math.atan2(ship.y - a.y, ship.x - a.x);
      ship.vx = Math.cos(away) * push;
      ship.vy = Math.sin(away) * push;
      addLog(world, `Asteroid strike! Hull -${PHYSICS.asteroidDamage} (${Math.round(ship.hull)} left).`);
      setBanner(world, 'HULL HIT', `Asteroid impact — hull ${Math.round(ship.hull)}`);
      if (ship.hull <= 0) {
        endVoyage(world, 'destroyed');
        return;
      }
    }
  }

  if (input.scan) scanPlanet(world);
  if (input.collect) collectSample(world);
  if (input.click) {
    const clicked = nearestPlanet(world, RULES.scanRange + 40);
    if (clicked && clicked.planet.scanned && !clicked.planet.collected) collectSample(world);
    else world.target = { x: input.click.x, y: input.click.y };
  }

  // Docking is automatic once a scanned planet is close: flying in is the
  // reward for the trip, not another button.
  collectSample(world);

  if (world.banner && world.time > world.banner.until) world.banner = null;
  if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 12) endVoyage(world, 'stranded');
}

export function emptyInput() {
  return { up: false, down: false, left: false, right: false, scan: false, collect: false, click: null };
}
