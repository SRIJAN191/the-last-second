// Render the production graph into PCM using Chromium's Web Audio implementation.
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
const bundle = await build({
  entryPoints: ['src/audio.ts'],
  bundle: true,
  write: false,
  globalName: 'GameSound',
  format: 'iife',
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  const result = await p.evaluate(async () => {
    let ctx;
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, 96000, 48000);
        ctx = this;
      }
      resume() {
        return Promise.resolve();
      }
    };
    async function sample(events, x, vol = 0.8, mute = false, beds = false) {
      const bus = new GameSound.AudioBus();
      bus.start();
      bus.level(vol);
      bus.enable(true);
      bus.muted = mute;
      bus.listen(0, 0, 0, 3);
      if (beds) bus.mix(3, 1, 0, true, true, true);
      for (const k of events) bus.cue(k, { x, z: -1 });
      const buffer = await ctx.startRendering();
      const data = [buffer.getChannelData(0), buffer.getChannelData(1)];
      const rms = (a) => Math.sqrt(a.reduce((n, v) => n + v * v, 0) / a.length);
      return {
        left: rms(data[0]),
        right: rms(data[1]),
        peak: Math.max(...data.map((a) => a.reduce((n, v) => Math.max(n, Math.abs(v)), 0))),
        tail: rms(data[0].slice(36000)),
      };
    }
    const result = {};
    for (const s of [
      'extract',
      'power',
      'freeze',
      'return',
      'stop',
      'stone',
      'tooth',
      'open',
      'seal',
      'echo',
      'bell',
      'cup',
      'step',
      'board',
      'deny',
    ])
      result[s] = await sample([s], 0);
    result.beds = await sample([], 0, 0.8, false, true);
    result.left = await sample(['extract'], -3);
    result.right = await sample(['extract'], 3);
    result.muted = await sample(['bell'], 0, 0.8, true, true);
    result.zero = await sample(['bell'], 0, 0);
    result.overlap = await sample(
      ['power', 'stone', 'freeze', 'tooth', 'return'],
      0,
      1,
      false,
      true,
    );
    return result;
  });
  console.table(result);
  for (const [name, v] of Object.entries(result)) {
    assert.ok(Number.isFinite(v.peak) && v.peak < 1, name);
    if (['zero', 'muted'].includes(name)) assert.equal(v.peak, 0);
    else assert.ok(v.peak > 0.001, name);
  }
  assert.ok(result.left.left > result.left.right * 1.5);
  assert.ok(result.right.right > result.right.left * 1.5);
  assert.ok(result.bell.tail > 0.001);
  assert.deepEqual(errors, []);
  console.log(
    'Stereo direction, signal, bell decay, headroom, mute and zero volume passed',
    browser.version(),
  );
} finally {
  await browser.close();
}
