import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const bundle = await build({
  entryPoints: ['src/audio.ts'],
  bundle: true,
  write: false,
  globalName: 'GameSound',
  format: 'iife',
});
const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const p = await b.newPage();
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const filename of readdirSync('src/voice').filter((x) => x.endsWith('.mp3'))) {
    const name = filename.slice(0, -4);
    const audio = readFileSync('src/voice/' + filename).toString('base64');
    const result = await p.evaluate(
      async ({ name, audio, exportPcm }) => {
        const recording = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(
          Uint8Array.from(atob(audio), (s) => s.charCodeAt(0)).buffer,
        );
        const data = {};
        let ctx;
        window.AudioContext = class extends OfflineAudioContext {
          constructor() {
            super(2, recording.length, 48000);
            ctx = this;
          }
          resume() {
            return Promise.resolve();
          }
        };
        async function trial(key, volume, mute = false, master = 1, beds = false) {
          const bus = new GameSound.AudioBus(new Map([[name, recording]]));
          bus.voice.level(volume);
          bus.start();
          bus.level(master);
          bus.enable(true);
          bus.muted = mute;
          bus.voice.play(name);
          if (beds) {
            bus.mix(2, 0, 1, true);
            bus.cue(name === 'restore' ? 'open' : name === 'preserve' ? 'seal' : 'echo');
          }
          const buffer = await ctx.startRendering();
          const L = buffer.getChannelData(0),
            R = buffer.getChannelData(1);
          let peak = 0,
            s = 0;
          for (let i = 0; i < L.length; i++) {
            peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
            s += L[i] ** 2 + R[i] ** 2;
          }
          data[key] = { peak, rms: Math.sqrt(s / L.length / 2), worldGain: bus.dry.gain.value };
          if (exportPcm && key === 'mix') {
            const pcm = new Int16Array(Math.floor(L.length / 2));
            for (let i = 0; i < pcm.length; i++) pcm[i] = (L[i * 2] + R[i * 2]) * 16383;
            const bytes = new Uint8Array(pcm.buffer);
            const parts = [];
            for (let i = 0; i < bytes.length; i += 8192)
              parts.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
            data.pcm = btoa(parts.join(''));
          }
        }
        await trial('mix', 0.9, false, 0.8, true);
        if (name === 'power') {
          await trial('full', 1);
          await trial('half', 0.5);
          await trial('silent', 0);
          await trial('masterZero', 1, false, 0, true);
          await trial('mute', 1, true, 1, true);
        }
        return data;
      },
      { name, audio, exportPcm: !!process.env.PCM },
    );
    if (result.pcm) {
      writeFileSync(process.env.PCM + '/' + name + '.pcm', Buffer.from(result.pcm, 'base64'));
      delete result.pcm;
    }
    console.log(name, JSON.stringify(result));
    assert.ok(result.mix.peak < 1 && result.mix.rms > 0.015 && result.mix.worldGain < 0.36);
    if (name === 'power') {
      for (const k of ['silent', 'masterZero', 'mute']) assert.equal(result[k].peak, 0);
      assert.ok(
        result.half.rms / result.full.rms > 0.46 && result.half.rms / result.full.rms < 0.71,
      );
      assert.equal(result.silent.worldGain, 1);
    }
  }
  console.log(
    'Production graph with local MP3 files, ducking, headroom, gain and silence checks passed',
  );
} finally {
  await b.close();
}
