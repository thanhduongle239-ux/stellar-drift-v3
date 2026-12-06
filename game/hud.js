// hud.js — every panel the pilot sees: the resource bar, the survey log,
// the star-chart minimap, discovery banners, and the title / map /
// upgrade / end screens. The interface is the fiction: survey language,
// not game-menu language.
(function () {
  'use strict';

  var SD = window.SD;

  var W = 1280, H = 720;
  var FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
  var MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

  function panel(ctx, x, y, w, h, r) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 12, 28, 0.72)';
    ctx.strokeStyle = 'rgba(127, 180, 220, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function bar(ctx, x, y, w, h, frac, color, bg) {
    ctx.save();
    ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2);
    ctx.fill();
    ctx.restore();
  }

  /** Push a line into the survey log (newest at the bottom). */
  SD.log = function (G, text, kind) {
    G.logEntries.push({ day: G.day, clock: G.clockText, text: text, kind: kind || 'info' });
    if (G.logEntries.length > 40) G.logEntries.shift();
  };

  SD.showBanner = function (G, title, sub) {
    G.banner = { title: title, sub: sub || '', t: 0, dur: 3.2 };
  };

  SD.addFloatText = function (G, x, y, text, color) {
    G.floatTexts.push({ x: x, y: y, text: text, color: color || '#fff', t: 0, dur: 1.6 });
  };

  function fmtClock(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60) % (24 * 60);
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return hh + ':' + mm;
  }

  /** The top bar: resources, chart progress, day clock, hull, fuel. */
  SD.drawTopBar = function (ctx, G) {
    panel(ctx, 10, 10, W - 20, 56, 10);
    ctx.save();
    ctx.textBaseline = 'middle';

    // Left: the ship's name and the three resources.
    ctx.fillStyle = '#e8f4ff';
    ctx.font = '700 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('KESTREL', 22, 28);
    ctx.fillStyle = '#7fa8c9';
    ctx.font = '10px ' + MONO;
    ctx.fillText('SV-7 · SURVEY SKIFF', 22, 48);

    const res = [
      { label: 'H3', val: Math.floor(G.res.h3), color: '#7fe3ff' },
      { label: 'TI', val: Math.floor(G.res.ti), color: '#ffb454' },
      { label: 'XC', val: Math.floor(G.res.xc), color: '#c98bff' },
      { label: 'CR', val: Math.floor(G.credits), color: '#ffd76a' },
    ];
    let x = 170;
    for (const r of res) {
      ctx.fillStyle = r.color;
      ctx.font = '700 13px ' + MONO;
      ctx.fillText(r.label, x, 38);
      ctx.fillStyle = '#e8f4ff';
      ctx.font = '700 15px ' + MONO;
      ctx.fillText(String(r.val), x + 26, 38);
      x += 26 + ctx.measureText(String(r.val)).width + 22;
    }

    // Centre: chart progress.
    const cx = W / 2;
    const pct = Math.floor((G.scannedCount / SD.totalPlanets()) * 100);
    ctx.fillStyle = '#9fc3dd';
    ctx.font = '600 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('CHART  ' + G.scannedCount + '/' + SD.totalPlanets() + '  ·  ' + pct + '%', cx, 28);
    bar(ctx, cx - 90, 38, 180, 7, G.scannedCount / SD.totalPlanets(), '#ffd76a');

    // Right, row 1: day clock. Row 2: hull and fuel bars side by side.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8f4ff';
    ctx.font = '700 14px ' + MONO;
    ctx.fillText('DAY ' + G.day + '  ' + G.clockText, W - 22, 28);
    ctx.font = '600 11px ' + FONT;
    ctx.fillStyle = '#9fc3dd';
    ctx.fillText('HULL', W - 200, 50);
    bar(ctx, W - 194, 44, 78, 9, G.ship.hull / G.ship.maxHull, G.ship.hull < 30 ? '#ff5c5c' : '#7fe3a8');
    ctx.fillText('FUEL', W - 104, 50);
    bar(ctx, W - 98, 44, 76, 9, G.ship.fuel / G.ship.maxFuel, G.ship.fuel < 25 ? '#ff5c5c' : '#7fe3ff');
    ctx.restore();
  };

  /** Objective line under the top bar. */
  SD.drawObjective = function (ctx, G) {
    ctx.save();
    ctx.font = '600 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText('◈ ' + G.objective).width + 24;
    panel(ctx, 10, 74, Math.min(w, W - 20), 26, 8);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('◈ ' + G.objective, 22, 88);
    ctx.restore();
  };

  /** The survey log: what was found, when, in the pilot's own words. */
  SD.drawLog = function (ctx, G) {
    const x = W - 330, y = 108, w = 320, h = 322;
    panel(ctx, x, y, w, h, 10);
    ctx.save();
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 12px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('SURVEY LOG', x + 14, y + 18);
    ctx.fillStyle = '#7fa8c9';
    ctx.font = '11px ' + MONO;
    ctx.textAlign = 'right';
    ctx.fillText(G.logEntries.length + ' ENTRIES', x + w - 12, y + 18);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Newest entries, each sized by its own wrapped lines; stop at the
    // panel's foot instead of ever spilling past it.
    const entries = G.logEntries.slice(-7);
    let ly = y + 32;
    const bottom = y + h - 10;
    for (const e of entries) {
      ctx.font = '12px ' + FONT;
      const lines = wrapLines(ctx, e.text, w - 80);
      const eh = lines.length * 15 + 8;
      if (ly + eh > bottom) break;
      ctx.fillStyle = '#7fa8c9';
      ctx.font = '10px ' + MONO;
      ctx.fillText('D' + e.day + ' ' + e.clock, x + 14, ly);
      const color = e.kind === 'discover' ? '#ffd76a'
        : e.kind === 'gain' ? '#7fe3a8'
        : e.kind === 'warn' ? '#ff8a7a'
        : e.kind === 'story' ? '#c98bff' : '#cfe3f5';
      ctx.fillStyle = color;
      ctx.font = '12px ' + FONT;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], x + 66, ly - 1 + i * 15);
      }
      ly += eh;
    }
    ctx.restore();
  };

  /** Wrap text into at most two lines, truncating the tail with an ellipsis. */
  function wrapLines(ctx, text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    let truncated = false;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        if (lines.length >= 2) { truncated = true; break; }
        line = word;
      } else {
        line = test;
      }
    }
    if (!truncated && line) lines.push(line);
    if (truncated && lines.length === 2) {
      let second = lines[1];
      while (second.length > 1 && ctx.measureText(second + '…').width > maxW) {
        second = second.slice(0, -1);
      }
      lines[1] = second + '…';
    }
    return lines;
  }

  /** Minimap: the whole Reach, systems, ship and waypoint at a glance. */
  SD.drawMinimap = function (ctx, G) {
    const x = 10, y = H - 158, w = 208, h = 148;
    panel(ctx, x, y, w, h, 10);
    ctx.save();
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 11px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('VESPER REACH', x + 12, y + 16);
    ctx.fillStyle = '#7fa8c9';
    ctx.font = '10px ' + MONO;
    ctx.textAlign = 'right';
    ctx.fillText('M — FULL CHART', x + w - 10, y + 16);

    const sx = (w - 24) / SD.WORLD_W;
    const sy = (h - 40) / SD.WORLD_H;
    const ox = x + 12, oy = y + 28;
    ctx.textAlign = 'left';
    for (const s of G.world.systems) {
      const px = ox + s.x * sx, py = oy + s.y * sy;
      const done = s.planets.length > 0 && s.planets.every(function (p) { return p.scanned; });
      ctx.fillStyle = s.station ? '#7fe3a8' : done ? '#ffd76a' : '#cfe3f5';
      ctx.beginPath();
      ctx.arc(px, py, done ? 3.4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (s.station) {
        ctx.strokeStyle = '#7fe3a8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Waypoint.
    if (G.waypoint) {
      const px = ox + G.waypoint.x * sx, py = oy + G.waypoint.y * sy;
      ctx.strokeStyle = '#ff8a7a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px - 8, py);
      ctx.lineTo(px + 8, py);
      ctx.moveTo(px, py - 8);
      ctx.lineTo(px, py + 8);
      ctx.stroke();
    }
    // The ship.
    const spx = ox + G.ship.x * sx, spy = oy + G.ship.y * sy;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(spx, spy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(spx, spy, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  /** Discovery banner: the moment a find lands. */
  SD.drawBanner = function (ctx, G) {
    const b = G.banner;
    if (!b) return;
    const p = b.t / b.dur;
    const alpha = p < 0.12 ? p / 0.12 : p > 0.75 ? Math.max(0, (1 - p) / 0.25) : 1;
    const slide = p < 0.15 ? (1 - p / 0.15) * -30 : 0;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(0, slide);
    panel(ctx, W / 2 - 330, 108, 660, 64, 10);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 19px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(b.title, W / 2, 132);
    ctx.fillStyle = '#cfe3f5';
    ctx.font = '13px ' + FONT;
    ctx.fillText(b.sub, W / 2, 156);
    ctx.restore();
  };

  /** Floating "+12 H3" texts in the world. */
  SD.drawFloatTexts = function (ctx, G) {
    ctx.save();
    ctx.font = '700 14px ' + MONO;
    ctx.textAlign = 'center';
    for (const f of G.floatTexts) {
      const p = f.t / f.dur;
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - p * 34);
    }
    ctx.restore();
  };

  /** Controls hint along the bottom. */
  SD.drawControlsHint = function (ctx, G) {
    ctx.save();
    ctx.font = '12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(207, 227, 245, 0.75)';
    ctx.fillText('WASD / Arrows — fly   ·   E — scan   ·   SPACE — mining laser   ·   M — star chart   ·   U — upgrades   ·   N — sound', W / 2, H - 12);
    ctx.restore();
  };

  /** Title screen: the Reach behind a big, confident title. */
  SD.drawTitle = function (ctx, G, time) {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 6, 18, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8f4ff';
    ctx.font = '300 21px ' + FONT;
    ctx.fillText('THE CARTOGRAPHERS’ GUILD PRESENTS', W / 2, 150);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 84px ' + FONT;
    ctx.fillText('STELLAR DRIFT', W / 2, 240);
    ctx.fillStyle = '#cfe3f5';
    ctx.font = '300 22px ' + FONT;
    ctx.fillText('Twelve systems. One skiff. A chart to finish before the window closes.', W / 2, 282);
    ctx.fillStyle = '#7fe3ff';
    ctx.font = '600 15px ' + FONT;
    ctx.fillText('FLY  ·  SCAN  ·  MINE  ·  UPGRADE  ·  FIND THE MERIDIAN', W / 2, 330);

    panel(ctx, W / 2 - 260, 368, 520, 132, 12);
    ctx.fillStyle = '#9fc3dd';
    ctx.font = '13px ' + FONT;
    ctx.textAlign = 'left';
    const lines = [
      'W / ↑ — thrust      A D / ← → — turn      S / ↓ — brake',
      'Hold E near a planet to scan it — scans pay Helium-3, Titanium,',
      'Xenocrystal and survey credits. Mine ice for fuel, crystals for profit.',
      'SPACE fires the mining laser. M opens the star chart. U upgrades the skiff.',
      'Fuel is finite: every burn is a decision. Chart all 12 systems to win.',
    ];
    let ly = 392;
    for (const ln of lines) {
      ctx.fillText(ln, W / 2 - 244, ly);
      ly += 21;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(time * 4) > -0.2 ? '#ffd76a' : '#c9a54a';
    ctx.font = '700 20px ' + FONT;
    ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', W / 2, 556);
    ctx.fillStyle = 'rgba(207, 227, 245, 0.6)';
    ctx.font = '12px ' + FONT;
    ctx.fillText('A complete, original space exploration game — best with sound on (N toggles).', W / 2, 590);
    ctx.restore();
  };

  /** Full star-chart overlay: every system, its state, click to waypoint. */
  SD.drawMapOverlay = function (ctx, G) {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 6, 18, 0.94)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 26px ' + FONT;
    ctx.fillText('STAR CHART — THE VESPER REACH', W / 2, 48);
    ctx.fillStyle = '#cfe3f5';
    ctx.font = '14px ' + FONT;
    ctx.fillText('Click a system to set your waypoint. Gold = charted. Green ring = station. M closes.', W / 2, 74);

    const mapX = 90, mapY = 100, mapW = W - 180, mapH = H - 190;
    panel(ctx, mapX - 10, mapY - 10, mapW + 20, mapH + 20, 12);
    const sx = mapW / SD.WORLD_W, sy = mapH / SD.WORLD_H;
    // Labels that would collide are nudged down, with a leader line back
    // to their star. (Glaciem and Far Lantern sit almost on one row.)
    const placed = [];
    function labelCollides(x0, x1, y0, y1) {
      for (const r of placed) {
        if (x0 < r.x1 && x1 > r.x0 && y0 < r.y1 && y1 > r.y0) return true;
      }
      return false;
    }
    for (const s of G.world.systems) {
      const px = mapX + s.x * sx, py = mapY + s.y * sy;
      const done = s.planets.length > 0 && s.planets.every(function (p) { return p.scanned; });
      const partial = s.planets.some(function (p) { return p.scanned; });
      ctx.fillStyle = done ? '#ffd76a' : partial ? '#c9a54a' : '#cfe3f5';
      ctx.beginPath();
      ctx.arc(px, py, done ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      if (s.station) {
        ctx.strokeStyle = '#7fe3a8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Near the right edge the text runs out of room: right-align it.
      const rightSide = px > mapX + mapW - 300;
      ctx.textAlign = rightSide ? 'right' : 'left';
      const tx = rightSide ? px - 12 : px + 12;
      const scannedN = s.planets.filter(function (p) { return p.scanned; }).length;
      // The map is for navigation: name plus progress only. The flavour
      // notes live in the log and the discovery banners, where they fit.
      const sub = s.planets.length === 0
        ? 'asteroid belt'
        : scannedN + '/' + s.planets.length + ' scanned';
      ctx.font = '700 13px ' + FONT;
      const nameW = ctx.measureText(s.name).width;
      ctx.font = '12px ' + FONT;
      const subW = ctx.measureText(sub).width;
      const labelW = Math.max(nameW, subW);
      const x0 = rightSide ? tx - labelW : tx;
      const x1 = rightSide ? tx : tx + labelW;
      // Nudge the label down while it collides with an earlier one.
      let ly = py;
      let nudged = false;
      for (let t = 0; t < 4 && labelCollides(x0, x1, ly - 16, ly + 18); t++) {
        ly += 28;
        nudged = true;
      }
      placed.push({ x0: x0, x1: x1, y0: ly - 16, y1: ly + 18 });
      if (nudged) {
        ctx.strokeStyle = 'rgba(159, 195, 221, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tx, ly - 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8f4ff';
      ctx.font = '700 13px ' + FONT;
      ctx.fillText(s.name, tx, ly - 2);
      ctx.fillStyle = '#9fc3dd';
      ctx.font = '12px ' + FONT;
      ctx.fillText(sub, tx, ly + 14);
    }
    // Ship position.
    const spx = mapX + G.ship.x * sx, spy = mapY + G.ship.y * sy;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(spx, spy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(spx, spy, 8, 0, Math.PI * 2);
    ctx.stroke();
    if (G.waypoint) {
      const wx = mapX + G.waypoint.x * sx, wy = mapY + G.waypoint.y * sy;
      ctx.strokeStyle = '#ff8a7a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  /** Upgrade panel: spend what you found on a better skiff. */
  SD.drawUpgradePanel = function (ctx, G) {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 6, 18, 0.92)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 300, 150, 600, 380, 14);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 24px ' + FONT;
    ctx.fillText('SKIFF UPGRADES', W / 2, 190);
    ctx.fillStyle = '#cfe3f5';
    ctx.font = '14px ' + FONT;
    ctx.fillText('Spend Titanium and credits. Click an upgrade or press its number. U closes.', W / 2, 216);

    const items = [
      { key: '1', id: 'scanner', name: 'Survey Scanner Mk II', desc: 'Scans 40% faster, +80 scan range', cost: '20 TI · 30 CR' },
      { key: '2', id: 'tank', name: 'Extended Tanks', desc: '+50 max fuel — longer routes, fewer stops', cost: '15 TI · 20 CR' },
      { key: '3', id: 'thrusters', name: 'Efficient Thrusters', desc: '30% less fuel burn on every thrust', cost: '25 TI · 40 CR' },
      { key: '4', id: 'plating', name: 'Ablative Plating', desc: '+50 max hull — bumps hurt less', cost: '20 TI · 25 CR' },
    ];
    let y = 250;
    ctx.textAlign = 'left';
    for (const it of items) {
      const owned = G.upgrades[it.id];
      panel(ctx, W / 2 - 270, y, 540, 56, 10);
      ctx.fillStyle = owned ? '#7fe3a8' : '#ffd76a';
      ctx.font = '700 16px ' + FONT;
      ctx.fillText('[' + it.key + ']  ' + it.name, W / 2 - 254, y + 22);
      ctx.fillStyle = '#cfe3f5';
      ctx.font = '13px ' + FONT;
      ctx.fillText(it.desc, W / 2 - 254, y + 42);
      ctx.textAlign = 'right';
      ctx.fillStyle = owned ? '#7fe3a8' : '#e8f4ff';
      ctx.font = '700 14px ' + MONO;
      ctx.fillText(owned ? 'INSTALLED ✓' : it.cost, W / 2 + 254, y + 32);
      ctx.textAlign = 'left';
      y += 66;
    }
    ctx.restore();
  };

  /** End screens: victory (chart complete) or loss (hull gone). */
  SD.drawEndScreen = function (ctx, G) {
    const won = G.state === 'win';
    ctx.save();
    ctx.fillStyle = won ? 'rgba(6, 18, 10, 0.82)' : 'rgba(20, 6, 6, 0.82)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#ffd76a' : '#ff8a7a';
    ctx.font = '700 56px ' + FONT;
    ctx.fillText(won ? 'CHART COMPLETE' : 'SHIP LOST', W / 2, 190);
    ctx.fillStyle = '#e8f4ff';
    ctx.font = '300 21px ' + FONT;
    ctx.fillText(
      won ? 'The Vesper Reach is charted — every world, every wonder, on one map.'
        : 'The Kestrel broke apart in the dark. The chart keeps what you found.',
      W / 2, 232,
    );
    if (won) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = '700 30px ' + FONT;
      ctx.fillText('RANK  ' + G.rank, W / 2, 288);
      ctx.fillStyle = '#cfe3f5';
      ctx.font = '15px ' + FONT;
      ctx.fillText('S — under 6 days · A — under 8 · B — under 11 · C — the long way home', W / 2, 316);
    }
    panel(ctx, W / 2 - 280, 350, 560, 150, 12);
    ctx.fillStyle = '#9fc3dd';
    ctx.font = '600 13px ' + FONT;
    ctx.textAlign = 'left';
    const stats = [
      'Systems charted:  ' + G.scannedCount + ' / ' + SD.totalPlanets(),
      'Days out:  ' + G.day + '     Time:  ' + G.clockText,
      'Helium-3  ' + Math.floor(G.res.h3) + '   ·   Titanium  ' + Math.floor(G.res.ti) + '   ·   Xenocrystal  ' + Math.floor(G.res.xc),
      'Survey credits earned:  ' + Math.floor(G.credits) + '     Hull left:  ' + Math.floor(G.ship.hull) + '%',
    ];
    let sy = 378;
    for (const s of stats) {
      ctx.fillText(s, W / 2 - 260, sy);
      sy += 28;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(performance.now() / 300) > -0.2 ? '#ffd76a' : '#c9a54a';
    ctx.font = '700 20px ' + FONT;
    ctx.fillText('PRESS R TO FLY AGAIN', W / 2, 560);
    ctx.restore();
  };

  SD.fmtClock = fmtClock;
})();
