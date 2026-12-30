import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Quality } from '../src/quality.ts';

// Exercise the resolution policy without a framebuffer. The browser run checks real canvas sizes.
function setup() {
  Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1 });
  const scene = new T.Scene(),
    sun = new T.DirectionalLight();
  const mat = new T.MeshStandardMaterial({ bumpMap: new T.Texture(), roughness: 0.9 });
  const surface = new T.Mesh(new T.BoxGeometry(), mat);
  scene.add(sun, surface);
  const renderer = {
    shadowMap: {},
    setPixelRatio(value) {
      this.ratio = value;
    },
    setSize() {},
  };
  return { quality: new Quality(renderer, scene), sun, renderer, surface, mat };
}
test('presets restore material and shadow state across repeated switches', () => {
  const { quality, sun, renderer, surface, mat } = setup();
  const bump = mat.bumpMap;
  for (let i = 0; i < 5; i++) {
    quality.set(0);
    assert.equal(renderer.shadowMap.enabled, false);
    assert.ok(surface.material.isMeshLambertMaterial);
    assert.equal(mat.bumpMap, null);
    quality.set(2);
    assert.equal(surface.material, mat);
    assert.equal(mat.bumpMap, bump);
    assert.equal(sun.shadow.mapSize.x, 2048);
    quality.set(1);
    assert.equal(renderer.shadowMap.enabled, true);
    assert.equal(sun.shadow.mapSize.x, 1024);
  }
  quality.dispose();
});
test('adaptive resolution waits for sustained load, clamps at its floor and recovers', () => {
  const { quality, renderer } = setup();
  let fps = 0;
  const collect = (value) => (fps = value);
  const slow = () => quality.sample(1, collect);
  slow();
  assert.equal(renderer.ratio, 1);
  slow();
  assert.equal(renderer.ratio, 0.87);
  for (let i = 0; i < 20; i++) slow();
  assert.equal(renderer.ratio, 0.62);
  assert.equal(fps, 1);
  for (let i = 0; i < 1600; i++) quality.sample(1 / 60, collect);
  assert.equal(renderer.ratio, 1);
  assert.ok(Math.abs(fps - 60) < 0.01);
  quality.dispose();
});
