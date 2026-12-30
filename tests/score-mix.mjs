import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { cues } from '../src/score.ts';
import assert from 'node:assert/strict';
const app = await build({
  entryPoints: ['src/audio.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'Game',
});
const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const p = await b.newPage();
  await p.addScriptTag({ content: app.outputFiles[0].text });
  await p.evaluate(async (data) => {
    const decoder = new OfflineAudioContext(1, 1, 24000);
    window.decode = (b64) =>
      decoder.decodeAudioData(Uint8Array.from(atob(b64), (s) => s.charCodeAt(0)).buffer);
    window.score = await window.decode(data);
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, window.framesToRender, 48000);
        window.current = this;
      }
      resume() {
        return Promise.resolve();
      }
    };
  }, readFileSync('src/score.mp3').toString('base64'));
  for (const [id, [, seconds]] of Object.entries(cues)) {
    const sample = await p.evaluate(
      async ({ id, seconds, voice }) => {
        const recording = await window.decode(voice);
        const d = Math.min(seconds, recording.duration);
        window.framesToRender = Math.floor(d * 48000);
        async function render(volume, music, mute = false) {
          const bus = new Game.AudioBus(new Map([[id, recording]]), window.score);
          bus.voice.level(volume);
          bus.score.level(music);
          bus.start();
          bus.enable(true);
          bus.muted = mute;
          bus.voice.play(id);
          bus.score.play(id);
          const result = await window.current.startRendering();
          const x = result.getChannelData(0);
          const rms = Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
          return { rms, peak: x.reduce((a, v) => Math.max(a, Math.abs(v)), 0) };
        }
        const v = await render(0.9, 0),
          m = await render(0, 0.65),
          mix = await render(0.9, 0.65);
        return {
          seconds: d,
          rate: recording.sampleRate,
          musicRate: window.score.sampleRate,
          voice: v.rms,
          musicUnducked: m.rms,
          marginDB: 20 * Math.log10(v.rms / m.rms),
          peak: mix.peak,
          muted: (await render(0.9, 0.65, true)).peak,
        };
      },
      { id, seconds, voice: readFileSync('src/voice/' + id + '.mp3').toString('base64') },
    );
    console.log(id, JSON.stringify(sample));
    assert.equal(sample.rate, 24000);
    assert.equal(sample.musicRate, 24000);
    assert.ok(
      sample.musicUnducked > 0 && sample.marginDB >= 10 && sample.peak < 1 && sample.muted === 0,
    );
  }
} finally {
  await b.close();
}
