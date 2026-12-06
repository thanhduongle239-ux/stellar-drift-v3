// rng.js — deterministic seeded random numbers for STELLAR DRIFT.
// Every random choice in the game flows through these helpers so a run
// with the same seed builds the same Reach. That makes the screenshot
// states (?shot=...&seed=...) reproducible frame after frame.
(function () {
  'use strict';

  /** Mulberry32: a small, fast, seedable PRNG with a good spread. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** FNV-1a hash of a string into a 32-bit unsigned seed. */
  function hashSeed(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** A tiny random-source object built on one mulberry32 stream. */
  function makeRng(seed) {
    const next = mulberry32(seed);
    return {
      next: next,
      /** Float in [min, max). */
      range: function (min, max) {
        return min + next() * (max - min);
      },
      /** Integer in [min, max] inclusive. */
      int: function (min, max) {
        return Math.floor(min + next() * (max - min + 1));
      },
      /** One element of an array, uniformly. */
      pick: function (arr) {
        return arr[Math.floor(next() * arr.length)];
      },
      /** True with probability p. */
      chance: function (p) {
        return next() < p;
      },
      /** Angle in radians, uniform over the full circle. */
      angle: function () {
        return next() * Math.PI * 2;
      },
    };
  }

  window.SD = window.SD || {};
  window.SD.mulberry32 = mulberry32;
  window.SD.hashSeed = hashSeed;
  window.SD.makeRng = makeRng;
})();
