// Exercise the browser's WebGL context loss mechanism on a running chapter.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { host } from './host.mjs';
const local = await host();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({
    ignoreHTTPSErrors: local.tls,
    viewport: { width: 1024, height: 576 },
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  // The frame loop stays parked between input events for this check.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (fn) => {
      window.nextFrame = fn;
      return 1;
    };
  });
  const visible = async (id) =>
    page.waitForFunction((id) => !!document.getElementById(id)?.getClientRects().length, id, {
      polling: 120,
    });
  async function click(id) {
    await visible(id);
    const r = await page.locator('#' + id).boundingBox();
    await page.mouse.click(r.x + r.width * 0.5, r.y + r.height * 0.5);
  }
  await page.goto(local.url);
  await click('start');
  await page.keyboard.press('Space');
  await visible('hud');
  const lost = await page.evaluate(() => {
    const ext = document
      .querySelector('#world')
      .getContext('webgl2')
      .getExtension('WEBGL_lose_context');
    ext?.loseContext();
    return !!ext;
  });
  assert.ok(lost);
  await visible('boot');
  assert.match(await page.locator('#loadText').textContent(), /graphics context was lost/);
  await page.reload();
  await click('continue');
  await visible('hud');
  await page.evaluate(() => window.nextFrame(performance.now() + 16));
  assert.equal(await page.locator('#amount').textContent(), '0');
  assert.match(await page.locator('#chapter').textContent(), /Awakening/);
  assert.deepEqual(errors, []);
  console.log(
    'WebGL context loss, guidance, reload and chapter recovery passed',
    browser.version(),
  );
} finally {
  local.close();
  await browser.close();
}
