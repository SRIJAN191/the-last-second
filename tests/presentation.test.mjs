import { test } from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat';
import { Physics } from '../src/physics.ts';
import { Puzzle } from '../src/puzzle.ts';
import { spatial } from '../src/stereo.ts';
import { cut, caption, dissolve, openingLength, endingLength } from '../src/cinema.ts';
import { focus, locate } from '../src/focus.ts';
import { options } from '../src/settings.ts';
import { Journal } from '../src/story.ts';

await R.init();
test('both film timelines meet on opaque cuts and reveal a clear center frame', () => {
  for (const intro of [true, false]) {
    const stamps = intro ? [0, 3.2, 6.6, openingLength] : [0, 3.6, 8, endingLength];
    for (let i = 0; i < 3; i++) {
      assert.equal(cut(stamps[i], intro), i);
      assert.equal(dissolve(stamps[i], intro), 1);
      assert.equal(dissolve((stamps[i] + stamps[i + 1]) / 2, intro), 0);
    }
    assert.equal(dissolve(stamps[3], intro), 1);
  }
});
test('bell, seal and the child have distinct cues at the correct story branches', () => {
  assert.match(caption(0), /Ama/);
  assert.match(caption(2.24, 'restore'), /11:59:59/);
  assert.match(caption(2.25, 'restore'), /12:00:00/);
  assert.match(caption(6, 'preserve'), /No bell/);
  assert.notEqual(caption(10, 'restore'), caption(10, 'preserve'));
});
test('spatial gain tapers with distance and rear sources lose treble', () => {
  const right = { x: 2, z: 0 };
  assert.ok(spatial(0, 0, 0, right).pan > 0.8);
  assert.ok(spatial(0, 0, Math.PI, right).pan < -0.8);
  assert.ok(spatial(0, 0, 0, right).gain > spatial(-12, 0, 0, right).gain);
  assert.ok(spatial(0, 0, 0, { x: 0, z: 1 }).cutoff < spatial(0, 0, 0, { x: 0, z: -1 }).cutoff);
  assert.equal(spatial(2, 0, 0, right).pan, 0);
});
test('settings from v0.4.0 migrate with safe defaults, bounded sliders and local persistence', () => {
  const m = new Map(),
    journal = new Journal(() => ({ getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v) }));
  const legacy = { level: 2, fps: true, muted: false };
  journal.save('prefs', legacy);
  assert.equal(options(journal.prefs().options).fov, 67);
  const v = options({
    volume: -10,
    sensitivity: 999,
    fov: NaN,
    guide: false,
    large: true,
    reduced: true,
  });
  assert.deepEqual(v, {
    volume: 0,
    sensitivity: 180,
    fov: 67,
    guide: false,
    large: true,
    reduced: true,
  });
  journal.save('prefs', { ...legacy, options: v });
  assert.deepEqual(options(journal.prefs().options), v);
});
test('first hint follows extraction, stops during fully funded lifting, finds exit', () => {
  const g = new Puzzle(),
    p = new Physics();
  try {
    assert.equal(focus(g, p), 'source');
    g.act('KeyE', 'source', true);
    assert.equal(focus(g, p), 'gear');
    g.selected = 6;
    g.act('KeyQ', 'gear', true);
    assert.equal(focus(g, p), null);
    for (let j = 0; j < 360; j++) g.step(p, 0, 0);
    assert.equal(focus(g, p), 'door');
    assert.equal(g.time.held, 2);
  } finally {
    p.dispose();
  }
});
test('stone marker tracks movement and a latched twin redirects the hint', () => {
  const g = new Puzzle(2, 2),
    p = new Physics(2);
  try {
    p.reset(0, 3);
    g.checkExit(0, 3);
    assert.equal(focus(g, p), 'center');
    const y = locate(2, 'west', p).y;
    g.time.transfer(0.75, 'west');
    for (let j = 0; j < 46; j++) g.step(p, 0, 0);
    assert.ok(locate(2, 'west', p).y < y - 1);
    assert.equal(focus(g, p), 'east');
    assert.equal(g.time.totalTicks, 120);
  } finally {
    p.dispose();
  }
});
test('the mill guides from brake impact to water, clutch and then overlap', () => {
  const g = new Puzzle(3),
    p = new Physics(3);
  try {
    p.reset(0, 3);
    g.checkExit(0, 3);
    assert.equal(focus(g, p), 'source');
    g.time.extract();
    assert.equal(focus(g, p), 'brake');
    g.time.transfer(1, 'brake');
    for (let j = 0; j < 60; j++) g.step(p, 0, 0);
    assert.equal(focus(g, p), 'water');
    g.time.transfer(5, 'water');
    assert.equal(focus(g, p), 'clutch');
    g.time.transfer(3, 'clutch');
    assert.equal(focus(g, p), null);
  } finally {
    p.dispose();
  }
});
test('the village player capsule cannot pass through the child', () => {
  const p = new Physics(2);
  try {
    p.reset(4, 8.6);
    for (let i = 0; i < 50; i++) p.move(0.045, 0, 0);
    assert.ok(p.position.x > 4.4 && p.position.x < 4.8);
  } finally {
    p.dispose();
  }
});
