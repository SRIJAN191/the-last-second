import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import {
  tracks,
  subtitle,
  voicePercent,
  filmTime,
  edits,
  memories,
  chapters,
} from '../src/dialogue.ts';
import { echoes } from '../src/story.ts';
import { Voice } from '../src/voice.ts';
import { cut, dissolve } from '../src/cinema.ts';

test('all 11 recorded cues are local and the only written cue is the falling jar', () => {
  const keys = Object.keys(tracks)
    .filter((k) => k !== 'jar')
    .sort();
  assert.equal(keys.length, 11);
  assert.deepEqual(
    readdirSync('src/voice').sort(),
    keys.map((k) => k + '.mp3'),
  );
  assert.equal(chapters.length, 5);
  assert.equal(memories.length, 4);
  assert.equal(subtitle('jar', 1).text, echoes[1].text);
});
test('caption tracks are strictly ordered and clear at the tail', () => {
  for (const [id, { duration, lines }] of Object.entries(tracks)) {
    let previous = -1;
    for (const [at, line] of lines) {
      assert.ok(previous < at && at < duration && line.length > 0);
      assert.equal(subtitle(id, at).text, line);
      previous = at;
    }
    assert.equal(subtitle(id, -0.1), undefined);
    assert.equal(subtitle(id, duration), undefined);
  }
});
test('shot retiming is monotone, reaches both cuts and ends in black', () => {
  for (const [id, keys] of Object.entries(edits)) {
    const intro = id === 'intro';
    let prior = -1;
    for (let t = 0; t < tracks[id].duration; t += 1 / 120) {
      const next = filmTime(id, t);
      assert.ok(next >= prior);
      prior = next;
    }
    assert.equal(keys.at(-1), tracks[id].duration);
    for (let i = 0; i < 4; i++) {
      const t = filmTime(id, keys[i]);
      assert.equal(dissolve(t, intro), 1);
      assert.equal(cut(t, intro), Math.min(2, i));
    }
  }
});
test('branch lines remain distinct and the speaker changes on both written messages', () => {
  assert.match(subtitle('preserve', 12).text, /forever/);
  assert.match(subtitle('restore', 12).text, /belongs to them/);
  for (const id of ['letter', 'watch']) {
    assert.equal(subtitle(id, 1).speaker, 'Letter reader');
    assert.equal(subtitle(id, 9.5).speaker, 'Clockmaker');
  }
});
test('legacy, malformed and out-of-range voice preferences', () => {
  for (const v of [null, undefined, NaN, Infinity, '0', {}]) assert.equal(voicePercent(v), 90);
  assert.deepEqual([-1, 0, 15.9, 100, 201].map(voicePercent), [0, 0, 16, 100, 100]);
});
function graph() {
  let live = 0;
  const node = () => ({
    connect(x) {
      return x;
    },
    disconnect() {},
    gain: {
      setTargetAtTime(v) {
        this.value = v;
      },
    },
  });
  const ctx = {
    currentTime: 0,
    createGain: node,
    createConvolver: node,
    createBufferSource() {
      return {
        ...node(),
        start(t, o) {
          assert.equal(live++, 0);
          ctx.lastOffset = o;
        },
        stop() {
          assert.equal(--live, 0);
        },
      };
    },
  };
  const world = node();
  const v = new Voice(new Map(Object.entries(tracks).filter(([k]) => k !== 'jar')));
  v.connect(ctx, world, node(), {});
  return { v, world, ctx, live: () => live };
}
test('overrides, pause, repeated resume, restart and natural completion enforce one speaker', () => {
  const { ctx, v, live, world } = graph();
  v.play('intro');
  ctx.currentTime = 7.2;
  v.pause();
  v.pause();
  ctx.currentTime = 190;
  assert.equal(v.time, 7.2);
  assert.equal(live(), 0);
  v.resume();
  v.resume();
  assert.equal(ctx.lastOffset, 7.2);
  assert.equal(live(), 1);
  v.play('watch');
  v.play('cup');
  assert.equal(ctx.lastOffset, 0);
  assert.equal(world.gain.value, 0.35);
  ctx.currentTime += 6;
  assert.equal(v.update(), undefined);
  assert.equal(world.gain.value, 1);
  v.play('restore');
  v.cancel();
  v.resume();
  assert.equal(live(), 0);
  assert.equal(v.time, 0);
});
test('no Web Audio still provides full timed captions, including the warning', () => {
  const v = new Voice();
  v.play('intro');
  v.pause();
  assert.equal(v.active, 'intro');
  v.play('jar');
  assert.equal(v.active, 'jar');
  assert.match(subtitle(v.active, v.time).text, /ridge/);
  v.cancel();
  assert.equal(v.update(), undefined);
});
