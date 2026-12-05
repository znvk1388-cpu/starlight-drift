// STARLIGHT DRIFT — all Canvas drawing: deep-space sky, the survey chart,
// planets, the survey ship, the HUD, the discovery log, and the title and
// voyage-end screens. Every pixel is drawn in code; no images are loaded.
import { CANVAS, PALETTE, RULES, SHIP } from './config.js';

const W = CANVAS.width;
const H = CANVAS.height;
const LOG_X = 972;
const LOG_W = 278;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PALETTE.spaceTop);
  sky.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  for (const n of world.nebulas) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.hue + '55');
    g.addColorStop(1, n.hue + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(world.time * 1.5 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, world, p, showLabel = true) {
  const glow = ctx.createRadialGradient(p.x, p.y, p.r * 0.4, p.x, p.y, p.r * 2.1);
  glow.addColorStop(0, p.glow + '44');
  glow.addColorStop(1, p.glow + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  if (p.ring) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(255, 214, 130, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.85, p.r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const body = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  body.addColorStop(0, p.glow);
  body.addColorStop(0.55, p.color);
  body.addColorStop(1, '#0a0e24');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();

  // Surface bands make each world read as a place, not a flat disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(p.x - p.r, p.y - p.r * 0.45, p.r * 2, p.r * 0.22);
  ctx.fillRect(p.x - p.r, p.y + p.r * 0.25, p.r * 2, p.r * 0.16);
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(p.x + p.r * 0.4, p.y + p.r * 0.3, p.r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = p.collected ? PALETTE.good : p.scanned ? PALETTE.cyan : 'rgba(238, 242, 255, 0.5)';
  ctx.lineWidth = p.collected ? 3 : 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2);
  ctx.stroke();

  if (!showLabel) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(p.name, p.x, p.y - p.r - 26);
  ctx.font = '15px sans-serif';
  if (p.collected) {
    ctx.fillStyle = PALETTE.good;
    ctx.fillText('✓ SAMPLE SECURED', p.x, p.y - p.r - 8);
  } else if (p.scanned) {
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(`sample ${p.value} pts — dock to collect`, p.x, p.y - p.r - 8);
  } else {
    ctx.fillStyle = PALETTE.inkDim;
    ctx.fillText('unscanned — fly close, press E', p.x, p.y - p.r - 8);
  }
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#8a7f74';
  ctx.strokeStyle = '#5d5348';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-a.r, -a.r * 0.3);
  ctx.lineTo(-a.r * 0.4, -a.r);
  ctx.lineTo(a.r * 0.6, -a.r * 0.7);
  ctx.lineTo(a.r, 0);
  ctx.lineTo(a.r * 0.5, a.r * 0.8);
  ctx.lineTo(-a.r * 0.3, a.r);
  ctx.lineTo(-a.r * 0.9, a.r * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6b6156';
  ctx.beginPath();
  ctx.arc(-a.r * 0.25, -a.r * 0.15, a.r * 0.28, 0, Math.PI * 2);
  ctx.arc(a.r * 0.35, a.r * 0.35, a.r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, world, thrusting) {
  const s = world.ship;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  if (thrusting) {
    const flame = ctx.createLinearGradient(-SHIP.tail, 0, -SHIP.tail - 26, 0);
    flame.addColorStop(0, 'rgba(255, 180, 84, 0.95)');
    flame.addColorStop(1, 'rgba(255, 107, 107, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-SHIP.tail, -6);
    ctx.lineTo(-SHIP.tail - 26, 0);
    ctx.lineTo(-SHIP.tail, 6);
    ctx.closePath();
    ctx.fill();
  }
  const hull = ctx.createLinearGradient(0, -SHIP.wing, 0, SHIP.wing);
  hull.addColorStop(0, '#dfe8ff');
  hull.addColorStop(0.5, '#8fa8e8');
  hull.addColorStop(1, '#4a5fa8');
  ctx.fillStyle = hull;
  ctx.strokeStyle = '#eef2ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(SHIP.nose, 0);
  ctx.lineTo(-SHIP.tail + 4, -SHIP.wing);
  ctx.lineTo(-SHIP.tail, -4);
  ctx.lineTo(-SHIP.tail, 4);
  ctx.lineTo(-SHIP.tail + 4, SHIP.wing);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (world.target) {
    ctx.save();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(world.target.x, world.target.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(world.target.x - 18, world.target.y);
    ctx.lineTo(world.target.x + 18, world.target.y);
    ctx.moveTo(world.target.x, world.target.y - 18);
    ctx.lineTo(world.target.x, world.target.y + 18);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 2, y + 2, Math.max(4, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4, 4);
  ctx.fill();
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(label, x, y - 7);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 7);
  ctx.textAlign = 'left';
}

function drawHud(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, W, 80);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 80, W, 2);

  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('STARLIGHT DRIFT', 24, 34);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = PALETTE.inkDim;
  ctx.fillText('survey chart — seed ' + world.seed, 24, 58);

  drawBar(ctx, 330, 42, 190, 16, world.ship.fuel / 100, PALETTE.fuel, 'FUEL', Math.round(world.ship.fuel) + '');
  drawBar(ctx, 550, 42, 190, 16, world.ship.hull / 100, world.ship.hull < 30 ? PALETTE.danger : PALETTE.hull, 'HULL', Math.round(world.ship.hull) + '');

  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('SCORE ' + world.score, 780, 36);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`SAMPLES ${world.samples}/${RULES.planetCount}`, 780, 62);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '15px sans-serif';
  const mins = Math.floor(world.time / 60);
  const secs = Math.floor(world.time % 60).toString().padStart(2, '0');
  ctx.fillText(`TIME ${mins}:${secs}`, 1080, 36);
  ctx.fillText(`SCANS ${world.scans}   HITS ${world.hits}`, 1080, 62);
}

function drawLogPanel(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, LOG_X, 92, LOG_W, H - 104, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, LOG_X, 92, LOG_W, H - 104, 10);
  ctx.stroke();

  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('DISCOVERY LOG', LOG_X + 16, 124);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(LOG_X + 16, 134, LOG_W - 32, 2);

  ctx.font = '15px sans-serif';
  let y = 160;
  const recent = world.log.slice(-RULES.logLines);
  if (recent.length === 0) {
    ctx.fillStyle = PALETTE.inkDim;
    ctx.fillText('No discoveries yet.', LOG_X + 16, y);
    ctx.fillText('Fly to a planet and', LOG_X + 16, y + 22);
    ctx.fillText('press E to scan it.', LOG_X + 16, y + 44);
  }
  for (const entry of recent) {
    const mins = Math.floor(entry.time / 60);
    const secs = Math.floor(entry.time % 60).toString().padStart(2, '0');
    wrapText(ctx, entry.text, LOG_X + 16, y, LOG_W - 32, 20, PALETTE.ink);
    y += 20 * Math.max(1, Math.ceil(ctx.measureText(entry.text).width / (LOG_W - 32)));
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = '12px sans-serif';
    ctx.fillText(`${mins}:${secs}`, LOG_X + 16, y - 2);
    ctx.font = '15px sans-serif';
    y += 12;
  }

  const hintY = H - 150;
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(LOG_X + 16, hintY, LOG_W - 32, 2);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('HOW TO FLY', LOG_X + 16, hintY + 24);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = PALETTE.inkDim;
  const hints = [
    'WASD / arrows — thrust',
    'Click chart — autopilot',
    'E near a planet — scan',
    'Dock scanned world — collect',
    'Avoid the asteroids!',
  ];
  hints.forEach((h, i) => ctx.fillText(h, LOG_X + 16, hintY + 48 + i * 20));
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, color) {
  ctx.fillStyle = color;
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const b = world.banner;
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px sans-serif';
  const w = ctx.measureText(b.text).width + 64;
  const x = (W - w) / 2;
  const y = 104;
  ctx.fillStyle = 'rgba(8, 12, 34, 0.88)';
  roundRect(ctx, x, y, w, b.sub ? 84 : 56, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, b.sub ? 84 : 56, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(b.text, W / 2, y + 36);
  if (b.sub) {
    ctx.font = '17px sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(b.sub, W / 2, y + 64);
  }
  ctx.textAlign = 'left';
}

function drawScanRing(ctx, world) {
  const s = world.ship;
  ctx.save();
  ctx.strokeStyle = 'rgba(94, 230, 216, 0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(s.x, s.y, RULES.scanRange, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.font = '15px sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'center';
  ctx.fillText('SCAN RANGE', s.x, s.y - RULES.scanRange - 6);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world) {
  drawSky(ctx, world);
  // Decorative worlds only: no labels, so nothing fights the title text.
  for (const p of world.planets.slice(0, 4)) drawPlanet(ctx, world, p, false);
  ctx.fillStyle = 'rgba(6, 9, 28, 0.55)';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('STARLIGHT DRIFT', W / 2, 250);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('星光漂流 · A DEEP-SPACE SURVEY VOYAGE', W / 2, 300);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Pilot a survey ship across a living star chart. Scan eight original worlds,', W / 2, 360);
  ctx.fillText('dock to collect their samples, and mind your fuel — the asteroids do not.', W / 2, 390);

  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, W / 2 - 330, 430, 660, 150, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, W / 2 - 330, 430, 660, 150, 12);
  ctx.stroke();
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('HOW TO PLAY', W / 2, 462);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('WASD / arrow keys — thrust      Click chart — autopilot', W / 2, 496);
  ctx.fillText('E near a planet — scan it      Dock a scanned world — collect', W / 2, 526);
  ctx.fillText('Fuel burns while you thrust. Hull breaks on asteroids.', W / 2, 556);

  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = PALETTE.good;
  const blink = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', W / 2, 650);
  ctx.globalAlpha = 1;
  ctx.font = '16px sans-serif';
  ctx.fillStyle = PALETTE.inkDim;
  ctx.fillText('8 worlds to survey · 8 samples to bring home · one tank of fuel', W / 2, 690);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world) {
  const reasonText = {
    complete: 'VOYAGE COMPLETE',
    stranded: 'OUT OF FUEL',
    destroyed: 'SHIP LOST',
  }[world.endReason] || 'VOYAGE OVER';
  const reasonColor = world.endReason === 'complete' ? PALETTE.good : PALETTE.danger;

  ctx.fillStyle = 'rgba(6, 9, 28, 0.72)';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, W / 2 - 330, 130, 660, 540, 14);
  ctx.fill();
  ctx.strokeStyle = reasonColor;
  ctx.lineWidth = 3;
  roundRect(ctx, W / 2 - 330, 130, 660, 540, 14);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillStyle = reasonColor;
  ctx.fillText(reasonText, W / 2, 210);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = PALETTE.ink;
  const verdict = world.endReason === 'complete'
    ? 'Every sample is aboard. The chart is fully surveyed.'
    : world.endReason === 'stranded'
      ? 'The drift ends where the fuel ran out.'
      : 'The hull gave way under the asteroid storm.';
  ctx.fillText(verdict, W / 2, 248);

  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(`FINAL SCORE  ${world.score}`, W / 2, 320);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`Samples collected   ${world.samples} / ${RULES.planetCount}`, W / 2, 362);
  ctx.fillText(`Planets scanned   ${world.scans} / ${RULES.planetCount}`, W / 2, 396);
  ctx.fillText(`Asteroid hits   ${world.hits}`, W / 2, 430);
  ctx.fillText(`Distance flown   ${Math.round(world.distance)} px`, W / 2, 464);
  ctx.fillText(`Fuel left   ${Math.round(world.ship.fuel)}     Hull left   ${Math.round(world.ship.hull)}`, W / 2, 498);

  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(W / 2 - 270, 522, 540, 2);
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('VOYAGE LOG', W / 2, 552);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = PALETTE.inkDim;
  const tail = world.log.slice(-3);
  tail.forEach((entry, i) => ctx.fillText(entry.text, W / 2, 580 + i * 26));

  const blink = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = blink;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = PALETTE.good;
  ctx.fillText('PRESS R TO FLY AGAIN', W / 2, 660);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// The one entry point: paint the whole frame for the world's current phase.
export function drawWorld(ctx, world, thrusting) {
  ctx.clearRect(0, 0, W, H);
  if (world.phase === 'title') {
    drawTitle(ctx, world);
    return;
  }
  drawSky(ctx, world);
  for (const p of world.planets) drawPlanet(ctx, world, p);
  for (const a of world.asteroids) drawAsteroid(ctx, a);
  drawScanRing(ctx, world);
  drawShip(ctx, world, thrusting);
  drawHud(ctx, world);
  drawLogPanel(ctx, world);
  // The end screen carries its own panel; no banner behind it.
  if (world.phase !== 'over') drawBanner(ctx, world);
  if (world.phase === 'over') drawEnd(ctx, world);
}
