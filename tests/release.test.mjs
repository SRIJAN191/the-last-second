import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { Timeline } from '../src/time.ts';
import { Journal } from '../src/story.ts';
import { Physics } from '../src/physics.ts';
import { Puzzle } from '../src/puzzle.ts';
import { focus } from '../src/focus.ts';
import { clue } from '../src/guide.ts';
await R.init();

test('a corrupted court exit cannot mint extra seconds on a mill reload', () => {
  const record = { stage: 3, mask: 3, carry: 0, ticks: 1, retries: 0 };
  const journal = new Journal(() => ({ getItem: () => JSON.stringify(record) }));
  for (const carry of [0, 1 / 60, 0.5, 1, 2]) {
    record.carry = carry;
    assert.equal(journal.load()?.carry, carry);
  }
  for (const carry of [2 + 1 / 60, 9, 10, -1, 0.123]) {
    record.carry = carry;
    assert.equal(journal.load(), null);
  }
});
test('an invalid outcome preserves tank and queued allocations for a real choice', () => {
  const t = new Timeline(8);
  t.extract();
  t.transfer(2, 'drive');
  for (const invalid of [null, '', 'RESTORE', 'cancel', 0]) assert.equal(t.route(invalid), false);
  assert.equal(t.left('drive'), 2);
  assert.equal(t.held, 6);
  assert.equal(t.outcome, undefined);
  assert.ok(t.route('preserve'));
  assert.equal(t.committed, 8);
  assert.equal(t.totalTicks, 480);
});
test('a full tank never offers a zero-second recovery', () => {
  const p = new Puzzle(4, 4);
  p.time.extract();
  p.time.transfer(2, 'pendulum');
  p.time.extract();
  assert.equal(p.time.held, 10);
  assert.match(p.hint('pendulum', true), /Reservoir full/);
  assert.doesNotMatch(p.hint('pendulum', true), /Reclaim/);
  assert.equal(p.act('KeyC', 'pendulum', true), 'Reservoir full');
  assert.equal(p.time.totalTicks, 780);
});
test('a moving brake stays targeted even with surplus relic time', () => {
  const p = new Puzzle(3, 2);
  p.time.extract();
  p.act('KeyQ', 'brake', true);
  assert.equal(focus(p, null), 'brake');
  assert.doesNotMatch(p.task, /Extract/);
});
test('the last outer plate determines the worked hint and directional target', () => {
  const g = new Puzzle(2, 2),
    p = new Physics(2);
  try {
    g.time.transfer(0.75, 'east');
    for (let j = 0; j < 60; j++) g.step(p, 0, 0);
    assert.equal(g.outerCount, 1);
    assert.match(clue(g, true), /other outer/);
    assert.equal(focus(g, p), 'west');
    assert.equal(g.time.totalTicks, 120);
  } finally {
    p.dispose();
  }
});
test('an exhausted court with no refundable time gives retry guidance and no false target', () => {
  const g = new Puzzle(2, 2);
  g.time.transfer(2, 'stop');
  assert.ok(g.time.recoverable);
  for (let i = 0; i < 120; i++) g.time.tick();
  assert.equal(g.time.recoverable, false);
  assert.match(g.task, /retry/);
  assert.match(clue(g, true), /retry/);
  assert.equal(focus(g, null), null);
});
test('fully queued lift shows a running prompt even if the selection exceeds the tank', () => {
  const p = new Puzzle();
  p.time.extract();
  p.selected = 6;
  p.act('KeyQ', 'gear', true);
  assert.equal(p.hint('gear', true), 'Lifting gate');
  assert.equal(p.time.held, 2);
});
