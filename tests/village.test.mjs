import R from '@dimforge/rapier3d-compat';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Physics } from '../src/physics.ts';
import { Puzzle } from '../src/puzzle.ts';
import { doorX } from '../src/layout.ts';
import { elevation, entries, newOrigin } from '../src/routes.ts';
await R.init();
function walk(p, x, z, n, open = 0) {
  for (let i = 0; i < n; i++) p.move(x * 0.047, z * 0.047, open);
  return p.position;
}
function near(actual, wanted, epsilon = 0.03) {
  assert.ok(Math.abs(actual - wanted) < epsilon, actual + ' expected near ' + wanted);
}
test('gate coordinates carry lateral offset and slope meets both landings', () => {
  for (const stage of [2, 3]) {
    const pos = newOrigin(stage, doorX - 0.24, -4.31);
    near(pos.x, -0.24);
    near(pos.z, entries[stage] - 0.01);
  }
  near(elevation(21.7), 2.2);
  near(elevation(16), 1.1);
  near(elevation(4), 0);
});
test('village lane reaches puzzle and both side alleys reconnect', () => {
  const p = new Physics(2);
  for (const side of [-1, 1]) {
    p.reset(0, 21.22);
    near(walk(p, 0, -1, 142).z, 14.55);
    near(walk(p, side, 0, 184).x, side * 8.648);
    near(walk(p, -side, 0, 184).x, 0);
    near(walk(p, 0, -1, 237).z, 3.41);
  }
  p.dispose();
});
test('homes, shrine and side parapets stop the capsule', () => {
  const p = new Physics(2);
  p.reset(0, 18);
  near(walk(p, 1, 0, 170).x, 3.78, 0.05);
  p.reset(0, 10.81);
  near(walk(p, -1, 0, 160).x, -1.24);
  for (const sign of [-1, 1]) {
    p.reset(0, 14.5);
    near(walk(p, sign, 0, 310).x, sign * 10.61, 0.05);
  }
  p.dispose();
});
test('courtyard walls block lateral shortcuts and closed gate', () => {
  const p = new Physics(2);
  for (const x of [-3, doorX, 3.4]) {
    p.reset(x, -2.6);
    assert.ok(walk(p, 0, -1, 120).z > -4.3);
  }
  p.reset(doorX, -2.6);
  assert.ok(walk(p, 0, -1, 42, 1).z < -4.3);
  p.dispose();
});
test('both bridge railings, mill doorway and far overlook are accessible only along path', () => {
  const p = new Physics(3);
  for (const side of [-1, 1]) {
    p.reset(0, 11.7);
    near(walk(p, side, 0, 86).x, side * 0.975);
    assert.ok(walk(p, 0, -1, 180).z > 4.7);
    p.reset(doorX, -7);
    near(walk(p, side, 0, 86, 1).x, doorX + side * 0.97);
  }
  p.reset(0, 10.66);
  near(walk(p, 0, -1, 154).z, 3.42);
  p.reset(doorX, -3.24);
  near(walk(p, 0, -1, 205, 1).z, -11.21, 0.06);
  p.dispose();
});
test('exploration hints switch to puzzle objectives without altering resource balances', () => {
  for (const stage of [2, 3]) {
    const g = new Puzzle(stage, 1.75);
    g.hints = true;
    g.checkExit(0, entries[stage]);
    assert.match(g.tip, stage === 2 ? /inlay/ : /relic/);
    g.checkExit(0, 3.4);
    assert.match(g.tip, stage === 2 ? /deflect/ : /brake/);
    assert.equal(g.time.held, 1.75);
    assert.equal(g.time.available, stage === 2 ? 0 : 9);
  }
});
