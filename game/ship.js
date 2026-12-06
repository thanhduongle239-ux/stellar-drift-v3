// ship.js — the survey skiff Kestrel: inertial drift flight, fuel burn,
// collisions, the mining laser, and every particle the engine throws off.
(function () {
  'use strict';

  var SD = window.SD;

  SD.SHIP = {
    radius: 14,
    accel: 210,          // px/s^2 at full thrust
    maxSpeed: 340,
    turnRate: 3.4,       // rad/s
    brakeAccel: 260,
    fuelBurn: 5.2,       // per second at full thrust
    brakeBurn: 1.6,
    laserRange: 190,
    laserCooldown: 0.22,
  };

  SD.createShip = function (x, y) {
    return {
      x: x, y: y, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: 100, maxFuel: 100,
      hull: 100, maxHull: 100,
      thrusting: false, braking: false,
      laserTimer: 0, laserFlash: 0, laserAngle: 0,
      invuln: 0, // seconds of post-hit grace
      flame: 0, // animated flame phase 0..1
    };
  };

  /**
   * Fly the ship for one step. input: {thrust, left, right, brake}.
   * Returns nothing; mutates ship and pushes particles into G.particles.
   * Fuel is the route decision: every burn costs, and the tank is finite.
   */
  SD.updateShip = function (G, dt) {
    const ship = G.ship;
    const cfg = SD.SHIP;
    const burnMul = G.upgrades.thrusters ? 0.7 : 1;

    ship.thrusting = false;
    ship.braking = false;

    if (G.input.left) ship.angle -= cfg.turnRate * dt;
    if (G.input.right) ship.angle += cfg.turnRate * dt;

    if (G.input.thrust && ship.fuel > 0) {
      ship.thrusting = true;
      ship.vx += Math.cos(ship.angle) * cfg.accel * dt;
      ship.vy += Math.sin(ship.angle) * cfg.accel * dt;
      ship.fuel = Math.max(0, ship.fuel - cfg.fuelBurn * burnMul * dt);
      // Exhaust: two embers spat from the tail each step.
      for (let i = 0; i < 2; i++) {
        const back = ship.angle + Math.PI;
        const spread = (Math.random() - 0.5) * 0.5;
        G.particles.push({
          x: ship.x + Math.cos(back) * 16,
          y: ship.y + Math.sin(back) * 16,
          vx: Math.cos(back + spread) * 130 - ship.vx * 0.25,
          vy: Math.sin(back + spread) * 130 - ship.vy * 0.25,
          life: 0.45, maxLife: 0.45,
          size: 2.6 + Math.random() * 2.2,
          color: Math.random() < 0.5 ? '#ffb454' : '#7fe3ff',
        });
      }
    }
    if (G.input.brake && ship.fuel > 0) {
      ship.braking = true;
      const sp = Math.hypot(ship.vx, ship.vy);
      if (sp > 1) {
        const k = Math.max(0, sp - cfg.brakeAccel * dt) / sp;
        ship.vx *= k;
        ship.vy *= k;
      }
      ship.fuel = Math.max(0, ship.fuel - cfg.brakeBurn * burnMul * dt);
    }

    // Light space damping: drift you can feel, but never endless.
    const damp = Math.pow(0.35, dt);
    ship.vx *= damp;
    ship.vy *= damp;

    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > cfg.maxSpeed) {
      ship.vx = (ship.vx / sp) * cfg.maxSpeed;
      ship.vy = (ship.vy / sp) * cfg.maxSpeed;
    }

    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // World edge: a soft wall that nudges you back in.
    const m = 30;
    if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > SD.WORLD_W - m) { ship.x = SD.WORLD_W - m; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > SD.WORLD_H - m) { ship.y = SD.WORLD_H - m; ship.vy = -Math.abs(ship.vy) * 0.4; }

    ship.flame = (ship.flame + dt * 14) % 1;
    if (ship.invuln > 0) ship.invuln -= dt;
    if (ship.laserTimer > 0) ship.laserTimer -= dt;
    if (ship.laserFlash > 0) ship.laserFlash -= dt;
  };

  /** Damage the hull (asteroid / planet impact). Returns true if destroyed. */
  SD.damageShip = function (G, amount, sx, sy) {
    const ship = G.ship;
    if (ship.invuln > 0) return false;
    ship.hull = Math.max(0, ship.hull - amount);
    ship.invuln = 0.9;
    SD.SFX.hit();
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 120;
      G.particles.push({
        x: sx, y: sy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.5, maxLife: 0.5,
        size: 2 + Math.random() * 2.5,
        color: Math.random() < 0.5 ? '#ff7a5c' : '#ffd9a0',
      });
    }
    G.shake = Math.min(10, (G.shake || 0) + amount * 0.25);
    return ship.hull <= 0;
  };

  /**
   * Fire the mining laser toward the mouse (or the nose when the mouse is
   * idle). Breaks asteroids in range into resource pickups.
   */
  SD.fireLaser = function (G) {
    const ship = G.ship;
    if (ship.laserTimer > 0) return;
    ship.laserTimer = SD.SHIP.laserCooldown;
    ship.laserFlash = 0.12;
    SD.SFX.laser();

    // Aim: mouse in world space when it moved recently, else the nose.
    let ax = Math.cos(ship.angle), ay = Math.sin(ship.angle);
    if (G.mouse.active && performance.now() - G.mouse.lastMove < 4000) {
      const wx = G.cam.x + G.mouse.x;
      const wy = G.cam.y + G.mouse.y;
      const dx = wx - ship.x, dy = wy - ship.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) { ax = dx / d; ay = dy / d; }
    }
    ship.laserAngle = Math.atan2(ay, ax);

    const range = SD.SHIP.laserRange;
    let best = null, bestD = range;
    for (const a of G.world.asteroids) {
      const dx = a.x - ship.x, dy = a.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d > range + a.r) continue;
      // Must be roughly in front of the beam.
      const dot = (dx * ax + dy * ay) / Math.max(1, d);
      if (dot < 0.86) continue;
      if (d < bestD) { best = a; bestD = d; }
    }
    if (best) {
      best.hp -= 1;
      // Sparks where the beam bites.
      for (let i = 0; i < 8; i++) {
        const an = Math.random() * Math.PI * 2;
        G.particles.push({
          x: best.x, y: best.y,
          vx: Math.cos(an) * 90, vy: Math.sin(an) * 90,
          life: 0.35, maxLife: 0.35,
          size: 2 + Math.random() * 2,
          color: '#ffe9b0',
        });
      }
      if (best.hp <= 0) SD.breakAsteroid(G, best);
    }
  };

  /** Shatter an asteroid into pickups that drift toward the ship. */
  SD.breakAsteroid = function (G, a) {
    const idx = G.world.asteroids.indexOf(a);
    if (idx >= 0) G.world.asteroids.splice(idx, 1);
    const n = a.kind === 'crystal' ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const an = Math.random() * Math.PI * 2;
      G.pickups.push({
        x: a.x + Math.cos(an) * 8,
        y: a.y + Math.sin(an) * 8,
        vx: Math.cos(an) * 30, vy: Math.sin(an) * 30,
        kind: a.kind === 'ice' ? 'h3' : a.kind === 'crystal' ? 'xc' : 'ti',
        amount: a.kind === 'crystal' ? 3 : a.kind === 'ice' ? 6 : 4,
        life: 14,
      });
    }
    SD.addFloatText(G, a.x, a.y, a.kind === 'ice' ? '+FUEL' : a.kind === 'crystal' ? '+XENOCRYSTAL' : '+TITANIUM', '#e8f4ff');
  };

  /** Draw the Kestrel: a long-nosed survey skiff with swept wings. */
  SD.drawShip = function (ctx, ship, time) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    // Brief blink while invulnerable after a hit.
    if (ship.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    // A soft cyan halo so the skiff reads at a glance, even shrunk.
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    halo.addColorStop(0, 'rgba(127, 216, 255, 0.20)');
    halo.addColorStop(1, 'rgba(127, 216, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(ship.angle);
    ctx.scale(1.3, 1.3);

    // Engine flame: a flickering tongue when thrusting.
    if (ship.thrusting) {
      const fl = 16 + Math.sin(ship.flame * Math.PI * 2) * 7 + Math.random() * 5;
      const grad = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
      grad.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
      grad.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
      grad.addColorStop(1, 'rgba(255, 80, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-13, -4);
      ctx.lineTo(-14 - fl, 0);
      ctx.lineTo(-13, 4);
      ctx.closePath();
      ctx.fill();
    }

    // Hull: nose, swept wings, twin nacelles — one silhouette to know.
    ctx.fillStyle = '#dfe9f5';
    ctx.strokeStyle = '#7fa8c9';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(20, 0);      // nose
    ctx.lineTo(2, -5);
    ctx.lineTo(-8, -14);    // left wing tip
    ctx.lineTo(-12, -6);
    ctx.lineTo(-14, -3);
    ctx.lineTo(-14, 3);
    ctx.lineTo(-12, 6);
    ctx.lineTo(-8, 14);     // right wing tip
    ctx.lineTo(2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit glass.
    ctx.fillStyle = '#59d8ff';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(4, -3);
    ctx.lineTo(4, 3);
    ctx.closePath();
    ctx.fill();

    // Twin engine nacelles.
    ctx.fillStyle = '#8fa8bf';
    ctx.fillRect(-14, -8, 6, 3);
    ctx.fillRect(-14, 5, 6, 3);
    // Survey stripe.
    ctx.fillStyle = '#ffb454';
    ctx.fillRect(-6, -1.2, 10, 2.4);

    ctx.restore();

    // Laser beam flash.
    if (ship.laserFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ship.laserFlash / 0.12);
      ctx.strokeStyle = '#ff5c5c';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#ff5c5c';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(ship.x + Math.cos(ship.laserAngle) * 18, ship.y + Math.sin(ship.laserAngle) * 18);
      ctx.lineTo(
        ship.x + Math.cos(ship.laserAngle) * SD.SHIP.laserRange,
        ship.y + Math.sin(ship.laserAngle) * SD.SHIP.laserRange,
      );
      ctx.stroke();
      ctx.restore();
    }
  };

  /** Draw an asteroid: a seeded irregular rock, tinted by its kind. */
  SD.drawAsteroid = function (ctx, a, time) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot + a.spin * time);
    ctx.beginPath();
    const n = a.verts.length;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const r = a.r * a.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    if (a.kind === 'ice') {
      ctx.fillStyle = '#9fd8ef';
      ctx.strokeStyle = '#d8f2ff';
    } else if (a.kind === 'crystal') {
      ctx.fillStyle = '#8a5fd0';
      ctx.strokeStyle = '#c98bff';
    } else {
      ctx.fillStyle = '#6d5b4a';
      ctx.strokeStyle = '#9c8a76';
    }
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (a.kind === 'crystal') {
      ctx.fillStyle = 'rgba(230, 200, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, a.r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    if (a.kind === 'ice') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(-a.r * 0.3, -a.r * 0.25, a.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
})();
