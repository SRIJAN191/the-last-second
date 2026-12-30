// Browser coverage outside the principal walkthrough. Only this harness seeds
// a malformed local save and simulates missing browser capabilities.
import { chromium, webkit, firefox } from 'playwright-core';
import assert from 'node:assert/strict';
import { host } from './host.mjs';
import { mkdir } from 'node:fs/promises';
await mkdir('evidence', { recursive: true });
const local = await host();
const label = (b) => b.name();
async function run(b, width, height, blocked = false) {
  const name = label(b);
  const browser = await b.launch(
    b === chromium
      ? {
          executablePath: process.env.CHROMIUM,
          args: [
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
            '--disable-dev-shm-usage',
          ],
        }
      : b === firefox
        ? { firefoxUserPrefs: { 'webgl.force-enabled': true } }
        : {},
  );
  try {
    const p = await browser.newPage({ ignoreHTTPSErrors: local.tls, viewport: { width, height } });
    p.setDefaultTimeout(90000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    p.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !r.url().startsWith(local.url)) errors.push(r.url());
    });
    await p.addInitScript((disable) => {
      if (disable) {
        const ctx = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (name, ...args) {
          return name === 'webgl2' ? null : ctx.call(this, name, ...args);
        };
      }
      localStorage.setItem('tls-paradox-1:entry', '{broken');
      Element.prototype.requestPointerLock = () =>
        Promise.reject(new DOMException('Denied', 'NotAllowedError'));
      let raf,
        now = 0;
      performance.now = () => now;
      window.requestAnimationFrame = (cb) => {
        raf = cb;
        return 1;
      };
      window.advance = (t) => {
        now += (t * 1000) / 60;
        raf(now);
      };
    }, blocked);
    await p.goto(local.url, { waitUntil: 'load', timeout: 90000 });
    await p.waitForFunction(
      () =>
        !document.querySelector('#menu').hidden ||
        document.querySelector('#boot').classList.contains('failed'),
      undefined,
      { polling: 100 },
    );
    const frame = (t = 1) => p.evaluate((t) => window.advance(t), t);
    const key = async (k) => {
      await p.keyboard.press(k);
      await frame();
    };
    const press = async (k, t) => {
      await p.keyboard.down(k);
      await frame(t);
      await p.keyboard.up(k);
    };
    const text = (id) => p.locator('#' + id).textContent();
    const click = async (id) => {
      const r = await p.locator('#' + id).boundingBox();
      assert.ok(r, id);
      await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    };
    const bounds = async (id) => {
      const r = await p.locator('#' + id).boundingBox();
      assert.ok(
        r && r.y >= 0 && r.x >= 0 && r.width + r.x <= width + 1 && r.height + r.y <= height + 1,
        id + ' bounds',
      );
    };
    console.log(
      name,
      browser.version(),
      width,
      height,
      blocked ? 'deliberately unavailable' : 'default WebGL',
    );
    if (await p.locator('#boot').isVisible()) {
      const msg = await text('loadText');
      console.log('Unsupported context', msg, errors);
      assert.match(msg, /WebGL 2 is unavailable/);
      assert.deepEqual(errors, []);
      await p.screenshot({ path: 'evidence/' + name + '-fallback.jpg', quality: 88 });
      return;
    }
    assert.equal(blocked, false);
    assert.equal(await p.locator('#continue').isVisible(), false);
    for (const id of ['start', 'settings', 'controls', 'quality', 'meter']) await bounds(id);
    await click('controls');
    await bounds('help');
    await click('controls');
    await click('settings');
    await bounds('back');
    await click('opt-large');
    await click('opt-reduced');
    await click('back');
    await click('start');
    await key('Space');
    await frame();
    assert.ok(await p.locator('#hud.large').isVisible());
    assert.match(await text('guide'), /Drag/);
    await key('f');
    await frame(64);
    await frame(64);
    assert.match(await text('fps'), /FPS.*p95[\s\S]*draws/);
    await bounds('fps');
    for (let i = 0; i < 3; i++) {
      await key('r');
      assert.equal(await text('amount'), '0');
      assert.equal(await text('selected'), '2');
    }
    await press('ArrowLeft', 14);
    await press('w', 53);
    assert.match(await text('prompt'), /Extract 8/);
    await key('e');
    assert.equal(await text('amount'), '8');
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    await frame(150);
    assert.equal(await text('heading'), 'Paused');
    await click('start');
    await frame();
    assert.equal(await text('amount'), '8');
    await key('t');
    assert.equal(await text('amount'), '0');
    await frame(60);
    await frame(58);
    await p.waitForTimeout(600);
    await p.screenshot({ path: 'evidence/' + name + '-diagnostics.jpg', quality: 92 });
    assert.deepEqual(errors, []);
    console.log(
      'Passed malformed save, bounds, settings, intro skip, meter, three restarts, keyboard aim, movement, extraction, simulated focus loss, resume, retry, console',
    );
  } finally {
    await browser.close();
  }
}
try {
  for (const [b, w, h, disabled] of [
    [firefox, 1366, 768, false],
    [webkit, 1024, 640, false],
    [chromium, 960, 540, true],
    [chromium, 1600, 900, false],
  ]) {
    if (!process.env.ONLY || label(b) === process.env.ONLY)
      try {
        await run(b, w, h, disabled);
      } catch (e) {
        console.error(e);
        process.exitCode = 1;
      }
  }
} finally {
  local.close();
}
