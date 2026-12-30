import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { Timeline, HZ, Clock } from '../src/time.ts';
import { Physics } from '../src/physics.ts';
import { Puzzle } from '../src/puzzle.ts';
import { receivers } from '../src/layout.ts';
await R.init();
function fixture(stage = 2, carry = 2) {
  const p = new Physics(stage),
    g = new Puzzle(stage, carry);
  return {
    p,
    g,
    t: g.time,
    run(n) {
      for (let i = 0; i < n; i++) g.step(p, 0, 0);
    },
  };
}
test('over-capacity sources stay in the well and rapid inputs conserve exact ticks', () => {
  const t = new Timeline(9, 2);
  assert.equal(t.extract(), 8);
  assert.equal(t.available, 1);
  assert.equal(t.extract(), 0);
  for (let i = 0; i < 12000; i++) {
    if (i % 3 === 0) t.extract();
    t.transfer([0.25, 0.5, 1, 1.25][i % 4], receivers[i % receivers.length]);
    if (i % 5 === 0) t.tick();
    assert.equal(t.totalTicks, 11 * HZ);
    assert.ok(t.held >= 0 && t.held <= 10 && t.available >= 0);
    for (const id of receivers) assert.ok(t.left(id) >= 0);
  }
  assert.equal(t.held, 0);
  assert.equal(t.available, 0);
});
test('a spinning stone freezes in mid-air and resumes from the full state', () => {
  const { p, t, run } = fixture();
  const initial = p.state('center');
  t.transfer(0.25, 'center');
  run(15);
  const saved = p.state('center');
  assert.equal(saved.active, false);
  assert.ok(saved.position.y < initial.position.y && saved.position.y > 3);
  assert.ok(saved.velocity.y < -2.3);
  assert.notDeepEqual(saved.rotation, initial.rotation);
  assert.ok(Math.abs(saved.angular.z) > 1);
  run(150);
  assert.deepEqual(p.state('center'), saved);
  t.transfer(0.25, 'center');
  p.sync(t);
  assert.deepEqual(p.state('center'), { ...saved, active: true });
  run(15);
  const uninterrupted = fixture();
  uninterrupted.t.transfer(0.5, 'center');
  uninterrupted.run(30);
  const a = p.state('center'),
    b = uninterrupted.p.state('center');
  for (const key of ['position', 'rotation', 'angular', 'velocity'])
    for (const prop of Object.keys(a[key])) assert.ok(Math.abs(a[key][prop] - b[key][prop]) < 0.00005);
  p.dispose();
  uninterrupted.p.dispose();
});
test('independent allocations expire on different ticks', () => {
  const { p, t, run } = fixture();
  t.transfer(0.25, 'west');
  t.transfer(0.75, 'east');
  run(15);
  const w = p.state('west');
  assert.ok(!w.active && p.state('east').active);
  assert.equal(t.left('east'), 0.5);
  run(30);
  assert.deepEqual(w, p.state('west'));
  assert.deepEqual([...p.struck], ['east']);
  p.dispose();
});
test('crown deflects off a solid frozen stop, and misses if the stop falls away', () => {
  for (const moving of [false, true]) {
    const { p, t, g, run } = fixture();
    const initial = p.state('stop');
    if (moving) t.transfer(1, 'stop');
    t.transfer(1, 'center');
    run(60);
    if (!moving) {
      assert.deepEqual(p.state('stop'), initial);
      assert.ok(p.state('center').velocity.x < 0);
    } else assert.ok(p.state('center').velocity.x > 0);
    run(125);
    assert.equal(g.open, !moving);
    p.dispose();
  }
});
test('twin plates also open the second gate and physics reset removes contact history', () => {
  const { p, t, g, run } = fixture();
  t.transfer(0.75, 'east');
  run(60);
  assert.ok(!g.latched);
  t.transfer(0.75, 'west');
  run(180);
  assert.ok(g.open);
  p.reset();
  assert.equal(p.struck.size, 0);
  assert.equal(p.state('west').position.y.toFixed(2), '2.68');
  p.dispose();
});
test('water alone rotates the wheel, clutch alone cannot lift, frozen parcels retain state', () => {
  const { p, t, g, run } = fixture(3, 0);
  t.extract();
  g.act('KeyQ', 'water', true);
  assert.equal(t.held, 9);
  t.transfer(1, 'brake');
  run(60);
  assert.ok(g.released);
  t.transfer(2, 'water');
  run(120);
  assert.ok(g.mill.impacts > 0 && g.mill.speed > 0);
  const snapshot = JSON.stringify(g.mill);
  t.transfer(2, 'clutch');
  run(120);
  assert.equal(g.fraction, 0);
  assert.equal(JSON.stringify(g.mill), snapshot);
  p.dispose();
});
test('a partially driven lift holds, resumes and opens with finite credit', () => {
  const { p, t, g, run } = fixture(3, 0);
  t.extract();
  t.transfer(1, 'brake');
  run(60);
  t.transfer(2, 'water');
  run(30);
  t.transfer(1, 'clutch');
  run(90);
  const f = g.fraction;
  assert.ok(f > 0 && f < 1);
  run(120);
  assert.equal(g.fraction, f);
  t.transfer(2.5, 'water');
  t.transfer(2.5, 'clutch');
  run(170);
  assert.equal(t.held, 0);
  assert.equal(t.totalTicks, 540);
  assert.equal(g.fraction, 1);
  p.dispose();
});
test('mill, gravity, rotation and account state agree across render schedules', () => {
  const snapshots = [];
  for (const fps of [12, 30, 60, 144]) {
    const { p, g, t } = fixture(3, 0);
    const clock = new Clock();
    t.extract();
    t.transfer(1, 'brake');
    for (let i = 0; i < fps * 4; i++) {
      if (i === fps) t.transfer(5, 'water');
      if (i === fps * 2) t.transfer(3, 'clutch');
      clock.advance(1 / fps, () => g.step(p, 0, 0));
    }
    snapshots.push([p.state('brake'), g.mill.angle, g.mill.shaft, t.left('water'), t.left('clutch')]);
    p.dispose();
  }
  for (const item of snapshots) assert.deepEqual(item, snapshots[0]);
});
test('two active bodies exchange horizontal momentum during contact', () => {
  const { p, t, run } = fixture();
  t.transfer(1, 'center');
  run(35);
  const before = p.state('center').velocity.x;
  t.transfer(0.5, 'stop');
  run(11);
  assert.ok(p.state('center').active && p.state('stop').active);
  assert.ok(p.state('center').velocity.x < before - 0.25);
  assert.ok(p.state('stop').velocity.x > 3);
  p.dispose();
});
test('the fixed stop blocks the player and never moves on player contact', () => {
  const { p, g } = fixture();
  const initial = p.state('stop');
  for (let i = 0; i < 20; i++) g.step(p, 0.0395, 0);
  for (let i = 0; i < 160; i++) g.step(p, 0, -0.047);
  assert.deepEqual(p.state('stop'), initial);
  assert.ok(p.position.z > -0.82 && p.position.z < -0.65);
  p.dispose();
});
