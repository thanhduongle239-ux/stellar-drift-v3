// main.js — STELLAR DRIFT: boot, the game loop, input, camera, the
// living background, collisions, the fuel economy, and win / lose.
// The game is one canvas, one loop, no network, no libraries.
(function () {
  'use strict';

  var SD = window.SD;
  var W = 1280, H = 720;

  // ---------------------------------------------------------------- boot

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '1', 10) || 1;
  var shotMode = params.get('shot') || null;

  var G = {
    state: 'title',           // title | play | map | upgrade | win | over
    world: SD.buildWorld(seed),
    ship: null,
    cam: { x: 0, y: 0 },
    input: { thrust: false, left: false, right: false, brake: false, scan: false },
    mouse: { x: 0, y: 0, active: false, lastMove: 0 },
    particles: [],
    pickups: [],
    floatTexts: [],
    logEntries: [],
    banner: null,
    res: { h3: 0, ti: 0, xc: 0 },
    credits: 40,
    scannedCount: 0,
    day: 1,
    clockSeconds: 8 * 3600,
    clockText: '08:00',
    objective: 'Scan Haven in Meridian Gate — your first world',
    waypoint: null,
    upgrades: { scanner: false, tank: false, thrusters: false, plating: false },
    scanTarget: null,
    scanBody: null,
    shake: 0,
    rank: null,
    shotMode: shotMode,
    lowFuelWarned: false,
    strandedOffered: false,
    time: 0,
    stars: null,              // parallax star layers, built once
    nebula: null,             // pre-rendered nebula tile
  };

  G.ship = SD.createShip(420, 1400);
  G.ship.x = 560;
  G.ship.y = 1400;
  G.cam.x = G.ship.x - W / 2;
  G.cam.y = G.ship.y - H / 2;

  // ------------------------------------------------------- background art

  function buildSky() {
    const rng = SD.makeRng(seed * 7919 + 13);
    const layers = [];
    const counts = [130, 90, 50];
    const sizes = [1, 1.6, 2.4];
    const alphas = [0.5, 0.75, 1];
    for (let l = 0; l < 3; l++) {
      const stars = [];
      for (let i = 0; i < counts[l]; i++) {
        stars.push({
          x: rng.range(0, W), y: rng.range(0, H),
          r: sizes[l] * rng.range(0.6, 1.3),
          a: alphas[l] * rng.range(0.5, 1),
          tint: rng.pick(['#ffffff', '#cfe3ff', '#ffe9c9', '#ffb0d8']),
        });
      }
      layers.push({ stars: stars, factor: 0.12 + l * 0.22 });
    }
    G.stars = layers;

    // One nebula tile: a few huge soft radial gradients on transparent.
    const tile = document.createElement('canvas');
    tile.width = W;
    tile.height = H;
    const tctx = tile.getContext('2d');
    const blobs = [
      { x: 0.18, y: 0.24, r: 0.55, c: '88, 60, 180' },
      { x: 0.82, y: 0.68, r: 0.6, c: '30, 90, 140' },
      { x: 0.62, y: 0.12, r: 0.42, c: '170, 70, 90' },
      { x: 0.3, y: 0.85, r: 0.5, c: '40, 120, 110' },
    ];
    for (const b of blobs) {
      const g = tctx.createRadialGradient(b.x * W, b.y * H, 0, b.x * W, b.y * H, b.r * W);
      g.addColorStop(0, 'rgba(' + b.c + ', 0.20)');
      g.addColorStop(1, 'rgba(' + b.c + ', 0)');
      tctx.fillStyle = g;
      tctx.fillRect(0, 0, W, H);
    }
    G.nebula = tile;
  }

  function drawBackground() {
    // Deep space.
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#04040f');
    g.addColorStop(0.5, '#070718');
    g.addColorStop(1, '#0a0a24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Nebula tile, drifting almost still behind everything.
    const nx = -((G.cam.x * 0.05) % W);
    const ny = -((G.cam.y * 0.05) % H);
    ctx.globalAlpha = 0.9;
    ctx.drawImage(G.nebula, nx, ny);
    ctx.drawImage(G.nebula, nx + W, ny);
    ctx.drawImage(G.nebula, nx, ny + H);
    ctx.drawImage(G.nebula, nx + W, ny + H);
    ctx.globalAlpha = 1;

    // Parallax stars, wrapped so the field never ends.
    for (const layer of G.stars) {
      const ox = (G.cam.x * layer.factor) % W;
      const oy = (G.cam.y * layer.factor) % H;
      for (const s of layer.stars) {
        let sx = s.x - ox;
        let sy = s.y - oy;
        if (sx < 0) sx += W;
        if (sy < 0) sy += H;
        ctx.globalAlpha = s.a;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- input

  var KEYMAP = {
    ArrowUp: 'thrust', KeyW: 'thrust',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowDown: 'brake', KeyS: 'brake',
    KeyE: 'scan',
  };

  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    SD.SFX.unlock();
    const mapped = KEYMAP[e.code];
    if (mapped) G.input[mapped] = true;
    if (e.code === 'Space') {
      if (G.state === 'play') SD.fireLaser(G);
    }
    if (e.code === 'Enter') {
      if (G.state === 'title') startGame();
    }
    if (e.code === 'KeyM') {
      if (G.state === 'play') G.state = 'map';
      else if (G.state === 'map') G.state = 'play';
      SD.SFX.click();
    }
    if (e.code === 'KeyU') {
      if (G.state === 'play') G.state = 'upgrade';
      else if (G.state === 'upgrade') G.state = 'play';
      SD.SFX.click();
    }
    if (e.code === 'KeyN') {
      SD.SFX.setMuted(!SD.SFX.isMuted());
    }
    if (e.code === 'KeyF') {
      if (G.state === 'play') tryRefuelOrEmergency();
    }
    if (e.code === 'KeyR') {
      if (G.state === 'win' || G.state === 'over') restart();
    }
    if (e.code === 'Digit1') buyUpgrade('scanner');
    if (e.code === 'Digit2') buyUpgrade('tank');
    if (e.code === 'Digit3') buyUpgrade('thrusters');
    if (e.code === 'Digit4') buyUpgrade('plating');
  });

  window.addEventListener('keyup', function (e) {
    const mapped = KEYMAP[e.code];
    if (mapped) G.input[mapped] = false;
  });

  canvas.addEventListener('mousemove', function (e) {
    const r = canvas.getBoundingClientRect();
    G.mouse.x = (e.clientX - r.left) * (W / r.width);
    G.mouse.y = (e.clientY - r.top) * (H / r.height);
    G.mouse.active = true;
    G.mouse.lastMove = performance.now();
  });

  canvas.addEventListener('click', function (e) {
    SD.SFX.unlock();
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (W / r.width);
    const my = (e.clientY - r.top) * (H / r.height);
    if (G.state === 'title') {
      startGame();
      return;
    }
    if (G.state === 'map') {
      // Click a system to set the waypoint.
      const mapX = 90, mapY = 100, mapW = W - 180, mapH = H - 190;
      const sx = mapW / SD.WORLD_W, sy = mapH / SD.WORLD_H;
      let best = null, bestD = 26;
      for (const s of G.world.systems) {
        const px = mapX + s.x * sx, py = mapY + s.y * sy;
        const d = Math.hypot(mx - px, my - py);
        if (d < bestD) { best = s; bestD = d; }
      }
      if (best) {
        G.waypoint = { x: best.x, y: best.y };
        G.objective = 'Waypoint: ' + best.name + ' — ' + best.note;
        SD.log(G, 'Waypoint set: ' + best.name + '.', 'info');
        SD.SFX.click();
      }
      return;
    }
    if (G.state === 'upgrade') {
      const items = ['scanner', 'tank', 'thrusters', 'plating'];
      let y = 250;
      for (const id of items) {
        if (mx >= W / 2 - 270 && mx <= W / 2 + 270 && my >= y && my <= y + 56) {
          buyUpgrade(id);
          break;
        }
        y += 66;
      }
    }
  });

  // ------------------------------------------------------------- game flow

  function startGame() {
    if (G.state !== 'title') return;
    G.state = 'play';
    SD.SFX.unlock();
    SD.SFX.click();
    SD.log(G, 'Expedition begins — chart the Vesper Reach. First stop: Haven.', 'info');
  }

  function restart() {
    const newSeed = seed + Math.floor(Math.random() * 1000) + 1;
    G.world = SD.buildWorld(newSeed);
    G.ship = SD.createShip(560, 1400);
    G.particles = [];
    G.pickups = [];
    G.floatTexts = [];
    G.logEntries = [];
    G.banner = null;
    G.res = { h3: 0, ti: 0, xc: 0 };
    G.credits = 40;
    G.scannedCount = 0;
    G.day = 1;
    G.clockSeconds = 8 * 3600;
    G.clockText = '08:00';
    G.objective = 'Scan Haven in Meridian Gate — your first world';
    G.waypoint = null;
    G.upgrades = { scanner: false, tank: false, thrusters: false, plating: false };
    G.rank = null;
    G.state = 'play';
    G.lowFuelWarned = false;
    G.strandedOffered = false;
    SD.log(G, 'Expedition begins — chart the Vesper Reach. First stop: Haven.', 'info');
  }

  var UPGRADE_COSTS = {
    scanner: { ti: 20, cr: 30 },
    tank: { ti: 15, cr: 20 },
    thrusters: { ti: 25, cr: 40 },
    plating: { ti: 20, cr: 25 },
  };

  function buyUpgrade(id) {
    if (G.state !== 'upgrade') return;
    if (G.upgrades[id]) return;
    const cost = UPGRADE_COSTS[id];
    if (G.res.ti < cost.ti || G.credits < cost.cr) {
      SD.log(G, 'Not enough for that upgrade — need ' + cost.ti + ' TI and ' + cost.cr + ' CR.', 'warn');
      return;
    }
    G.res.ti -= cost.ti;
    G.credits -= cost.cr;
    G.upgrades[id] = true;
    if (id === 'tank') { G.ship.maxFuel += 50; G.ship.fuel += 50; }
    if (id === 'plating') { G.ship.maxHull += 50; G.ship.hull += 50; }
    SD.SFX.discover();
    SD.log(G, 'Upgrade installed: ' + id + '. The Kestrel feels new.', 'gain');
  }

  /** F: refuel at a station, or burn Helium-3 when the tanks run dry. */
  function tryRefuelOrEmergency() {
    const station = nearestStation();
    if (station) {
      const need = G.ship.maxFuel - G.ship.fuel;
      if (need <= 0.5) {
        SD.log(G, 'Tanks already full.', 'info');
        return;
      }
      const cost = Math.ceil(need / 2);
      if (G.credits < cost) {
        SD.log(G, 'Refuel needs ' + cost + ' CR — you have ' + Math.floor(G.credits) + '.', 'warn');
        return;
      }
      G.credits -= cost;
      G.ship.fuel = G.ship.maxFuel;
      SD.SFX.pickup();
      SD.log(G, 'Refuelled at ' + station.name + ' — ' + cost + ' CR. Tanks full.', 'gain');
      return;
    }
    if (G.ship.fuel <= 0.5 && G.res.h3 >= 10) {
      G.res.h3 -= 10;
      G.ship.fuel = Math.min(G.ship.maxFuel, G.ship.fuel + 40);
      SD.SFX.pickup();
      SD.log(G, 'Emergency burn: 10 H3 into the tanks. +40 fuel. Fly careful.', 'warn');
      G.strandedOffered = false;
    } else if (G.ship.fuel <= 0.5) {
      SD.log(G, 'Out of fuel and no Helium-3 to burn. Call the rescue tug (T)? It costs half your credits.', 'warn');
      G.strandedOffered = true;
    }
  }

  function nearestStation() {
    for (const s of G.world.systems) {
      if (!s.station) continue;
      if (Math.hypot(G.ship.x - s.x, G.ship.y - s.y) < 150) return s;
    }
    return null;
  }

  /** T: rescue tug when stranded — half your credits for a tow and fuel. */
  window.addEventListener('keydown', function (e) {
    if (e.code === 'KeyT' && G.state === 'play' && G.ship.fuel <= 0.5 && G.res.h3 < 10) {
      const cost = Math.floor(G.credits / 2);
      G.credits -= cost;
      G.ship.fuel = 60;
      G.strandedOffered = false;
      SD.SFX.pickup();
      SD.log(G, 'Rescue tug towed you to the lane — ' + cost + ' CR, tanks at 60.', 'warn');
    }
  });

  SD.checkWin = function (Gg) {
    if (Gg.scannedCount >= SD.totalPlanets() && Gg.state === 'play') {
      Gg.state = 'win';
      Gg.rank = Gg.day <= 6 ? 'S' : Gg.day <= 8 ? 'A' : Gg.day <= 11 ? 'B' : 'C';
      SD.SFX.win();
      SD.log(Gg, 'CHART COMPLETE — the Vesper Reach, every world, on one map.', 'gain');
    }
  };

  // ------------------------------------------------------------ simulation

  function update(dt) {
    G.time += dt;
    G.world.time += dt;

    // Expedition clock: one game day is 100 real seconds.
    G.clockSeconds += dt * 864;
    if (G.clockSeconds >= 24 * 3600) {
      G.clockSeconds -= 24 * 3600;
      G.day++;
    }
    G.clockText = SD.fmtClock(G.clockSeconds);

    if (G.state === 'play') {
      SD.updateShip(G, dt);
      SD.updateScan(G, dt);
      updatePickups(dt);
      updateCollisions(dt);
      updateParticles(dt);
      updateFloatTexts(dt);
      SD.SFX.engine(G.ship.thrusting ? 1 : 0);

      // Low-fuel warning, once per dip below a quarter tank.
      if (G.ship.fuel < 25 && !G.lowFuelWarned) {
        G.lowFuelWarned = true;
        SD.SFX.lowFuel();
        SD.log(G, 'Fuel below a quarter tank. Ice asteroids and stations are your friends.', 'warn');
      }
      if (G.ship.fuel > 40) G.lowFuelWarned = false;

      // Derelict signal: entering its system reveals the mystery.
      const der = G.world.derelict;
      if (!der.found) {
        const d = Math.hypot(G.ship.x - der.x, G.ship.y - der.y);
        if (d < 520) {
          der.found = true;
          SD.log(G, 'Unknown signal — a cold hull, ' + der.systemName + '. Something is out there.', 'story');
          G.objective = 'Investigate the unknown signal in ' + der.systemName;
          SD.SFX.scanTick();
        }
      }

      // Keep the objective honest: nearest unscanned world.
      if (!der.found || der.scanned) updateObjective();

      if (G.banner) {
        G.banner.t += dt;
        if (G.banner.t >= G.banner.dur) G.banner = null;
      }
      if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 22);

      // Camera follows the ship.
      const tx = G.ship.x - W / 2;
      const ty = G.ship.y - H / 2;
      G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 5);
      G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 5);
      G.cam.x = Math.max(0, Math.min(SD.WORLD_W - W, G.cam.x));
      G.cam.y = Math.max(0, Math.min(SD.WORLD_H - H, G.cam.y));
    }

    if (G.state === 'title' && !G.shotMode) {
      // Slow drift over the home system while the title sits on top.
      G.cam.x = 420 - W / 2 + Math.sin(G.time * 0.05) * 120;
      G.cam.y = 1400 - H / 2 + Math.cos(G.time * 0.04) * 60;
    }
  }

  function updateObjective() {
    let best = null, bestD = Infinity;
    for (const s of G.world.systems) {
      for (const p of s.planets) {
        if (p.scanned) continue;
        const pos = SD.planetPos(G.world, p);
        const d = Math.hypot(pos.x - G.ship.x, pos.y - G.ship.y);
        if (d < bestD) { best = p; bestD = d; }
      }
    }
    if (best) {
      G.objective = 'Scan ' + best.name + ' in ' + best.systemName + ' — ' + (bestD / 100).toFixed(1) + ' Mm away';
    }
  }

  function updatePickups(dt) {
    const ship = G.ship;
    for (let i = G.pickups.length - 1; i >= 0; i--) {
      const p = G.pickups[i];
      p.life -= dt;
      if (p.life <= 0) { G.pickups.splice(i, 1); continue; }
      const dx = ship.x - p.x, dy = ship.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 130) {
        p.vx += (dx / d) * 320 * dt;
        p.vy += (dy / d) * 320 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      if (d < 30) {
        if (p.kind === 'h3') {
          G.res.h3 += p.amount;
          ship.fuel = Math.min(ship.maxFuel, ship.fuel + 3);
        } else if (p.kind === 'ti') G.res.ti += p.amount;
        else G.res.xc += p.amount;
        SD.SFX.pickup();
        G.pickups.splice(i, 1);
      }
    }
  }

  function updateCollisions() {
    const ship = G.ship;
    const speed = Math.hypot(ship.vx, ship.vy);
    // Asteroids.
    for (const a of G.world.asteroids) {
      const dx = ship.x - a.x, dy = ship.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.r + SD.SHIP.radius - 2;
      if (d < min && d > 0.01) {
        const nx = dx / d, ny = dy / d;
        ship.x = a.x + nx * min;
        ship.y = a.y + ny * min;
        if (speed > 70) {
          const dead = SD.damageShip(G, Math.min(18, 4 + speed * 0.06), ship.x, ship.y);
          ship.vx = nx * speed * 0.45;
          ship.vy = ny * speed * 0.45;
          if (dead) return lose();
        } else {
          ship.vx = nx * 40;
          ship.vy = ny * 40;
        }
      }
    }
    // Planets and stars.
    for (const s of G.world.systems) {
      const dx = ship.x - s.x, dy = ship.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < s.starR + SD.SHIP.radius && d > 0.01) {
        const dead = SD.damageShip(G, 20, ship.x, ship.y);
        ship.vx = (dx / d) * 180;
        ship.vy = (dy / d) * 180;
        if (dead) return lose();
      }
      for (const p of s.planets) {
        const pos = SD.planetPos(G.world, p);
        const pdx = ship.x - pos.x, pdy = ship.y - pos.y;
        const pd = Math.hypot(pdx, pdy);
        const min = p.size + SD.SHIP.radius - 2;
        if (pd < min && pd > 0.01) {
          const dead = SD.damageShip(G, Math.min(16, 6 + speed * 0.05), ship.x, ship.y);
          ship.vx = (pdx / pd) * 150;
          ship.vy = (pdy / pd) * 150;
          if (dead) return lose();
        }
      }
    }
  }

  function lose() {
    G.state = 'over';
    SD.SFX.engine(0);
    SD.SFX.lose();
    SD.log(G, 'The Kestrel broke apart. The chart keeps what you found.', 'warn');
  }

  function updateParticles(dt) {
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const p = G.particles[i];
      p.life -= dt;
      if (p.life <= 0) { G.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.995;
      p.vy *= 0.995;
    }
  }

  function updateFloatTexts(dt) {
    for (let i = G.floatTexts.length - 1; i >= 0; i--) {
      const f = G.floatTexts[i];
      f.t += dt;
      if (f.t >= f.dur) G.floatTexts.splice(i, 1);
    }
  }

  // -------------------------------------------------------------- rendering

  function render() {
    ctx.save();
    if (G.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    }
    drawBackground();

    ctx.save();
    ctx.translate(-G.cam.x, -G.cam.y);
    drawWorld();
    ctx.restore();

    // Screen-space layers: the play HUD only while flying; overlays and
    // end screens carry their own (opaque) backdrops instead.
    if (G.state === 'play') {
      SD.drawTopBar(ctx, G);
      SD.drawObjective(ctx, G);
      SD.drawLog(ctx, G);
      SD.drawMinimap(ctx, G);
      SD.drawControlsHint(ctx, G);
      SD.drawBanner(ctx, G);
      drawWaypointArrow();
    }
    if (G.state === 'title') SD.drawTitle(ctx, G, G.time);
    if (G.state === 'map') SD.drawMapOverlay(ctx, G);
    if (G.state === 'upgrade') SD.drawUpgradePanel(ctx, G);
    if (G.state === 'win' || G.state === 'over') SD.drawEndScreen(ctx, G);
    ctx.restore();
  }

  function drawWorld() {
    // Stars of each system: glow, core, and a name that reads as a place.
    // (No world labels on the title screen — it carries its own words.)
    for (const s of G.world.systems) {
      if (!inView(s.x, s.y, 260)) continue;
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.starR * 4);
      g.addColorStop(0, s.star + 'cc');
      g.addColorStop(0.35, s.star + '44');
      g.addColorStop(1, s.star + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.starR * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.starR * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.starR * 0.75, 0, Math.PI * 2);
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
      if (G.state !== 'title') {
        ctx.fillStyle = 'rgba(232, 244, 255, 0.85)';
        ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        if (labelOK(s.x - G.cam.x, s.y - s.starR - 12 - G.cam.y)) {
          ctx.fillText(s.name, s.x, s.y - s.starR - 12);
        }
      }
      if (s.station) {
        SD.drawStation(ctx, s.x + 90, s.y + 70, G.time);
        if (G.state !== 'title' && labelOK(s.x + 90 - G.cam.x, s.y + 100 - G.cam.y)) {
          ctx.fillStyle = '#7fe3a8';
          ctx.font = '11px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('◈ STATION — press F to refuel', s.x + 90, s.y + 100);
        }
      }
    }

    // Planets.
    for (const s of G.world.systems) {
      for (const p of s.planets) {
        const pos = SD.planetPos(G.world, p);
        if (!inView(pos.x, pos.y, p.size + 80)) continue;
        SD.drawPlanet(ctx, p, pos.x, pos.y, G.time);
        if (G.state !== 'title' && labelOK(pos.x - G.cam.x, pos.y - p.size - 12 - G.cam.y)) {
          ctx.fillStyle = 'rgba(232, 244, 255, 0.9)';
          ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(p.name + (p.scanned ? ' ✓' : ''), pos.x, pos.y - p.size - 12);
        }
      }
    }

    // The derelict, once its signal has been heard.
    const der = G.world.derelict;
    if (der.found && inView(der.x, der.y, 120)) {
      SD.drawDerelict(ctx, der, G.time);
      if (!der.scanned && G.state !== 'title' && labelOK(der.x - G.cam.x, der.y - 34 - G.cam.y)) {
        ctx.fillStyle = '#ffd76a';
        ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('??? UNKNOWN SIGNAL', der.x, der.y - 34);
      }
    }

    // Asteroids.
    for (const a of G.world.asteroids) {
      if (!inView(a.x, a.y, a.r + 20)) continue;
      SD.drawAsteroid(ctx, a, G.time);
    }

    // Pickups: little glowing lozenges.
    for (const p of G.pickups) {
      if (!inView(p.x, p.y, 30)) continue;
      const color = p.kind === 'h3' ? '#7fe3ff' : p.kind === 'ti' ? '#ffb454' : '#c98bff';
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(G.time * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Particles.
    for (const p of G.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The ship.
    SD.drawShip(ctx, G.ship, G.time);

    // Scan ring + the faint tether to the scan target.
    if (G.state === 'play' && G.scanTarget) {
      ctx.save();
      ctx.strokeStyle = 'rgba(127, 227, 255, 0.25)';
      ctx.setLineDash([3, 7]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(G.ship.x, G.ship.y);
      ctx.lineTo(G.scanTarget.pos.x, G.scanTarget.pos.y);
      ctx.stroke();
      ctx.restore();
      SD.drawScanRing(ctx, G, G.time);
    }

    SD.drawFloatTexts(ctx, G);
  }

  function inView(x, y, pad) {
    return x > G.cam.x - pad && x < G.cam.x + W + pad && y > G.cam.y - pad && y < G.cam.y + H + pad;
  }

  /** A world label is only drawn where it fits fully on screen. */
  function labelOK(sx, sy) {
    return sx > 90 && sx < W - 90 && sy > 24 && sy < H - 24;
  }

  /** Edge arrow pointing at the waypoint when it is off-screen. */
  function drawWaypointArrow() {
    if (!G.waypoint || G.state !== 'play') return;
    const wx = G.waypoint.x - G.cam.x;
    const wy = G.waypoint.y - G.cam.y;
    if (wx > 40 && wx < W - 40 && wy > 90 && wy < H - 40) return;
    const cx = W / 2, cy = H / 2;
    const ang = Math.atan2(wy - cy, wx - cx);
    const ax = cx + Math.cos(ang) * 300;
    const ay = cy + Math.sin(ang) * 220;
    const dist = Math.hypot(G.waypoint.x - G.ship.x, G.waypoint.y - G.ship.y) / 100;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = '#ff8a7a';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#ff8a7a';
    ctx.font = '700 12px "SF Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(dist.toFixed(1) + ' Mm', ax, ay + 26);
    ctx.restore();
  }

  // ------------------------------------------------------------------ loop

  buildSky();
  SD.log(G, 'Expedition begins — chart the Vesper Reach. First stop: Haven.', 'info');
  if (shotMode) SD.setupShot(G, shotMode);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Expose the game for debugging and for the dossier's own checks.
  window.SD_GAME = G;
})();
