import * as T from 'three';
import { Parts, Mats, TAU, random, gold, bronze, iron, oak, glow, lamp } from './art';
import { well, gear, doorX, travel } from './layout';
import { Timeline } from './time';

function dial(p: Parts, m: Mats, r: number, depth: number, count: number) {
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count,
      major = i % 5 === 0;
    const d = r * (major ? 0.123 : 0.053);
    p.box(
      m.brass,
      major ? gold : 0xcf8e48,
      -r * Math.sin(a),
      r * Math.cos(a),
      depth,
      0.009,
      d,
      0.014,
      0,
      a,
    );
  }
}
export function relic(scene: T.Object3D, m: Mats) {
  const p = new Parts();
  // Stepped stone and hammered bronze pedestal
  for (const [y, r, h, t] of [
    [0.08, 0.67, 0.16, 0.67],
    [0.19, 0.64, 0.07, 0.58],
    [0.29, 0.58, 0.13, 0.46],
    [0.54, 0.46, 0.43, 0.46],
    [0.76, 0.46, 0.1, 0.58],
    [0.84, 0.59, 0.07, 0.59],
    [0.9, 0.58, 0.065, 0.52],
  ]) {
    p.cyl(m.rock, 0x958574, 0, y, 0, r, h, t, 12);
  }
  for (const [y, r] of [
    [0.22, 0.61],
    [0.34, 0.48],
    [0.39, 0.48],
    [0.68, 0.48],
    [0.74, 0.49],
    [0.86, 0.603],
    [0.955, 0.51],
    [0.99, 0.4],
  ]) {
    p.cyl(m.brass, bronze, 0, y, 0, r, 0.034, r, 24);
    p.cyl(m.brass, gold, 0, y + 0.02, 0, r + 0.003, 0.007, r + 0.003, 24);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    p.box(
      m.brass,
      bronze,
      0.461 * Math.sin(a),
      0.54,
      0.461 * Math.cos(a),
      0.08,
      0.21,
      0.013,
      0,
      0,
      a,
    );
    p.box(
      m.brass,
      gold,
      0.474 * Math.sin(a),
      0.54,
      0.474 * Math.cos(a),
      0.049,
      0.049,
      0.013,
      0,
      Math.PI / 4,
      a,
    );
  }
  p.cyl(m.iron, iron, 0, 0.94, 0, 0.49, 0.035);
  for (let i = 0; i < 6; i++)
    p.ring(
      i % 2 ? m.brass : m.fire,
      i % 2 ? gold : 0xffac3e,
      0,
      0.991,
      0,
      0.09 + i * 0.057,
      0.005,
      0,
      Math.PI / 2,
    );
  p.finish(scene, well.x, 0, well.z);
  const a = new Parts();
  const amber = 0xffb73f;
  for (const [radius, thick, c] of [
    [0.545, 0.014, gold],
    [0.506, 0.038, bronze],
    [0.461, 0.012, gold],
    [0.415, 0.006, gold],
    [0.373, 0.004, bronze],
  ]) {
    a.ring(m.brass, c, 0, 0, 0, radius, thick);
  }
  a.ring(m.fire, amber, 0, 0, 0.036, 0.48, 0.005);
  a.ring(m.fire, amber, 0, 0, 0, 0.341, 0.003);
  dial(a, m, 0.505, 0.039, 120);
  for (let i = 0; i < 12; i++) {
    const t = (i * TAU) / 12,
      s = Math.sin(t),
      c = Math.cos(t);
    a.box(m.brass, gold, -0.541 * s, 0.541 * c, 0.02, 0.075, 0.075, 0.048, 0.007, t + 0.7854);
    a.box(m.iron, iron, -0.541 * s, 0.541 * c, 0.046, 0.052, 0.052, 0.014, 0, t + 0.7854);
    a.box(m.fire, amber, -0.541 * s, 0.541 * c, 0.054, 0.026, 0.026, 0.009, 0, t + 0.7854);
    a.add(new T.OctahedronGeometry(0.028), m.brass, gold, -0.415 * s, 0.415 * c, 0);
    // Fine, overlapping diamonds form the inner filigree
    for (const sign of [-1, 1]) {
      const u = t + 0.26 * sign,
        dx = 0.314 * Math.sin(u) - 0.413 * s,
        dy = 0.314 * Math.cos(u) - 0.413 * c;
      a.box(
        m.brass,
        gold,
        -0.413 * s - dx / 2,
        0.413 * c + dy / 2,
        0,
        0.006,
        Math.hypot(dx, dy),
        0.007,
        0,
        Math.atan2(dx, dy),
      );
    }
  }
  for (const sign of [-1, 1]) {
    a.ring(m.brass, gold, 0, 0, 0, 0.448, 0.012, sign * 0.72, sign * 0.53);
    a.ring(m.fire, amber, 0, 0, 0, 0.436, 0.003, sign * 0.72, sign * 0.53);
    a.cyl(m.brass, bronze, 0, sign * 0.556, 0, 0.058, 0.071, 0.058, 8);
    a.cyl(
      m.brass,
      gold,
      0,
      sign * 0.606,
      0,
      sign > 0 ? 0.048 : 0.004,
      0.062,
      sign > 0 ? 0.004 : 0.048,
      8,
    );
  }
  const face = a.finish(scene, well.x, well.y, well.z);
  face.rotation.y = -0.1;
  const gem = new Parts();
  for (let i = 0; i < 7; i++) {
    const t = (TAU * i) / 7,
      g = new T.OctahedronGeometry(1);
    g.scale(0.044, 0.14 + random() * 0.093, 0.041);
    gem.add(
      g,
      m.fire,
      [0xff9824, 0xffdb60, 0xffac25, 0xffef99][i % 4],
      0.071 * Math.sin(t),
      0,
      0.071 * Math.cos(t),
      0,
      t,
      0.12 * Math.sin(t),
    );
  }
  gem.add(new T.OctahedronGeometry(1).scale(0.072, 0.282, 0.072), m.fire, 0xfff3be, 0, 0, 0);
  for (let i = 0; i < 165; i++) {
    const t = TAU * random(),
      r = 0.145 + 0.59 * random() ** 2;
    gem.add(
      new T.OctahedronGeometry(0.002 + random() ** 4 * 0.022),
      m.fire,
      random() < 0.4 ? 0xffefa0 : amber,
      r * Math.sin(t),
      r * Math.cos(t),
      random() * 0.52 - 0.26,
      t,
      t,
      t,
    );
  }
  const heart = gem.finish(face);
  const aura = glow(face, 0, 0, 0.24, 1.74, 0xff8c0e, 0.6);
  const flare = glow(face, 0, 0, 0.26, 0.66, 0xff952e, 0.9);
  const light = lamp(scene, well.x, well.y, well.z + 0.14, 0xff8b22, 3.1, 4.8);
  return (t: Timeline, seconds: number) => {
    const on = t.available > 0;
    heart.visible = aura.visible = flare.visible = on;
    m.fire.color.setHex(on ? 0xffffff : 0x413c38);
    light.intensity = on ? 3.1 + Math.sin(seconds * 2) * 0.22 : 0;
    heart.rotation.y = seconds * 0.24;
    flare.material.opacity = 0.62 + 0.14 * Math.sin(seconds * 3);
  };
}

