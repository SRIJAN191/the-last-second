import { monitor } from './monitor.mjs';
import { chromium, webkit } from 'playwright-core';
import { host } from './host.mjs';
const local = await host();
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const wk = process.env.ENGINE === 'webkit';
const folder = wk ? 'evidence/webkit' : 'evidence';
await mkdir(folder, { recursive: true });
const browser = wk
  ? await webkit.launch()
  : await chromium.launch({
      executablePath: process.env.CHROMIUM,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--disable-dev-shm-usage',
      ],
    });
const context = await browser.newContext({
  ignoreHTTPSErrors: local.tls,
  viewport: { width: 1280, height: 720 },
});
context.setDefaultTimeout(90000);
console.log(browser.browserType().name(), browser.version(), wk ? 'drag fallback' : 'pointer lock');
const errors = [];
async function newTab() {
  const p = await context.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  p.on('request', (r) => {
    if (/^https?:/.test(r.url()) && r.url() !== local.url) errors.push(r.url());
  });
  p.on('download', () => errors.push('Unexpected download'));
  if (wk)
    await p.addInitScript(() => {
      Element.prototype.requestPointerLock = () =>
        Promise.reject(new DOMException('Denied', 'NotAllowedError'));
    });
  await p.addInitScript(monitor);
  // Control only the browser clock and input. No game state hooks.
  await p.addInitScript(() => {
    let now = 0,
      callback;
    performance.now = () => now;
    window.requestAnimationFrame = (fn) => {
      callback = fn;
      return 1;
    };
    window.advance = (ms) => {
      now += ms;
      callback(now);
    };
  });
  return p;
}
let p = await newTab();
const frame = (ticks = 1) => p.evaluate((t) => window.advance((t * 1000) / 60), ticks);
async function listenAt(t, d) {
  const clip = await p.evaluate(() => window.takes.at(-1));
  assert.ok(clip && Math.abs(clip.duration - d) < 0.09, JSON.stringify(clip) + ' expected ' + d);
  await p.waitForFunction((t) => window.position() >= t, t, { polling: 60, timeout: 40000 });
  const actual = await p.evaluate(
    async (freeze) => {
      // Software screenshot readbacks may outlast a subtitle. Hold only the
      // browser audio clock during a film still, then continue from that sample.
      if (freeze) await window.observedAudio.suspend();
      return window.position();
    },
    [31, 13, 14.55].includes(d) && t < d,
  );
  console.log('Voice sample', d, 'target', t, 'actual', actual);
  await frame();
}
async function playback(durations) {
  const log = await p.evaluate(() => window.takes);
  console.log('Audio buffers', JSON.stringify(log));
  for (const d of durations)
    assert.ok(
      log.some((x) => Math.abs(x.duration - d) < 0.02 && x.peak > 0.001),
      'No signal ' + d,
    );
}
const text = (id) => p.locator('#' + id).textContent();
const click = async (id) => {
  const rect = await p.locator('#' + id).boundingBox();
  await p.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
};
const shot = async (id) => {
  await p.screenshot({ path: folder + '/' + id + '.jpg', quality: 95 });
  await p.evaluate(async () => {
    if (window.observedAudio?.state === 'suspended') await window.observedAudio.resume();
  });
  console.log(id);
};
const move = async (key, ticks) => {
  await p.keyboard.down(key);
  await frame(ticks);
  await p.keyboard.up(key);
};
const look = async (x) =>
  p.evaluate((x) => {
    while (x) {
      const movementX = Math.max(-25, Math.min(25, x));
      document.dispatchEvent(new MouseEvent('mousemove', { movementX, buttons: 1, bubbles: true }));
      x -= movementX;
    }
  }, x);
const key = async (k) => {
  await p.keyboard.press(k);
  await frame();
};
const locked = async () =>
  wk
    ? assert.ok(await p.evaluate(() => !document.pointerLockElement))
    : p.waitForFunction(() => !!document.pointerLockElement, undefined, {
        polling: 70,
        timeout: 4000,
      });
const wheel = async (delta) =>
  p.evaluate((delta) => window.dispatchEvent(new WheelEvent('wheel', { deltaY: delta })), delta);
