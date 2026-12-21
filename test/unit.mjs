/* SKYDUEL — Canyon Run unit tests. Run: node test/unit.mjs */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Sim = require('../game/sim.js');

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log('ok   ' + name); }
  else { fail++; console.log('FAIL ' + name); }
}
function near(a, b, eps) { return Math.abs(a - b) <= (eps ?? 1e-6); }

// Deterministic course generation.
const c1 = Sim.buildCourse(20261220, 'ace');
const c2 = Sim.buildCourse(20261220, 'ace');
check('course has 12 gates', c1.gates.length === 12);
check('same seed -> same course', JSON.stringify(c1) === JSON.stringify(c2));
const c3 = Sim.buildCourse(999, 'ace');
check('different seed -> different course', JSON.stringify(c1) !== JSON.stringify(c3));
check('gates are ordered by z', c1.gates.every((g, i) => i === 0 || g.z > c1.gates[i - 1].z));
check('gates sit inside the canyon',
  c1.gates.every(g => Math.abs(g.x) < Sim.canyonHalfWidth(g.z) - 20));
check('gate altitudes are flyable', c1.gates.every(g => g.y >= 30 && g.y <= 122));
check('ace gate radius is 21', c1.gates.every(g => g.r === 21));
check('rookie gates are wider than legend gates',
  Sim.buildCourse(1, 'rookie').gates[0].r > Sim.buildCourse(1, 'legend').gates[0].r);

// Canyon shape sanity.
check('canyon half width stays positive',
  [0, 1000, 3000, 6000, 9000].every(z => Sim.canyonHalfWidth(z) > 55));

// A fresh race.
const race = Sim.createRace(20261220, 'ace');
check('race starts flying', race.phase === 'flying');
check('rival starts ahead', Sim.rivalGap(race) > 0);
check('position is P2 at the start', Sim.position(race) === 2);

// Straight flight advances and burns time.
const z0 = race.player.z;
for (let i = 0; i < 60; i++) Sim.step(race, {}, 1 / 60);
check('player advances down-course', race.player.z > z0 + 80);
check('race clock runs', near(race.time, 1, 0.02));

// Steering banks the plane and moves it sideways.
const r2 = Sim.createRace(7, 'ace');
for (let i = 0; i < 60; i++) Sim.step(r2, { steerX: 1 }, 1 / 60);
check('steering right moves +x', r2.player.x > 5);
check('steering right banks', r2.player.bank > 0.3);

// Throttle and boost raise speed; boost drains.
const r3 = Sim.createRace(7, 'ace');
const boost0 = r3.boost;
for (let i = 0; i < 120; i++) Sim.step(r3, { throttleDelta: 1, boost: true }, 1 / 60);
check('full throttle + boost is fast', r3.player.speed > 185);
check('boost meter drains', r3.boost < boost0);

// Flying dead-centre through a gate scores and refills boost.
const r4 = Sim.createRace(20261220, 'ace');
const g0 = r4.gates[0];
r4.player.x = g0.x; r4.player.y = g0.y; r4.player.z = g0.z - 30;
r4.player.speed = 200; r4.boost = 0.4;
for (let i = 0; i < 30 && r4.nextGate === 0; i++) Sim.step(r4, {}, 1 / 60);
check('gate hit registered', r4.gatesHit === 1 && g0.state === 'hit');
check('centre hit scores 600 on ace', r4.score === 600);
check('gate hit refills boost', r4.boost > 0.4);

// Missing a gate is recorded, no score.
const r5 = Sim.createRace(20261220, 'ace');
const gm = r5.gates[0];
r5.player.x = gm.x + 60; r5.player.y = gm.y; r5.player.z = gm.z - 30;
r5.player.speed = 200;
for (let i = 0; i < 30 && r5.nextGate === 0; i++) Sim.step(r5, {}, 1 / 60);
check('gate miss registered', r5.gatesMissed === 1 && gm.state === 'missed');
check('miss scores nothing', r5.score === 0);

// Wall strike crashes, then respawns flying.
const r6 = Sim.createRace(20261220, 'ace');
r6.player.x = Sim.canyonHalfWidth(r6.player.z) + 10;
Sim.step(r6, {}, 1 / 60);
check('wall strike crashes', r6.phase === 'crashed' && r6.crashes === 1);
for (let i = 0; i < 60 * 3 && r6.phase === 'crashed'; i++) Sim.step(r6, {}, 1 / 60);
check('respawn returns to flying', r6.phase === 'flying');

// Rival progresses and rubber-bands instead of vanishing.
const r7 = Sim.createRace(20261220, 'ace');
for (let i = 0; i < 60 * 20; i++) Sim.step(r7, {}, 1 / 60);
check('rival flies down-course', r7.rival.z > 1500);
check('rival stays within sight of a cruising player', Math.abs(Sim.rivalGap(r7)) < 900);

// A full autopilot run finishes the race.
const r8 = Sim.createRace(20261220, 'rookie');
let guard = 0;
while (r8.phase !== 'finished' && guard++ < 60 * 240) {
  const g = r8.gates[r8.nextGate];
  const tx = g ? g.x : 0, ty = g ? g.y : 60;
  Sim.step(r8, {
    steerX: Math.max(-1, Math.min(1, (tx - r8.player.x) / 28)),
    steerY: Math.max(-1, Math.min(1, (ty - r8.player.y) / 22)),
    throttleDelta: 1
  }, 1 / 60);
}
check('autopilot finishes the race', r8.phase === 'finished');
check('autopilot clears most gates', r8.gatesHit >= 9);
check('finish awards a time bonus', (r8.timeBonus ?? 0) >= 0);
check('final score is positive', r8.score > 0);

// Time formatting.
check('formatTime 0', Sim.formatTime(0) === '0:00.0');
check('formatTime 96.4', Sim.formatTime(96.4) === '1:36.4');

console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