export function cog(
  parent: T.Object3D,
  m: Mats,
  x: number,
  y: number,
  z: number,
  r: number,
  teeth: number,
) {
  const p = new Parts();
  p.ring(m.brass, bronze, 0, 0, 0, r * 0.89, r * 0.11);
  p.ring(m.brass, gold, 0, 0, 0.046, r * 0.94, 0.014);
  p.ring(m.power, 0xffc65c, 0, 0, 0.053, r * 0.84, 0.009);
  for (let i = 0; i < teeth; i++) {
    const a = (TAU * i) / teeth;
    p.box(
      m.brass,
      bronze,
      -r * Math.sin(a),
      r * Math.cos(a),
      0,
      (r * 3.2) / teeth,
      r * 0.175,
      0.078,
      0.006,
      a,
    );
    if (i % 3 === 0) {
      p.box(
        m.brass,
        gold,
        -0.5 * r * Math.sin(a),
        0.5 * r * Math.cos(a),
        0,
        0.076,
        r * 0.66,
        0.063,
        0.01,
        a,
      );
      p.cyl(
        m.iron,
        iron,
        -0.9 * r * Math.sin(a),
        0.9 * r * Math.cos(a),
        0.056,
        0.021,
        0.026,
        0.021,
        8,
        Math.PI / 2,
      );
    }
  }
  p.cyl(m.brass, bronze, 0, 0, 0, 0.31 * r, 0.2, 0.31 * r, 24, Math.PI / 2);
  p.ring(m.brass, gold, 0, 0, 0.097, 0.28 * r, 0.017);
  p.cyl(m.power, 0xffc35c, 0, 0, 0.117, 0.172 * r, 0.048, 0.172 * r, 6, Math.PI / 2);
  return p.finish(parent, x, y, z);
}
export function lift(scene: T.Object3D, m: Mats) {
  const p = new Parts();
  for (let i = -4; i <= 4; i++) p.box(m.timber, oak, i * 0.224, 1.43, 0, 0.22, 2.86, 0.31, 0.012);
  for (const y of [0.15, 0.52, 1.4, 2.23, 2.63]) {
    p.box(m.iron, iron, 0, y, 0.18, 2.04, 0.116, 0.065, 0.01);
    for (let i = -4; i <= 4; i++)
      p.cyl(m.brass, bronze, i * 0.224, y, 0.222, 0.027, 0.031, 0.028, 8, Math.PI / 2);
  }
  for (const s of [-1, 1]) {
    p.box(m.timber, 0x835337, s * 0.86, 1.43, 0.18, 0.12, 2.86, 0.093, 0.01);
    p.box(m.brass, bronze, s * 0.74, 1.43, 0.17, 0.027, 2.86, 0.011);
  }
  for (const r of [0.53, 0.47, 0.37]) p.box(m.brass, bronze, 0, 1.4, 0.235, r, r, 0.024, 0, 0.7854);
  p.cyl(m.iron, iron, 0, 1.4, 0.258, 0.236, 0.05, 0.236, 32, Math.PI / 2);
  p.ring(m.brass, gold, 0, 1.4, 0.29, 0.212, 0.013);
  for (const s of [-1, 1]) {
    p.box(m.brass, gold, 0, 1.4, 0.304, 0.031, 0.38, 0.021, 0, s * 0.59);
    p.box(m.brass, gold, 0, 1.4 + s * 0.155, 0.304, 0.23, 0.023, 0.021);
  }
  const gate = p.finish(scene, doorX, 0, -4.38);
  const { x, y, z } = gear;
  p.box(m.timber, 0x804626, x, 1.6, -4.23, 1.38, 3.2, 0.28, 0.035);
  p.cyl(m.iron, iron, x, y, z - 0.17, 0.717, 0.215, 0.717, 48, Math.PI / 2);
  for (const r of [0.71, 0.675]) p.ring(m.brass, gold, x, y, z - 0.05, r, 0.012);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      p.ring(
        m.brass,
        bronze,
        x + side * 0.265,
        2.38 + i * 0.064,
        z - 0.12,
        0.042,
        0.011,
        i % 2 ? 1.26 : 0,
      );
    }
  }
  p.cyl(m.brass, bronze, 2.51, 3.18, -4.01, 0.085, 2.43, 0.085, 24, Math.PI / 2);
  p.box(m.iron, iron, 2.45, 3.16, -4.15, 2.54, 0.21, 0.26);
  for (let i = 0; i < 6; i++) {
    p.box(m.brass, bronze, x - 0.45 + i * 0.18, 0.64, z - 0.08, 0.146, 0.1, 0.05);
  }
  p.finish(scene);
  const big = cog(scene, m, x, y, z, 0.569, 30);
  const small = cog(scene, m, x, y + 0.91, z, 0.2845, 15);
  const light = lamp(scene, x, 1.72, z + 0.56, 0xffad4d, 1.1, 3.35);
  const cellMaterial = new T.MeshBasicMaterial({ color: 0xffca64 });
  const cells = Array.from({ length: 6 }, (_, i) => {
    const mesh = new T.Mesh(new T.BoxGeometry(0.115, 0.067, 0.023), cellMaterial);
    mesh.position.set(x - 0.45 + i * 0.18, 0.64, z - 0.038);
    scene.add(mesh);
    return mesh;
  });
  return (fraction: number, active: boolean, daylight = false) => {
    gate.position.y = travel * fraction;
    big.rotation.z = -fraction * TAU;
    small.rotation.z = fraction * 2 * TAU + 0.17;
    cells.forEach((v, i) => (v.visible = fraction * 6 >= i + 1));
    // Daylight illuminates the village gate. Keeping the indoor lamp off
    // avoids a fresh set of outdoor shaders just for this one wheel.
    light.visible = !daylight;
    light.intensity = active ? 2.7 : 1.1;
    m.power.color.setHex(!active && fraction < 1 ? 0xc48c57 : 0xffffff);
  };
}
