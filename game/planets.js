// planets.js — how each world looks, and the scan that reveals it.
// Every planet type is painted in code: bands, rings, cracks, clouds,
// craters and light — no image assets, no network.
(function () {
  'use strict';

  var SD = window.SD;

  /** Clip a circle, run a painter inside it, restore. */
  function clipped(ctx, x, y, r, fn) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    fn();
    ctx.restore();
  }

  /** The night side: a soft dark disc offset toward the light. */
  function terminator(ctx, x, y, r, strength) {
    const g = ctx.createRadialGradient(x - r * 0.55, y - r * 0.55, r * 0.2, x, y, r * 1.25);
    g.addColorStop(0, 'rgba(2, 4, 16, 0)');
    g.addColorStop(1, 'rgba(2, 4, 16, ' + strength + ')');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Atmosphere rim light. */
  function glow(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, r * 0.85, x, y, r * 1.45);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.55, color.replace('A', '0.16'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
    ctx.fill();
  }

  var PAINTERS = {
    gas: function (ctx, x, y, r, t) {
      clipped(ctx, x, y, r, function () {
        const bands = ['#d8a06a', '#e8c890', '#b98a5e', '#f0d8a8', '#c99a68', '#e0b880', '#a87a52'];
        let yy = -r;
        let i = 0;
        while (yy < r) {
          const h = r * (0.16 + ((i * 37) % 10) / 60);
          ctx.fillStyle = bands[i % bands.length];
          ctx.fillRect(x - r, y + yy, r * 2, h);
          // Wavy band edge.
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(x - r, y + yy, r * 2, 2);
          yy += h;
          i++;
        }
        // The great storm: a pale oval that slowly turns.
        ctx.fillStyle = 'rgba(240, 210, 160, 0.85)';
        ctx.beginPath();
        ctx.ellipse(x + r * 0.3, y + r * 0.25 + Math.sin(t * 0.3) * 2, r * 0.34, r * 0.16, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(180, 120, 70, 0.8)';
        ctx.beginPath();
        ctx.ellipse(x + r * 0.3, y + r * 0.25 + Math.sin(t * 0.3) * 2, r * 0.2, r * 0.09, 0.1, 0, Math.PI * 2);
        ctx.fill();
      });
      // Rings: two tilted ellipses, back half behind the disc.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.32);
      ctx.strokeStyle = 'rgba(232, 200, 144, 0.55)';
      ctx.lineWidth = r * 0.10;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.85, r * 0.42, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 200, 144, 0.85)';
      ctx.lineWidth = r * 0.07;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.38, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
      terminator(ctx, x, y, r, 0.42);
      glow(ctx, x, y, r, 'rgba(232, 200, 144, A)');
    },
    ocean: function (ctx, x, y, r, t) {
      clipped(ctx, x, y, r, function () {
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        g.addColorStop(0, '#3f9ad8');
        g.addColorStop(0.6, '#1d6fb0');
        g.addColorStop(1, '#124a7d');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        // Continents: soft green blobs.
        ctx.fillStyle = 'rgba(74, 160, 90, 0.9)';
        ctx.beginPath();
        ctx.ellipse(x - r * 0.35, y - r * 0.2, r * 0.42, r * 0.26, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + r * 0.4, y + r * 0.35, r * 0.3, r * 0.2, -0.4, 0, Math.PI * 2);
        ctx.fill();
        // Clouds: drifting white arcs.
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        for (let i = 0; i < 4; i++) {
          const cy = y - r * 0.6 + i * r * 0.4;
          const cx = x + Math.sin(t * 0.25 + i * 1.7) * r * 0.3;
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 0.5, r * 0.09, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      terminator(ctx, x, y, r, 0.38);
      glow(ctx, x, y, r, 'rgba(120, 190, 255, A)');
    },
    lava: function (ctx, x, y, r, t) {
      clipped(ctx, x, y, r, function () {
        ctx.fillStyle = '#2a0f0a';
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        // Glowing cracks: jagged polylines that pulse.
        ctx.strokeStyle = 'rgba(255, 110, 30, ' + (0.65 + Math.sin(t * 2.2) * 0.2) + ')';
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 5; i++) {
          const ay = y - r * 0.7 + i * r * 0.36;
          ctx.beginPath();
          let px = x - r;
          ctx.moveTo(px, ay);
          while (px < x + r) {
            px += r * 0.28;
            ctx.lineTo(px, ay + Math.sin(px * 0.11 + i * 2.4) * r * 0.16);
          }
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 60, 20, 0.5)';
        ctx.beginPath();
        ctx.arc(x + r * 0.3, y - r * 0.3, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      });
      terminator(ctx, x, y, r, 0.3);
      glow(ctx, x, y, r, 'rgba(255, 90, 30, A)');
    },
    ice: function (ctx, x, y, r, t) {
      clipped(ctx, x, y, r, function () {
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
        g.addColorStop(0, '#eef7ff');
        g.addColorStop(0.55, '#bcd9ef');
        g.addColorStop(1, '#7ba7c9');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.strokeStyle = 'rgba(90, 140, 190, 0.7)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          const ay = y - r * 0.6 + i * r * 0.4;
          ctx.moveTo(x - r, ay);
          ctx.bezierCurveTo(x - r * 0.3, ay + r * 0.2, x + r * 0.3, ay - r * 0.2, x + r, ay + r * 0.1);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(x - r * 0.4, y - r * 0.45, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      });
      terminator(ctx, x, y, r, 0.3);
      glow(ctx, x, y, r, 'rgba(190, 225, 255, A)');
    },
    desert: function (ctx, x, y, r, t) {
      clipped(ctx, x, y, r, function () {
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        g.addColorStop(0, '#e8c088');
        g.addColorStop(0.6, '#c99a5e');
        g.addColorStop(1, '#96703e');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.strokeStyle = 'rgba(120, 85, 45, 0.55)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          const ay = y - r * 0.55 + i * r * 0.36;
          ctx.moveTo(x - r, ay);
          ctx.quadraticCurveTo(x, ay + r * 0.18, x + r, ay - r * 0.05);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(70, 45, 25, 0.5)';
        ctx.beginPath();
        ctx.arc(x + r * 0.35, y + r * 0.3, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      });
      terminator(ctx, x, y, r, 0.4);
      glow(ctx, x, y, r, 'rgba(232, 190, 130, A)');
    },
    crater: function (ctx, x, y, r, t) {
      clipped(ctx, x, y, r, function () {
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        g.addColorStop(0, '#b8bcc4');
        g.addColorStop(0.6, '#8a8f99');
        g.addColorStop(1, '#5c6068');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        const craters = [
          [-0.35, -0.2, 0.22], [0.3, 0.25, 0.18], [0.1, -0.45, 0.13],
          [-0.1, 0.4, 0.15], [0.5, -0.25, 0.1], [-0.55, 0.35, 0.11],
        ];
        for (const c of craters) {
          ctx.fillStyle = 'rgba(40, 42, 50, 0.55)';
          ctx.beginPath();
          ctx.arc(x + c[0] * r, y + c[1] * r, c[2] * r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(220, 224, 232, 0.5)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x + c[0] * r, y + c[1] * r, c[2] * r, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
      });
      terminator(ctx, x, y, r, 0.45);
      glow(ctx, x, y, r, 'rgba(200, 205, 215, A)');
    },
    jungle: function (ctx, x, y, r, t) {
      clipped(ctx, x, y, r, function () {
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        g.addColorStop(0, '#7fc46a');
        g.addColorStop(0.55, '#3f8f4f');
        g.addColorStop(1, '#1e5c33');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        // Crystal spires poking out of the canopy.
        ctx.fillStyle = 'rgba(201, 139, 255, 0.95)';
        const spires = [[-0.3, -0.1], [0.25, 0.2], [0.05, -0.45]];
        for (const s of spires) {
          const sx = x + s[0] * r, sy = y + s[1] * r;
          ctx.beginPath();
          ctx.moveTo(sx - r * 0.07, sy + r * 0.16);
          ctx.lineTo(sx, sy - r * 0.22);
          ctx.lineTo(sx + r * 0.07, sy + r * 0.16);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.ellipse(x + r * 0.2, y - r * 0.55, r * 0.45, r * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      terminator(ctx, x, y, r, 0.36);
      glow(ctx, x, y, r, 'rgba(140, 220, 150, A)');
    },
    anomaly: function (ctx, x, y, r, t) {
      // A black hole: event horizon, spinning accretion glow, bent light.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.25);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = 'rgba(' + (180 + i * 20) + ', ' + (120 + i * 30) + ', 255, ' + (0.5 - i * 0.13) + ')';
        ctx.lineWidth = r * (0.16 - i * 0.03);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (1.5 - i * 0.14), r * (0.42 - i * 0.06), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#020208';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(200, 170, 255, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      glow(ctx, x, y, r, 'rgba(160, 120, 255, A)');
    },
  };

  /** Draw one planet at world coordinates. */
  SD.drawPlanet = function (ctx, planet, x, y, time) {
    const painter = PAINTERS[planet.type] || PAINTERS.crater;
    painter(ctx, x, y, planet.size, time);
    // Scanned worlds wear a thin gold survey ring.
    if (planet.scanned) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 210, 110, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(x, y, planet.size + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };

  /** Draw a station: a small ring habitat with a blinking beacon. */
  SD.drawStation = function (ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#cfe3f5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3a5a78';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fa8bf';
    ctx.fillRect(-22, -2, 12, 4);
    ctx.fillRect(10, -2, 12, 4);
    const blink = Math.sin(time * 3) > 0;
    ctx.fillStyle = blink ? '#ff5c5c' : '#7a2a2a';
    ctx.beginPath();
    ctx.arc(0, -18, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  /** Draw the lost derelict: a dark hull with one cold running light. */
  SD.drawDerelict = function (ctx, d, time) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(0.5);
    ctx.fillStyle = '#4a4f58';
    ctx.strokeStyle = '#8a8f99';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-16, -3);
    ctx.lineTo(-16, 3);
    ctx.lineTo(-10, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const blink = Math.sin(time * 1.4) > 0.6;
    ctx.fillStyle = blink ? '#ffd76a' : '#5a4a2a';
    ctx.beginPath();
    ctx.arc(-6, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // The "???" signal ring while it is still a mystery.
    if (!d.found) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 215, 106, ' + (0.35 + Math.sin(time * 2) * 0.15) + ')';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(d.x, d.y, 34 + Math.sin(time * 1.5) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };

  /** Nearest scannable body within range of the ship, or null. */
  SD.scanTarget = function (G) {
    const range = G.upgrades.scanner ? 300 : 220;
    const ship = G.ship;
    let best = null, bestD = range;
    for (const sys of G.world.systems) {
      for (const p of sys.planets) {
        if (p.scanned) continue;
        const pos = SD.planetPos(G.world, p);
        const d = Math.hypot(pos.x - ship.x, pos.y - ship.y) - p.size;
        if (d < bestD) { best = { kind: 'planet', body: p, pos: pos, dist: d }; bestD = d; }
      }
    }
    const der = G.world.derelict;
    if (!der.scanned) {
      const d = Math.hypot(der.x - ship.x, der.y - ship.y) - 20;
      if (d < bestD) best = { kind: 'derelict', body: der, pos: { x: der.x, y: der.y }, dist: d };
    }
    return best;
  };

  /**
   * Advance the active scan. Holding E near a body fills its ring; when
   * it completes, the discovery pays out and lands in the log.
   */
  SD.updateScan = function (G, dt) {
    const target = SD.scanTarget(G);
    G.scanTarget = target;
    if (!target) {
      if (G.scanBody) G.scanBody.scanProgress = 0;
      G.scanBody = null;
      return;
    }
    if (!G.input.scan) {
      target.body.scanProgress = Math.max(0, target.body.scanProgress - dt * 0.5);
      G.scanBody = target.body;
      return;
    }
    G.scanBody = target.body;
    const rate = G.upgrades.scanner ? 1 / 1.3 : 1 / 2.2;
    target.body.scanProgress += rate * dt;
    if (Math.random() < dt * 6) SD.SFX.scanTick();
    if (target.body.scanProgress >= 1) {
      target.body.scanProgress = 0;
      if (target.kind === 'planet') SD.applyDiscovery(G, target.body, target.pos);
      else SD.applyDerelict(G, target.body);
    }
  };

  /** A planet scan completes: pay yields, log it, count the chart. */
  SD.applyDiscovery = function (G, planet, pos) {
    planet.scanned = true;
    G.res.h3 += planet.yield.h3;
    G.res.ti += planet.yield.ti;
    G.res.xc += planet.yield.xc;
    G.credits += planet.credits;
    G.scannedCount++;
    SD.SFX.scanDone();
    SD.SFX.discover();
    SD.log(G, 'Scanned ' + planet.name + ' — ' + planet.blurb, 'discover');
    SD.log(G, '+' + planet.yield.h3 + ' H3 · +' + planet.yield.ti + ' TI · +' + planet.yield.xc + ' XC · +' + planet.credits + ' cr', 'gain');
    SD.showBanner(G, 'DISCOVERED: ' + planet.name.toUpperCase(), planet.blurb);
    SD.addFloatText(G, pos.x, pos.y - planet.size - 14, '+' + planet.yield.h3 + ' H3  +' + planet.yield.ti + ' TI  +' + planet.yield.xc + ' XC', '#ffd76a');
    // Burst of survey sparkles around the planet.
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      G.particles.push({
        x: pos.x + Math.cos(a) * planet.size,
        y: pos.y + Math.sin(a) * planet.size,
        vx: Math.cos(a) * 70, vy: Math.sin(a) * 70,
        life: 0.8, maxLife: 0.8,
        size: 2 + Math.random() * 2.5,
        color: '#ffd76a',
      });
    }
    SD.checkWin(G);
  };

  /** The derelict Meridian: a three-part story that changes the next move. */
  SD.applyDerelict = function (G, der) {
    der.scanned = true;
    der.found = true;
    G.res.xc += 30;
    G.credits += 60;
    SD.SFX.scanDone();
    SD.SFX.discover();
    SD.log(G, 'Derelict found — the colony ship Meridian, adrift ' + der.systemName + '.', 'discover');
    SD.log(G, 'Her log, last entry: “Eden is real. Green coast, sweet air. We go down at dawn.”', 'story');
    SD.log(G, 'Salvage: +30 XC · +60 cr. Her beacon now marks Eden’s Echo on your chart.', 'gain');
    SD.showBanner(G, 'THE MERIDIAN — FOUND', 'The lost colony ship. Her last log points to Eden’s Echo.');
    G.objective = 'Follow the Meridian’s beacon — scan Eden in Eden’s Echo';
    SD.checkWin(G);
  };

  /** Draw the scan ring around the body being scanned. */
  SD.drawScanRing = function (ctx, G, time) {
    const target = G.scanTarget;
    if (!target || !target.body) return;
    const pos = target.pos;
    const r = (target.kind === 'planet' ? target.body.size : 20) + 16 + Math.sin(time * 3) * 2;
    const p = target.body.scanProgress || 0;
    ctx.save();
    ctx.strokeStyle = 'rgba(127, 227, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7fe3ff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
    // Sweep line.
    const sa = -Math.PI / 2 + p * Math.PI * 2;
    ctx.strokeStyle = 'rgba(127, 227, 255, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pos.x + Math.cos(sa) * (r - 8), pos.y + Math.sin(sa) * (r - 8));
    ctx.lineTo(pos.x + Math.cos(sa) * (r + 8), pos.y + Math.sin(sa) * (r + 8));
    ctx.stroke();
    ctx.restore();
    // "HOLD E — SCANNING" label.
    ctx.save();
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bfefff';
    ctx.fillText(G.input.scan ? 'SCANNING… ' + Math.floor(p * 100) + '%' : 'HOLD E TO SCAN', pos.x, pos.y + r + 20);
    ctx.restore();
  };
})();
