import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Score, cues, musicPercent } from '../src/score.ts';
import { tracks } from '../src/dialogue.ts';
test('the score fits inside the recording and both outcomes have different edits', () => {
  for (const [id, [start, len, gain]] of Object.entries(cues)) {
    assert.ok(start >= 0 && start + len <= 76 && gain > 0 && gain < 1);
    if (['intro', 'restore', 'preserve'].includes(id)) assert.equal(len, tracks[id].duration);
  }
  assert.notEqual(cues.restore[0], cues.preserve[0]);
  assert.ok(!('jar' in cues));
});
test('old and invalid music settings migrate safely', () => {
  assert.deepEqual(
    [undefined, '4', null, NaN, Infinity, -4, 49.9, 110, 0].map(musicPercent),
    [65, 65, 65, 65, 65, 0, 50, 100, 0],
  );
});
test('cue offsets survive pause, superseded ends and replay without overlapping', () => {
  const live = new Set(),
    calls = [];
  const node = () => ({
    connect(n) {
      return n;
    },
    disconnect() {},
    gain: {
      setTargetAtTime(v) {
        this.value = v;
      },
      setValueAtTime() {},
      linearRampToValueAtTime() {},
    },
  });
  const ctx = {
    currentTime: 0,
    createGain: node,
    createBufferSource() {
      return {
        ...node(),
        start(t, offset, d) {
          assert.equal(live.size, 0);
          live.add(this);
          calls.push([offset, d]);
        },
        stop() {
          live.delete(this);
        },
      };
    },
  };
  const score = new Score();
  score.connect(ctx, node(), {});
  score.play('intro');
  const old = score.node;
  score.duck(true);
  assert.equal(score.bus.gain.value, 0.65 * 0.37);
  ctx.currentTime = 7;
  score.pause();
  ctx.currentTime = 90;
  score.resume();
  old.onended();
  score.resume();
  assert.deepEqual(calls, [
    [0, 31],
    [7, 24],
  ]);
  score.level(0);
  assert.equal(score.bus.gain.value, 0);
  score.play('tower');
  assert.equal(live.size, 1);
  score.stop();
  score.resume();
  assert.equal(live.size, 0);
});
