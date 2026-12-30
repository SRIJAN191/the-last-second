import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { Timeline, HZ } from '../src/time.ts';
import { Physics } from '../src/physics.ts';
import { Puzzle } from '../src/puzzle.ts';
import { Journal, count, discover, nearby, echoes } from '../src/story.ts';
import { ramp } from '../src/routes.ts';
await R.init();
function area(stage, carry = 0) {
  const p = new Physics(stage),
    g = new Puzzle(stage, carry),
    t = g.time;
  return {
    p,
    g,
    t,
    run(n, dx = 0, dz = 0) {
      for (let i = 0; i < n; i++) g.step(p, dx, dz);
      return p.position;
    },
    send(id, s) {
      g.selected = s;
      return g.act('KeyQ', id, true);
    },
  };
}
test('recover returns only unspent ticks, never the elapsed second', () => {
  const t = new Timeline();
  t.extract();
  t.transfer(3, 'water');
  for (let i = 0; i < 60; i++) t.tick();
  assert.equal(t.recover('water'), 2);
  assert.equal(t.held, 7);
  assert.equal(t.used('water'), 1);
  for (let i = 0; i < 500; i++) assert.equal(t.recover('water'), 0);
  assert.equal(t.totalTicks, 480);
});
test('overflow remains on the receiver and continues ticking', () => {
  const t = new Timeline(11);
  t.extract();
  t.transfer(3, 'drive');
  t.extract();
  assert.equal(t.recover('drive'), 2);
  assert.equal(t.held, 10);
  assert.equal(t.left('drive'), 1);
  assert.equal(t.recover('drive'), 0);
  t.tick();
  assert.equal(t.left('drive'), 59 / 60);
  assert.equal(t.totalTicks, 660);
});
test('repeated simultaneous transfers, top-ups and refunds preserve all accounts', () => {
  const t = new Timeline(200);
  const ids = ['drive', 'anchor', 'center', 'clutch', 'water', 'hammer', 'pendulum'];
  for (let i = 0; i < 12000; i++) {
    t.extract();
    t.transfer(0.75, ids[i % 7]);
    t.recover(ids[(i + 5) % 7]);
    if (i % 3 === 0) t.tick();
    assert.equal(t.totalTicks, 12000);
    assert.ok(t.held >= 0 && t.held <= 10);
  }
  for (let i = 0; i <= 600; i++) assert.equal(new Timeline(0, i / 60).totalTicks, i);
  assert.throws(() => new Timeline(0, 0.123));
});
test('C arrests a falling body without touching its neighbor, then restores momentum', () => {
  const { g, p, t, run, send } = area(2, 2);
  send('center', 1);
  send('west', 1);
  run(13);
  g.act('KeyC', 'center', true);
  p.sync(t);
  const frozen = p.state('center');
  assert.equal(frozen.active, false);
  assert.equal(t.held, 47 / 60);
  run(12);
  assert.deepEqual(p.state('center'), frozen);
  assert.equal(t.left('west'), 35 / 60);
  send('center', 0.5);
  run(1);
  assert.ok(p.state('center').velocity.y < frozen.velocity.y);
  p.dispose();
});
test('timestamped gate progress only accumulates while the drive is in the fork', () => {
  const { p, t, run, send, g } = area(4);
  t.extract();
  send('drive', 1);
  run(60);
  assert.equal(g.fraction, 0);
  send('pendulum', 3);
  run(60);
  g.act('KeyC', 'pendulum', true);
  run(120);
  assert.equal(g.mechanism.aligned(t), true);
  assert.equal(t.held, 7);
  send('drive', 1);
  run(59);
  assert.equal(g.open, false);
  run(1);
  assert.ok(g.open);
  p.dispose();
});
test('continuous pendulum and drive synchronize across two passes', () => {
  const { p, t, run, send, g } = area(4);
  t.extract();
  send('pendulum', 4);
  send('drive', 4);
  run(120);
  assert.ok(g.fraction > 0 && g.fraction < 1);
  run(120);
  assert.ok(g.open);
  assert.equal(t.held, 1);
  p.dispose();
});
test('ramp, rails, entrance, machinery and exit gate constrain walking', () => {
  const { p, run } = area(4);
  p.reset(0, 13.5);
  assert.ok(ramp(13.5) < -1.5 && ramp(4.5) === 0);
  assert.ok(run(100, 0.047).x < 1.12);
  p.reset(0, 13.5);
  assert.ok(Math.abs(run(252, 0, -0.047).z - 1.656) < 0.03);
  p.reset(3.25, 1);
  assert.ok(run(120, 0, -0.047).z > -1.7);
  p.reset(1.56, 1);
  assert.ok(run(150, 0, -0.047).z > -4.18);
  p.reset(-2.13, 1);
  assert.ok(run(120, 0, -0.047).z > -1.88);
  p.dispose();
  const vault = area(5);
  vault.p.reset(0, -1.36);
  assert.ok(vault.run(120, 0, -0.047).z > -2.03);
  vault.p.dispose();
});
test('vault needs an impact, overlap and a full second of spring reserve', () => {
  const { p, t, run, send, g } = area(5);
  t.extract();
  send('drive', 4);
  assert.equal(t.held, 9);
  send('hammer', 0.5);
  run(30);
  assert.ok(!g.hit);
  assert.ok(p.state('hammer').position.x > -1);
  send('hammer', 0.5);
  run(32);
  assert.ok(g.hit);
  send('anchor', 2);
  run(120);
  assert.equal(g.fraction, 0);
  send('drive', 2);
  send('anchor', 2);
  run(120);
  assert.ok(!g.open);
  assert.ok(!g.decide('restore'));
  p.dispose();
});
for (const ending of ['restore', 'preserve'])
  test('vault latches, stalls the spring, recovers and routes once · ' + ending, () => {
    const { p, t, run, send, g } = area(5);
    t.extract();
    send('hammer', 1);
    run(60);
    assert.ok(g.hit);
    send('drive', 6);
    run(60);
    send('anchor', 2);
    run(90);
    assert.equal(t.left('drive'), 3.5);
    run(500);
    assert.equal(t.left('drive'), 3.5);
    assert.ok(!g.decide(ending));
    g.act('KeyC', 'drive', true);
    assert.ok(g.ready);
    assert.ok(g.decide(ending));
    assert.equal(t.outcome, ending);
    assert.equal(t.committed, 3.5);
    assert.equal(t.held, 0);
    assert.equal(t.totalTicks, 540);
    assert.ok(!g.decide('preserve'));
    assert.equal(t.extract(), 0);
    assert.equal(t.recover('drive'), 0);
    p.dispose();
  });
