import * as T from 'three';
import { painted, halo } from './art';

// Textured cross-sections of window light. Depth testing lets the clockwork
// cut across the shafts without a volume pass or a screen-sized render target.
export function lightStudy(scene: T.Scene) {
  const slit = painted(256, 512, (c) => {
    for (let i = 0; i < 256; i++) {
      const strength =
        Math.sin((i * Math.PI) / 256) ** 1.8 *
        (0.56 + 0.16 * Math.cos(i * 0.13) + 0.19 * Math.sin(i * 0.038) + 0.06 * Math.sin(i * 1.8));
      const g = c.createLinearGradient(0, 0, 0, 512);
      for (const [y, a] of [
        [0, 0],
        [0.09, 0.93],
        [0.36, 0.55],
        [1, 0],
      ])
        g.addColorStop(y, 'rgba(255,255,255,' + strength * a + ')');
      c.fillStyle = g;
      c.fillRect(i, 0, 1, 512);
    }
  });
  const rooms = [0, 1, 2, 3, 4, 5].map(() => new T.Group());
  scene.add(...rooms);
  function shaft(
    stage: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    w: number,
    tint: number,
    alpha: number,
  ) {
    const geom = new T.PlaneGeometry(1, 1);
    const pos = geom.attributes.position;
    for (let i = 0; i < 4; i++) {
      const low = i >= 2;
      const a = w * pos.getX(i) * (low ? 1.8 : 1);
      pos.setXYZ(i, x + (low ? dx : 0) + a, y - (low ? y + 0.6 : 0), z + (low ? dz : 0) - a * 0.39);
    }
    const mat = new T.MeshBasicMaterial({
      map: slit,
      color: tint,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      opacity: alpha,
      fog: false,
    });
    mat.forceSinglePass = true;
    rooms[stage].add(new T.Mesh(geom, mat));
  }
  function pool(
    stage: number,
    x: number,
    z: number,
    w: number,
    d: number,
    tint = 0x000000,
    a = 0.81,
  ) {
    const light = !!tint;
    const plane = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: halo,
        transparent: true,
        opacity: a,
        color: tint,
        depthWrite: false,
        blending: light ? T.AdditiveBlending : T.NormalBlending,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.017, z);
    rooms[stage].add(plane);
  }
  shaft(1, -2.75, 3.69, -4.22, 3.36, 5.84, 3.28, 0xc9e8ff, 0.53);
  shaft(1, -3.4, 3.64, -4.01, 3.36, 5.84, 1.03, 0xffedc1, 0.47);
  shaft(1, -4.64, 3.65, 2, 4.65, 1.02, 2.33, 0xffedce, 0.27);
  pool(1, -0.35, 0.32, 6, 3.41, 0xffdc98, 0.32);
  for (const s of [1, 3, 4, 5]) {
    for (const dir of [-1, 1]) pool(s, dir * 4.5, -3.8, 7, 4);
    pool(s, 0, -4, 14, 3);
    if (s !== 1) pool(s, -3.45, 1.65, 4.5, 4.5);
    if (s >= 4) {
      shaft(s, -3.6, 6.49, -1.12, 3.5, 1.5, 2.95, 0xa5d6ff, 0.45);
      shaft(s, 0.65, 6.52, -3.78, 2.35, 2.35, 2.26, 0xffd18a, 0.23);
      pool(s, -2.46, -2, 6, 3.4);
      pool(s, 2.75, -2, 6, 3.4);
    }
  }
  shaft(3, -4.5, 4.2, -2.44, 4.56, 2, 2.48, 0xb9e4ff, 0.55);
  pool(2, 5.25, 8.58, 1.56, 1.7);
  pool(2, 9.4, 6.87, 4, 6);
  for (const x of [-2.32, -0.42, 2.29]) pool(2, x, -1.39, 3.5, 3.5);
  return (stage: number, quality: number) =>
    rooms.forEach((r, i) => (r.visible = quality > 0 && i === stage));
}
