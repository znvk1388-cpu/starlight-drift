// STARLIGHT DRIFT — configuration: canvas size, palette, physics and the
// survey chart's planets. One place for every number the other modules use,
// so tuning the game never means hunting through render or world code.
export const CANVAS = { width: 1280, height: 800 };

export const PALETTE = {
  spaceTop: '#0b1030',
  spaceBottom: '#1a0f38',
  panel: 'rgba(10, 16, 44, 0.82)',
  panelEdge: '#3d4a7a',
  amber: '#ffb454',
  amberDim: '#c98a3a',
  cyan: '#5ee6d8',
  cyanDim: '#2f8f86',
  ink: '#eef2ff',
  inkDim: '#9aa7d6',
  danger: '#ff6b6b',
  good: '#7dff9e',
  fuel: '#ffb454',
  hull: '#5ee6d8',
};

export const PHYSICS = {
  thrustAccel: 260, // px/s^2 while a thruster key is held
  maxSpeed: 320, // px/s
  drag: 0.55, // velocity retained per second when coasting
  fuelDrain: 7.5, // fuel units per second of thrust
  fuelStart: 100,
  hullStart: 100,
  asteroidDamage: 14,
  collisionCooldown: 1.2, // seconds of grace after a hit
  autopilotAccel: 200,
  autopilotArrive: 26, // px from target where autopilot cuts thrust
};

export const RULES = {
  scanRange: 150, // px from a planet's centre to scan it
  dockRange: 34, // extra px beyond a planet's radius to dock and collect
  planetCount: 8,
  asteroidCount: 11,
  starCount: 220,
  nebulaCount: 5,
  logLines: 6,
  bannerSeconds: 3.2,
};

// The survey chart: eight original worlds, each with a kind, a look and a
// sample value that rewards flying further from the launch point.
export const PLANETS = [
  { name: 'EMBERFALL', kind: 'volcanic', color: '#e2574c', glow: '#ff9a3d', value: 120 },
  { name: 'TIDEPOOL', kind: 'ocean', color: '#3d9be9', glow: '#7fd4ff', value: 140 },
  { name: 'FROSTHOLLOW', kind: 'ice', color: '#bfe9ff', glow: '#ffffff', value: 150 },
  { name: 'VERDANT', kind: 'jungle', color: '#5ec96e', glow: '#a5f2b0', value: 170 },
  { name: 'GILDED RING', kind: 'ringed gas giant', color: '#e8b64c', glow: '#ffe08a', value: 200 },
  { name: 'SHARDLIGHT', kind: 'crystal', color: '#c98df2', glow: '#e8c8ff', value: 220 },
  { name: 'DUSTVEIL', kind: 'barren', color: '#b08a6a', glow: '#d8b48f', value: 110 },
  { name: 'NOCTURNE', kind: 'dark side', color: '#5a6ee8', glow: '#9aa8ff', value: 260 },
];

export const SHIP = {
  nose: 20, // px from centre to nose tip
  wing: 13, // px half-span of the wings
  tail: 12, // px from centre to tail
};
