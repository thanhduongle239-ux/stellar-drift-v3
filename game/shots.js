// shots.js — deterministic states for the four screenshots (?shot=...).
// Each one arranges a real, playable moment of the game — ship, planet,
// resources, log, chart — so the screenshots are renders of the game's
// own code, not staged pictures. The seed fixes the world; the setup
// fixes the moment.
(function () {
  'use strict';

  var SD = window.SD;

  function planetByName(G, name) {
    for (const s of G.world.systems) {
      for (const p of s.planets) {
        if (p.name === name) return { planet: p, pos: SD.planetPos(G.world, p), system: s };
      }
    }
    return null;
  }

  function markScanned(G, names) {
    for (const name of names) {
      const hit = planetByName(G, name);
      if (hit) hit.planet.scanned = true;
    }
    G.scannedCount = 0;
    for (const s of G.world.systems) {
      for (const p of s.planets) if (p.scanned) G.scannedCount++;
    }
  }

  function seedLog(G, lines) {
    for (const l of lines) SD.log(G, l.text, l.kind);
  }

  /**
   * Put the game into a screenshot state. mode: 'start' | 'play' | 'map' | 'end'.
   * Runs synchronously at load, before the first frame, so the render is
   * stable the moment the page opens.
   */
  SD.setupShot = function (G, mode) {
    G.shotMode = mode;
    if (mode === 'start') {
      G.state = 'title';
      // Park the camera over Aurelia's ringed giant for the title backdrop.
      const hit = planetByName(G, 'Aurelia Prime');
      if (hit) {
        // Park the ringed giant low-left, clear of the centred title text.
        G.cam.x = hit.pos.x - 300;
        G.cam.y = hit.pos.y - 540;
      }
      return;
    }

    if (mode === 'play') {
      G.state = 'play';
      // Mid-expedition: five worlds charted, a scan running on the ringed
      // giant, fuel and hull both spent but healthy, cargo worth showing.
      markScanned(G, ['Haven', 'Tethys', 'Cinder', 'Frostfall', 'Mirell']);
      G.res = { h3: 64, ti: 38, xc: 21 };
      G.credits = 240;
      G.day = 3;
      G.clockSeconds = 14 * 3600 + 22 * 60;
      G.clockText = '14:22';
      G.ship.fuel = 62;
      G.ship.hull = 84;
      seedLog(G, [
        { text: 'Scanned Haven — Blue seas under thin cloud. The survey team left a cairn here in 2187 — still standing.', kind: 'discover' },
        { text: '+8 H3 · +4 TI · +0 XC · +15 cr', kind: 'gain' },
        { text: 'Scanned Cinder — Rivers of lit rock cut the dark crust.', kind: 'discover' },
        { text: 'Scanned Frostfall — Under the ice: an ocean, and helium-3 locked in the frost.', kind: 'discover' },
        { text: 'Ice asteroid mined — tanks topped up, +12 H3.', kind: 'gain' },
      ]);
      const hit = planetByName(G, 'Aurelia Prime');
      if (hit) {
        // Ship off the planet's shoulder, nose toward it, scan 62% in.
        G.ship.x = hit.pos.x - 190;
        G.ship.y = hit.pos.y + 120;
        G.ship.angle = Math.atan2(hit.pos.y - G.ship.y, hit.pos.x - G.ship.x);
        G.ship.vx = 24;
        G.ship.vy = -10;
        G.ship.thrusting = true;
        hit.planet.scanProgress = 0.62;
        G.scanBody = hit.planet;
        G.scanTarget = { kind: 'planet', body: hit.planet, pos: hit.pos, dist: 90 };
        // A few asteroids and pickups around the scene for depth.
        G.world.asteroids.push(
          { x: hit.pos.x - 320, y: hit.pos.y - 60, r: 16, kind: 'rock', verts: [1, 0.8, 1.1, 0.9, 1, 0.85, 1.05, 0.95], rot: 0.4, spin: 0.05, hp: 1 },
          { x: hit.pos.x + 260, y: hit.pos.y + 180, r: 12, kind: 'ice', verts: [1, 0.9, 1.1, 0.8, 1, 0.9, 1.05], rot: 1.2, spin: -0.04, hp: 1 },
          { x: hit.pos.x + 140, y: hit.pos.y - 220, r: 13, kind: 'crystal', verts: [1, 0.85, 1.15, 0.9, 1, 0.8, 1.1], rot: 2.1, spin: 0.06, hp: 2 },
        );
        G.pickups.push(
          { x: hit.pos.x - 120, y: hit.pos.y + 200, vx: 0, vy: 0, kind: 'h3', amount: 6, life: 14 },
          { x: hit.pos.x + 60, y: hit.pos.y + 230, vx: 0, vy: 0, kind: 'xc', amount: 3, life: 14 },
        );
        G.cam.x = G.ship.x - 640 + 90;
        G.cam.y = G.ship.y - 360 + 40;
      }
      G.objective = 'Scan Aurelia Prime — hold E in range (next: Tethys is done, push on to Pyraxis)';
      G.waypoint = { x: 1680, y: 2050 };
      return;
    }

    if (mode === 'map') {
      G.state = 'map';
      markScanned(G, ['Haven', 'Aurelia Prime', 'Tethys', 'Cinder', 'Frostfall', 'Comet Vell', 'Dune']);
      G.res = { h3: 48, ti: 52, xc: 14 };
      G.credits = 310;
      G.day = 4;
      G.clockSeconds = 9 * 3600 + 40 * 60;
      G.clockText = '09:40';
      G.ship.fuel = 74;
      G.ship.hull = 91;
      seedLog(G, [
        { text: 'Scanned Aurelia Prime — Storm bands the colour of bruised apricots.', kind: 'discover' },
        { text: 'Scanned Dune — Old rover tracks cross it — not ours.', kind: 'discover' },
        { text: 'Waypoint set: Far Lantern — the richest ground, the longest way home.', kind: 'info' },
      ]);
      const far = planetByName(G, 'Halcyon');
      if (far) G.waypoint = { x: far.pos.x, y: far.pos.y };
      G.objective = 'Waypoint: Far Lantern — Halcyon holds the richest Xenocrystal in the Reach';
      return;
    }

    if (mode === 'end') {
      G.state = 'win';
      markScanned(G, [
        'Haven', 'Aurelia Prime', 'Tethys', 'Cinder', 'Frostfall', 'Comet Vell',
        'Sylva', 'Mirell', 'The Maw', 'Vantablack', 'Dune', 'Lumen', 'Veil Shroud',
        'Theros Major', 'Theros Minor', 'Halcyon', 'Lantern Ice', 'Eden',
      ]);
      G.world.derelict.scanned = true;
      G.world.derelict.found = true;
      G.res = { h3: 142, ti: 96, xc: 88 };
      G.credits = 620;
      G.day = 6;
      G.clockSeconds = 17 * 3600 + 5 * 60;
      G.clockText = '17:05';
      G.ship.fuel = 41;
      G.ship.hull = 72;
      G.rank = 'S';
      seedLog(G, [
        { text: 'Derelict found — the colony ship Meridian, adrift Umbra.', kind: 'discover' },
        { text: 'Her log, last entry: “Eden is real. Green coast, sweet air. We go down at dawn.”', kind: 'story' },
        { text: 'Scanned Eden — An ocean world with a green coast — and a landing grid, overgrown, waiting.', kind: 'discover' },
        { text: 'CHART COMPLETE — the Vesper Reach, every world, on one map.', kind: 'gain' },
      ]);
      G.objective = 'Chart complete — the Reach is yours';
      return;
    }
  };
})();
