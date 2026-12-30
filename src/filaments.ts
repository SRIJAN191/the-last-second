import * as T from 'three';
import { halo, TAU } from './art';
import { receivers } from './layout';
import { locate } from './focus';
import type { Puzzle } from './puzzle';
import type { Physics } from './physics';

// Trails advance on each receiver's own clock. Batch every active object in one draw.
export function filaments(scene: T.Scene) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(3 * 72 * receivers.length), 3);
  positions.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  const sparks = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: halo,
      size: 0.061,
      color: 0xffbe60,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  return (game: Puzzle, physics: Physics, enabled: boolean) => {
    let n = 0;
    if (enabled)
      for (const id of receivers) {
        if (!game.time.left(id) || (id === 'drive' && game.mechanism.secured)) continue;
        const t = game.time.used(id);
        const at = locate(game.stage, id, physics);
        const r =
          id === 'drive' || id === 'anchor' || id === 'water'
            ? 1.04
            : id === 'gear'
              ? 0.74
              : id === 'pendulum'
                ? 1.24
                : 0.5;
        for (let i = 0; i < 54; i++) {
          const a = t * 3.2 + (i % 18) * 0.036 + (Math.floor(i / 18) * TAU) / 3;
          const radius = r * (0.99 + 0.067 * Math.sin(i * 21 + t * 6));
          positions.setXYZ(
            n++,
            at.x + Math.cos(a) * radius,
            at.y + Math.sin(a) * radius,
            at.z + 0.23 + Math.cos(a * 2 + t) * 0.16,
          );
        }
      }
    sparks.visible = n > 0;
    if (n) {
      geometry.setDrawRange(0, n);
      positions.clearUpdateRanges();
      positions.addUpdateRange(0, n * 3);
      positions.needsUpdate = true;
    }
  };
}