try {
  await p.goto(local.url);
  await p.waitForFunction(() => !document.querySelector('#menu').hidden, undefined, {
    polling: 100,
  });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1350);
  await shot('01-title');
  await click('settings');
  assert.ok(await p.locator('#preferences').isVisible());
  await p.locator('#opt-volume').focus();
  await p.keyboard.press('ArrowLeft');
  assert.equal(await text('val-volume'), '79%');
  await p.locator('#opt-voice').focus();
  await p.keyboard.press('ArrowLeft');
  assert.equal(await text('val-voice'), '89%');
  await p.locator('#opt-music').focus();
  await p.keyboard.press('ArrowLeft');
  assert.equal(await text('val-music'), '64%');
  for (const id of ['sensitivity', 'fov']) {
    const field = p.locator('#opt-' + id);
    const old = await field.inputValue();
    await field.focus();
    await p.keyboard.press('ArrowRight');
    assert.notEqual(await field.inputValue(), old);
    await p.keyboard.press('ArrowLeft');
    assert.equal(await field.inputValue(), old);
  }
  for (const id of ['large', 'guide', 'reduced']) {
    const field = p.locator('#opt-' + id);
    const old = await field.isChecked();
    await click('opt-' + id);
    assert.notEqual(await field.isChecked(), old);
    await click('opt-' + id);
  }
  await shot('01-settings');
  await click('back');
  assert.ok(!(await p.locator('#preferences').isVisible()));
  await click('controls');
  assert.ok(await p.locator('#help').isVisible());
  await click('controls');
  await click('sound');
  assert.equal(await p.locator('#sound').getAttribute('aria-label'), 'Enable sound');
  await click('sound');
  for (const label of ['High', 'Low', 'Medium']) {
    await click('quality');
    await frame();
    assert.ok((await text('quality')).endsWith(label));
    const width = Number(await p.locator('canvas').getAttribute('width'));
    assert.equal(width, label === 'Low' ? 880 : 1280);
    console.log(label, width);
  }
  await click('meter');
  await p.screenshot({ type: 'jpeg' }); // Drain graphics preset changes before starting audio.
  await click('start');
  await locked();
  assert.ok(await p.locator('#sequence').isVisible());
  for (const [t, id, words] of [
    [1.7, '01a-spring', /village/],
    [10, '01b-clock', /mountain/],
    [28.15, '01c-relic', /belongs/],
  ]) {
    await listenAt(t, 31);
    assert.match(await text('caption'), words);
    await shot(id);
  }
  await listenAt(31.1, 31);
  assert.ok(await p.locator('#hud').isVisible());
  await p.waitForTimeout(220);
  await frame();
  await p.waitForTimeout(620);
  assert.ok(await p.locator('#fps').isVisible());
  await key('f');
  assert.ok(!(await p.locator('#fps').isVisible()));
  await shot('02-chamber');
  await key('h');
  assert.match(await text('guide'), /amber light/);
  assert.ok(await p.locator('#focus').isVisible());
  await shot('02-guide');
  await key('h');
  assert.match(await text('guide'), /8 s/);
  await key('h');
  assert.equal(await text('amount'), '0');
  assert.equal(await text('selected'), '2');
  await look(1);
  await look(-1);
  await move('a', 33);
  await key('v');
  assert.match(await text('story'), /The cup/);
  await listenAt(1, 6);
  await shot('01d-memory');
  await listenAt(6.05, 6);
  await move('d', 33);
  await move('w', 60);
  await look(-388);
  await frame();
  console.log('source', await text('prompt'));
  assert.match(await text('prompt'), /Extract 8/);
  await key('e');
  await listenAt(0.85, 4.65);
  await frame(14);
  await shot('02-extract');
  assert.equal(await text('amount'), '8');
  assert.equal(await text('prompt'), 'Relic depleted');
  await key('e');
  assert.equal(await text('amount'), '8');
  await look(388);
  await move('d', 53);
  await move('w', 55);
  await look(250);
  await frame();
  console.log('gear', await text('prompt'));
  assert.match(await text('prompt'), /6 s needed/);
  await key('q');
  assert.equal(await text('amount'), '6');
  await frame(46);
  const before = await text('progress');
  assert.match(before, /Lifting/);
  await key('Escape');
  assert.ok(await p.locator('#menu').isVisible());
  await frame(180);
  await click('start');
  await locked();
  await frame(0);
  assert.equal(await text('progress'), before);
  await frame(82);
  assert.match(await text('progress'), /Frozen.*2 \/ 6/);
  await shot('03-refrozen');
  for (let i = 0; i < 6; i++) await wheel(-100);
  await key('q');
  assert.match(await text('notice'), /Insufficient/);
  assert.equal(await text('amount'), '6');
  for (let i = 0; i < 4; i++) await wheel(100);
  await frame();
  assert.equal(await text('selected'), '4');
  await key('q');
  await frame(250);
  assert.equal(await text('amount'), '2');
  assert.equal(await text('progress'), 'Gate open');
  await look(-250);
  await move('a', 20);
  await shot('04-open');
  await p.keyboard.press('g');
  assert.match(await text('quality'), /High/);
  await move('w', 59);
  assert.match(await text('chapter'), /Silent Village/);
  await move('w', 36);
  await listenAt(1, 4.03);
  await shot('04-reveal');
  await key('h');
  assert.match(await text('guide'), /shrine/);
  await key('h');
  await key('h');
  await move('w', 106);
  await look(-183);
  await frame();
  await shot('04-village');
  await look(183);
  await move('d', 184);
  await shot('04-alley');
  await move('a', 184);
  await move('w', 159);
  await move('d', 88);
  await look(765);
  await frame();
  assert.equal(await text('prompt'), '');
  await shot('04-spring');
  await look(-765);
  await move('a', 88);
  await move('a', 37);
  await key('v');
  assert.match(await text('story'), /falling jar/);
  await move('d', 37);
  await frame(420);
  await look(-838);
  await frame();
  await shot('04-pot');
  await look(838);
  await move('w', 78);
  console.log('Village task', await text('task'));
  assert.match(await text('task'), /plates/);
  await key('h');
  assert.match(await text('guide'), /deflect/);
  await key('h');
  assert.match(await text('guide'), /0.75/);
  await key('h');
  assert.equal(await text('amount'), '2');
  let dx = 0,
    dy = 0;
  const aim = async (x, y, z) => {
    const destX = Math.round(Math.atan2(x, -z) * 500);
    const destY = Math.round((-Math.atan2(y - 1.59, Math.hypot(x, z)) - 0.081) * 500);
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
      [destX - dx, destY - dy],
    );
    dx = destX;
    dy = destY;
    await frame(0);
    console.log(
      await text('chapter'),
      await text('status'),
      await text('prompt'),
      await text('progress'),
    );
  };
  const select = async (n) => {
    const delta = n - Number(await text('selected'));
    for (let i = 0; i < Math.abs(delta) * 4; i++) await wheel(-Math.sign(delta) * 100);
  };
  const face = () => aim(0, 1.59, -1);
  const exit = async () => {
    await face();
    await move('d', 33);
    await p.screenshot({ type: 'jpeg' }); // Drain pending renders before crossing.
    await move('w', 145);
    dx = dy = 0;
    await frame(0);
  };
  await p.waitForTimeout(630);
  await shot('05-gravity');
  await move('w', 41);
  await aim(-1.13, 3.45, -2.873);
  assert.match(await text('status'), /Crown/);
  // Optional silent capture. Sample one real WebGL frame every three
  // simulation ticks, using keyboard and aiming events throughout.
  const capture = process.env.CAPTURE;
  let seq = 0;
  const record = async (n, track) => {
    for (let j = 1; j <= n; j++) {
      if (track) await track(j / n);
      await frame(3);
      await p.screenshot({
        path: capture + '/' + String(seq++).padStart(4, '0') + '.jpg',
        quality: 96,
      });
    }
  };
  if (capture) {
    await mkdir(capture, { recursive: true });
    await record(11);
    await p.keyboard.press('q');
    await record(10);
    await record(8);
    await record(11, (f) => aim(-1.13 + 1.075 * f, 3.45 - 1.235 * f, -2.873));
    await record(10);
  } else {
    await key('q');
    await frame(29);
    await aim(-0.055, 2.215, -2.873);
  }
  assert.match(await text('status'), /Frozen/);
  assert.equal(await text('amount'), '1.5');
  await shot('06-suspended');
  if (capture) {
    await p.keyboard.press('q');
    await record(12, (f) => aim(-0.055, 2.215 - 1.5 * f, -2.873));
    await record(44);
    console.log('Crown capture frames', seq);
  } else {
    await key('q');
    await frame(165);
  }
  console.log('Crown result', await text('task'));
  assert.equal(await text('progress'), 'Gate open');
  // Replay with the other solution, preserving the same entry state.
  await key('t');
  dx = dy = 0;
  assert.equal(await text('amount'), '2');
  await move('w', 41);
  await aim(-2.32, 2.68, -2.873);
  await select(0.75);
  await key('q');
  await aim(2.29, 2.94, -2.873);
  await key('q');
  await frame(175);
  assert.equal(await text('progress'), 'Gate open');
  await exit();
  dy = -40;
  assert.match(await text('chapter'), /Watermill/);
  assert.match(await text('task'), /bridge/);
  await listenAt(1, 4.2);
  await shot('07-bridge');
  await move('w', 154);
  await key('h');
  assert.match(await text('guide'), /relic/);
  await key('h');
  assert.match(await text('guide'), /brake/);
  await key('h');
  assert.match(await text('task'), /Extract/);
  await p.waitForTimeout(670);
  await shot('07-mill');
  await key('v');
  assert.match(await text('story'), /letter/);
  await listenAt(9.55, 12.6);
  assert.match(await text('story'), /slide stopped/);
  await move('w', 32);
  await aim(-3.45, 1.54, -0.246);
  await key('e');
  assert.equal(await text('amount'), '9.5');
  await aim(3.1, 2.84, -2.696);
  await key('q');
  await frame(62);
  assert.match(await text('progress'), /Flow/);
  await face();
  await move('w', 26);
  await aim(-2.31, 1.38, -3.154);
  await select(5);
  await key('q');
  await frame(65);
  assert.match(await text('status'), /Active/);
  await aim(-0.5, 1.44, -3.154);
  await key('3');
  assert.equal(await text('selected'), '3');
  await key('q');
  await frame(65);
  await shot('08-drive');
  assert.match(await text('status'), /Active/);
  await frame(178);
  console.log('drive result', await text('progress'));
  assert.equal(await text('progress'), 'Gate open');
  await exit();
  await move('w', 49);
  dy = -40;
  await aim(0, 1.77, -1);
  await shot('08-overlook');
  await move('w', 46);
  assert.match(await text('chapter'), /Tower/);
  const reload = async () => {
    await p.reload();
    await p.waitForFunction(() => !document.querySelector('#menu').hidden, undefined, {
      polling: 90,
    });
    assert.ok(await p.locator('#continue').isVisible());
    await click('settings');
    assert.equal(await text('val-volume'), '79%');
    assert.equal(await text('val-voice'), '89%');
    assert.equal(await text('val-music'), '64%');
    await p.keyboard.press('Escape');
    await click('continue');
    await locked();
    await frame();
    dx = dy = 0;
    await look(1);
    await look(-1);
    await p.waitForTimeout(650);
  };
  await listenAt(1.6, 4.51);
  await playback([31, 6, 4.65, 4.03, 4.2, 12.6, 4.51]);
  await reload();
  assert.match(await text('quality'), /High/);
  await aim(0, 1.97, -1);
  await shot('09-tower');
  await face();
  await move('w', 252);
  await key('v');
  assert.match(await text('story'), /watch bell/);
  assert.match(await text('story'), /4 \/ 4/);
  await listenAt(1.2, 12.1);
  await shot('10-echo');
  await frame(420);
  await aim(-3.45, 1.54, -0.01);
  await key('e');
  assert.equal(await text('amount'), '9.5');
  await aim(-2.13, 1.95, -3.96);
  await key('3');
  await key('q');
  await frame(59);
  await key('c');
  assert.equal(await text('amount'), '8.5');
  assert.match(await text('progress'), /Aligned/);
  await aim(0, 1.91, -3);
  await shot('11-escapement');
  await aim(3.25, 1.84, -3.76);
  await key('1');
  await key('q');
  await frame(15);
  await shot('11-flywheel');
  await frame(45);
  assert.equal(await text('progress'), 'Gate open');
  await exit();
  assert.match(await text('chapter'), /05/);
  // A second tab reads the real chapter-five checkpoint before the first decision.
  // It remains on the title until we have verified the first ending and replay.
  let second;
  for (const live of [true, false]) {
    if (!live) {
      await p.close();
      p = second;
      await p.bringToFront();
      await click('continue');
      await locked();
      await frame();
      dx = dy = 0;
      await look(1);
      await look(-1);
      assert.match(await text('chapter'), /05/);
      assert.equal(await text('amount'), '7.5');
    }
    await frame(410);
    await p.waitForTimeout(660);
    if (live) {
      await listenAt(1, 5.65);
      await shot('12-vault');
    }
    await move('w', 37);
    await aim(-3.45, 1.54, -0.01);
    await key('e');
    assert.equal(await text('amount'), '10');
    await aim(-2.18, 3.38, -2.51);
    await key('q');
    await frame(61);
    assert.match(await text('progress'), /Anchors/);
    await aim(2.65, 1.84, -3.76);
    await key('6');
    await key('q');
    await frame(47);
    await aim(-2.65, 1.72, -3.85);
    await key('2');
    await key('q');
    await frame(95);
    assert.match(await text('progress'), /locked/);
    await aim(2.65, 1.84, -3.76);
    await key('c');
    assert.ok(await p.locator('#choice').isVisible());
    await p.waitForTimeout(340);
    if (live) {
      await shot('13-choice');
      second = await newTab();
      await second.goto(p.url());
      await second.waitForFunction(() => !document.querySelector('#menu').hidden, undefined, {
        polling: 100,
        timeout: 90000,
      });
      assert.ok(await second.locator('#continue').isVisible());
      await p.bringToFront();
    }
    await click(live ? 'restore' : 'preserve');
    const duration = live ? 13 : 14.55;
    await listenAt(2.45, duration);
    assert.match(await text('caption'), live ? /clock moves/ : /never fall/);
    assert.equal(await text('stamp'), live ? '12 : 00 : 00' : '11 : 59 : 59');
    await shot(live ? '14-noon' : '14-still');
    await listenAt(5.4, duration);
    await shot(live ? '15-return' : '15-seal');
    await listenAt(11.2, duration);
    assert.match(await text('caption'), live ? /belongs to them/ : /forever/);
    await shot(live ? '16-flow' : '16-silence');
    await listenAt(duration + 0.12, duration);
    const scoreLog = await p.evaluate(() => window.musicLog);
    console.log('Music starts', JSON.stringify(scoreLog));
    assert.ok(scoreLog.some((m) => m.duration === duration));
    await playback(live ? [12.1, 5.65, 13] : [14.55]);
    assert.equal(await text('heading'), live ? 'The First Noon' : 'Still, Together');
    assert.ok(await p.locator('#menu').isVisible());
    assert.match(await text('summary'), /4\/4 echoes.*1 retry$/);
    await p.waitForTimeout(830);
    await shot(live ? '17-restore' : '17-preserve');
    await click('start');
    await locked();
    await frame();
    assert.equal(await text('amount'), '0');
    assert.equal(await text('selected'), '2');
    console.log('Replay passed', live ? 'restore' : 'preserve');
  }
  await wheel(-100);
  await frame();
  assert.equal(await text('selected'), '3');
  await key('r');
  assert.equal(await text('selected'), '2');
  assert.equal(await text('task'), 'Find the amber relic');
  await move('ArrowLeft', 14);
  assert.match(await text('status'), /Time relic/);
  await move('ArrowRight', 14);
  assert.equal(await text('status'), '');
  assert.deepEqual(errors, []);
  console.log('Browser run passed', browser.version());
} finally {
  if (!p.isClosed()) {
    console.log(
      'last status',
      await text('task'),
      await text('notice'),
      await text('progress'),
      await text('prompt'),
    );
  }
  console.log(errors);
  local.close();
  await browser.close();
}
