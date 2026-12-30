import R from '@dimforge/rapier3d-compat';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Physics } from '../src/physics.ts';
import { Puzzle } from '../src/puzzle.ts';
import { well, doorX } from '../src/layout.ts';
await R.init();
const physics = new Physics();
function walk(dx, dz, n, progress = 0) {
  for (let i = 0; i < n; i++) physics.move(dx, dz, progress);
  return physics.position;
}
test('all four walls stop motion and permit sliding', () => {
  physics.reset();
  assert.ok(walk(0, 0.047, 260).z < 4.15);
  assert.ok(walk(-0.047, 0, 260).x > -4.7);
  physics.reset();
  walk(0, -0.047, 57);
  assert.ok(walk(0.047, 0, 260).x < 4.67);
  physics.reset();
  assert.ok(walk(0, -0.047, 420).z > -4.12);
  assert.ok(walk(0.047, -0.01, 40).x > 1.5);
});
test('circular pedestal collision and spawn reset', () => {
  physics.reset();
  walk(well.x / 40, 0, 40);
  const p = walk(0, -0.047, 105);
  assert.ok(Math.hypot(p.x - well.x, p.z - well.z) > 0.94 && p.z > well.z);
  physics.reset();
  assert.ok(Math.abs(physics.position.z - 3.4) < 0.001);
});
test('gate blocks up to five seconds, opens at six and permits exit', () => {
  physics.reset();
  walk(doorX / 40, 0, 40);
  const game = new Puzzle();
  assert.ok(walk(0, -0.047, 200).z > -4);
  assert.ok(walk(0, -0.047, 200, 5 / 6).z > -4.19);
  game.checkExit(doorX, -4.5);
  assert.equal(game.complete, false);
  game.time.extract();
  game.time.transfer(6);
  for (let i = 0; i < 360; i++) game.time.tick();
  const pos = walk(0, -0.047, 24, game.time.fraction);
  game.checkExit(pos.x, pos.z);
  assert.equal(game.complete, true);
});
test('interaction needs a target within reach and wheel selection clamps', () => {
  const p = new Puzzle();
  p.act('KeyE', 'source', false);
  p.act('KeyE', null, true);
  p.act('KeyQ', 'source', true);
  assert.equal(p.time.held, 0);
  for (let i = 0; i < 30; i++) p.adjust(-1);
  assert.equal(p.selected, 1);
  for (let i = 0; i < 30; i++) p.adjust(1);
  assert.equal(p.selected, 8);
});
