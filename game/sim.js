/* SKYDUEL — Canyon Run: deterministic flight-race simulation.
   Pure logic, no DOM. Runs in the browser and under Node for tests.
   World axes: x = lateral across the canyon, y = altitude, z = down-course.
   The player always flies toward +z; steering moves x/y, throttle moves z. */
(function (global) {
  'use strict';

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var DIFFICULTIES = {
    rookie: { label: 'ROOKIE', gateR: 26, rivalSpeed: 118, gust: 0, scoreMul: 1 },
    ace:    { label: 'ACE',    gateR: 21, rivalSpeed: 138, gust: 5, scoreMul: 2 },
    legend: { label: 'LEGEND', gateR: 16, rivalSpeed: 154, gust: 10, scoreMul: 3 }
  };

  var GATE_COUNT = 12;
  var GATE_SPACING = 460;
  var COURSE_START_Z = 520;

  /* Canyon half-width at a given z: walls breathe in and out so the
     course is never a straight tube. Deterministic in z alone. */
  function canyonHalfWidth(z) {
    return 105 + 34 * Math.sin(z * 0.0016) + 16 * Math.sin(z * 0.0043 + 1.7);
  }
  function canyonFloorY(z) {
    return 6 * Math.sin(z * 0.0021 + 0.4);
  }

  function buildCourse(seed, difficultyKey) {
    var diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.ace;
    var rng = mulberry32(seed);
    var gates = [];
    var x = 0, y = 62;
    for (var i = 0; i < GATE_COUNT; i++) {
      var z = COURSE_START_Z + i * GATE_SPACING;
      var hw = canyonHalfWidth(z);
      x += (rng() * 2 - 1) * 52;
      x = Math.max(-(hw - 42), Math.min(hw - 42, x));
      y += (rng() * 2 - 1) * 30;
      y = Math.max(34, Math.min(118, y));
      gates.push({ n: i + 1, x: Math.round(x), y: Math.round(y), z: z, r: diff.gateR, state: 'open' });
    }
    var finishZ = COURSE_START_Z + GATE_COUNT * GATE_SPACING + 240;
    return { gates: gates, finishZ: finishZ, runwayZ: finishZ + 420 };
  }

  function createRace(seed, difficultyKey) {
    var diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.ace;
    var course = buildCourse(seed, difficultyKey);
    return {
      seed: seed,
      difficulty: difficultyKey,
      diff: diff,
      gates: course.gates,
      finishZ: course.finishZ,
      runwayZ: course.runwayZ,
      phase: 'flying',           // flying | crashed | finished
      time: 0,
      score: 0,
      gatesHit: 0,
      gatesMissed: 0,
      nextGate: 0,
      crashTimer: 0,
      crashes: 0,
      boost: 1,                  // 0..1 boost meter
      message: '',
      messageTimer: 0,
      player: {
        x: -14, y: 62, z: 0,
        vx: 0, vy: 0,
        speed: 132,              // knots-ish display units == m/s here
        throttle: 0.62,
        bank: 0, pitch: 0,
        heading: 18
      },
      rival: {
        x: 26, y: 74, z: 60,
        speed: diff.rivalSpeed,
        gate: 0,                 // gate the rival is heading for
        wobble: mulberry32(seed ^ 0x9e3779b9)
      },
      rng: mulberry32(seed ^ 0x51ab)
    };
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function setMessage(race, text) {
    race.message = text;
    race.messageTimer = 2.2;
  }

  /* input: {steerX:-1..1, steerY:-1..1, throttleDelta:-1..1, boost:bool} */
  function step(race, input, dt) {
    if (race.phase === 'finished') return race;
    var p = race.player;

    if (race.phase === 'crashed') {
      race.crashTimer -= dt;
      p.speed = Math.max(0, p.speed - 160 * dt);
      p.z += p.speed * dt * 0.4;
      if (race.crashTimer <= 0) {
        // Respawn centred, a little before the next gate, speed restored.
        var g = race.gates[Math.min(race.nextGate, race.gates.length - 1)];
        p.x = g ? g.x * 0.5 : 0;
        p.y = 68;
        p.z = Math.max(0, (g ? g.z : race.finishZ) - 520);
        p.vx = 0; p.vy = 0; p.speed = 126; p.bank = 0; p.pitch = 0;
        race.phase = 'flying';
        setMessage(race, 'BACK IN THE AIR');
      }
      return race;
    }

    race.time += dt;
    if (race.messageTimer > 0) race.messageTimer -= dt;

    // Throttle and boost.
    p.throttle = clamp(p.throttle + (input.throttleDelta || 0) * dt * 0.55, 0.15, 1);
    var boosting = !!(input.boost && race.boost > 0.02);
    if (boosting) race.boost = clamp(race.boost - dt * 0.32, 0, 1);
    else race.boost = clamp(race.boost + dt * 0.07, 0, 1);
    var targetSpeed = 74 + p.throttle * 96 + (boosting ? 44 : 0);
    p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 1.6);

    // Steering: bank into lateral moves, pitch into climbs/dives.
    var gust = race.diff.gust * Math.sin(race.time * 0.9 + p.z * 0.002);
    var ax = (input.steerX || 0) * 150 + gust;
    var ay = (input.steerY || 0) * 118;
    p.vx = clamp(p.vx + ax * dt, -86, 86);
    p.vy = clamp(p.vy + ay * dt, -72, 72);
    // Aerodynamic drag always, stronger hands-off, so the plane settles
    // instead of oscillating across the canyon.
    p.vx *= Math.pow(input.steerX ? 0.30 : 0.10, dt);
    p.vy *= Math.pow(input.steerY ? 0.26 : 0.10, dt);
    p.bank += (clamp(p.vx / 86, -1, 1) * 0.92 - p.bank) * Math.min(1, dt * 6);
    p.pitch += (clamp(p.vy / 72, -1, 1) * 0.5 - p.pitch) * Math.min(1, dt * 6);
    p.heading = (18 + p.x * 0.22 + p.vx * 0.35 + 360) % 360;

    var prevZ = p.z;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.speed * dt;
    p.y = clamp(p.y, 4, 168);

    // Gate crossing.
    var gate = race.gates[race.nextGate];
    if (gate && prevZ < gate.z && p.z >= gate.z) {
      var dx = p.x - gate.x, dy = p.y - gate.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= gate.r) {
        gate.state = 'hit';
        race.gatesHit++;
        var centre = dist <= gate.r * 0.42;
        var pts = (centre ? 300 : 180) * race.diff.scoreMul;
        race.score += pts;
        race.boost = clamp(race.boost + 0.22, 0, 1);
        setMessage(race, centre ? 'DEAD CENTRE +' + pts : 'GATE ' + gate.n + ' CLEAR +' + pts);
      } else {
        gate.state = 'missed';
        race.gatesMissed++;
        setMessage(race, 'GATE ' + gate.n + ' MISSED');
      }
      race.nextGate++;
    }

    // Canyon walls and floor.
    var hw = canyonHalfWidth(p.z);
    if (Math.abs(p.x) > hw - 6 || p.y <= canyonFloorY(p.z) + 7) {
      race.phase = 'crashed';
      race.crashTimer = 1.6;
      race.crashes++;
      race.score = Math.max(0, race.score - 150);
      setMessage(race, 'CRASHED — RECOVERING');
      return race;
    }

    stepRival(race, dt);

    // Finish: cross the finish line after the last gate.
    if (p.z >= race.finishZ) {
      race.phase = 'finished';
      var timeBonus = Math.max(0, Math.round((150 - race.time) * 12)) * race.diff.scoreMul;
      race.score += timeBonus;
      race.timeBonus = timeBonus;
      race.won = race.rival.z < race.finishZ;
      setMessage(race, race.won ? 'YOU WIN THE DUEL' : 'RIVAL TAKES IT');
    }
    return race;
  }

  /* The rival flies gate to gate with a wobble and gentle rubber-banding
     so the duel stays visible instead of vanishing up the canyon. */
  function stepRival(race, dt) {
    var r = race.rival;
    var target = race.gates[Math.min(r.gate, race.gates.length - 1)];
    var tx = target ? target.x : 0;
    var ty = target ? target.y : 66;
    var tz = target ? target.z : race.finishZ;
    if (r.z >= tz && r.gate < race.gates.length) r.gate++;

    var gap = r.z - race.player.z;
    var rubber = clamp(-gap * 0.045, -16, 20);
    var wob = Math.sin(race.time * 1.7 + r.z * 0.01) * 7;
    r.speed += ((race.diff.rivalSpeed + rubber) - r.speed) * Math.min(1, dt * 0.8);
    r.x += clamp((tx + wob - r.x) * dt * 1.5, -70 * dt, 70 * dt);
    r.y += clamp((ty + Math.cos(race.time * 1.3) * 5 - r.y) * dt * 1.5, -56 * dt, 56 * dt);
    r.z += r.speed * dt;
    r.bank = clamp((tx - r.x) * 0.02, -0.85, 0.85);
  }

  function position(race) {
    return race.player.z >= race.rival.z ? 1 : 2;
  }

  function rivalGap(race) {
    return Math.round(race.rival.z - race.player.z);
  }

  function formatTime(seconds) {
    var m = Math.floor(seconds / 60);
    var s = seconds - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  var api = {
    DIFFICULTIES: DIFFICULTIES,
    GATE_COUNT: GATE_COUNT,
    canyonHalfWidth: canyonHalfWidth,
    canyonFloorY: canyonFloorY,
    buildCourse: buildCourse,
    createRace: createRace,
    step: step,
    position: position,
    rivalGap: rivalGap,
    formatTime: formatTime,
    mulberry32: mulberry32
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SkyduelSim = api;
})(typeof window !== 'undefined' ? window : globalThis);
