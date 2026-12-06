// audio.js — every sound in STELLAR DRIFT is synthesized live with the
// Web Audio API. No audio files, no network: just oscillators, filtered
// noise and envelopes, mixed quiet enough to sit under the game.
(function () {
  'use strict';

  var SD = window.SD;

  var ctx = null;
  var master = null;
  var engineOsc = null;
  var engineGain = null;
  var engineFilter = null;
  var muted = false;
  var ambientStarted = false;

  function ensureContext() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  /** Call from the first user gesture; browsers gate audio until then. */
  function unlock() {
    var c = ensureContext();
    if (c && c.state === 'suspended') c.resume().catch(function () {});
    startAmbient();
  }

  function startAmbient() {
    if (ambientStarted || !ctx || !master) return;
    ambientStarted = true;
    try {
      // A slow two-voice pad: two detuned sines breathing through an LFO.
      var padGain = ctx.createGain();
      padGain.gain.value = 0.035;
      padGain.connect(master);
      var o1 = ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.value = 55;
      var o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = 82.5;
      var lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      var lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      o1.connect(padGain);
      o2.connect(padGain);
      o1.start();
      o2.start();
      lfo.start();
    } catch (e) { /* silence is fine */ }
  }

  /** Short blip: a sine that slides from f0 to f1 over `dur` seconds. */
  function blip(f0, f1, dur, vol, type) {
    if (muted || !ensureContext()) return;
    try {
      var t = ctx.currentTime;
      var o = ctx.createOscillator();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(master);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) { /* silence is fine */ }
  }

  /** Filtered noise burst (impacts, explosions). */
  function noiseBurst(dur, vol, cutoff) {
    if (muted || !ensureContext()) return;
    try {
      var t = ctx.currentTime;
      var len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cutoff || 900;
      var g = ctx.createGain();
      g.gain.value = vol;
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t);
    } catch (e) { /* silence is fine */ }
  }

  var SFX = {
    unlock: unlock,
    setMuted: function (m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    isMuted: function () { return muted; },

    /** Continuous engine hum; call every frame with thrust 0..1. */
    engine: function (thrust) {
      if (muted) {
        if (engineGain) engineGain.gain.value = 0;
        return;
      }
      var c = ensureContext();
      if (!c) return;
      try {
        if (!engineOsc) {
          engineOsc = c.createOscillator();
          engineOsc.type = 'sawtooth';
          engineOsc.frequency.value = 42;
          engineFilter = c.createBiquadFilter();
          engineFilter.type = 'lowpass';
          engineFilter.frequency.value = 320;
          engineGain = c.createGain();
          engineGain.gain.value = 0;
          engineOsc.connect(engineFilter);
          engineFilter.connect(engineGain);
          engineGain.connect(master);
          engineOsc.start();
        }
        var target = thrust * 0.085;
        engineGain.gain.setTargetAtTime(target, c.currentTime, 0.08);
        engineOsc.frequency.setTargetAtTime(42 + thrust * 38, c.currentTime, 0.1);
      } catch (e) { /* silence is fine */ }
    },

    click: function () { blip(660, 520, 0.06, 0.12, 'square'); },
    pickup: function () { blip(880, 1320, 0.09, 0.14); },
    scanTick: function () { blip(1200, 1200, 0.03, 0.05, 'square'); },
    scanDone: function () {
      blip(520, 520, 0.12, 0.16);
      setTimeout(function () { blip(780, 780, 0.14, 0.16); }, 110);
      setTimeout(function () { blip(1040, 1040, 0.2, 0.16); }, 230);
    },
    discover: function () {
      // A small rising chime: the moment a discovery lands.
      var notes = [523, 659, 784, 1046];
      notes.forEach(function (f, i) {
        setTimeout(function () { blip(f, f, 0.22, 0.15); }, i * 90);
      });
    },
    hit: function () { noiseBurst(0.18, 0.25, 700); },
    laser: function () { blip(1400, 300, 0.12, 0.1, 'square'); },
    lowFuel: function () { blip(220, 180, 0.18, 0.14, 'square'); },
    win: function () {
      var notes = [523, 659, 784, 1046, 1318];
      notes.forEach(function (f, i) {
        setTimeout(function () { blip(f, f, 0.3, 0.16); }, i * 120);
      });
    },
    lose: function () {
      blip(320, 90, 0.7, 0.18, 'sawtooth');
      noiseBurst(0.5, 0.2, 500);
    },
  };

  SD.SFX = SFX;
})();
