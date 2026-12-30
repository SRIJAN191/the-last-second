// Compare the actual loader modules in a clean Chromium page, outside WebGL.
import { build } from 'vite';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await b.newPage();
  async function install(path, name) {
    const [out] = await build({
      configFile: false,
      logLevel: 'error',
      build: {
        write: false,
        lib: { entry: resolve(path, 'src/recordings.ts'), name, formats: ['iife'] },
      },
    });
    await page.addScriptTag({ content: out.output[0].code });
  }
  if (process.env.OLD_BANK) await install(process.env.OLD_BANK, 'prior');
  await install('.', 'current');
  const data = await page.evaluate(async () => {
    const out = [];
    async function go(name) {
      const now = performance.now();
      const bank = await window[name].decodeVoices();
      const ms = performance.now() - now,
        clips = bank.voices || bank;
      const bytes = (a) => a.length * a.numberOfChannels * 4;
      const total =
        [...clips.values()].reduce((n, v) => n + bytes(v), 0) +
        (bank.score ? bytes(bank.score) : 0);
      out.push({
        name,
        ms: Math.round(ms * 10) / 10,
        count: clips.size,
        score: bank.score?.duration,
        bytes: total,
        afterIntro: name === 'prior' ? total : total - bytes(clips.get('intro')),
      });
    }
    for (let i = 0; i < 5; i++) {
      if (window.prior && i % 2 === 0) await go('prior');
      await go('current');
      if (window.prior && i % 2 === 1) await go('prior');
    }
    Object.defineProperty(Uint8Array, 'fromBase64', { value: undefined, configurable: true });
    await go('current');
    window.OfflineAudioContext = undefined;
    const fallback = await window.current.decodeVoices();
    if (fallback.score || fallback.voices.size) throw new Error('missing audio context fallback');
    return out;
  });
  console.log('Chromium', b.version(), 'last entry tests atob. No-audio fallback passed');
  for (const entry of data) {
    console.log(JSON.stringify(entry));
    assert.equal(entry.count, 11);
    if (entry.name === 'current')
      assert.ok(Math.abs(entry.score - 76) < 0.1 && entry.bytes < 18100000);
  }
} finally {
  await b.close();
}
