// Verify the drag fallback with the browser's own clock when pointer lock is denied.
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 900, height: 540 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage unavailable', 'SecurityError');
      },
    });
    Element.prototype.requestPointerLock = () =>
      Promise.reject(new DOMException('Unavailable', 'NotAllowedError'));
  });
  await p.goto(pathToFileURL(resolve('dist/index.html')).href);
  assert.equal(await p.locator('#continue').isVisible(), false);
  await p.locator('#settings').click({ timeout: 60000 });
  for (const id of ['large', 'reduced']) await p.locator('#opt-' + id).check();
  await p.locator('#back').click();
  await p.locator('#start').click({ timeout: 60000 });
  await p.keyboard.press('Space');
  await p.locator('#hud').waitFor({ state: 'visible' });
  await p.waitForFunction(() =>
    document.querySelector('#notice').textContent.includes('Session only'),
  );
  assert.ok(await p.locator('#hud.large').isVisible());
  assert.ok(await p.locator('#sequence').isHidden());
  console.log('Storage denied, session fallback active, larger HUD and opening skip passed');
  await p.keyboard.press('f');
  const measure = async (preset) => {
    const sample = await p.evaluate(async () => {
      const start = performance.now();
      for (let i = 0; i < 12; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
      return performance.now() - start;
    });
    console.log(
      preset,
      '12 rAF intervals at 900x540 in ms',
      sample,
      'effective FPS',
      12000 / sample,
      'final buffer width',
      await p.locator('canvas').getAttribute('width'),
    );
  };
  await measure('Medium initial');
  await measure('Medium second sample');
  assert.match(await p.locator('#fps').textContent(), /\d+\.\d FPS/);
  await p.keyboard.press('g');
  await p.keyboard.press('g');
  await p.waitForFunction(() => document.querySelector('#quality').textContent.endsWith('Low'));
  await measure('Low transition');
  await measure('Low second sample');
  await p.mouse.move(450, 270);
  await p.mouse.down();
  await p.mouse.move(270, 270, { steps: 3 });
  await p.mouse.up();
  await p.waitForFunction(
    () => document.querySelector('#prompt').textContent.includes('Move closer'),
    null,
    { timeout: 30000 },
  );
  console.log(await p.locator('#prompt').textContent());
  assert.match(await p.locator('#status').textContent(), /Time relic/);
  await p.keyboard.down('w');
  await p.waitForFunction(
    () => document.querySelector('#prompt').textContent.includes('Extract 8'),
    null,
    { timeout: 30000 },
  );
  await p.keyboard.up('w');
  await p.keyboard.press('e');
  await p.waitForFunction(() => document.querySelector('#amount').textContent === '8');
  assert.equal(await p.locator('.mote').count(), 0);
  console.log('Reduced motion suppressed transfer motes');
  await p.keyboard.press('Escape');
  await p.locator('#menu').waitFor({ state: 'visible' });
  assert.equal(await p.locator('#heading').textContent(), 'Paused');
  await p.locator('#again').click({ timeout: 30000 });
  await p.waitForFunction(() => document.querySelector('#amount').textContent === '0');
  assert.deepEqual(errors, []);
  console.log('Real-time drag, movement, extract, pause and menu restart passed');
} finally {
  await b.close();
}
