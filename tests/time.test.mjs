import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Timeline, Clock, HZ, LIFT, CAPACITY, SOURCE } from '../src/time.ts';

function conserved(t) {
  for (const balance of [t.held, t.available, t.queued, t.elapsed]) assert.ok(balance >= 0);
  assert.ok(t.held <= CAPACITY);
  assert.ok(Math.abs(t.held + t.available + t.queued + t.elapsed - SOURCE) < 1e-8);
}
test('source drains only once and empty transfers fail', () => {
  const t = new Timeline();
  assert.equal(t.transfer(3), 'empty');
  assert.equal(t.extract(), 8);
  for (let i = 0; i < 100; i++) assert.equal(t.extract(), 0);
  assert.equal(t.sourcePhase, 'depleted');
  assert.equal(t.transfer(9), 'insufficient');
  assert.equal(t.held, 8);
  conserved(t);
});
test('refreeze retains displacement, restart of motion uses only new funding', () => {
  const t = new Timeline();
  t.extract();
  assert.equal(t.transfer(2), 2);
  for (let i = 0; i < 119; i++) t.tick();
  assert.equal(t.phase, 'active');
  t.tick();
  assert.equal(t.phase, 'frozen');
  for (let i = 0; i < 1000; i++) t.tick();
  assert.equal(t.elapsed, 2);
  assert.equal(t.fraction, 1 / 3);
  assert.equal(t.held, 6);
  assert.equal(t.transfer(5), 4);
  for (let i = 0; i < 240; i++) {
    t.tick();
    conserved(t);
  }
  assert.equal(t.phase, 'open');
  assert.equal(t.transfer(1), 'funded');
  assert.equal(t.held, 2);
});
test('queued transfers share the same six-second limit', () => {
  const t = new Timeline();
  t.extract();
  t.transfer(2);
  t.tick();
  assert.equal(t.transfer(6), 4);
  assert.equal(t.transfer(1), 'funded');
  conserved(t);
  assert.equal(t.held, 2);
  assert.equal(t.demand, 0);
});
test('malformed deposits cannot change state', () => {
  const t = new Timeline();
  t.extract();
  for (const n of [NaN, -1, 0, 0.2, Infinity]) assert.throws(() => t.transfer(n), RangeError);
  conserved(t);
  assert.equal(t.held, 8);
});
test('different frame rates give the same gate position', () => {
  for (const fps of [10, 24, 30, 59, 60, 90, 144, 240]) {
    const t = new Timeline(),
      clock = new Clock();
    t.extract();
    t.transfer(6);
    for (let i = 0; i < fps * 4; i++) clock.advance(1 / fps, () => t.tick());
    assert.equal(t.elapsed, 4);
    conserved(t);
    clock.advance(2, () => t.tick());
    assert.equal(t.elapsed, LIFT);
    assert.equal(t.phase, 'open');
  }
});
test('conservation under mixed extract, transfer and tick sequences', () => {
  for (let i = 1; i <= 64; i++) {
    const t = new Timeline();
    for (let j = 0; j < 12 * HZ; j++) {
      if ((i + j) % 23 === 0) t.extract();
      if (j % (i + 1) === 0) t.transfer(1 + ((i * j) % 8));
      t.tick();
      conserved(t);
    }
  }
});
