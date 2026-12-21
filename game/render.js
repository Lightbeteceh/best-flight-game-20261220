/* SKYDUEL — Canyon Run: flat-shaded poster renderer.
   Bold screenshot-first: huge hero plane, saturated limited palette,
   physical striped gates, faceted canyon, big readable HUD numerals.
   No gradients, no glow — flat colour bands and ink outlines only. */
(function (global) {
  'use strict';

  var W = 1280, H = 800;
  var C = {
    ink: '#2b1530',
    plum: '#3a1c40',
    cream: '#fff3d6',
    paper: '#ffedb8',
    orange: '#f06423',
    orangeDark: '#c24a17',
    teal: '#0e7c86',
    tealDark: '#0a5560',
    skyTop: '#1777b6',
    skyMid: '#35a9d6',
    skyLow: '#8fd8dd',
    sun: '#ffe9a8',
    rockA: '#c4502e',
    rockB: '#a83a24',
    rockC: '#e07a45',
    rockShadow: '#7e2a1e',
    floor: '#1e7a5f',
    floorDark: '#17634c',
    river: '#27b6c9',
    red: '#d92b2b',
    grey: '#8a7f8d'
  };
  var SERIF = '"SkySerif", Georgia, serif';
  var SANS = '"SkySans", Verdana, sans-serif';

  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 3; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function text(ctx, str, x, y, font, fill, align, spacing) {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
    ctx.fillText(str, x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }

  /* ---------- sky, sun, mesas ---------- */
  function drawSky(ctx, race, horizon) {
    ctx.fillStyle = C.skyTop; ctx.fillRect(0, 0, W, horizon * 0.42);
    ctx.fillStyle = C.skyMid; ctx.fillRect(0, horizon * 0.42, W, horizon * 0.34);
    ctx.fillStyle = C.skyLow; ctx.fillRect(0, horizon * 0.76, W, H - horizon * 0.76);
    // Sun: flat disc with a hard ring, upper left.
    ctx.beginPath(); ctx.arc(168, 150, 74, 0, Math.PI * 2);
    ctx.fillStyle = C.orange; ctx.fill();
    ctx.beginPath(); ctx.arc(168, 150, 60, 0, Math.PI * 2);
    ctx.fillStyle = C.sun; ctx.fill();
    // Flat poster clouds, drifting with course progress.
    ctx.fillStyle = C.cream;
    var drift = (race.player.z * 0.012) % 1500;
    var clouds = [[430, 84, 1], [700, 60, 0.7], [1180, 290, 0.8], [90, 262, 0.65], [1020, 120, 0.55]];
    for (var i = 0; i < clouds.length; i++) {
      var cx = ((clouds[i][0] - drift + 1500) % 1500) - 110;
      var cy = clouds[i][1], s = clouds[i][2];
      ctx.beginPath();
      ctx.arc(cx - 52 * s, cy + 6 * s, 30 * s, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(cx - 16 * s, cy - 12 * s, 38 * s, Math.PI * 0.95, Math.PI * 1.95);
      ctx.arc(cx + 30 * s, cy - 8 * s, 34 * s, Math.PI * 1.05, Math.PI * 2.0);
      ctx.arc(cx + 62 * s, cy + 8 * s, 24 * s, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    // Distant mesas on the horizon.
    ctx.fillStyle = '#8c4a63';
    poly(ctx, [[-40, horizon + 6], [60, horizon - 92], [250, horizon - 92], [330, horizon + 6]], '#8c4a63');
    poly(ctx, [[900, horizon + 6], [990, horizon - 118], [1190, horizon - 118], [1280, horizon + 6]], '#7c3f58');
    poly(ctx, [[430, horizon + 4], [520, horizon - 58], [700, horizon - 58], [780, horizon + 4]], '#9a5a6b');
  }

  /* ---------- canyon ---------- */
  function makeProjector(race, horizon) {
    var p = race.player;
    var camX = p.x * 0.58;
    var camY = p.y + 16;
    var F = 980;
    return function (x, y, z) {
      var dz = z - p.z;
      if (dz < 6) return null;
      var s = F / dz;
      return { x: W / 2 + (x - camX) * s, y: horizon - (y - camY) * s, s: s, dz: dz };
    };
  }

  function drawCanyon(ctx, race, project) {
    var Sim = global.SkyduelSim;
    var p = race.player;
    var seg = 110;
    var zFar = p.z + 2860;
    var start = Math.floor(zFar / seg) * seg;
    for (var z1 = start; z1 > p.z - seg; z1 -= seg) {
      var z0 = z1 - seg;
      var idx = Math.round(z1 / seg);
      var hw0 = Sim.canyonHalfWidth(z0), hw1 = Sim.canyonHalfWidth(z1);
      var f0 = Sim.canyonFloorY(z0), f1 = Sim.canyonFloorY(z1);
      var topY0 = 132 + 22 * Math.sin(z0 * 0.0011 + 2.0);
      var topY1 = 132 + 22 * Math.sin(z1 * 0.0011 + 2.0);
      // Clamp the near edge just ahead of the camera so the closest
      // segment always fills the frame edges instead of leaving gaps.
      var zz0 = Math.max(z0, p.z + 14);
      var fl0 = project(-hw0, f0, zz0), fr0 = project(hw0, f0, zz0);
      var fl1 = project(-hw1, f1, z1), fr1 = project(hw1, f1, z1);
      var tl0 = project(-hw0 - 190, topY0, zz0), tr0 = project(hw0 + 190, topY0, zz0);
      var tl1 = project(-hw1 - 190, topY1, z1), tr1 = project(hw1 + 190, topY1, z1);
      var wl0 = project(-hw0, topY0 - 26, zz0), wr0 = project(hw0, topY0 - 26, zz0);
      var wl1 = project(-hw1, topY1 - 26, z1), wr1 = project(hw1, topY1 - 26, z1);
      if (!fl0 || !fr0 || !fl1 || !fr1 || !tl0 || !tr0 || !tl1 || !tr1) continue;

      var shade = idx % 3;
      var leftCol = shade === 0 ? C.rockA : (shade === 1 ? C.rockB : C.rockC);
      var rightCol = shade === 0 ? C.rockB : (shade === 1 ? C.rockC : C.rockA);

      // Plateau tops, then walls, then floor — far to near painter order.
      poly(ctx, [[tl1.x, tl1.y], [wl1.x, wl1.y], [wl0.x, wl0.y], [tl0.x, tl0.y]], C.rockShadow);
      poly(ctx, [[tr1.x, tr1.y], [wr1.x, wr1.y], [wr0.x, wr0.y], [tr0.x, tr0.y]], C.rockShadow);
      poly(ctx, [[wl1.x, wl1.y], [fl1.x, fl1.y], [fl0.x, fl0.y], [wl0.x, wl0.y]], leftCol);
      poly(ctx, [[wr1.x, wr1.y], [fr1.x, fr1.y], [fr0.x, fr0.y], [wr0.x, wr0.y]], rightCol);
      // Strata band across each wall.
      var ml1 = { x: (wl1.x + fl1.x) / 2, y: (wl1.y + fl1.y) / 2 };
      var ml0 = { x: (wl0.x + fl0.x) / 2, y: (wl0.y + fl0.y) / 2 };
      var mr1 = { x: (wr1.x + fr1.x) / 2, y: (wr1.y + fr1.y) / 2 };
      var mr0 = { x: (wr0.x + fr0.x) / 2, y: (wr0.y + fr0.y) / 2 };
      poly(ctx, [[ml1.x, ml1.y], [fl1.x, fl1.y], [fl0.x, fl0.y], [ml0.x, ml0.y]],
        shade === 1 ? C.rockShadow : C.rockB);
      poly(ctx, [[mr1.x, mr1.y], [fr1.x, fr1.y], [fr0.x, fr0.y], [mr0.x, mr0.y]],
        shade === 1 ? C.rockA : C.rockShadow);

      poly(ctx, [[fl1.x, fl1.y], [fr1.x, fr1.y], [fr0.x, fr0.y], [fl0.x, fl0.y]],
        idx % 2 ? C.floor : C.floorDark);
      // Winding river down the middle.
      var rOff0 = 26 * Math.sin(z0 * 0.0018), rOff1 = 26 * Math.sin(z1 * 0.0018);
      var rl0 = project(rOff0 - 17, f0 + 0.6, zz0), rr0 = project(rOff0 + 17, f0 + 0.6, zz0);
      var rl1 = project(rOff1 - 17, f1 + 0.6, z1), rr1 = project(rOff1 + 17, f1 + 0.6, z1);
      if (rl0 && rr0 && rl1 && rr1) {
        poly(ctx, [[rl1.x, rl1.y], [rr1.x, rr1.y], [rr0.x, rr0.y], [rl0.x, rl0.y]], C.river);
      }
    }
  }

  /* ---------- gates ---------- */
  function drawGate(ctx, race, gate, project, isNext, time) {
    var c = project(gate.x, gate.y, gate.z);
    if (!c || c.dz > 2400) return;
    var r = gate.r * c.s;
    if (r < 4) return;
    var lw = Math.max(4, Math.min(26, 4.6 * c.s));
    var colA = C.orange, colB = C.cream;
    if (gate.state === 'hit') { colA = C.teal; colB = C.cream; }
    if (gate.state === 'missed') { colA = C.grey; colB = '#cfc4d4'; }
    // Support struts down to the canyon floor.
    var foot = project(gate.x, global.SkyduelSim.canyonFloorY(gate.z), gate.z);
    if (foot && c.dz < 1500) {
      ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2, lw * 0.32);
      ctx.beginPath();
      ctx.moveTo(c.x - r * 0.72, c.y + r * 0.7); ctx.lineTo(foot.x - r * 0.5, foot.y);
      ctx.moveTo(c.x + r * 0.72, c.y + r * 0.7); ctx.lineTo(foot.x + r * 0.5, foot.y);
      ctx.stroke();
    }
    // Striped ring: alternating arcs, ink edge underneath.
    ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r, 0, 0, Math.PI * 2);
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw + 5; ctx.stroke();
    var stripes = 12;
    for (var i = 0; i < stripes; i++) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, r, r, 0, (i / stripes) * Math.PI * 2, ((i + 1) / stripes) * Math.PI * 2);
      ctx.strokeStyle = i % 2 ? colB : colA;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    // Number flag on top of the ring.
    if (r > 26) {
      var fw = Math.max(34, r * 0.52), fh = Math.max(24, r * 0.36);
      var fx = c.x - fw / 2, fy = c.y - r - fh - lw * 0.4;
      ctx.fillStyle = C.plum; ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.strokeRect(fx, fy, fw, fh);
      text(ctx, String(gate.n), c.x, fy + fh * 0.78,
        '700 ' + Math.round(fh * 0.72) + 'px ' + SANS, C.cream, 'center');
    }
    if (isNext && gate.state === 'open') {
      // Pulsing chevrons pointing into the ring.
      var pulse = 1 + 0.12 * Math.sin(time * 6);
      var cr = r * 1.28 * pulse;
      ctx.fillStyle = C.orange;
      var chev = Math.max(10, r * 0.22);
      [[c.x - cr, c.y, 1], [c.x + cr, c.y, -1]].forEach(function (q) {
        poly(ctx, [[q[0], q[1] - chev], [q[0] + q[2] * chev * 1.1, q[1]], [q[0], q[1] + chev]],
          C.orange, C.ink, 3);
      });
      // No text label under the ring: the number flag and the HUD gate
      // counter already say it, and the hero plane would cover the box.
    }
  }

  function drawRunway(ctx, race, project) {
    var z0 = race.finishZ, z1 = race.runwayZ + 500;
    var a = project(-34, 2, z0), b = project(34, 2, z0);
    var c = project(34, 2, z1), d = project(-34, 2, z1);
    if (!a || !b || !c || !d) return;
    poly(ctx, [[d.x, d.y], [c.x, c.y], [b.x, b.y], [a.x, a.y]], '#4a3b52', C.ink, 3);
    // Chequered finish line.
    var cols = 8;
    for (var i = 0; i < cols; i++) {
      var x0 = -34 + (68 / cols) * i, x1 = -34 + (68 / cols) * (i + 1);
      var p1 = project(x0, 2.4, z0), p2 = project(x1, 2.4, z0);
      var p3 = project(x1, 2.4, z0 + 26), p4 = project(x0, 2.4, z0 + 26);
      if (p1 && p2 && p3 && p4) {
        poly(ctx, [[p4.x, p4.y], [p3.x, p3.y], [p2.x, p2.y], [p1.x, p1.y]],
          i % 2 ? C.ink : C.cream);
      }
    }
  }

  /* ---------- the aeroplane ---------- */
  /* Rear three-quarter view, nose away from camera. span = wingspan px. */
  function drawPlane(ctx, cx, cy, span, bank, pal, number, propPhase) {
    var u = span / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bank);
    ctx.scale(u, u);
    var lw = 0.028;

    // Propeller disc at the nose.
    ctx.beginPath(); ctx.ellipse(0, -0.64, 0.30, 0.07, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,243,214,0.28)'; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 0.7; ctx.stroke();
    ctx.save();
    ctx.translate(0, -0.64); ctx.scale(1, 0.24); ctx.rotate(propPhase);
    ctx.fillStyle = C.ink;
    ctx.fillRect(-0.035, -0.36, 0.07, 0.72);
    ctx.fillRect(-0.36, -0.035, 0.72, 0.07);
    ctx.restore();

    // Tailplane.
    poly(ctx, [[-0.44, 0.40], [-0.40, 0.30], [0.40, 0.30], [0.44, 0.40], [0.36, 0.50], [-0.36, 0.50]],
      pal.wing, C.ink, lw);
    poly(ctx, [[-0.44, 0.40], [-0.40, 0.30], [-0.30, 0.30], [-0.32, 0.47], [-0.36, 0.50]],
      pal.accent, C.ink, lw * 0.8);
    poly(ctx, [[0.44, 0.40], [0.40, 0.30], [0.30, 0.30], [0.32, 0.47], [0.36, 0.50]],
      pal.accent, C.ink, lw * 0.8);

    // Main wing — the big readable shape.
    poly(ctx, [[-1.0, 0.06], [-0.97, -0.13], [-0.14, -0.21], [0.14, -0.21],
               [0.97, -0.13], [1.0, 0.06], [0.88, 0.17], [0.14, 0.10],
               [-0.14, 0.10], [-0.88, 0.17]], pal.wing, C.ink, lw);
    // Wing tip stripes.
    poly(ctx, [[-1.0, 0.06], [-0.97, -0.13], [-0.80, -0.15], [-0.78, 0.14], [-0.88, 0.17]],
      pal.accent, C.ink, lw * 0.8);
    poly(ctx, [[1.0, 0.06], [0.97, -0.13], [0.80, -0.15], [0.78, 0.14], [0.88, 0.17]],
      pal.accent, C.ink, lw * 0.8);
    // Roundels.
    [-0.56, 0.56].forEach(function (rx) {
      ctx.beginPath(); ctx.arc(rx, -0.02, 0.115, 0, Math.PI * 2);
      ctx.fillStyle = pal.roundel; ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 0.8; ctx.stroke();
      ctx.beginPath(); ctx.arc(rx, -0.02, 0.055, 0, Math.PI * 2);
      ctx.fillStyle = C.cream; ctx.fill();
    });
    // Aileron lines.
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 0.55;
    ctx.beginPath();
    ctx.moveTo(-0.78, 0.10); ctx.lineTo(-0.30, 0.05);
    ctx.moveTo(0.78, 0.10); ctx.lineTo(0.30, 0.05);
    ctx.stroke();

    // Fuselage, nose to tail.
    ctx.beginPath();
    ctx.moveTo(0, -0.68);
    ctx.bezierCurveTo(0.13, -0.60, 0.155, -0.34, 0.14, -0.05);
    ctx.bezierCurveTo(0.12, 0.22, 0.07, 0.42, 0.045, 0.54);
    ctx.lineTo(-0.045, 0.54);
    ctx.bezierCurveTo(-0.07, 0.42, -0.12, 0.22, -0.14, -0.05);
    ctx.bezierCurveTo(-0.155, -0.34, -0.13, -0.60, 0, -0.68);
    ctx.closePath();
    ctx.fillStyle = pal.body; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke();
    // Centre stripe.
    ctx.beginPath();
    ctx.moveTo(0, -0.66);
    ctx.bezierCurveTo(0.045, -0.40, 0.05, 0.10, 0.028, 0.52);
    ctx.lineTo(-0.028, 0.52);
    ctx.bezierCurveTo(-0.05, 0.10, -0.045, -0.40, 0, -0.66);
    ctx.closePath();
    ctx.fillStyle = pal.accent; ctx.fill();
    // Canopy.
    ctx.beginPath(); ctx.ellipse(0, -0.20, 0.088, 0.21, 0, 0, Math.PI * 2);
    ctx.fillStyle = C.tealDark; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 0.9; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-0.03, -0.28, 0.032, 0.10, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#bfeef2'; ctx.fill();
    // Pilot helmet dot.
    ctx.beginPath(); ctx.arc(0, -0.10, 0.045, 0, Math.PI * 2);
    ctx.fillStyle = C.cream; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 0.6; ctx.stroke();

    // Vertical fin with race number.
    poly(ctx, [[-0.02, 0.52], [0.0, 0.16], [0.10, 0.30], [0.11, 0.52]],
      pal.accent, C.ink, lw * 0.9);
    if (span > 170) {
      ctx.save();
      ctx.translate(0.045, 0.44); ctx.rotate(0.0);
      text(ctx, number, 0, 0, '700 0.13px ' + SANS, C.cream, 'center');
      ctx.restore();
    }
    // Exhaust stubs.
    ctx.fillStyle = C.ink;
    ctx.fillRect(-0.17, -0.38, 0.05, 0.10);
    ctx.fillRect(0.12, -0.38, 0.05, 0.10);

    ctx.restore();
  }

  var PLAYER_PAL = { wing: C.cream, body: C.cream, accent: C.orange, roundel: C.teal };
  var RIVAL_PAL = { wing: C.plum, body: C.plum, accent: C.cream, roundel: C.orange };

  function drawRival(ctx, race, project, time) {
    var r = race.rival;
    var c = project(r.x, r.y, r.z);
    if (!c || c.dz > 1800) return;
    var span = Math.max(26, Math.min(340, 30 * c.s));
    // Smoke trails streaming back toward the camera.
    ctx.strokeStyle = 'rgba(255,243,214,0.75)';
    ctx.lineWidth = Math.max(2, span * 0.018);
    [-0.82, 0.82].forEach(function (side) {
      ctx.beginPath();
      ctx.moveTo(c.x + side * span * 0.5, c.y + span * 0.05);
      ctx.quadraticCurveTo(
        c.x + side * span * 0.78, c.y + span * 0.30,
        c.x + side * span * 1.05, c.y + span * 0.62);
      ctx.stroke();
    });
    drawPlane(ctx, c.x, c.y, span, -(r.bank || 0), RIVAL_PAL, '13', time * 40);
  }

  /* ---------- HUD ---------- */
  function placard(ctx, x, y, w, h, label, value, unit) {
    ctx.fillStyle = C.cream; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = C.orange; ctx.fillRect(x, y, w, 8);
    text(ctx, label, x + 14, y + 34, '700 19px ' + SANS, C.plum, 'left', 3);
    text(ctx, value, x + 14, y + h - 16, '700 52px ' + SANS, C.ink, 'left');
    if (unit) {
      ctx.font = '700 52px ' + SANS;
      var vw = ctx.measureText(value).width;
      text(ctx, unit, x + 22 + vw, y + h - 16, '700 22px ' + SANS, C.orangeDark, 'left');
    }
  }

  function drawTopBar(ctx, race) {
    ctx.fillStyle = C.plum; ctx.fillRect(0, 0, W, 92);
    ctx.fillStyle = C.orange; ctx.fillRect(0, 92, W, 7);
    text(ctx, 'SKYDUEL', 28, 62, '700 54px ' + SERIF, C.cream, 'left', 2);
    text(ctx, 'CANYON RUN', 30, 86, '700 17px ' + SANS, C.paper, 'left', 6);
    // Gate progress, centre.
    var Sim = global.SkyduelSim;
    text(ctx, 'GATE ' + Math.min(race.nextGate + 1, Sim.GATE_COUNT) + ' / ' + Sim.GATE_COUNT,
      W / 2, 44, '700 34px ' + SANS, C.cream, 'center', 2);
    var pipW = 30, totalW = Sim.GATE_COUNT * pipW;
    for (var i = 0; i < Sim.GATE_COUNT; i++) {
      var g = race.gates[i];
      var px = W / 2 - totalW / 2 + i * pipW;
      ctx.fillStyle = g.state === 'hit' ? C.teal : (g.state === 'missed' ? C.red :
        (i === race.nextGate ? C.orange : '#5a3a63'));
      ctx.fillRect(px + 3, 56, pipW - 6, 16);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.strokeRect(px + 3, 56, pipW - 6, 16);
    }
    // Time and score, right.
    text(ctx, 'TIME', W - 300, 34, '700 17px ' + SANS, C.paper, 'left', 4);
    text(ctx, Sim.formatTime(race.time), W - 300, 80, '700 44px ' + SANS, C.cream, 'left');
    text(ctx, 'SCORE', W - 150, 34, '700 17px ' + SANS, C.paper, 'left', 4);
    text(ctx, String(race.score), W - 150, 80, '700 44px ' + SANS, C.cream, 'left');
  }

  function drawHud(ctx, race, view) {
    var Sim = global.SkyduelSim;
    var p = race.player;
    drawTopBar(ctx, race);

    // Instruments, left column.
    placard(ctx, 24, 118, 196, 104, 'ALTITUDE', String(Math.round(p.y * 14)), 'FT');
    placard(ctx, 24, 236, 196, 104, 'SPEED', String(Math.round(p.speed * 1.94)), 'KT');
    placard(ctx, 24, 354, 196, 104, 'HEADING', String(Math.round(p.heading)).padStart(3, '0') + '°', '');

    // Position badge, right.
    var pos = Sim.position(race);
    var gap = Sim.rivalGap(race);
    ctx.fillStyle = pos === 1 ? C.orange : C.plum;
    ctx.fillRect(W - 220, 118, 196, 104);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(W - 220, 118, 196, 104);
    text(ctx, 'POSITION', W - 206, 152, '700 19px ' + SANS, C.cream, 'left', 3);
    text(ctx, 'P' + pos, W - 206, 210, '700 58px ' + SANS, C.cream, 'left');
    text(ctx, 'RIVAL', W - 40, 178, '700 19px ' + SANS, C.paper, 'right', 2);
    text(ctx, (gap >= 0 ? '+' : '') + gap + 'M', W - 40, 210, '700 30px ' + SANS, C.cream, 'right');

    // Throttle + boost bars, bottom left.
    var bx = 24, by = H - 118;
    ctx.fillStyle = 'rgba(43,21,48,0.88)'; ctx.fillRect(bx, by, 300, 94);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(bx, by, 300, 94);
    text(ctx, 'THROTTLE', bx + 16, by + 32, '700 18px ' + SANS, C.cream, 'left', 3);
    ctx.fillStyle = '#5a3a63'; ctx.fillRect(bx + 16, by + 40, 268, 14);
    ctx.fillStyle = C.orange; ctx.fillRect(bx + 16, by + 40, 268 * p.throttle, 14);
    text(ctx, 'BOOST', bx + 16, by + 76, '700 18px ' + SANS, C.cream, 'left', 3);
    ctx.fillStyle = '#5a3a63'; ctx.fillRect(bx + 110, by + 62, 174, 14);
    ctx.fillStyle = C.teal; ctx.fillRect(bx + 110, by + 62, 174 * race.boost, 14);

    // Controls hint, bottom right.
    ctx.fillStyle = 'rgba(43,21,48,0.88)'; ctx.fillRect(W - 364, H - 118, 340, 94);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(W - 364, H - 118, 340, 94);
    text(ctx, 'STEER  ARROWS / MOUSE', W - 340, H - 84, '700 19px ' + SANS, C.cream, 'left');
    text(ctx, 'THROTTLE W/S   BOOST SPACE', W - 340, H - 54, '700 19px ' + SANS, C.cream, 'left');
    text(ctx, 'CAMERA  C    PAUSE  P', W - 340, H - 24, '700 19px ' + SANS, C.paper, 'left');

    // Rival warning banner.
    if (Math.abs(gap) < 190 && race.phase === 'flying') {
      ctx.save();
      ctx.translate(W / 2, 150); ctx.rotate(-0.028);
      ctx.fillStyle = C.red; ctx.fillRect(-252, -30, 504, 60);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.strokeRect(-252, -30, 504, 60);
      text(ctx, gap >= 0 ? 'RIVAL ON YOUR WING!' : 'RIVAL BEHIND YOU!',
        0, 13, '700 36px ' + SANS, C.cream, 'center', 2);
      ctx.restore();
    }

    // Centre message.
    if (race.messageTimer > 0 && race.message) {
      ctx.font = '700 46px ' + SERIF;
      var mw = ctx.measureText(race.message).width + 56;
      ctx.fillStyle = 'rgba(43,21,48,0.9)';
      ctx.fillRect(W / 2 - mw / 2, 196, mw, 68);
      ctx.strokeStyle = C.orange; ctx.lineWidth = 4;
      ctx.strokeRect(W / 2 - mw / 2, 196, mw, 68);
      text(ctx, race.message, W / 2, 244, '700 46px ' + SERIF, C.cream, 'center', 1);
    }

    if (race.phase === 'crashed') {
      ctx.fillStyle = 'rgba(217,43,43,0.28)'; ctx.fillRect(0, 0, W, H);
      text(ctx, 'CRASHED', W / 2, 380, '700 96px ' + SERIF, C.cream, 'center', 4);
      text(ctx, 'RECOVERING…', W / 2, 432, '700 30px ' + SANS, C.cream, 'center', 6);
    }
    if (view.paused) {
      ctx.fillStyle = 'rgba(43,21,48,0.55)'; ctx.fillRect(0, 0, W, H);
      text(ctx, 'PAUSED', W / 2, 400, '700 84px ' + SERIF, C.cream, 'center', 6);
      text(ctx, 'PRESS P TO FLY ON', W / 2, 450, '700 26px ' + SANS, C.paper, 'center', 4);
    }
  }

  function drawSpeedLines(ctx, race) {
    var p = race.player;
    if (p.speed < 185) return;
    ctx.strokeStyle = 'rgba(255,243,214,0.55)';
    ctx.lineWidth = 5;
    var rng = global.SkyduelSim.mulberry32(Math.floor(race.time * 12));
    for (var i = 0; i < 10; i++) {
      var side = i % 2 ? 1 : -1;
      var x = side > 0 ? W - 30 - rng() * 150 : 30 + rng() * 150;
      var y = 140 + rng() * 520;
      var len = 60 + rng() * 110;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * len * 0.25, y + len); ctx.stroke();
    }
  }

  /* ---------- cockpit ---------- */
  function gauge(ctx, cx, cy, r, label, value, frac) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = C.cream; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r - 10, 0, Math.PI * 2);
    ctx.strokeStyle = C.plum; ctx.lineWidth = 2; ctx.stroke();
    for (var i = 0; i <= 10; i++) {
      var a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18));
      ctx.lineTo(cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30));
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
    }
    var na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(na) * (r - 24), cy + Math.sin(na) * (r - 24));
    ctx.strokeStyle = C.red; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = C.ink; ctx.fill();
    text(ctx, label, cx, cy + r * 0.38, '700 18px ' + SANS, C.plum, 'center', 2);
    text(ctx, value, cx, cy + r * 0.38 + 27, '700 26px ' + SANS, C.ink, 'center');
  }

  function drawCockpit(ctx, race) {
    var p = race.player;
    // Windshield pillars.
    poly(ctx, [[0, 99], [150, 99], [300, H], [0, H]], C.plum, C.ink, 4);
    poly(ctx, [[W, 99], [W - 150, 99], [W - 300, H], [W, H]], C.plum, C.ink, 4);
    // Nose cone.
    poly(ctx, [[W / 2 - 150, H], [W / 2, 560], [W / 2 + 150, H]], C.orange, C.ink, 5);
    poly(ctx, [[W / 2 - 46, H], [W / 2, 560], [W / 2 + 46, H]], C.orangeDark);
    // Gunsight ring.
    ctx.beginPath(); ctx.arc(W / 2, 380, 74, 0, Math.PI * 2);
    ctx.strokeStyle = C.cream; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, 380, 74, 0, Math.PI * 2);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = C.cream; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 104, 380); ctx.lineTo(W / 2 - 40, 380);
    ctx.moveTo(W / 2 + 40, 380); ctx.lineTo(W / 2 + 104, 380);
    ctx.moveTo(W / 2, 276); ctx.lineTo(W / 2, 330);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, 380, 7, 0, Math.PI * 2);
    ctx.fillStyle = C.red; ctx.fill();
    // Dashboard.
    poly(ctx, [[150, H], [330, 620], [W - 330, 620], [W - 150, H]], C.plum, C.ink, 5);
    ctx.fillStyle = C.orange; ctx.fillRect(330, 620, W - 660, 8);
    gauge(ctx, 470, 704, 72, 'ALT FT', String(Math.round(p.y * 14)), p.y / 168);
    gauge(ctx, 640, 696, 80, 'SPEED KT', String(Math.round(p.speed * 1.94)), p.speed / 230);
    gauge(ctx, 810, 704, 72, 'HEADING', String(Math.round(p.heading)).padStart(3, '0') + '°', p.heading / 360);
    // Rivets.
    ctx.fillStyle = C.paper;
    [380, 900].forEach(function (x) {
      [648, 700, 752].forEach(function (y) {
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      });
    });
  }

  /* ---------- screens ---------- */
  function drawWorld(ctx, race, view) {
    var horizon = 348 - race.player.pitch * 90;
    drawSky(ctx, race, horizon);
    var project = makeProjector(race, horizon);
    drawCanyon(ctx, race, project);
    drawRunway(ctx, race, project);
    // Gates far to near.
    var gates = race.gates.slice().sort(function (a, b) { return b.z - a.z; });
    gates.forEach(function (g) {
      drawGate(ctx, race, g, project, race.gates[race.nextGate] === g, view.time);
    });
    drawRival(ctx, race, project, view.time);
    return project;
  }

  function drawRace(ctx, race, view) {
    drawWorld(ctx, race, view);
    var p = race.player;
    if (view.camera === 'cockpit') {
      drawCockpit(ctx, race);
    } else {
      // Hero plane: huge, low in frame, banked with the steering.
      var cx = W / 2 + p.vx * 1.15;
      var cy = 598 - p.vy * 0.55 + Math.sin(view.time * 7) * 4;
      // Soft flat shadow blob under the plane.
      ctx.beginPath(); ctx.ellipse(cx, cy + 150, 300, 34, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(43,21,48,0.30)'; ctx.fill();
      drawPlane(ctx, cx, cy, 640, -p.bank * 0.85, PLAYER_PAL, '7', view.time * 46);
    }
    drawSpeedLines(ctx, race);
    drawHud(ctx, race, view);
  }

  function drawTitle(ctx, race, view) {
    drawWorld(ctx, race, view);
    // Hero plane sweeping in from lower left, banked hard.
    ctx.beginPath(); ctx.ellipse(400, 700, 310, 34, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(43,21,48,0.30)'; ctx.fill();
    drawPlane(ctx, 400, 572, 680, -0.42, PLAYER_PAL, '7', view.time * 46);

    // Masthead with hard offset shadow.
    text(ctx, 'SKYDUEL', 648, 186, '700 104px ' + SERIF, C.ink, 'left', 2);
    text(ctx, 'SKYDUEL', 642, 180, '700 104px ' + SERIF, C.cream, 'left', 2);
    ctx.fillStyle = C.orange; ctx.fillRect(644, 202, 560, 10);
    text(ctx, 'CANYON RUN', 646, 258, '700 44px ' + SANS, C.cream, 'left', 14);
    text(ctx, '12 GATES. ONE RIVAL. NO BRAKES.', 646, 302, '700 24px ' + SANS, C.paper, 'left', 2);

    // Difficulty menu.
    var diffs = ['rookie', 'ace', 'legend'];
    var labels = { rookie: '1  ROOKIE', ace: '2  ACE', legend: '3  LEGEND' };
    diffs.forEach(function (d, i) {
      var x = 646 + i * 196, y = 348;
      var sel = view.difficulty === d;
      ctx.fillStyle = sel ? C.orange : 'rgba(43,21,48,0.88)';
      ctx.fillRect(x, y, 182, 58);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(x, y, 182, 58);
      text(ctx, labels[d], x + 91, y + 39, '700 26px ' + SANS, C.cream, 'center', 1);
    });

    // Controls card.
    ctx.fillStyle = 'rgba(43,21,48,0.9)'; ctx.fillRect(646, 436, 570, 168);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(646, 436, 570, 168);
    ctx.fillStyle = C.orange; ctx.fillRect(646, 436, 570, 8);
    text(ctx, 'STEER        ARROWS / A,D + MOUSE', 674, 484, '700 24px ' + SANS, C.cream, 'left');
    text(ctx, 'CLIMB / DIVE   UP / DOWN', 674, 522, '700 24px ' + SANS, C.cream, 'left');
    text(ctx, 'THROTTLE   W / S      BOOST   SPACE', 674, 560, '700 24px ' + SANS, C.cream, 'left');
    text(ctx, 'CAMERA   C      PAUSE   P      RESTART   R', 674, 592, '700 24px ' + SANS, C.paper, 'left');

    // Start banner.
    ctx.save();
    ctx.translate(931, 672); ctx.rotate(-0.02);
    ctx.fillStyle = C.red; ctx.fillRect(-285, -38, 570, 76);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.strokeRect(-285, -38, 570, 76);
    text(ctx, 'PRESS ENTER TO FLY', 0, 16, '700 42px ' + SANS, C.cream, 'center', 2);
    ctx.restore();
  }

  function drawFinish(ctx, race, view) {
    drawWorld(ctx, race, view);
    var p = race.player;
    drawPlane(ctx, W / 2 + p.vx, 610, 600, -p.bank * 0.7, PLAYER_PAL, '7', view.time * 46);
    drawTopBar(ctx, race);
    ctx.fillStyle = 'rgba(43,21,48,0.45)'; ctx.fillRect(0, 99, W, H - 99);

    var cardX = W / 2 - 340, cardY = 168, cardW = 680, cardH = 452;
    ctx.fillStyle = C.cream; ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.strokeRect(cardX, cardY, cardW, cardH);
    ctx.fillStyle = race.won ? C.teal : C.red; ctx.fillRect(cardX, cardY, cardW, 104);
    text(ctx, race.won ? 'YOU WIN THE DUEL' : 'RIVAL TAKES IT',
      W / 2, cardY + 72, '700 58px ' + SERIF, C.cream, 'center', 1);

    var Sim = global.SkyduelSim;
    var rows = [
      ['FINISH TIME', Sim.formatTime(race.time)],
      ['GATES CLEAR', race.gatesHit + ' / ' + Sim.GATE_COUNT],
      ['CRASHES', String(race.crashes)],
      ['TIME BONUS', '+' + (race.timeBonus || 0)],
      ['FINAL SCORE', String(race.score)]
    ];
    rows.forEach(function (row, i) {
      var y = cardY + 168 + i * 52;
      var last = i === rows.length - 1;
      if (last) { ctx.fillStyle = C.paper; ctx.fillRect(cardX + 24, y - 38, cardW - 48, 52); }
      text(ctx, row[0], cardX + 48, y, '700 26px ' + SANS, C.plum, 'left', 3);
      text(ctx, row[1], cardX + cardW - 48, y,
        '700 ' + (last ? 40 : 32) + 'px ' + SANS, last ? C.orangeDark : C.ink, 'right');
      if (!last) {
        ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cardX + 48, y + 14); ctx.lineTo(cardX + cardW - 48, y + 14); ctx.stroke();
      }
    });
    text(ctx, 'ENTER — RACE AGAIN      T — TITLE', W / 2, cardY + cardH - 22,
      '700 24px ' + SANS, C.plum, 'center', 2);
  }

  function draw(ctx, race, view) {
    ctx.clearRect(0, 0, W, H);
    if (view.screen === 'title') drawTitle(ctx, race, view);
    else if (view.screen === 'finish') drawFinish(ctx, race, view);
    else drawRace(ctx, race, view);
  }

  global.SkyduelRender = { draw: draw, W: W, H: H, C: C };
})(typeof window !== 'undefined' ? window : globalThis);
