/* SKYDUEL — Canyon Run: input, screens and the main loop. */
(function () {
  'use strict';
  var Sim = window.SkyduelSim;
  var Render = window.SkyduelRender;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var view = {
    screen: 'title',        // title | race | finish
    camera: 'chase',        // chase | cockpit
    difficulty: 'ace',
    paused: false,
    time: 0
  };
  var race = Sim.createRace(20261220, view.difficulty);
  var keys = {};
  var mouse = { active: false, x: 0, y: 0 };
  var seedCounter = 0;

  function newRace() {
    seedCounter++;
    race = Sim.createRace(20261220 + seedCounter * 7919, view.difficulty);
    view.paused = false;
  }

  function startRace() {
    newRace();
    view.screen = 'race';
  }

  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
    if (view.screen === 'title') {
      if (k === '1') view.difficulty = 'rookie';
      if (k === '2') view.difficulty = 'ace';
      if (k === '3') view.difficulty = 'legend';
      if (k === 'enter') startRace();
    } else if (view.screen === 'race') {
      if (k === 'c') view.camera = view.camera === 'chase' ? 'cockpit' : 'chase';
      if (k === 'p') view.paused = !view.paused;
      if (k === 'r') startRace();
      if (k === 't') { view.screen = 'title'; race = Sim.createRace(20261220, view.difficulty); stageTitle(); }
    } else if (view.screen === 'finish') {
      if (k === 'enter') startRace();
      if (k === 't') { view.screen = 'title'; race = Sim.createRace(20261220, view.difficulty); stageTitle(); }
    }
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });

  canvas.addEventListener('pointermove', function (e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', function () {
    if (view.screen === 'title') startRace();
    else if (view.screen === 'finish') startRace();
  });

  function readInput() {
    var steerX = 0, steerY = 0;
    if (keys['arrowleft'] || keys['a']) steerX -= 1;
    if (keys['arrowright'] || keys['d']) steerX += 1;
    if (keys['arrowup']) steerY += 1;
    if (keys['arrowdown']) steerY -= 1;
    if (mouse.active && steerX === 0 && Math.abs(mouse.x) > 0.14) {
      steerX = Math.max(-1, Math.min(1, mouse.x * 1.5));
    }
    if (mouse.active && steerY === 0 && Math.abs(mouse.y) > 0.18) {
      steerY = Math.max(-1, Math.min(1, -mouse.y * 1.4));
    }
    var throttleDelta = 0;
    if (keys['w']) throttleDelta += 1;
    if (keys['s']) throttleDelta -= 1;
    return {
      steerX: steerX,
      steerY: steerY,
      throttleDelta: throttleDelta,
      boost: !!keys[' ']
    };
  }

  /* Title backdrop: park the demo race mid-canyon so the canyon, a gate
     and the rival are all in frame behind the masthead. */
  function stageTitle() {
    var g = race.gates[5];
    race.player.z = g.z - 920;
    race.player.x = 0;
    race.player.y = 98;
    race.player.bank = -0.5;
    race.nextGate = 5;
    for (var i = 0; i < 5; i++) race.gates[i].state = 'hit';
    race.rival.z = race.player.z + 520;
    race.rival.x = 34;
    race.rival.y = 104;
    race.time = 24.6;
  }

  /* Deterministic staged scenes for screenshots: ?shot=action|cockpit|title|finish
     These use the real simulation state and the real renderer. */
  function stageShot(name) {
    race = Sim.createRace(20261220, 'ace');
    if (name === 'title') {
      view.screen = 'title';
      stageTitle();
      view.time = 3.2;
    } else if (name === 'action' || name === 'cockpit') {
      view.screen = 'race';
      view.camera = name === 'cockpit' ? 'cockpit' : 'chase';
      var g = race.gates[6];
      race.nextGate = 6;
      for (var i = 0; i < 6; i++) race.gates[i].state = i === 3 ? 'missed' : 'hit';
      race.gatesHit = 5; race.gatesMissed = 1;
      race.player.z = g.z - 305;
      race.player.x = g.x - 54;
      race.player.y = g.y - 8;
      race.player.vx = 34; race.player.vy = 12;
      race.player.bank = 0.52; race.player.pitch = 0.14;
      race.player.speed = 196; race.player.throttle = 0.94;
      race.player.heading = 24;
      race.rival.z = race.player.z + 108;
      race.rival.x = g.x + 24;
      race.rival.y = g.y + 4;
      race.rival.bank = -0.55;
      race.time = 47.3;
      race.score = 2480;
      race.boost = 0.72;
      race.message = '';
      race.messageTimer = 0;
      view.time = 5.7;
    } else if (name === 'finish') {
      view.screen = 'finish';
      race.gates.forEach(function (gt, i) { gt.state = i === 3 ? 'missed' : 'hit'; });
      race.nextGate = 12;
      race.gatesHit = 11; race.gatesMissed = 1;
      race.player.z = race.finishZ - 760;
      race.player.x = 4; race.player.y = 104;
      race.player.bank = 0.3; race.player.speed = 168; race.player.throttle = 0.8;
      race.rival.z = race.finishZ - 210;
      race.rival.x = -30; race.rival.y = 58;
      race.time = 96.4;
      race.crashes = 1;
      race.timeBonus = 1284;
      race.score = 5124;
      race.won = true;
      race.phase = 'finished';
      view.time = 8.1;
    }
    Render.draw(ctx, race, view);
  }

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot) {
    document.body.classList.add('shot');
    stageShot(shot);
    document.title = 'SKYDUEL shot:' + shot;
    return;
  }

  stageTitle();
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    view.time += dt;
    if (view.screen === 'race' && !view.paused) {
      Sim.step(race, readInput(), dt);
      if (race.phase === 'finished') view.screen = 'finish';
    }
    Render.draw(ctx, race, view);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