test('chapter retry reconstructs untouched physics, spring and carry', () => {
  const { p, t, run, send, g } = area(5, 1.25);
  t.extract();
  send('hammer', 1);
  run(60);
  assert.ok(g.hit);
  p.reset();
  const again = new Puzzle(5, g.carry);
  assert.equal(again.time.held, 1.25);
  assert.equal(again.time.available, 9);
  assert.ok(!again.hit && !again.ready);
  assert.equal(p.struck.size, 0);
  assert.ok(p.state('hammer').position.y > 3);
  p.dispose();
});
test('echo locations are separate from the temporal budget and discoveries are idempotent', () => {
  const t = new Timeline();
  let mask = 0;
  echoes.forEach((e, i) => {
    assert.equal(nearby(i + 1, e.x, e.z), e);
    assert.equal(nearby(i + 1, 0, 50), undefined);
    mask = discover(discover(mask, i + 1), i + 1);
    assert.equal(count(mask), i + 1);
  });
  assert.equal(mask, 15);
  assert.equal(t.totalTicks, 480);
});
test('entry and preferences round trip, invalid data and blocked storage are tolerated', () => {
  const map = new Map(),
    j = new Journal(() => ({
      getItem: (k) => map.get(k),
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    }));
  const entry = { stage: 4, carry: 47 / 60, mask: 7, ticks: 5120, retries: 1 },
    prefs = { level: 2, muted: true, fps: true };
  j.save('entry', entry);
  j.save('prefs', prefs);
  assert.deepEqual(j.load(), entry);
  assert.deepEqual(j.prefs(), prefs);
  j.save('entry', { ...entry, carry: 11 });
  assert.equal(j.load(), null);
  j.save('entry', null);
  assert.equal(j.load(), null);
  const denied = new Journal(() => {
    throw Error('blocked');
  });
  assert.equal(denied.load(), null);
  assert.ok(!denied.save('entry', entry));
  assert.equal(denied.prefs().level, 1);
  assert.equal(new Journal(() => ({ getItem: () => '{' })).load(), null);
});
