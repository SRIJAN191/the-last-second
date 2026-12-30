// Start from a valid chapter-five fixture. Solve through the controls, then interrupt each film.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { monitor } from './monitor.mjs';
import { host } from './host.mjs';
const local = await host();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});
try {
  const p = await browser.newPage({
    viewport: { width: 800, height: 540 },
    ignoreHTTPSErrors: local.tls,
  });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(monitor);
  await p.addInitScript(() => {
    localStorage.setItem(
      'tls-paradox-1:entry',
      JSON.stringify({ stage: 5, carry: 7.5, mask: 15, ticks: 5000, retries: 1 }),
    );
    localStorage.setItem(
      'tls-paradox-1:prefs',
      JSON.stringify({ level: 0, muted: false, fps: false }),
    );
    let callback,
      t = 0;
    performance.now = () => t;
    window.requestAnimationFrame = (fn) => ((callback = fn), 1);
    window.advance = (n) => callback((t += (n * 1000) / 60));
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('Denied'));
  });
  const click = async (id) => {
    const b = await p.locator('#' + id).boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  };
  const frame = (n) => p.evaluate((n) => window.advance(n), n);
  const key = (k) => p.keyboard.press(k);
  for (const live of [true, false]) {
    await p.goto(local.url);
    await p.waitForFunction(() => !document.querySelector('#menu').hidden, null, {
      polling: 75,
      timeout: 90000,
    });
    await click('continue');
    await frame(410);
    await p.keyboard.down('w');
    await frame(37);
    await p.keyboard.up('w');
    let dx = 0,
      dy = 0;
    async function point(x, y, z) {
      const u = Math.round(Math.atan2(x, -z) * 500),
        v = Math.round((-Math.atan2(y - 1.59, Math.hypot(x, z)) - 0.081) * 500);
      await p.evaluate(
        ([x, y]) => {
          while (x || y) {
            const movementX = Math.min(20, Math.max(-20, x)),
              movementY = Math.min(20, Math.max(-20, y));
            document.dispatchEvent(
              new MouseEvent('mousemove', { movementX, movementY, buttons: 1, bubbles: true }),
            );
            x -= movementX;
            y -= movementY;
          }
        },
        [u - dx, v - dy],
      );
      dx = u;
      dy = v;
    }
    await point(-3.45, 1.54, -0.01);
    await key('e');
    await point(-2.18, 3.38, -2.51);
    await key('q');
    await frame(61);
    await point(2.65, 1.84, -3.76);
    await key('6');
    await key('q');
    await frame(47);
    await point(-2.65, 1.72, -3.85);
    await key('2');
    await key('q');
    await frame(95);
    await point(2.65, 1.84, -3.76);
    await key('c');
    assert.ok(await p.locator('#choice').isVisible());
    await click(live ? 'restore' : 'preserve');
    await p.waitForFunction(() => window.position() > 0.95, null, { polling: 60 });
    await frame(1);
    await key('p');
    assert.ok(await p.evaluate(() => window.takes.at(-1).stopped));
    await key('p');
    assert.ok(await p.evaluate(() => window.takes.at(-1).offset > 0.8));
    await key(live ? 'Enter' : 'Space');
    await frame(1);
    const log = await p.evaluate(() => window.takes);
    assert.ok(log.at(-1).stopped);
    assert.equal(
      await p.locator('#heading').textContent(),
      live ? 'The First Noon' : 'Still, Together',
    );
    console.log('Ending pause, resume and skip', live ? 'restore' : 'preserve', log);
  }
  assert.deepEqual(errors, []);
} finally {
  local.close();
  await browser.close();
}
