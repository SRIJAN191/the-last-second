import * as T from 'three';
import { Parts, painted, TAU, gold, bronze, type Mats } from './art';
import { table } from './routes';

// A single articulated figure seen from behind in both visits to the spring.
// The cup, fingertips and sleeve follow the same shoulder joint after contact.
export function waiting(root: T.Group, m: Mats) {
  const [x, z] = table,
    p = new Parts(),
    red = 0xb62e22,
    saffron = 0xe19a3a,
    indigo = 0x24405a,
    fleece = 0xf6deab,
    hair = 0x231813,
    skin = 0xab603d;
  const knit = painted(256, 256, (c) => {
    c.fillStyle = '#fcf7ea';
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8)
      for (let x = 0; x < 256; x += 8) {
        c.strokeStyle = (x * 5 + y * 3) % 37 < 16 ? '#b6a595' : '#d0c3af';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 4, y + 6);
        c.lineTo(x + 8, y);
        c.stroke();
      }
  });
  knit.wrapS = knit.wrapT = T.RepeatWrapping;
  const wool = new T.MeshStandardMaterial({
    map: knit,
    bumpMap: knit,
    bumpScale: 0.0016,
    vertexColors: true,
    roughness: 0.95,
  });
  const round = (
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: T.Material = wool,
    angle = 0,
  ) => {
    p.add(
      new T.SphereGeometry(1, w > 0.11 ? 20 : 10, w > 0.11 ? 13 : 7).scale(w, h, d),
      mat,
      color,
      x,
      y,
      z,
      0,
      0,
      angle,
    );
  };
  const band = (color: number, y: number, r: number, h: number, xx = 0) =>
    p.cyl(wool, color, xx, y, 0, r, h, r, 36);
  const figure = new T.Group();
  root.add(figure);
  figure.position.set(x - 1.21, 0, z);
  for (const s of [-1, 1]) {
    p.cyl(wool, 0x3a292c, 0, 0.3, s * 0.088, 0.065, 0.44, 0.083, 14);
    round(0x35211c, 0.032, 0.078, s * 0.088, 0.115, 0.077, 0.077, m.paint);
    round(0x231a1a, 0.032, 0.032, s * 0.088, 0.12, 0.028, 0.076, m.paint);
    p.cyl(wool, 0x7a4831, 0, 0.15, s * 0.088, 0.073, 0.16, 0.078, 16);
    p.cyl(wool, saffron, 0, 0.21, s * 0.088, 0.079, 0.016, 0.079, 16);
  }
  p.add(
    new T.LatheGeometry(
      [
        [0.06, 0.38],
        [0.201, 0.399],
        [0.207, 0.424],
        [0.173, 0.59],
        [0.16, 0.68],
        [0.177, 0.83],
        [0.163, 0.91],
        [0.132, 0.95],
        [0.061, 0.98],
        [0, 0.98],
      ].map(([a, b]) => new T.Vector2(a, b)),
      36,
    ),
    wool,
    indigo,
    0,
    0,
    0,
  );
  for (const [y, r, h, c] of [
    [0.447, 0.204, 0.025, red],
    [0.47, 0.201, 0.008, saffron],
    [0.658, 0.17, 0.056, red],
    [0.68, 0.17, 0.008, saffron],
  ])
    band(c, y, r, h);
  for (let i = 0; i < 26; i++) {
    const a = (i * TAU) / 26;
    p.add(
      new T.OctahedronGeometry(0.015).scale(1, 1.8, 1),
      wool,
      saffron,
      0.196 * Math.sin(a),
      0.506,
      0.196 * Math.cos(a),
    );
  }
  round(indigo, 0.035, 0.747, 0.169, 0.074, 0.216, 0.071, wool, 0.27);
  round(red, 0.104, 0.564, 0.17, 0.059, 0.086, 0.055);
  p.finish(figure);
  const head = new T.Group();
  head.position.y = 0.93;
  figure.add(head);
  round(skin, 0.01, 1.104, 0, 0.148, 0.173, 0.145, m.paint);
  round(skin, 0.153, 1.093, 0, 0.026, 0.027, 0.026, m.paint);
  round(hair, -0.034, 1.132, 0, 0.151, 0.186, 0.157, m.paint);
  for (const s of [-1, 1]) {
    round(hair, 0.136, 1.116, s * 0.065, 0.008, 0.01, 0.016, m.paint);
    round(hair, 0.117, 1.143, s * 0.076, 0.013, 0.007, 0.027, m.paint);
    round(skin, 0.005, 1.073, s * 0.139, 0.032, 0.047, 0.019, m.paint);
    round(gold, 0.005, 1.038, s * 0.151, 0.01, 0.013, 0.012, m.brass);
  }
  // Wound scarf and the loose end hanging behind the shoulder.
  round(red, -0.018, 0.962, 0, 0.194, 0.079, 0.19, wool, -0.09);
  round(0x98241e, -0.007, 0.918, 0, 0.188, 0.051, 0.192, wool, 0.12);
  p.box(wool, red, -0.185, 0.768, 0.047, 0.034, 0.36, 0.115, 0.01, 0.055);
  for (let i = 0; i < 3; i++)
    p.box(
      wool,
      i === 1 ? fleece : saffron,
      -0.196,
      0.615 + i * 0.015,
      0.047,
      0.035,
      0.007,
      0.116,
      0,
      0.055,
    );
  for (let i = 0; i < 9; i++)
    p.cyl(wool, saffron, -0.194, 0.572, i * 0.013 - 0.005, 0.004, 0.052, 0.004, 6);
  for (let i = 0; i < 10; i++)
    round(
      hair,
      -0.145 - i * 0.005,
      1.108 - i * 0.033,
      -0.06 + Math.sin(i * 2.9) * 0.023,
      0.042,
      0.055,
      0.045,
      m.paint,
    );
  round(saffron, -0.191, 0.799, -0.072, 0.04, 0.023, 0.047);
  round(red, -0.029, 1.207, 0, 0.176, 0.173, 0.177);
  band(0x962620, 1.173, 0.181, 0.081, -0.021);
  for (const y of [1.14, 1.204]) band(saffron, y, 0.182, 0.008, -0.021);
  for (let i = 0; i < 30; i++) {
    const a = (i * TAU) / 30;
    p.add(
      new T.OctahedronGeometry(0.016).scale(1, 1.54, 1),
      wool,
      i % 2 ? fleece : saffron,
      -0.021 + 0.18 * Math.sin(a),
      1.172,
      0.18 * Math.cos(a),
    );
  }
  round(fleece, -0.055, 1.383, 0, 0.053, 0.056, 0.055);
  // A few loose wool stitches and a visible folded edge to the cap.
  for (let j = 0; j < 32; j++) {
    const a = (j * TAU) / 32;
    round(0x962a22, -0.027 + 0.16 * Math.sin(a), 1.248, 0.16 * Math.cos(a), 0.011, 0.046, 0.011);
  }
  p.finish(head, 0, -0.93, 0);
  round(indigo, 0.099, -0.053, 0, 0.152, 0.074, 0.073, wool, -0.42);
  round(indigo, 0.265, -0.086, 0, 0.128, 0.059, 0.063, wool, 0.01);
  round(saffron, 0.345, -0.084, 0, 0.021, 0.058, 0.059);
  round(red, 0.39, -0.078, 0, 0.066, 0.05, 0.046);
  round(red, 0.397, -0.045, 0.027, 0.036, 0.025, 0.027);
  for (let j = 0; j < 3; j++)
    round(j === 1 ? fleece : 0x853421, 0.325 + j * 0.012, -0.085, -0.003, 0.008, 0.06, 0.062);
  const arm = p.finish(figure, 0, 0.89, -0.171);
  p.cyl(m.brass, bronze, 0, 0, 0, 0.064, 0.18, 0.067);
  p.ring(m.brass, gold, 0, 0.09, 0, 0.067, 0.004, 0, Math.PI / 2);
  p.cyl(m.paint, 0x67331d, 0, 0.091, 0, 0.063, 0.002);
  const cup = p.finish(figure, 0.47, 0.81, -0.18);
  const smooth = (t: number) => T.MathUtils.smootherstep(t, 0, 1);
  return (flow: number) => {
    const reach = smooth((flow - 4.55) / 1.24),
      lift = smooth((flow - 5.79) / 1.85);
    head.rotation.set(0.041 * reach, -0.18 + 0.38 * lift, -0.13 - 0.09 * reach + 0.27 * lift);
    arm.rotation.z = 0.64 * (1 - reach) + 0.49 * lift;
    cup.position.set(
      0.47 * Math.cos(0.49 * lift) + 0.08 * Math.sin(0.49 * lift),
      0.81 + 0.47 * Math.sin(0.49 * lift),
      -0.18,
    );
  };
}
