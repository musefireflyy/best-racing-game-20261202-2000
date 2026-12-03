// Every pixel: the dunes, the mesa, the asphalt, the cars, and the interface —
// lap, position, time, best lap, speed, boost meter, combo and score, minimap.
// Flat colours only, so the game paints the same with any 2D context.
import { COLOURS, LAPS, PLAYER_CARS, TRACK_WIDTH, VIEW } from './config.js';
import { between } from './rng.js';
import { noseSpeed } from './driving.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_RACE = 'race';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_RESULTS = 'results';

/** A time in seconds as m:ss.cc. */
export function fmtTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function kmh(car) {
  return Math.round(Math.abs(noseSpeed(car)) * 0.55);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

/** Seeded scenery for the circuit: dunes, rocks, dry tufts and the red mesa. */
export function buildScenery(circuit, rng) {
  const dunes = [];
  for (let i = 0; i < 26; i += 1) {
    dunes.push({
      x: between(rng, 60, 2540),
      y: between(rng, 60, 1540),
      rx: between(rng, 90, 260),
      ry: between(rng, 40, 110),
    });
  }
  const rocks = [];
  for (let i = 0; i < 40; i += 1) {
    rocks.push({ x: between(rng, 40, 2560), y: between(rng, 40, 1560), r: between(rng, 4, 12) });
  }
  const tufts = [];
  for (let i = 0; i < 90; i += 1) {
    tufts.push({ x: between(rng, 40, 2560), y: between(rng, 40, 1560), r: between(rng, 2, 4) });
  }
  return { dunes, rocks, tufts, mesa: { x: 1350, y: 830, rx: 330, ry: 200 } };
}

/** The title screen's car cards, in canvas pixels — shared with the click picker. */
const CARDS = { w: 300, h: 150, gap: 24, y: 300 };

/** Which car card (0-2) a click at (x, y) lands on, or -1. */
export function pickCarCard(x, y) {
  const x0 = VIEW.width / 2 - (CARDS.w * 3 + CARDS.gap * 2) / 2;
  if (y < CARDS.y || y > CARDS.y + CARDS.h) return -1;
  for (let i = 0; i < PLAYER_CARS.length; i += 1) {
    const cx = x0 + i * (CARDS.w + CARDS.gap);
    if (x >= cx && x <= cx + CARDS.w) return i;
  }
  return -1;
}

export function createPainter(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function panel(x, y, w, h) {
    ctx.fillStyle = COLOURS.hud;
    rr(ctx, x, y, w, h, 12);
    ctx.fill();
  }

  function text(str, x, y, size, colour, align = 'left', weight = 'bold') {
    ctx.fillStyle = colour;
    ctx.font = `${weight} ${size}px system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function drawWorld(state) {
    const race = state;
    const circuit = race.circuit;
    const cam = race.camera;
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2;
    ctx.setTransform(cam.zoom, 0, 0, cam.zoom, cx - cam.x * cam.zoom, cy - cam.y * cam.zoom);

    // Sand everywhere, then the dunes and the mesa in the infield.
    ctx.fillStyle = COLOURS.sand;
    ctx.fillRect(cam.x - VIEW.width / cam.zoom, cam.y - VIEW.height / cam.zoom, (VIEW.width * 2) / cam.zoom, (VIEW.height * 2) / cam.zoom);
    for (const d of race.scenery.dunes) {
      ctx.fillStyle = COLOURS.sandDark;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const mesa = race.scenery.mesa;
    ctx.fillStyle = COLOURS.mesaDark;
    ctx.beginPath();
    ctx.ellipse(mesa.x, mesa.y, mesa.rx, mesa.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.mesa;
    ctx.beginPath();
    ctx.ellipse(mesa.x, mesa.y - 14, mesa.rx * 0.86, mesa.ry * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const t of race.scenery.tufts) {
      ctx.fillStyle = COLOURS.dune;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const r of race.scenery.rocks) {
      ctx.fillStyle = '#8a6a44';
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // The asphalt: a pale edge under a dark band, traced along the centreline.
    const pts = circuit.points;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.strokeStyle = COLOURS.asphaltEdge;
    ctx.lineWidth = TRACK_WIDTH + 6;
    ctx.stroke();
    ctx.strokeStyle = COLOURS.asphalt;
    ctx.lineWidth = TRACK_WIDTH;
    ctx.stroke();

    // Kerbs on the tight corners: alternating red and white ticks on both edges.
    for (let i = 0; i < pts.length; i += 3) {
      const p = pts[i];
      if (Math.abs(p.bend) < 0.0035) continue;
      const nx = -Math.sin(p.heading);
      const ny = Math.cos(p.heading);
      const tick = Math.floor(i / 3) % 2 === 0 ? COLOURS.kerbRed : COLOURS.kerbWhite;
      ctx.fillStyle = tick;
      for (const side of [-1, 1]) {
        const ex = p.x + nx * side * (TRACK_WIDTH / 2 - 2);
        const ey = p.y + ny * side * (TRACK_WIDTH / 2 - 2);
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(p.heading);
        ctx.fillRect(-7, -4, 14, 8);
        ctx.restore();
      }
    }

    // Direction chevrons along the centreline, every stretch or so.
    ctx.fillStyle = 'rgba(245, 239, 224, 0.5)';
    for (let i = 0; i < pts.length; i += 46) {
      const p = pts[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.heading);
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-8, -10);
      ctx.lineTo(-8, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // The start/finish line: a chequered band across the asphalt at s = 0.
    const line = pts[0];
    const lx = -Math.sin(line.heading);
    const ly = Math.cos(line.heading);
    const cell = TRACK_WIDTH / 8;
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#111111' : '#f5f5f5';
        const ox = lx * (-TRACK_WIDTH / 2 + col * cell);
        const oy = ly * (-TRACK_WIDTH / 2 + col * cell);
        ctx.save();
        ctx.translate(line.x + ox, line.y + oy);
        ctx.rotate(line.heading);
        ctx.fillRect(-6 + row * 12, -cell / 2, 12, cell);
        ctx.restore();
      }
    }

    // Skid marks, then dust, then the cars.
    for (const m of race.skids) {
      ctx.strokeStyle = `rgba(20, 16, 12, ${m.a})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(m.x1, m.y1);
      ctx.lineTo(m.x2, m.y2);
      ctx.stroke();
    }
    for (const p of race.particles) {
      ctx.fillStyle = `rgba(232, 185, 111, ${p.a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const car of race.cars) drawCar(car, race.raceTime);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawCar(car, t) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    if (car.boosting) {
      // A deterministic flicker, so the same race time always paints the same flame.
      const flicker = 30 + 6 * Math.sin(t * 13 + car.x * 0.01);
      ctx.fillStyle = 'rgba(255, 140, 30, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-18, -7);
      ctx.lineTo(-flicker, 0);
      ctx.lineTo(-18, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(-18, -4);
      ctx.lineTo(-28, 0);
      ctx.lineTo(-18, 4);
      ctx.closePath();
      ctx.fill();
    }
    // Body: a rounded wedge with a spoiler and a nose stripe; rivals and the
    // player differ by colour and by the ring around the player's car.
    ctx.fillStyle = car.dark;
    rr(ctx, -19, -11, 38, 22, 7);
    ctx.fill();
    ctx.fillStyle = car.colour;
    rr(ctx, -17, -9, 34, 18, 6);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.fillRect(2, -8, 8, 16);
    ctx.fillStyle = '#10141c';
    ctx.fillRect(-2, -7, 7, 14);
    ctx.fillStyle = car.colour;
    ctx.fillRect(-19, -9, 4, 18);
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(car.number ?? '', -8, 0);
    ctx.restore();
  }

  function drawMinimap(state) {
    const race = state;
    const b = race.circuit.bounds;
    const box = { x: VIEW.width - 216, y: 16, w: 200, h: 132 };
    panel(box.x, box.y, box.w, box.h);
    const sx = (box.w - 24) / (b.maxX - b.minX);
    const sy = (box.h - 24) / (b.maxY - b.minY);
    const scale = Math.min(sx, sy);
    const ox = box.x + 12 + ((box.w - 24) - (b.maxX - b.minX) * scale) / 2;
    const oy = box.y + 12 + ((box.h - 24) - (b.maxY - b.minY) * scale) / 2;
    const map = (x, y) => [ox + (x - b.minX) * scale, oy + (y - b.minY) * scale];
    ctx.strokeStyle = COLOURS.asphaltEdge;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const pts = race.circuit.points;
    const [fx, fy] = map(pts[0].x, pts[0].y);
    ctx.moveTo(fx, fy);
    for (let i = 1; i < pts.length; i += 1) {
      const [px, py] = map(pts[i].x, pts[i].y);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = COLOURS.asphalt;
    ctx.lineWidth = 3;
    ctx.stroke();
    for (const car of race.cars) {
      const [px, py] = map(car.x, car.y);
      ctx.fillStyle = car.isPlayer ? '#ffffff' : car.colour;
      ctx.beginPath();
      ctx.arc(px, py, car.isPlayer ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (car.isPlayer) {
        ctx.strokeStyle = car.colour;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  function drawHud(state) {
    const race = state;
    const player = race.player;
    const order = race.order();
    const pos = order.indexOf(player) + 1;
    const boost = race.playerBoost();

    // Top-left: lap, position, time, best lap.
    panel(16, 16, 250, 132);
    text(`LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 32, 48, 26, COLOURS.hudText);
    text(ordinal(pos), 32, 88, 34, '#ffd23e');
    text(`TIME ${fmtTime(race.raceTime)}`, 32, 116, 18, COLOURS.hudText, 'left', 'normal');
    text(`BEST ${fmtTime(player.bestLap)}`, 32, 140, 18, COLOURS.hudText, 'left', 'normal');

    drawMinimap(state);

    // Bottom-left: speed, big and readable at a glance.
    panel(16, VIEW.height - 96, 210, 80);
    text(`${kmh(player)}`, 32, VIEW.height - 38, 44, COLOURS.hudText);
    text('km/h', 118, VIEW.height - 38, 18, COLOURS.hudText, 'left', 'normal');
    if (player.wrongWay > 0.5) {
      text('WRONG WAY', VIEW.width / 2, 96, 30, '#ff5a5a', 'center');
    }

    // Bottom-right: boost meter, then score and combo above it.
    const bw = 260;
    const bx = VIEW.width - bw - 16;
    const by = VIEW.height - 96;
    panel(bx, by - 56, bw, 136);
    text(`SCORE ${race.score.points}`, bx + 16, by - 28, 20, COLOURS.hudText);
    text(`COMBO x${race.score.multiplier.toFixed(1)}`, bx + bw - 16, by - 28, 20, '#ffb020', 'right');
    const full = boost.meter >= 100;
    text(full ? 'BOOST READY — SHIFT' : 'BOOST', bx + 16, by + 2, 16, full ? COLOURS.boostFull : COLOURS.hudText);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, bx + 16, by + 10, bw - 32, 18, 9);
    ctx.fill();
    ctx.fillStyle = full ? COLOURS.boostFull : COLOURS.boost;
    if (boost.meter > 0) {
      rr(ctx, bx + 16, by + 10, Math.max(18, (bw - 32) * (boost.meter / 100)), 18, 9);
      ctx.fill();
    }
    text('Drift to charge — Shift to spend', bx + 16, by + 52, 14, COLOURS.hudText, 'left', 'normal');
  }

  function drawTitle(state) {
    const race = state;
    const selected = state.selected ?? 0;
    const best = state.best ?? null;
    ctx.fillStyle = 'rgba(12, 8, 16, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text('DRIFTLINE GP', VIEW.width / 2, 130, 72, '#ffd23e', 'center');
    text('Sunspire Dunes Circuit — drift the hairpins, charge the boost, chain clean laps', VIEW.width / 2, 176, 22, COLOURS.hudText, 'center', 'normal');
    const x0 = VIEW.width / 2 - (CARDS.w * 3 + CARDS.gap * 2) / 2;
    PLAYER_CARS.forEach((car, i) => {
      const x = x0 + i * (CARDS.w + CARDS.gap);
      const y = CARDS.y;
      panel(x, y, CARDS.w, CARDS.h);
      if (i === selected) {
        ctx.strokeStyle = '#ffd23e';
        ctx.lineWidth = 3;
        rr(ctx, x, y, CARDS.w, CARDS.h, 12);
        ctx.stroke();
      }
      ctx.fillStyle = car.colour;
      rr(ctx, x + 20, y + 22, 52, 26, 8);
      ctx.fill();
      text(`${i + 1}. ${car.name}`, x + 88, y + 44, 22, COLOURS.hudText);
      text(car.blurb, x + 20, y + 82, 15, COLOURS.hudText, 'left', 'normal');
      text(`Top ${car.topSpeed} · Accel ${car.accel} · Grip ${car.grip.toFixed(2)}`, x + 20, y + 112, 15, COLOURS.hudText, 'left', 'normal');
      if (i === selected) text('SELECTED', x + CARDS.w - 20, y + 44, 14, '#ffd23e', 'right');
    });
    text('Press SPACE or click to race — Arrows / WASD to drive, SHIFT to boost, P to pause, R to restart', VIEW.width / 2, 520, 18, COLOURS.hudText, 'center', 'normal');
    text('Drift to charge the boost. Clean laps bank a bonus and keep your combo alive.', VIEW.width / 2, 552, 18, COLOURS.hudText, 'center', 'normal');
    if (best !== null) text(`Best race: ${fmtTime(best)}`, VIEW.width / 2, 596, 18, '#ffd23e', 'center', 'normal');
    text('3 laps · 4 cars · rivals get faster every lap', VIEW.width / 2, 640, 16, COLOURS.hudText, 'center', 'normal');
    void race;
  }

  function drawCountdown(state) {
    const race = state;
    const n = Math.ceil(race.countdownT);
    drawHud(state);
    ctx.fillStyle = 'rgba(12, 8, 16, 0.35)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(n > 0 ? String(n) : 'GO!', VIEW.width / 2, VIEW.height / 2 + 40, 150, n > 0 ? '#ffd23e' : '#7ee787', 'center');
    text('Get ready…', VIEW.width / 2, VIEW.height / 2 + 110, 24, COLOURS.hudText, 'center', 'normal');
  }

  function drawResults(state) {
    const race = state;
    const player = race.player;
    const order = race.order();
    const pos = order.indexOf(player) + 1;
    const score = race.score;
    ctx.fillStyle = 'rgba(12, 8, 16, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 280, 100, 560, 540);
    text(`FINISHED — ${ordinal(pos)}`, VIEW.width / 2, 164, 40, '#ffd23e', 'center');
    text(`Total time  ${fmtTime(player.finishTime)}`, VIEW.width / 2, 214, 22, COLOURS.hudText, 'center', 'normal');
    text(`Best lap  ${fmtTime(player.bestLap)}`, VIEW.width / 2, 246, 22, COLOURS.hudText, 'center', 'normal');
    text(`SCORE  ${score.points}`, VIEW.width / 2, 296, 30, '#ffb020', 'center');
    text(`Drift points  ${score.driftPoints}`, VIEW.width / 2, 336, 19, COLOURS.hudText, 'center', 'normal');
    text(`Clean-lap bonus  ${score.bonusPoints}  (${score.cleanLaps} clean lap${score.cleanLaps === 1 ? '' : 's'})`, VIEW.width / 2, 366, 19, COLOURS.hudText, 'center', 'normal');
    text(`Best combo  x${score.bestMultiplier.toFixed(1)}`, VIEW.width / 2, 396, 19, COLOURS.hudText, 'center', 'normal');
    text('STANDINGS', VIEW.width / 2, 436, 16, '#ffd23e', 'center');
    order.forEach((car, i) => {
      text(`${ordinal(i + 1)}   ${car.name}   ${fmtTime(car.finishTime)}`, VIEW.width / 2, 468 + i * 28, 18, car.isPlayer ? '#ffffff' : COLOURS.hudText, 'center', 'normal');
    });
    text('Press R to race again', VIEW.width / 2, 606, 18, COLOURS.hudText, 'center', 'normal');
  }

  return {
    draw(state, screen) {
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = COLOURS.sand;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      drawWorld(state);
      if (screen === SCREEN_TITLE) drawTitle(state);
      else if (screen === SCREEN_COUNTDOWN) drawCountdown(state);
      else if (screen === SCREEN_RACE) drawHud(state);
      else if (screen === SCREEN_PAUSED) {
        drawHud(state);
        ctx.fillStyle = 'rgba(12, 8, 16, 0.5)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        text('PAUSED', VIEW.width / 2, VIEW.height / 2, 64, COLOURS.hudText, 'center');
        text('P to resume · R to restart', VIEW.width / 2, VIEW.height / 2 + 48, 20, COLOURS.hudText, 'center', 'normal');
      } else if (screen === SCREEN_RESULTS) drawResults(state);
    },
  };
}
