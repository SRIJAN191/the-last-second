import { chromium } from 'playwright-core';
import { monitor } from './monitor.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});
try {
  const p = await b.newPage({ viewport: { width: 900, height: 540 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await p.addInitScript(monitor);
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      if (!(this instanceof ScriptProcessorNode) && node === this.context.destination) {
        const tap = this.context.createAnalyser();
        connect.call(this, tap);
        window.output = () => {
          const data = new Float32Array(2048);
          tap.getFloatTimeDomainData(data);
          return Math.max(...data.map(Math.abs));
        };
      }
      return connect.call(this, node, ...args);
    };
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('Denied'));
    let t = 0,
      callback;
    performance.now = () => t;
    window.requestAnimationFrame = (fn) => ((callback = fn), 1);
    window.tick = (ms) => callback((t += ms));
  });
  const key = (k) => p.keyboard.press(k);
  const tick = (ms = 16) => p.evaluate((ms) => window.tick(ms), ms);
  const click = async (id) => {
    const r = await p.locator('#' + id).boundingBox();
    await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  };
  const text = (id) => p.locator('#' + id).textContent();
  const get = () => p.evaluate(() => window.takes);
  const wait = async (t) => p.waitForFunction((t) => window.position() >= t, t, { polling: 60 });
  await p.goto(pathToFileURL(resolve('dist/index.html')).href);
  await p.waitForFunction(() => !document.querySelector('#menu').hidden, null, {
    polling: 100,
    timeout: 90000,
  });
  await click('start');
  await wait(0.9);
  await tick();
  assert.match(await text('caption'), /village/);
  await key('p');
  const before = await text('caption');
  assert.ok((await get())[0].stopped);
  assert.ok(await p.evaluate(() => window.musicLog.at(-1).stopped));
  await p.waitForTimeout(1200);
  await tick(3000);
  assert.equal(await text('caption'), before);
  await key('p');
  const resumed = (await get())[1];
  assert.ok(resumed.offset > 0.85 && resumed.offset < 4);
  const score = await p.evaluate(() => window.musicLog.at(-1));
  assert.ok(Math.abs(score.offset - resumed.offset) < 0.05);
  console.log('Film pause/offset resume', resumed.offset, score);
  await wait(3.9);
  await tick();
  assert.match(await text('caption'), /Ours ended/);
  await key('m');
  await p.waitForTimeout(550);
  assert.ok(await p.evaluate(() => window.output() < 0.000001));
  await key('m');
  await wait(7.9);
  await p.waitForFunction(() => window.output() > 0.015, undefined, { polling: 25 });
  console.log('Post-master mute and audible unmute passed');
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.match(await text('hold'), /Resume/);
  await key('p');
  await key('Space');
  await tick();
  assert.ok((await get()).at(-1).stopped);
  assert.ok(await p.evaluate(() => window.musicLog.at(-1).stopped));
  assert.ok(await p.locator('#hud').isVisible());
  const approach = async () => {
    await p.keyboard.down('a');
    await tick(550);
    await p.keyboard.up('a');
    await key('v');
    await tick();
    await wait(0.9);
    await tick();
    assert.match(await text('story'), /Two cups/);
  };
  await approach();
  const count = (await get()).length;
  await key('v');
  assert.equal((await get()).length, count);
  await key('Escape');
  assert.ok((await get()).at(-1).stopped);
  await click('start');
  await tick();
  assert.ok((await get()).at(-1).offset > 0.8);
  await key('t');
  await tick();
  assert.ok((await get()).at(-1).stopped);
  assert.ok(await p.locator('#story').isHidden());
  await approach();
  await key('r');
  await tick();
  assert.ok((await get()).at(-1).stopped);
  assert.ok(await p.locator('#story').isHidden());
  console.log(
    'Blur, skip, repeated V, gameplay pause, resume, retry and full restart passed',
    await get(),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
