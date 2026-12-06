// world.js — the Vesper Reach: 12 hand-placed star systems, their planets,
// yields and discovery stories, plus asteroid fields and the lost derelict.
// All names, places and flavour text are original to STELLAR DRIFT.
(function () {
  'use strict';

  var SD = window.SD;

  SD.WORLD_W = 4200;
  SD.WORLD_H = 2800;

  SD.RES = {
    h3: { name: 'HELIUM-3', short: 'H3', color: '#7fe3ff' },
    ti: { name: 'TITANIUM', short: 'TI', color: '#ffb454' },
    xc: { name: 'XENOCRYSTAL', short: 'XC', color: '#c98bff' },
  };

  // Planet visual types. Each has its own painter in planets.js.
  // yield: resources paid out on a completed scan. credits: survey bounty.
  var SYSTEMS = [
    {
      id: 0, name: 'MERIDIAN GATE', x: 420, y: 1400, star: '#ffd9a0', starR: 26,
      note: 'Home station. The last lit window before the dark.',
      station: true,
      planets: [
        { name: 'Haven', type: 'ocean', size: 34, orbitR: 210, angle: 0.6, speed: 0.020,
          yield: { h3: 8, ti: 4, xc: 0 }, credits: 15,
          blurb: 'Blue seas under thin cloud. The survey team left a cairn here in 2187 — still standing.' },
      ],
    },
    {
      id: 1, name: 'AURELIA', x: 1080, y: 640, star: '#ffe9b0', starR: 30,
      note: 'A banded giant wearing a ring of old ice.',
      planets: [
        { name: 'Aurelia Prime', type: 'gas', size: 62, orbitR: 300, angle: 2.1, speed: 0.010,
          yield: { h3: 26, ti: 2, xc: 6 }, credits: 30,
          blurb: 'Storm bands the colour of bruised apricots. Its rings hum with trapped helium-3.' },
        { name: 'Tethys', type: 'crater', size: 20, orbitR: 420, angle: 4.4, speed: 0.016,
          yield: { h3: 2, ti: 10, xc: 0 }, credits: 12,
          blurb: 'A grey moon pocked by a thousand old impacts. Titanium dust lies thick in the craters.' },
      ],
    },
    {
      id: 2, name: 'PYRAXIS', x: 1680, y: 2050, star: '#ff9a5c', starR: 28,
      note: 'A furnace star. Its belt is heavy with metal.',
      planets: [
        { name: 'Cinder', type: 'lava', size: 40, orbitR: 240, angle: 5.0, speed: 0.014,
          yield: { h3: 4, ti: 18, xc: 4 }, credits: 26,
          blurb: 'Rivers of lit rock cut the dark crust. The heat shimmer alone is worth the scan.' },
      ],
      belt: { count: 26, inner: 330, outer: 560, tiBias: 0.55 },
    },
    {
      id: 3, name: 'GLACIEM', x: 2280, y: 560, star: '#bfe6ff', starR: 24,
      note: 'Cold enough to freeze breath mid-word. Fuel sleeps here.',
      planets: [
        { name: 'Frostfall', type: 'ice', size: 38, orbitR: 230, angle: 1.2, speed: 0.013,
          yield: { h3: 22, ti: 3, xc: 2 }, credits: 24,
          blurb: 'A white marble veined with blue. Under the ice: an ocean, and helium-3 locked in the frost.' },
        { name: 'Comet Vell', type: 'ice', size: 14, orbitR: 380, angle: 3.3, speed: 0.030,
          yield: { h3: 12, ti: 0, xc: 3 }, credits: 14,
          blurb: 'A wandering snowball with a tail of glitter. It will not be here next year.' },
      ],
    },
    {
      id: 4, name: 'VERDANT', x: 2880, y: 1780, star: '#c9ffb0', starR: 27,
      note: 'Green from orbit. Something grows down there.',
      planets: [
        { name: 'Sylva', type: 'jungle', size: 44, orbitR: 250, angle: 0.3, speed: 0.012,
          yield: { h3: 6, ti: 4, xc: 20 }, credits: 32,
          blurb: 'A single green continent under a violet sky. Xenocrystals bloom in the canopy like fruit.' },
        { name: 'Mirell', type: 'ocean', size: 26, orbitR: 400, angle: 2.8, speed: 0.018,
          yield: { h3: 10, ti: 2, xc: 4 }, credits: 16,
          blurb: 'Shallow teal seas over white sand. The tide lines glitter with crystal dust.' },
      ],
    },
    {
      id: 5, name: 'THE SHATTERED BELT', x: 1480, y: 1280, star: '#d8c8ff', starR: 22,
      note: 'A world that never finished forming. Fly careful.',
      planets: [],
      belt: { count: 46, inner: 120, outer: 520, tiBias: 0.4 },
    },
    {
      id: 6, name: 'UMBRA', x: 3380, y: 880, star: '#8f7bff', starR: 20,
      note: 'The star here is a bruise. The dark in the middle eats light.',
      planets: [
        { name: 'The Maw', type: 'anomaly', size: 46, orbitR: 260, angle: 1.8, speed: 0.008,
          yield: { h3: 0, ti: 0, xc: 34 }, credits: 45,
          blurb: 'Not a planet. A hole in the sky, ringed by falling light. The crystals it sheds are priceless.' },
        { name: 'Vantablack', type: 'crater', size: 22, orbitR: 420, angle: 5.6, speed: 0.015,
          yield: { h3: 3, ti: 12, xc: 6 }, credits: 18,
          blurb: 'A moon so dark it swallows its own shadow. Only the crater rims catch the star.' },
      ],
    },
    {
      id: 7, name: 'SOLENNE', x: 880, y: 2320, star: '#ffcf7a', starR: 26,
      note: 'A waystation with fuel, coffee and gossip.',
      station: true,
      planets: [
        { name: 'Dune', type: 'desert', size: 42, orbitR: 240, angle: 4.0, speed: 0.011,
          yield: { h3: 5, ti: 8, xc: 8 }, credits: 22,
          blurb: 'One endless dune sea, rippled like a thumbprint. Old rover tracks cross it — not ours.' },
      ],
    },
    {
      id: 8, name: "KEPLER'S VEIL", x: 2580, y: 1180, star: '#ffb0d8', starR: 24,
      note: 'A nebula wears this system like a shawl.',
      planets: [
        { name: 'Lumen', type: 'ice', size: 30, orbitR: 230, angle: 2.6, speed: 0.014,
          yield: { h3: 14, ti: 2, xc: 10 }, credits: 24,
          blurb: 'Ice lit pink from inside by the veil. The glow pulses, slow as a heartbeat.' },
        { name: 'Veil Shroud', type: 'anomaly', size: 26, orbitR: 380, angle: 0.9, speed: 0.006,
          yield: { h3: 0, ti: 0, xc: 22 }, credits: 36,
          blurb: 'A knot of light that should not hold together. The instruments disagree about what it is.' },
      ],
    },
    {
      id: 9, name: 'THEROS', x: 3560, y: 1980, star: '#ffd2a8', starR: 25,
      note: 'Old rocks, older stories.',
      planets: [
        { name: 'Theros Major', type: 'crater', size: 46, orbitR: 250, angle: 3.8, speed: 0.010,
          yield: { h3: 4, ti: 16, xc: 2 }, credits: 24,
          blurb: 'A scarred giant of a moon. Every crater is a chapter nobody finished writing.' },
        { name: 'Theros Minor', type: 'crater', size: 18, orbitR: 400, angle: 1.1, speed: 0.020,
          yield: { h3: 2, ti: 8, xc: 0 }, credits: 10,
          blurb: 'The little brother. Quiet, grey, and heavy with metal.' },
      ],
    },
    {
      id: 10, name: 'FAR LANTERN', x: 3920, y: 480, star: '#a8d8ff', starR: 22,
      note: 'The far edge. The richest ground — and the longest way home.',
      planets: [
        { name: 'Halcyon', type: 'jungle', size: 40, orbitR: 240, angle: 5.4, speed: 0.011,
          yield: { h3: 8, ti: 4, xc: 28 }, credits: 38,
          blurb: 'Green-gold forests under a pale sun. Crystal spires rise out of the canopy like antennae.' },
        { name: 'Lantern Ice', type: 'ice', size: 20, orbitR: 390, angle: 2.2, speed: 0.017,
          yield: { h3: 16, ti: 1, xc: 6 }, credits: 18,
          blurb: 'A bright white moon that catches the star like a lamp. Worth the long burn out here.' },
      ],
    },
    {
      id: 11, name: "EDEN'S ECHO", x: 1980, y: 2560, star: '#ffe9c9', starR: 26,
      note: 'The colony ship Meridian was last heard from near here.',
      planets: [
        { name: 'Eden', type: 'ocean', size: 48, orbitR: 250, angle: 1.5, speed: 0.009,
          yield: { h3: 12, ti: 6, xc: 16 }, credits: 40,
          blurb: 'An ocean world with a green coast — and a landing grid, overgrown, waiting. The colony was real.' },
      ],
    },
  ];

  /** Total scannable planets in the Reach. */
  SD.totalPlanets = function () {
    let n = 0;
    for (const s of SYSTEMS) n += s.planets.length;
    return n;
  };

  /**
   * Build a fresh world from a seed: planet runtime state, asteroid
   * fields, and the lost derelict Meridian hidden in one far system.
   */
  SD.buildWorld = function (seed) {
    const rng = SD.makeRng(seed);
    const systems = SYSTEMS.map(function (s) {
      const planets = s.planets.map(function (p) {
        return {
          name: p.name, type: p.type, size: p.size,
          orbitR: p.orbitR, angle: p.angle, speed: p.speed,
          yield: { h3: p.yield.h3, ti: p.yield.ti, xc: p.yield.xc },
          credits: p.credits, blurb: p.blurb,
          scanned: false, scanProgress: 0,
          systemId: s.id, systemName: s.name,
        };
      });
      return {
        id: s.id, name: s.name, x: s.x, y: s.y,
        star: s.star, starR: s.starR, note: s.note,
        station: !!s.station, planets: planets,
        belt: s.belt || null,
      };
    });

    // Asteroid fields: system belts plus a sparse drift field between stars.
    const asteroids = [];
    function addAsteroid(x, y, kind, r) {
      const verts = [];
      const n = rng.int(7, 10);
      for (let i = 0; i < n; i++) {
        verts.push(rng.range(0.72, 1.18));
      }
      asteroids.push({
        x: x, y: y, r: r, kind: kind, verts: verts,
        rot: rng.angle(), spin: rng.range(-0.25, 0.25),
        hp: kind === 'crystal' ? 2 : 1,
      });
    }
    for (const s of systems) {
      if (!s.belt) continue;
      for (let i = 0; i < s.belt.count; i++) {
        const a = rng.angle();
        const d = rng.range(s.belt.inner, s.belt.outer);
        const kindRoll = rng.next();
        const kind = kindRoll < 0.22 ? 'ice'
          : kindRoll < 0.32 ? 'crystal'
          : (rng.next() < s.belt.tiBias ? 'rock' : 'rock');
        addAsteroid(
          s.x + Math.cos(a) * d,
          s.y + Math.sin(a) * d * 0.82,
          kind,
          rng.range(9, 22),
        );
      }
    }
    // Sparse drift rocks between systems so no stretch of space is empty.
    for (let i = 0; i < 60; i++) {
      const x = rng.range(150, SD.WORLD_W - 150);
      const y = rng.range(150, SD.WORLD_H - 150);
      let near = false;
      for (const s of systems) {
        const dx = x - s.x, dy = y - s.y;
        if (dx * dx + dy * dy < 340 * 340) { near = true; break; }
      }
      if (near) continue;
      const roll = rng.next();
      addAsteroid(x, y, roll < 0.25 ? 'ice' : roll < 0.38 ? 'crystal' : 'rock', rng.range(8, 18));
    }

    // The lost derelict Meridian: hidden in one far system per seed.
    const beaconSystems = [5, 6, 8, 10];
    const beaconSystem = systems[beaconSystems[rng.int(0, beaconSystems.length - 1)]];
    const ba = rng.angle();
    const derelict = {
      x: beaconSystem.x + Math.cos(ba) * 300,
      y: beaconSystem.y + Math.sin(ba) * 260,
      systemId: beaconSystem.id, systemName: beaconSystem.name,
      found: false, scanned: false, scanProgress: 0,
    };

    return {
      seed: seed, systems: systems, asteroids: asteroids, derelict: derelict,
      time: 0,
    };
  };

  /** Planet's current world position from its orbit angle and world time. */
  SD.planetPos = function (world, planet) {
    const sys = world.systems[planet.systemId];
    const a = planet.angle + planet.speed * world.time;
    return {
      x: sys.x + Math.cos(a) * planet.orbitR,
      y: sys.y + Math.sin(a) * planet.orbitR * 0.92,
    };
  };

  SD.SYSTEMS = SYSTEMS;
})();
