import * as T from 'three';
import { Parts, TAU, oak, bronze, gold, iron, glow, lamp, painted, halo, type Mats } from './art';
import { cog } from './machines';
import type { Puzzle } from './puzzle';
import { ramp } from './routes';
import { echoes } from './story';
const ember = 0xffb654,
  teal = 0x80d9e5;
// One face texture for the approach clock and inner dials.
function dial() {
  const map = painted(768, 768, (c) => {
    c.translate(384, 384);
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 382);
    g.addColorStop(0, '#23343a');
    g.addColorStop(0.7, '#111c22');
    g.addColorStop(1, '#654427');
    c.fillStyle = g;
    c.fillRect(-384, -384, 768, 768);
    c.strokeStyle = '#d99751';
    c.fillStyle = '#efce91';
    c.lineWidth = 2;
    for (const r of [58, 180, 184, 244, 322, 327, 356, 362, 376]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.stroke();
    }
    c.font = 'bold 43px Georgia,serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) {
      c.fillRect(-2, -354, 4, i % 5 ? 12 : 25);
      if (i % 5 === 0) {
        c.fillText(
          ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i / 5],
          0,
          -285,
        );
        c.beginPath();
        c.moveTo(0, -236);
        c.lineTo(28, -102);
        c.lineTo(0, -68);
        c.lineTo(-28, -102);
        c.closePath();
        c.stroke();
      }
      c.rotate(TAU / 60);
    }
  });
  return new T.MeshBasicMaterial({ map });
}
function clock(
  root: T.Group,
  m: Mats,
  face: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const g = new T.Group();
  root.add(g);
  g.position.set(x, y, z);
  g.scale.setScalar(r);
  const p = new Parts();
  p.cyl(m.iron, iron, 0, 0, 0, 1.04, 0.225, 1.04, 48, Math.PI / 2);
  p.ring(m.brass, gold, 0, 0, 0.127, 1.03, 0.048);
  p.ring(m.light, ember, 0, 0, 0.13, 0.985, 0.009);
  p.finish(g);
  const disk = new T.Mesh(new T.CircleGeometry(1, 64), face);
  disk.position.z = 0.12;
  g.add(disk);
  const hands = [0.48, 0.77, 0.94].map((length, i) => {
    const width = [0.064, 0.037, 0.014][i];
    p.box(
      i === 2 ? m.light : m.brass,
      i === 2 ? ember : gold,
      0,
      length * 0.41,
      0,
      width,
      length * 1.18,
      0.019,
    );
    p.add(
      new T.OctahedronGeometry(1).scale(width * 1.4, 0.082, 0.022),
      m.light,
      0xffdda7,
      0,
      length - 0.057,
      0,
    );
    return p.finish(g, 0, 0, 0.17 + i * 0.024);
  });
  p.cyl(m.brass, gold, 0, 0, 0.256, 0.067, 0.068, 0.067, 16, Math.PI / 2);
  p.finish(g);
  return (n: number) =>
    hands.forEach((hand, i) => (hand.rotation.z = ((1 - n) * TAU) / [43200, 3600, 60][i]));
}
function lampPost(p: Parts, m: Mats, x: number, y: number, z: number) {
  p.box(m.timber, oak, x, y + 0.61, z, 0.14, 1.25, 0.14);
  p.cyl(m.brass, bronze, x, y + 1.29, z, 0.21, 0.09, 0.19, 8);
  p.cyl(m.light, 0xffd489, x, y + 1.5, z, 0.132, 0.36, 0.132, 8);
  p.cyl(m.brass, bronze, x, y + 1.76, z, 0.235, 0.19, 0.039, 8);
  for (const a of [-1, 1]) p.box(m.iron, iron, x + a * 0.128, y + 1.49, z, 0.025, 0.4, 0.038);
}
function approach(root: T.Group, m: Mats, face: T.Material) {
  const p = new Parts();
  for (let j = 0; j < 43; j++) {
    const z = 4.51 + j * 0.224;
    p.box(
      m.timber,
      [0xad7146, 0xc1865b, 0xa56641][j % 3],
      0,
      ramp(z) - 0.083,
      z,
      3.13,
      0.15,
      0.226,
      0.009,
      0,
      0,
      0.17,
    );
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const z = 4.59 + j * 1.15;
      p.box(m.timber, oak, s * 1.49, ramp(z) + 0.46, z, 0.164, 1.19, 0.16);
      if (j % 3 === 1) {
        lampPost(p, m, s * 1.5, ramp(z), z);
        glow(root, s * 1.5, ramp(z) + 1.52, z, 0.97, ember, 0.66);
      }
    }
    for (const h of [0.36, 0.94])
      p.box(m.timber, oak, s * 1.49, ramp(9.19) + h, 9.19, 0.126, 0.129, 9.69, 0, 0, 0, 0.17);
    p.box(m.rock, 0xb8a598, 3.2 * s, 2.08, 4.49, 4.26, 4.27, 0.48);
    p.box(m.timber, oak, 1.17 * s, 1.71, 4.76, 0.27, 3.65, 0.35);
    for (const x of [2.15, 4.61]) p.box(m.timber, oak, x * s, 2.23, 4.76, 0.26, 4.59, 0.34);
    for (let j = 0; j < 6; j++)
      p.box(m.timber, 0x4e3626, (2.68 + j * 0.22) * s, 1.81, 4.75, 0.194, 1.33, 0.18);
    for (const h of [1.14, 2.56]) p.box(m.timber, oak, s * 3.23, h, 4.86, 1.82, 0.14, 0.28);
    for (let j = 0; j < 6; j++)
      p.add(
        new T.CylinderGeometry(1.13, 3.25, 19, 7),
        m.rock,
        0x97867e,
        s * (0.8 + 0.82 * j),
        -9.66,
        3.7 - 0.13 * j,
        0,
        j * 0.85,
      );
  }
  p.box(m.timber, 0x633521, 0, 3.46, 4.52, 10.92, 0.64, 0.83);
  for (const h of [3.19, 3.65]) p.box(m.brass, bronze, 0, h, 4.946, 5.67, 0.067, 0.07);
  for (let j = 0; j < 4; j++) {
    const w = 10.7 - 1.3 * j;
    p.box(m.rock, 0xa79789, 0, 4.91 + 1.5 * j, 2.1, w, 1.64, 4.88);
    p.box(m.timber, 0x76392a, 0, 4.16 + j * 1.5, 2.1, w + 0.64, 0.37, 5.7);
    for (const s of [-1, 1])
      p.box(m.timber, oak, s * (w / 2 - 0.36), 4.94 + j * 1.5, 4.58, 0.34, 1.56, 0.39);
  }
  p.ring(m.brass, gold, 0, 11.14, 2.86, 2.02, 0.144);
  p.ring(m.light, ember, 0, 11.14, 2.86, 1.82, 0.037);
  p.add(new T.OctahedronGeometry(1).scale(0.32, 1.28, 0.34), m.light, ember, 0, 11.14, 2.86);
  // Recessed shutter bays, painted fascia and projecting rafter ends.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const y = 4.88 + j * 1.5,
        x = side * (3.98 - j * 0.57);
      p.box(m.timber, 0x4a231a, x, y, 4.57, 0.82, 1.05, 0.13);
      for (let k = -2; k <= 2; k++) p.box(m.timber, oak, x + k * 0.155, y, 4.66, 0.045, 1.01, 0.06);
      p.box(m.timber, 0x9f4b30, x, y + 0.49, 4.74, 1.09, 0.14, 0.39);
      p.box(m.brass, bronze, x, y - 0.47, 4.67, 0.97, 0.049, 0.13);
    }
    for (let j = 0; j < 4; j++) {
      const width = 10.7 - 1.3 * j;
      for (let i = 0; i < Math.floor(width / 2 / 0.36); i++)
        p.box(
          m.timber,
          i % 2 ? oak : 0x934730,
          side * (0.2 + i * 0.36),
          3.94 + j * 1.5,
          4.75,
          0.16,
          0.14,
          0.42,
        );
      p.box(m.brass, bronze, side * width * 0.25, 4.2 + j * 1.5, 4.97, width * 0.5, 0.034, 0.045);
    }
  }
  p.finish(root);
  return clock(root, m, face, 0, 6.37, 5.13, 2.14);
}
function shell(root: T.Group, m: Mats, vault: boolean) {
  const p = new Parts();
  for (let j = 0; j < 18; j++) {
    p.box(m.timber, j % 2 ? 0x916e51 : 0x926346, 0, -0.095, j * 0.512 - 4.35, 10.12, 0.185, 0.506);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 15; j++) {
      for (let i = 0; i < 6; i++)
        p.box(
          m.rock,
          [0x827567, 0xa49380, 0x928477][(j * 5 + i) % 3],
          s * 5.1,
          0.237 + j * 0.48,
          i * 1.52 - 3.99 + (j % 2) * 0.18,
          0.45,
          0.469,
          1.513,
        );
    }
    for (const z of [-4, -1.5, 1.44, 4.1]) {
      p.box(m.timber, oak, s * 4.77, 3.41, z, 0.38, 6.8, 0.42);
      for (const y of [0.41, 3.95, 5.56]) p.box(m.brass, bronze, s * 4.77, y, z, 0.42, 0.12, 0.46);
      p.box(m.timber, oak, s * 4.12, 5.46, z, 0.24, 2.37, 0.27, 0, -0.72 * s);
      if (s === 1) p.box(m.timber, oak, 0, 6.17, z, 9.91, 0.32, 0.42);
    }
    for (let j = 0; j < 3; j++)
      p.box(m.timber, 0x582b22, 4.76 * s, 3.89 + j * 0.17, 0, 0.43, 0.152, 9.43);
    for (const z of [3.7, -3.67]) {
      lampPost(p, m, 4.54 * s, 0.42, z);
      glow(root, 4.54 * s, 1.92, z, 1.5, ember, 0.71);
    }
    p.box(m.timber, oak, s * 2.97, 0.013, 0, 0.055, 0.018, 8.84);
  }
  if (vault) {
    p.box(m.rock, 0x726251, 0, 3.29, 4.61, 10.25, 6.7, 0.43);
    p.box(m.rock, 0x82786c, 0, 3.33, -4.63, 10.25, 6.87, 0.39);
  } else {
    for (const [x, w] of [
      [-2.28, 5.67],
      [3.85, 2.57],
    ])
      p.box(m.rock, 0x967d64, x, 3.32, -4.6, w, 6.66, 0.38);
    p.box(m.timber, oak, 1.56, 4.74, -4.5, 2.1, 3.9, 0.49);
    p.box(m.timber, 0x493324, 1.56, 1.56, -5.43, 2.28, 3.19, 0.27);
    for (const x of [0.48, 2.63]) p.box(m.timber, oak, x, 1.62, -4.27, 0.22, 3.5, 0.26);
  }
  for (let j = 0; j < 13; j++) p.box(m.timber, oak, 0, 6.68, -4.24 + j * 0.71, 10, 0.18, 0.71);
  for (let j = 0; j < 18; j++)
    if (vault || Math.abs(-4.8 + j * 0.56 - 1.56) > 1.13)
      p.box(m.timber, 0x4b2921, -4.8 + j * 0.56, 3.53, -4.29, 0.37, 6.76, 0.17);
  // Keep the brass doorway free of rear paneling.
  p.finish(root);
}
function engine(root: T.Group, m: Mats, vault: boolean, face: T.Material) {
  const p = new Parts(),
    x = vault ? 2.65 : 3.25;
  const drive = cog(root, m, x, 1.84, -2.09, 0.88, 36);
  const idler = cog(root, m, x - 0.63, 3.01, -2.17, 0.423, 18);
  const haloDrive = glow(root, x, 1.84, -1.76, 1.14, ember, 0.42);
  for (const side of [-1, 1]) {
    p.box(m.timber, oak, x + 0.91 * side, 1.91, -2.68, 0.18, 3.82, 0.36);
    p.box(m.brass, bronze, x + 0.91 * side, 2.59, -2.68, 0.23, 0.18, 0.4);
    p.box(m.brass, gold, x + side * 0.23, 0.89, -2.19, 0.079, 1.86, 0.116);
  }
  p.cyl(m.iron, iron, x, 1.84, -2.42, 1.03, 0.34, 1.03, 32, Math.PI / 2);
  p.ring(m.brass, gold, x, 1.84, -2.24, 1.06, 0.056);
  p.cyl(m.brass, gold, x, 1.84, -2.01, 0.175, 0.25, 0.175, 20, Math.PI / 2);
  p.ring(m.light, ember, x, 1.84, -1.87, 0.15, 0.018);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const r = 1.14 + i * 0.14;
      p.ring(m.brass, bronze, s * 2.69, 3.82, -4.036, r, 0.028);
    }
  }
  const dialTick = clock(
    root,
    m,
    face,
    vault ? 0 : -2.14,
    vault ? 4.65 : 3.39,
    -3.72,
    vault ? 1.18 : 1.42,
  );
  const fork = new T.Group();
  root.add(fork);
  const focus = glow(root, vault ? 0 : -2.13, 1.76, -1.89, 1.78, teal, 0.54);
  const rings: T.Group[] = [];
  let screw: T.Group | undefined;
  if (!vault) {
    for (const i of [-1, 1]) {
      p.box(m.timber, oak, -2.13 + i * 1.63, 2.3, -2.79, 0.21, 4.62, 0.21);
      p.box(m.brass, bronze, -2.13 + i * 1.63, 2.93, -2.79, 0.25, 0.14, 0.25);
      p.box(m.brass, gold, -2.13 + i * 0.74, 1.26, -2.09, 0.078, 1.16, 0.21);
      p.add(new T.OctahedronGeometry(0.12), m.light, ember, -2.13 + i * 0.74, 1.91, -2.09);
    }
    p.box(m.timber, oak, -2.13, 4.59, -2.8, 3.81, 0.21, 0.32);
    p.box(m.brass, bronze, -2.13, 0.68, -2.11, 1.64, 0.14, 0.27);
    p.box(m.brass, bronze, 0.61, 3.52, -3.11, 3.41, 0.11, 0.2);
    p.finish(root);
    fork.position.set(-2.13, 3.39, -2.18);
    p.box(m.brass, gold, 0, -1.01, 0, 0.073, 2.08, 0.09);
    p.cyl(m.brass, gold, 0, -2.02, 0, 0.42, 0.22, 0.42, 32, Math.PI / 2);
    p.ring(m.light, ember, 0, -2.02, 0.125, 0.31, 0.02);
    p.cyl(m.iron, iron, 0, -2.02, 0.129, 0.22, 0.07, 0.22, 16, Math.PI / 2);
    p.finish(fork);
  } else {
    p.cyl(m.iron, iron, 0, 0.24, -3, 1.28, 0.46, 1.29, 40);
    for (let j = 0; j < 32; j++) {
      const angle = (j * TAU) / 32;
      p.box(
        m.brass,
        gold,
        Math.sin(angle) * 1.28,
        0.31,
        -3 + Math.cos(angle) * 1.28,
        0.072,
        0.33,
        0.117,
        0,
        0,
        angle,
      );
    }
    for (const y of [0.59, 0.68, 0.87])
      p.ring(m.light, ember, 0, y, -3, 1.38 - y, 0.012, 0, Math.PI / 2);
    for (const y of [0.14, 0.4, 0.55]) p.cyl(m.brass, bronze, 0, y, -3, 1.19, 0.085, 1.22, 48);
    for (const s of [-1, 1]) {
      p.box(m.brass, bronze, s * 1.31, 0.028, -0.85, 2.62, 0.028, 0.082);
      p.box(m.light, ember, s * 1.31, 0.045, -0.85, 2.62, 0.012, 0.013);
      for (let j = 0; j < 12; j++)
        p.box(m.brass, gold, s * (0.78 + j * 0.148), 0.052, -0.85, 0.046, 0.025, 0.162);
      for (let j = 0; j < 7; j++)
        p.box(m.brass, bronze, s * 3.76, 1.89 + j * 0.198, -3.52, 0.135, 0.082, 1.05);
      p.box(m.brass, gold, s * 3.76, 1.74, -3.13, 0.085, 3.48, 0.083);
      p.box(m.brass, bronze, s * 2.62, 0.025, -1.66, 0.078, 0.034, 1.69);
      for (const off of [-1, 1])
        p.box(m.timber, oak, -2.65 + off * 0.89, 1.81, -2.59, 0.23, 3.67, 0.34);
    }
    p.cyl(m.iron, iron, -2.65, 1.72, -2.56, 1.04, 0.51, 1.04, 40, Math.PI / 2);
    p.finish(root);
    screw = cog(root, m, -2.65, 1.72, -2.19, 0.89, 30);
    for (let i = 0; i < 3; i++) p.box(m.brass, gold, (i - 1) * 0.17, 0, 0.165, 0.083, 0.67, 0.06);
    p.finish(screw);
    for (let j = 0; j < 4; j++) {
      const radius = 1.4 - j * 0.193;
      p.ring(m.brass, j % 2 ? gold : bronze, 0, 0, 0, radius, 0.06);
      p.ring(m.light, j % 2 ? ember : teal, 0, 0, 0.048, radius, 0.011);
      for (let i = 0; i < 16; i++)
        p.box(
          m.brass,
          gold,
          Math.sin((i * TAU) / 16) * radius,
          Math.cos((i * TAU) / 16) * radius,
          0,
          0.066,
          0.15,
          0.092,
          0,
          (-i * TAU) / 16,
        );
      rings.push(p.finish(root, 0, 2.23, -2.98));
    }
    p.add(new T.OctahedronGeometry(1).scale(0.305, 0.91, 0.305), m.light, 0xffdc91, 0, 2.23, -2.98);
    glow(root, 0, 2.28, -2.49, 2.69, ember, 0.86);
  }
  p.finish(root);
  return (g: Puzzle, end: number) => {
    const t = g.time,
      phase = g.mechanism,
      run = t.outcome === 'restore' ? end : 0;
    dialTick(Math.max(0, run - 1.24));
    drive.rotation.z = -2.21 * (t.used('drive') + run);
    idler.rotation.z = -drive.rotation.z * 2;
    haloDrive.material.opacity = t.left('drive') ? 0.91 : 0.31;
    if (!vault) {
      fork.rotation.z = phase.angle(t);
      focus.material.opacity = phase.aligned(t) ? 0.92 : 0.18;
      focus.material.color.setHex(phase.aligned(t) ? ember : teal);
    } else {
      screw!.rotation.z = t.used('anchor') * 1.67;
      focus.position.y = 2.2;
      rings.forEach((ring, i) => {
        const a =
          t.used('drive') * 0.82 +
          g.fraction * 1.7 +
          run +
          (t.outcome === 'preserve' ? Math.min(1, end * 0.56) * 1.7 : 0);
        ring.rotation.set(0.24 + i * 0.56 + a * 0.45, i * 0.81 + a * 0.56, i * 1.21 + a * 0.4);
      });
    }
  };
}
export function tower(scene: T.Scene, m: Mats) {
  const lower = new T.Group(),
    vault = new T.Group(),
    face = dial();
  scene.add(lower, vault);
  shell(lower, m, false);
  shell(vault, m, true);
  const outside = new T.Group();
  scene.add(outside);
  const outer = approach(outside, m, face);
  // Seen through the open entrance from the mill. Use a shallow, unlit
  // recess in place of drawing the entire next chamber and its machinery.
  const recess = new T.Group();
  outside.add(recess);
  const distant = new Parts();
  distant.box(m.timber, 0x412b22, 0, 2.68, 0.35, 8, 6, 0.2);
  distant.box(m.timber, 0x674531, 0, -0.1, 2.36, 8, 0.2, 4.2);
  for (const y of [1.05, 3.36, 4.76]) distant.box(m.timber, 0x91512b, 0, y, 0.58, 7, 0.09, 0.13);
  for (const x of [-1.61, 0.42, 2.57])
    distant.box(m.timber, 0x714130, x, 2.66, 0.76, 0.15, 5.4, 0.15);
  distant.ring(m.brass, bronze, -1.12, 2.37, 0.9, 0.79, 0.065);
  distant.box(m.light, ember, 0, 3.58, 1.2, 0.26, 0.11, 0.14);
  distant.finish(recess);
  glow(recess, 0, 3.58, 1.31, 1.8, ember, 0.4);
  const a = engine(lower, m, false, face),
    b = engine(vault, m, true, face);
  for (const root of [lower, vault]) {
    lamp(root, 0, 3.67, 1.04, 0xffae5e, 10, 8);
    lamp(root, -2.46, 2.56, -1.42, 0x9fddff, 3.4, 4.6);
  }
  const core = lamp(vault, 0, 2.37, -1.75, ember, 5, 5);
  const dust = new T.BufferGeometry(),
    points = new Float32Array(900);
  for (let i = 0; i < points.length; i++)
    points[i] = i % 3 === 1 ? Math.random() * 5 : (Math.random() - 0.5) * 8;
  dust.setAttribute('position', new T.BufferAttribute(points, 3));
  vault.add(
    new T.Points(
      dust,
      new T.PointsMaterial({
        map: halo,
        size: 0.054,
        color: 0xffdda5,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  const memories = echoes.map((e, i) => {
    const root = new T.Group();
    scene.add(root);
    root.position.set(e.x, e.y, e.z);
    const p = new Parts();
    if (i >= 2) {
      p.box(m.timber, oak, 0, -0.71, 0, 0.51, 1.31, 0.5);
      p.box(m.brass, bronze, 0, -0.09, 0, 0.63, 0.08, 0.64);
      if (i === 2) p.box(m.paint, 0xecd1a1, 0, 0, 0, 0.37, 0.02, 0.42, 0, 0, 0.21);
      else {
        p.cyl(m.brass, bronze, 0, 0.18, 0, 0.19, 0.4, 0.09);
        p.cyl(m.brass, gold, 0, 0.03, 0, 0.23, 0.04);
      }
    }
    p.ring(m.light, teal, 0, 0.49, 0, 0.149, 0.009);
    p.add(new T.OctahedronGeometry(0.086).scale(0.65, 1.41, 0.65), m.light, 0xbdffff, 0, 0.49, 0);
    p.finish(root);
    glow(root, 0, 0.49, 0, 0.99, teal, 0.71);
    return root;
  });
  return (g: Puzzle, chapter: number, end: number) => {
    // The mill and the ramp share a single facade across the chapter boundary.
    outside.visible = chapter === 4 || (chapter === 3 && g.fraction > 0);
    if (chapter === 3) outside.position.set(1.56, -ramp(13.5), -23.5);
    else outside.position.set(0, 0, 0);
    if (outside.visible) outer(0);
    recess.visible = chapter === 3;
    lower.visible = chapter === 4;
    vault.visible = chapter === 5;
    memories.forEach((o, i) => (o.visible = i + 1 === chapter && !g.time.outcome));
    if (lower.visible) {
      a(g, 0);
    }
    if (vault.visible) {
      core.intensity = g.time.outcome === 'preserve' ? 1 : 5 + g.fraction * 5;
      b(g, end);
    }
  };
}
