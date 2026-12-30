import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Puzzle } from '../src/puzzle.ts';
import { Clock } from '../src/time.ts';
import { Quality } from '../src/quality.ts';
import { Meter } from '../src/metrics.ts';
import { clue, nextHint } from '../src/guide.ts';
test('clues progress from a nudge to a solution to hidden without altering the ledger', () => {
  for (let stage = 1; stage <= 5; stage++) {
    const p = new Puzzle(stage, stage === 1 ? 0 : 2);
    const original = JSON.stringify(p);
    let level = 0;
    for (const expected of [1, 2, 0]) assert.equal((level = nextHint(level)), expected);
    assert.notEqual(clue(p, false), clue(p, true));
    assert.equal(original, JSON.stringify(p));
  }
});
test('guide follows funded lift, bridge approach, mill brake and stationary fork', () => {
  const p = new Puzzle();
  p.time.extract();
  p.time.transfer(2);
  assert.match(clue(p, true), /4 s/);
  p.time.transfer(4);
  assert.match(clue(p, true), /Wait/);
  const m = new Puzzle(3);
  m.checkExit(0, 9);
  assert.match(clue(m, false), /bridge/);
  m.checkExit(0, 3);
  assert.match(clue(m, false), /relic/);
  assert.match(clue(m, true), /brake/);
  m.time.extract();
  assert.match(clue(m, false), /brake/);
  const t = new Puzzle(4);
  t.time.extract();
  t.time.transfer(1, 'pendulum');
  for (let i = 0; i < 60; i++) t.time.tick();
  assert.match(clue(t, true), /fork is aligned/);
});
test('depleted court still teaches return and checkpoint recovery', () => {
  const p = new Puzzle(2, 2);
  p.time.transfer(2, 'center');
  assert.match(clue(p, true), /C .*T /);
  for (let i = 0; i < 120; i++) p.time.tick();
  assert.match(clue(p, false), /retry|retries/);
  assert.equal(p.time.totalTicks, 120);
});
test('nonfinite frame and wheel inputs cannot poison future turns', () => {
  const c = new Clock(),
    p = new Puzzle(2, 2);
  let n = 0;
  for (const invalid of [NaN, Infinity, -Infinity, 0]) {
    c.advance(invalid, () => n++);
    p.adjust(invalid);
  }
  c.advance(-1, () => n++);
  c.advance(0.25, () => n++);
  assert.equal(n, 15);
  assert.equal(p.selected, 0.5);
  p.adjust(1);
  assert.equal(p.selected, 0.75);
});
test('rapid reclaim and spend sequences across carry values conserve every tick', () => {
  for (let carry = 0; carry <= 600; carry += 7) {
    const t = new Puzzle(5, carry / 60).time;
    for (let i = 0; i < 240; i++) {
      t.extract();
      t.transfer(0.25, 'drive');
      t.transfer(0.25, 'anchor');
      if (i % 2) t.recover('drive');
      if (i % 3) t.recover('anchor');
      t.tick();
      assert.equal(t.totalTicks, 540 + carry);
      assert.ok(t.held >= 0 && t.held <= 10);
    }
  }
});
test('rolling interval history expires spikes and resets simulation counters', () => {
  const m = new Meter();
  m.frame(NaN);
  m.frame(-1);
  for (let i = 0; i < 180; i++) m.frame(0.1);
  m.simulation(3, 2);
  assert.match(m.summary(10), /100 ms.*1.50 ms/);
  for (let i = 0; i < 180; i++) m.frame(0.016);
  assert.match(m.summary(62.5), /16 ms.*0.00 ms/);
  m.clear();
  assert.match(m.summary(60), /p95 0 ms/);
});
test('tall windows remain height bounded and identical resizes allocate once', () => {
  Object.assign(globalThis, { innerWidth: 900, innerHeight: 1600, devicePixelRatio: 2 });
  const scene = new T.Scene();
  scene.add(new T.DirectionalLight());
  const sizes = [];
  const q = new Quality(
    { shadowMap: {}, setDrawingBufferSize: (w, h, d) => sizes.push(h * d) },
    scene,
  );
  q.resize();
  q.set(-1);
  q.set(NaN);
  q.set(1.2);
  assert.deepEqual(sizes, [1110]);
  q.set(0);
  q.resize();
  assert.deepEqual(sizes, [1110, 660]);
  q.dispose();
});
