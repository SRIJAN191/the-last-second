import { waiting } from './child';
import * as T from 'three';
import { Parts, TAU, random, oak, gold, bronze } from './art';
import {
  type Palette,
  street,
  house,
  flags,
  span,
  red,
  umber,
  cream,
  pick,
  shade,
  cliffs,
  portal,
} from './landscape';
import { homes, shrine, table, jars, elevation } from './routes';
import { cascade } from './water';

function pot(p: Parts, m: Palette, x: number, y: number, z: number, size: number, tilt = 0) {
  const contour = [
    [0, 0],
    [0.44, 0],
    [0.52, 0.06],
    [0.69, 0.47],
    [0.67, 0.79],
    [0.42, 1.03],
    [0.39, 1.19],
    [0.48, 1.25],
    [0.46, 1.31],
    [0.32, 1.31],
    [0.32, 1.15],
    [0.42, 1.02],
    [0.54, 0.65],
    [0, 0.65],
  ];
  p.add(
    new T.LatheGeometry(
      contour.map(([r, h]) => new T.Vector2(r * size, h * size)),
      18,
    ),
    m.plaster,
    pick([0xba5431, 0xc57c49, 0x833e29]),
    x,
    y,
    z,
    0,
    0,
    tilt,
  );
}
function dailyLife(root: T.Group, m: Palette) {
  const p = new Parts();
  // Unfinished lunch with brass bowls, lentils and bread.
  const [x, z] = table;
  p.box(m.timber, oak, x, 0.65, z, 1.89, 0.109, 0.83, 0.021);
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      p.box(m.timber, umber, x + s * 0.76, 0.31, z + t * 0.3, 0.101, 0.62, 0.11);
  p.box(m.cloth, red, x + 0.35, 0.717, z, 0.52, 0.02, 0.84);
  for (const s of [-1, 1]) {
    p.cyl(m.brass, bronze, x + s * 0.46, 0.761, z, 0.14, 0.105, 0.211);
    p.cyl(m.paint, s < 0 ? 0xb56a22 : 0xffedcc, x + s * 0.46, 0.818, z, 0.19, 0.019);
    if (s > 0) p.cyl(m.brass, gold, x + s * 0.74, 0.81, z - 0.18, 0.065, 0.18, 0.067);
  }
  for (let i = 0; i < 4; i++)
    p.cyl(m.plaster, 0xf6c481, x + 0.015 * i, 0.72 + 0.031 * i, z + 0.033, 0.141, 0.035);
  shade(p, m, x, z, 4, 2);
  pot(p, m, jars[0], 0, jars[1], 0.51);
  pot(p, m, jars[0] + 0.45, 0.07, jars[1] + 0.28, 0.34);
  pot(p, m, -4.17, 1.49, 7.82, 0.413, -1.21);
  for (let i = 0; i < 65; i++) {
    const a = random();
    p.add(
      new T.IcosahedronGeometry(span(0.012, 0.032)),
      m.brass,
      0xc9ecff,
      -3.66 + 0.58 * a,
      1.68 - a * a * 1.54,
      7.83 + span(-0.075, 0.075),
    );
  }
  shade(p, m, -4.69, 8, 3, 2);
  // Stacks of split wood and a leaning ladder.
  for (const [x, z] of [
    [-8.33, 2.04],
    [9.41, 12.4],
    [-6.29, 14.27],
    [4.74, 4.84],
  ]) {
    for (let i = 0; i < 21; i++)
      p.cyl(
        m.timber,
        pick([oak, 0x956047, 0xc4905a]),
        x + 0.131 * (i % 6),
        0.09 + Math.floor(i / 6) * 0.13,
        z,
        0.071,
        span(0.72, 0.94),
        0.07,
        7,
        Math.PI / 2,
      );
    shade(p, m, x + 0.3, z, 2.5, 2);
  }
  for (const s of [-1, 1])
    p.box(m.timber, oak, 7.14 + s * 0.29, 2.44, 5.28, 0.067, 5.08, 0.077, 0, 0, -0.224);
  for (let j = 0; j < 13; j++)
    p.box(m.timber, oak, 7.14, 0.27 + j * 0.36, 5.78 - 0.081 * j, 0.65, 0.077, 0.11);
  for (let i = 0; i < 300; i++) {
    const x = span(-10.5, 10.5),
      z = span(2.4, 21.2),
      s = span(0.019, 0.113);
    if (Math.abs(x) < 1.8 && i % 5) continue;
    p.add(
      new T.IcosahedronGeometry(1).scale(s, 0.37 * s, 0.84 * s),
      m.rock,
      pick([0xe0b487, 0xdac7ad, 0x877462]),
      x,
      elevation(z) + 0.012,
      z,
      0,
      random() * TAU,
    );
  }
  p.finish(root);
}
function shrineCourt(parent: T.Group, m: Palette) {
  const [x, z] = shrine,
    p = new Parts();
  for (const [y, w, h, c] of [
    [0.15, 1.76, 0.3, 0xb0a184],
    [0.375, 1.57, 0.16, cream],
    [0.57, 1.36, 0.23, cream],
    [0.78, 1.16, 0.17, red],
    [0.94, 1.31, 0.16, cream],
    [1.09, 1.15, 0.14, cream],
  ])
    p.box(m.plaster, c, 0, y, 0, w, h, w, 0.024);
  const shape = [
    [0.49, 1.1],
    [0.55, 1.26],
    [0.62, 1.59],
    [0.62, 1.74],
    [0.55, 1.91],
    [0.36, 2.07],
  ];
  p.add(
    new T.LatheGeometry(
      shape.map(([r, y]) => new T.Vector2(r, y)),
      24,
    ),
    m.plaster,
    0xfff5de,
    0,
    0,
    0,
  );
  p.box(m.plaster, red, 0, 2.17, 0, 0.64, 0.25, 0.64, 0.02);
  p.box(m.timber, oak, 0, 2.33, 0, 0.83, 0.08, 0.83);
  for (let i = 0; i < 12; i++)
    p.cyl(
      m.brass,
      i % 2 ? gold : bronze,
      0,
      2.43 + 0.075 * i,
      0,
      0.321 - i * 0.022,
      0.075,
      0.3 - i * 0.022,
      16,
    );
  p.cyl(m.brass, bronze, 0, 3.36, 0, 0.18, 0.128, 0.024);
  p.add(new T.OctahedronGeometry(0.097), m.brass, gold, 0, 3.51, 0);
  shade(p, m, 0, 0, 4.2, 4.2);
  p.finish(parent, x, 0, z);
}
function poplars(parent: T.Group, m: Palette) {
  const p = new Parts(),
    instances: T.Matrix4[] = [],
    colors: number[] = [];
  for (const [x, z, h] of [
    [2.92, 10.56, 5.1],
    [-10.9, 18, 6],
    [11.9, 5.5, 7.24],
    [-11.7, 1.1, 6.34],
    [11.2, 1.2, 8.1],
    [-12, 10, 6.3],
    [-7.1, -4.79, 5.69],
  ]) {
    const y = elevation(z);
    p.cyl(m.timber, umber, x, y + h * 0.48, z, 0.167, h, 0.036, 8);
    shade(p, m, x, z, 2.41, 2.44, y + 0.021);
    for (let j = 0; j < 20; j++) {
      const a = TAU * random(),
        b = span(0.25, 0.86),
        len = span(0.36, 0.87);
      const line = new T.LineCurve3(
        new T.Vector3(x, y + h * b, z),
        new T.Vector3(x + len * Math.cos(a), y + h * b + 0.89, z + len * Math.sin(a)),
      );
      p.add(new T.TubeGeometry(line, 1, 0.023, 4), m.timber, oak, 0, 0, 0);
      for (let i = 0; i < 28; i++) {
        const q = line.getPoint(random() * 0.69 + 0.31);
        const s = span(0.046, 0.132);
        const matrix = new T.Matrix4()
          .makeRotationFromEuler(new T.Euler(random() * 3, random() * 6, random() * 3))
          .scale(new T.Vector3(s * 0.91, s * 1.43, s * 0.85));
        matrix.setPosition(
          q.x + span(-0.35, 0.35),
          q.y + span(-0.37, 0.38),
          q.z + span(-0.34, 0.34),
        );
        instances.push(matrix);
        colors.push(pick([0x936623, 0xd49c33, 0xad6824, 0xf6c056, 0x838038]));
      }
    }
  }
  p.finish(parent);
  // Six triangular facets share a raised midrib and a pointed tip.
  const leaf = new T.BufferGeometry();
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 1.1, -0.2, -0.66, 0.13, 0, -0.62, -0.42, -0.07, 0, -0.9, 0, 0.62, -0.42, -0.07, 0.66,
        0.13, 0, 0, -0.12, 0.21,
      ],
      3,
    ),
  );
  leaf.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6]);
  leaf.computeVertexNormals();
  const mesh = new T.InstancedMesh(
    leaf,
    new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0x1a0e02 }),
    instances.length,
  );
  instances.forEach((mat, i) => {
    mesh.setMatrixAt(i, mat);
    mesh.setColorAt(i, new T.Color(colors[i]));
  });
  mesh.castShadow = false;
  parent.add(mesh);
  const leaves = new Parts();
  for (let i = 0; i < 115; i++) {
    const u = random();
    leaves.add(
      new T.OctahedronGeometry(0.052).scale(1, 0.15, 0.5),
      m.paint,
      pick([0xac5725, 0xffca63, 0xf89727]),
      3 - u * 6 + span(-0.6, 0.6),
      0.54 + Math.sin(u * 7) * 0.5 + span(0.04, 1.69),
      10.51 + u * 6,
      random() * 5,
      u,
      random() * 6,
    );
  }
  return leaves.finish(parent);
}
function waterfall(root: T.Group, m: Palette) {
  const p = new Parts();
  for (let i = 0; i < 19; i++) {
    const z = 5.21 + random() * 3.41;
    p.add(
      new T.DodecahedronGeometry(span(0.67, 1.22), 0).scale(1, 1.85, 1),
      m.rock,
      0x958778,
      12.56 + random() * 0.46,
      span(0.04, 4.5),
      z,
      random(),
      random(),
    );
  }
  for (let i = 0; i < 6; i++) {
    p.add(
      new T.DodecahedronGeometry(span(0.55, 0.82)),
      m.rock,
      0x9d8569,
      11.5,
      4.41,
      5.72 + i * 0.43,
      0,
      random(),
    );
  }
  // Wet ledges and a narrow lip below the spillway.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 9; i++) {
      const t = i + 9 * j;
      p.add(
        new T.DodecahedronGeometry(0.44 + 0.11 * Math.sin(t * 3.7), 0).scale(0.89, 1.28, 1.16),
        m.rock,
        j === 0 ? 0x4e6055 : 0x797366,
        11.4 + 0.19 * Math.sin(t),
        j * 0.84 + 0.28,
        5.12 + i * 0.53,
        t,
        t * 0.74,
      );
    }
  for (let i = 0; i < 15; i++) {
    const a = i * 0.42;
    p.add(
      new T.DodecahedronGeometry(0.14 + 0.064 * Math.sin(i * 7.4), 0),
      m.rock,
      0x51624e,
      9.96 + 0.85 * Math.cos(a),
      0.414,
      6.86 + 1.39 * Math.sin(a),
      i,
      a,
    );
  }
  // Copper channels beneath the rock lip and a worn stone border around the spring.
  for (const side of [-1, 1]) {
    p.box(m.rock, 0x908878, 9.92, 0.39, 6.86 + 1.61 * side, 2.2, 0.24, 0.17, 0.023);
    if (side === 1)
      for (let i = 0; i < 6; i++)
        p.box(
          m.rock,
          i % 2 ? 0x756c60 : 0x8f826c,
          8.97,
          0.42,
          5.5 + i * 0.545,
          0.24,
          0.22,
          0.53,
          0.024,
        );
  }
  for (let i = 0; i < 3; i++) {
    p.box(m.timber, umber, 10.86, 4.63, 6.32 + i * 0.54, 1.32, 0.16, 0.51, 0.025);
    p.box(m.brass, bronze, 10.32, 4.68, 6.32 + i * 0.54, 0.14, 0.22, 0.53);
  }
  const sheets = [];
  for (let i = 0; i < 3; i++)
    sheets.push(cascade(root, 10.37 + i * 0.09, 4.73, 6.32 + i * 0.54, 0.69, 4.51, -Math.PI / 2));
  p.box(m.rock, 0x827668, 9.94, 0.15, 6.86, 2.12, 0.38, 3.36, 0.08);
  p.box(m.brass, 0x5e9798, 9.91, 0.36, 6.86, 1.75, 0.13, 2.94);
  for (let i = 0; i < 100; i++)
    p.add(
      new T.IcosahedronGeometry(span(0.01, 0.05)),
      m.light,
      0xc4dfe5,
      10.46 - random() * 1.18,
      0.4 + random() ** 2 * 0.73,
      span(5.72, 8.1),
    );
  p.finish(root);
  return sheets;
}
export function village(root: T.Group, m: Palette) {
  street(root, m, 22.38, -4.66, 22.34, true);
  const lots = homes.map(([x, z, w, d, h, c, f]) =>
    house(root, m, x, z, w, d, h, c, f, elevation(z)),
  );
  const p = new Parts();
  for (const [x, z, w, d] of homes) {
    if (z < 12) shade(p, m, x, z, w * 2.21, d * 2.18, 0.016);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 22; j++) {
      const z = 21.5 - j * 1.2;
      if (s === 1 && z > 4.5 && z < 9.4) continue;
      p.box(m.rock, 0xc8b39c, s * 11.13, elevation(z) + 0.32, z, 0.53, 0.76, 1.21, 0.025);
      p.box(m.plaster, cream, s * 11.13, elevation(z) + 0.743, z, 0.61, 0.117, 1.2);
    }
    p.box(m.timber, oak, s * 4.89, 2, -1.46, 0.31, 4.08, 0.34, 0.01);
    for (const h of [0.42, 3.49, 3.89])
      p.box(m.brass, bronze, s * 4.89, h, -1.46, 0.37, 0.11, 0.41);
  }
  p.finish(root);
  // South facade of the entry, seen on looking back from the descent.
  p.box(m.plaster, cream, 0, 4.2, 22.46, 22.4, 4.67, 0.84);
  for (let j = -3; j <= 3; j++)
    if (j) p.box(m.timber, oak, j * 2.83, 4.31, 22.01, 0.21, 4.49, 0.27);
  p.box(m.timber, umber, 0, 6.22, 22, 22.45, 0.32, 0.58);
  p.box(m.timber, umber, 0, 3.34, 21.966, 2.31, 2.34, 0.2);
  for (let i = -6; i <= 6; i++) p.box(m.timber, oak, i * 0.154, 3.31, 21.83, 0.148, 2.17, 0.13);
  p.box(m.timber, umber, 0, 4.51, 21.89, 2.86, 0.25, 0.59);
  const rear = p.finish(root);
  // Brass thread laid into the center of the paving.
  for (let i = 0; i < 43; i++) {
    const z = 19.83 - i * 0.394;
    p.box(
      m.brass,
      gold,
      0,
      elevation(z) + 0.035,
      z,
      0.043,
      0.014,
      0.23,
      0,
      0,
      0,
      z > 12 ? -0.268 : 0,
    );
    if (i % 5 === 0)
      p.box(m.brass, bronze, 0, elevation(z) + 0.04, z, 0.15, 0.016, 0.15, 0, 0, 0.785);
  }
  for (const [w, y, z, n] of [
    [4.37, 5.24, 15.47, 21],
    [5.8, 4.52, 9.62, 22],
    [6.94, 5.27, 2.15, 29],
    [4.4, 6.69, 19.82, 18],
  ]) {
    for (const sign of [-1, 1]) {
      const base = elevation(z);
      p.cyl(m.timber, oak, w * sign, (y + base) / 2, z, 0.052, y - base + 0.55, 0.043, 8);
    }
    flags(p, m, [-w, y, z], [w, y + 0.06, z], n, 1.19);
  }
  flags(p, m, [-4.43, 5.42, 14.71], [-0.12, 3.97, 6.14], 18, 0.65, 0.86);
  // One rope comes down from a beam that has broken in mid-fall.
  p.box(m.timber, oak, -0.69, 4.01, 6.14, 1.57, 0.112, 0.131, 0, 0.14);
  for (let i = 0; i < 14; i++)
    p.add(
      new T.TetrahedronGeometry(span(0.024, 0.15)),
      m.rock,
      0xb39772,
      span(-1.41, -0.39),
      span(2.09, 3.97),
      span(6.12, 6.55),
    );
  const lines = p.finish(root);
  const cloth = lines.children.find((o) => o instanceof T.Mesh && o.material === m.cloth) as T.Mesh;
  const verts = cloth.geometry.attributes.position;
  const start = verts.array.slice();
  let last = 0;
  shrineCourt(root, m);
  dailyLife(root, m);
  const drifting = poplars(root, m);
  const sheets = waterfall(root, m);
  const child = new T.Group();
  root.add(child);
  const reach = waiting(child, m);
  reach(0);
  cliffs(root, m);
  return (x: number, z: number, quality: number, fromInside: boolean, flow: number) => {
    if (last !== flow) {
      reach(flow);
      drifting.position.y = -Math.min(3, flow * flow * 0.23);
      drifting.position.x = Math.sin(flow * 1.7) * 0.38;
      for (const update of sheets) update(flow);
      for (let i = 0; i < verts.count; i++) {
        const k = 3 * i;
        const bottom = 1 - cloth.geometry.attributes.uv.getY(i);
        const a = Math.min(1, flow * 0.93) * bottom;
        verts.setXYZ(
          i,
          start[k] + a * 0.08 * Math.sin(flow * 3 + start[k]),
          start[k + 1] + a * 0.087 * Math.sin(flow * 5 + start[k] * 3),
          start[k + 2] + a * 0.26 * Math.sin(flow * 4 + start[k] * 1.87 + start[k + 2]),
        );
      }
      verts.needsUpdate = true;
      last = flow;
    }
    const springDistance = Math.hypot(x - 5.24, z - 8.6);
    child.visible = !fromInside && springDistance < [9, 12, 16][quality];
    rear.visible = !fromInside;
    lots.forEach(({ building, far }, i) => {
      const dist = Math.hypot(x - homes[i][0], z - homes[i][1]);
      const limit = [9, 14, 20][quality];
      building.visible = dist < limit + (building.visible ? 0.5 : -0.5);
      far.visible = !building.visible;
    });
  };
}
export function passage(root: T.Group, m: Palette) {
  const p = new Parts();
  for (const [x, w] of [
    [-5.39, 11.74],
    [6.91, 8.53],
  ]) {
    p.box(m.rock, 0xc1a283, x, 1.17, -4.74, w, 2.36, 0.7);
    p.box(m.plaster, red, x, 2.37, -4.74, w, 0.24, 0.88);
    p.box(m.timber, umber, x, 2.55, -4.74, w, 0.18, 0.98);
    for (let j = 0; j < Math.floor(w / 0.71); j++)
      p.box(m.rock, 0xcab097, x - w / 2 + j * 0.71 + 0.36, 1.41, -4.36, 0.63, 0.32, 0.12, 0.014);
  }
  for (const x of [0.43, 2.68]) {
    p.box(m.timber, oak, x, 1.83, -4.34, 0.31, 3.69, 0.46);
    for (const h of [0.32, 2.74, 3.23]) p.box(m.brass, bronze, x, h, -4.34, 0.347, 0.1, 0.5);
  }
  p.box(m.timber, umber, 1.56, 3.05, -4.32, 2.81, 0.52, 0.55);
  p.box(m.plaster, red, 1.56, 3.43, -4.32, 3.06, 0.19, 0.74);
  p.box(m.timber, oak, 1.56, 3.59, -4.32, 3.42, 0.13, 0.89);
  p.finish(root);
}
export function millHouse(root: T.Group, m: Palette) {
  street(root, m, 9.97, -4.71, 4.67);
  const p = new Parts();
  for (const s of [-1, 1]) {
    p.box(m.rock, 0xb89674, s * 5, 1.14, 0, 0.39, 2.31, 9.32);
    p.box(m.plaster, cream, s * 5, 3.5, 0, 0.39, 2.55, 9.32);
    p.box(m.plaster, 0xecc998, s * 3, 1.85, 4.56, 4.14, 3.74, 0.4);
    p.box(m.rock, 0x937c66, s * 3, 0.36, 4.62, 4.24, 0.77, 0.47);
    portal(p, m, s * 2.98, 1.88, 4.77, 1.52, 1.33);
    p.box(m.timber, umber, s * 0.985, 1.61, 4.63, 0.242, 3.32, 0.47);
    p.box(m.timber, oak, s * 2.42, 2.27, 4.23, 0.24, 4.54, 0.28);
    for (let i = -1; i <= 1; i++) {
      p.box(m.timber, oak, s * 4.72, 2.37, 2.73 * i, 0.26, 4.73, 0.27);
      p.box(m.timber, oak, s * 3.92, 3.97, 2.73 * i, 0.18, 2.36, 0.22, 0, 0.77 * s);
    }
    // Stacked millstones
    for (let i = 0; i < 5; i++)
      p.cyl(
        m.rock,
        0xe4c9ab,
        s * 4.39,
        0.12 + 0.224 * i,
        s > 0 ? 2.23 : 0.09,
        0.443,
        0.22,
        0.438,
        24,
      );
    for (let i = 0; i < 7; i++)
      p.box(m.timber, oak, s * 2.91, 3.82, 4.86 + i * 0.05, 0.178, 0.18, 1.13);
    p.box(m.timber, umber, s * 2.62, 4.61, 0.05, 5.52, 0.25, 10.82, 0, -s * 0.128);
    p.box(m.plaster, 0xe9d4b6, s * 2.62, 4.81, 0.05, 5.55, 0.16, 10.85, 0, -s * 0.128);
    p.box(m.timber, oak, s * 2.59, 4.24, 5.33, 5.56, 0.19, 0.19, 0, -s * 0.128);
    for (let j = 0; j < 12; j++)
      p.cyl(
        m.timber,
        umber,
        s * (0.21 + j * 0.44),
        4.76 - j * 0.057,
        5.22,
        0.083,
        0.44,
        0.08,
        8,
        Math.PI / 2,
      );
  }
  for (const s of [-1, 1]) {
    // Under the ridge, close the gable between the front band and eaves.
    p.box(m.plaster, 0xd4b691, s * 2.6, 4.04, 4.56, 5.29, 0.64, 0.34, 0, -s * 0.128);
  }
  p.box(m.plaster, red, 0, 3.66, 4.56, 10.32, 0.52, 0.51);
  p.box(m.timber, umber, 0, 3.27, 4.56, 10.52, 0.22, 0.67);
  p.box(m.timber, oak, 0, 2.88, 4.53, 2.36, 0.82, 0.45);
  p.box(m.timber, umber, 0, 4.84, 0, 0.24, 0.41, 10.9);
  for (const z of [-3.94, -0.42, 2.98]) p.box(m.timber, oak, 0, 4.13, z, 9.84, 0.23, 0.27);
  for (const [x, w] of [
    [-2.28, 5.66],
    [3.87, 2.67],
  ]) {
    p.box(m.rock, 0xae9377, x, 0.37, -4.62, w, 0.8, 0.39);
    p.box(m.plaster, 0xe8c593, x, 3.59, -4.62, w, 1.89, 0.39);
    for (let i = 0; i < w; i++) p.box(m.timber, oak, x - w / 2 + i, 1.75, -4.52, 0.17, 2.13, 0.27);
  }
  for (const x of [0.45, 2.68]) p.box(m.timber, oak, x, 1.55, -4.27, 0.29, 3.12, 0.39);
  p.box(m.timber, umber, 1.56, 3, -4.34, 2.5, 0.46, 0.52);
  p.box(m.plaster, 0xe8c593, 1.56, 3.87, -4.62, 2.09, 1.59, 0.39);
  // Masonry plinth and an outcrop descending into the gorge.
  p.box(m.rock, 0x857265, 0, -0.59, 0, 10.58, 1.15, 9.73);
  p.box(m.timber, umber, 0, -0.18, 0, 10.74, 0.24, 9.82);
  for (let i = 0; i < 26; i++) {
    const a = (i * TAU) / 26;
    p.add(
      new T.CylinderGeometry(span(0.92, 1.53), span(2.8, 4.3), 18, 7),
      m.rock,
      pick([0x8b7666, 0x74675f, 0x896f59]),
      4.53 * Math.cos(a),
      -9.49,
      3.61 * Math.sin(a),
      0,
      a,
    );
  }
  // Aqueduct feeds the jet behind the rear wall.
  p.box(m.timber, oak, -3.15, 3.57, -7.81, 0.63, 0.19, 10.83);
  for (const s of [-1, 1])
    p.box(m.timber, umber, -3.15 + s * 0.296, 3.74, -7.81, 0.071, 0.35, 10.83);
  for (let i = 0; i < 11; i++) {
    const a = (TAU * i) / 11;
    const height = span(2.4, 5.4);
    p.add(
      new T.CylinderGeometry(0.74, 2.33, 17, 6),
      m.rock,
      pick([0x897261, 0x9c8164, 0xb8a488]),
      -4.54 + Math.sin(a) * 1.38,
      height - 8.5,
      -13.55 + Math.cos(a) * 1.34,
      0,
      a,
      0.06,
    );
  }
  // Channel head and low stone steps carved into the outcrop.
  for (let j = 0; j < 5; j++)
    p.box(m.rock, 0xb19475, -3.52, 3.54 - j * 0.34, -13.78 + j * 0.34, 1.83, 0.41, 0.49, 0.035);
  p.box(m.timber, umber, -3.15, 3.7, -13.25, 0.81, 0.43, 0.34);
  for (let i = 0; i < 3; i++)
    p.box(m.timber, umber, -3.13, 1.12, -5.74 - i * 3.2, 0.25, 4.62, 0.26);
  for (let i = 0; i < 3; i++) pot(p, m, 4.27, 0, 1.06 + i * 0.39, 0.31);
  p.cyl(m.brass, bronze, 0, 3.64, 4.96, 0.39, 0.083, 0.39, 24, Math.PI / 2);
  p.ring(m.brass, gold, 0, 3.64, 5.03, 0.32, 0.017);
  for (const s of [-1, 1]) p.box(m.brass, gold, 0, 3.64, 5.05, 0.038, 0.54, 0.027, 0, s * 0.68);
  // Two timber spans connect the approach and the overlook.
  for (const [x, z] of [
    [0, 8.47],
    [1.56, -8.02],
  ]) {
    for (let i = 0; i < 30; i++)
      p.box(
        m.timber,
        pick([oak, 0xc89361, 0x936142]),
        x,
        -0.088,
        z - 3.85 + i * 0.265,
        2.91,
        0.18,
        0.257,
        0.014,
      );
    for (const s of [-1, 1]) {
      p.box(m.timber, oak, x + s * 1.371, 0.81, z, 0.141, 0.119, 7.91);
      p.box(m.timber, umber, x + s * 1.277, -0.21, z, 0.26, 0.31, 7.95);
      for (let j = 0; j < 8; j++)
        p.box(m.timber, oak, x + s * 1.367, 0.39, z - 3.68 + j * 1.04, 0.151, 0.99, 0.152);
    }
  }
  for (const s of [-1, 1]) p.cyl(m.timber, oak, s * 1.4, 1.91, 8.89, 0.058, 4.02);
  flags(p, m, [-1.4, 3.84, 8.89], [1.4, 3.84, 8.89], 9, 0.45, 0.68);
  p.finish(root);
}
