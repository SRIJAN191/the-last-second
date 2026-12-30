import { cascade } from './water';
import * as T from 'three';
import { Parts, TAU, random, halo, glow, bronze, iron, gold, oak, type Mats } from './art';
import { cog } from './machines';
import { bodies, pads, rocks, rotor, clutch, water, type Stone, type Pad } from './layout';
import type { Puzzle } from './puzzle';
import type { Physics } from './physics';

const ice = 0xc0e6f2,
  fire = 0xffb24a;
// Inlaid concentric pads latch when Rapier reports a valid strike.
function plate(root: T.Group, m: Mats, id: Pad) {
  const { x, z, r } = pads[id],
    p = new Parts(),
    signal = new T.MeshBasicMaterial({ color: 0x7f532d, vertexColors: true });
  p.cyl(m.iron, iron, 0, 0.05, 0, r, 0.1, r, 48);
  p.cyl(m.brass, bronze, 0, 0.098, 0, r * 0.89, 0.023);
  p.cyl(m.iron, 0x24272a, 0, 0.113, 0, r * 0.75, 0.015);
  for (const size of [0.66, 0.86, 0.97])
    p.ring(signal, 0xffffff, 0, 0.12, 0, r * size, 0.012, 0, Math.PI / 2);
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    p.box(
      m.brass,
      gold,
      r * 0.81 * Math.sin(a),
      0.12,
      r * 0.81 * Math.cos(a),
      0.018,
      0.016,
      0.052,
      0,
      0,
      a,
    );
  }
  for (let i = 0; i < (id === 'center' ? 3 : 1); i++) {
    const t = id === 'center' ? i - 1 : 0;
    p.box(signal, 0xffffff, t * 0.132, 0.127, 0, 0.064, 0.018, t ? 0.23 : 0.36, 0, 0, -t * 0.27);
  }
  const base = p.finish(root, x, 0, z);
  return (physics: Physics) => {
    const down = physics.struck.has(id);
    signal.color.setHex(down ? fire : 0xe0a85f);
    base.position.y = down ? -0.018 : 0;
  };
}
function stone(root: T.Group, m: Mats, id: Stone) {
  const p = new Parts(),
    r = bodies[id].r;
  const line = new T.MeshBasicMaterial({ vertexColors: true });
  if (id === 'stop') {
    p.box(m.iron, 0x423e3b, 0, 0, 0, r * 2, r * 2, r * 2, 0.042);
    for (const s of [-1, 1]) {
      p.box(m.brass, bronze, s * 0.204, 0, 0, 0.068, 0.644, 0.644, 0.011);
      p.box(line, 0xffffff, s * 0.204, 0, 0, 0.009, 0.65, 0.65);
    }
    p.box(m.brass, gold, 0, 0, 0.314, 0.162, 0.162, 0.015, 0, 0.785);
  } else {
    const geo = new T.IcosahedronGeometry(r, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i),
        b = pos.getY(i),
        c = pos.getZ(i);
      const rough = 1 + 0.042 * Math.sin(25 * a) * Math.sin(31 * b) * Math.cos(c * 27);
      pos.setXYZ(i, a * rough, b * rough, c * rough);
    }
    geo.computeVertexNormals();
    p.add(geo, id === 'brake' ? m.brass : m.rock, id === 'brake' ? 0xbd8340 : 0x736e66, 0, 0, 0);
    for (const angle of [0, Math.PI / 2]) {
      p.ring(m.brass, bronze, 0, 0, 0, r, 0.026, angle);
      p.ring(line, 0xffffff, 0, 0, 0, r + 0.024, 0.006, angle);
    }
    p.ring(m.brass, gold, 0, 0, 0, r, 0.018, 0, Math.PI / 2);
    p.cyl(m.brass, gold, 0, 0, r, r * 0.48, 0.06, r * 0.48, 8, Math.PI / 2);
    p.cyl(m.iron, iron, 0, 0, r + 0.031, r * 0.385, 0.024, r * 0.385, 8, Math.PI / 2);
    for (let i = 0; i < (id === 'center' ? 3 : 1); i++) {
      const t = id === 'center' ? i - 1 : 0;
      p.box(line, 0xffffff, t * 0.064, 0, r + 0.05, 0.022, t ? 0.115 : 0.177, 0.01, 0, -t * 0.27);
    }
  }
  const obj = p.finish(root);
  obj.traverse((o) => (o.castShadow = false));
  const aura = glow(root, 0, 0, 0, r * 4, ice, 0.24);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.65, 1.65),
    new T.MeshBasicMaterial({ map: halo, color: 0x100a06, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);
  let was = false;
  return (physics: Physics) => {
    const { position, rotation, active } = physics.state(id);
    obj.position.copy(position);
    obj.quaternion.copy(rotation);
    line.color.setHex(active ? fire : ice);
    aura.material.color.copy(line.color);
    aura.position.copy(position);
    aura.position.z += r;
    aura.material.opacity = active ? 0.68 : 0.2;
    shadow.position.set(position.x, 0.14, position.z);
    shadow.material.opacity = Math.max(0.25, 0.95 - position.y * 0.21);
    const stopped = was && !active;
    was = active;
    return stopped;
  };
}
function millwork(root: T.Group, m: Mats) {
  const p = new Parts(),
    { x, y, z } = rotor;
  // Stone race, projecting feed spout and wooden support frame.
  for (const s of [-1, 1]) {
    p.box(m.rock, 0x918e88, -2.03, 0.195, z + s * 0.55, 4.14, 0.39, 0.18, 0.033);
    p.box(m.timber, oak, x + s * 1.23, 1.78, z - 0.39, 0.17, 3.56, 0.19, 0.018);
    p.box(m.brass, bronze, x + s * 1.23, 1.32, z - 0.39, 0.193, 0.31, 0.216);
  }
  p.box(m.timber, oak, x, 3.52, z - 0.38, 3.12, 0.23, 0.22, 0.012);
  p.box(m.timber, oak, water.x, 3.43, -3.38, 0.55, 0.21, 1.96, 0.02);
  for (const s of [-1, 1]) p.box(m.brass, bronze, water.x + s * 0.23, 3.53, -3.38, 0.04, 0.18, 1.98);
  p.box(m.paint, 0x255363, -2.04, 0.29, z, 3.96, 0.08, 1.05);
  for (let i = 0; i < 65; i++) {
    p.box(
      m.paint,
      i % 3 === 0 ? 0x709aa2 : 0x3d6a72,
      -3.9 + random() * 3.7,
      0.332,
      z + 0.8 * (random() - 0.5),
      0.022 + random() * 0.15,
      0.003,
      0.008,
    );
  }
  for (let i = 0; i < 4; i++)
    p.ring(m.brass, 0x80b6c9, -3.22, 0.342, z, 0.09 + i * 0.094, 0.005, 0, Math.PI / 2);
  p.cyl(m.iron, iron, clutch.x, clutch.y, z - 0.15, 0.505, 0.23, 0.505, 32, Math.PI / 2);
  p.box(m.timber, oak, clutch.x, 0.85, z - 0.32, 0.26, 1.69, 0.28, 0.015);
  // Return cable from the clutch to the overhead drum and right jamb.
  for (const shift of [-0.1, 0.1]) {
    p.box(m.iron, iron, clutch.x + shift, 2.41, z - 0.11, 0.044, 1.94, 0.044);
    p.box(m.iron, iron, clutch.x + shift, 3.34, -3.27, 0.048, 0.05, 1.59);
    p.box(m.brass, bronze, 1.48, 3.34 + shift, -4.035, 4.21, 0.047, 0.048);
    p.box(m.iron, iron, -1.41, 1.412 + shift * 2.6, z + 0.28, 1.81, 0.048, 0.054, 0, 0.033);
  }
  p.finish(root);
  const wheel = new Parts();
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    const part = (r: number, w: number, h: number, d: number, c: number, mat: T.Material) => {
      wheel.box(mat, c, -Math.sin(a) * r, Math.cos(a) * r, 0, w, h, d, 0.009, a);
    };
    part(0.895, 0.057, 0.245, 0.53, oak, m.timber);
    part(0.992, 0.069, 0.044, 0.548, bronze, m.brass);
    if (i % 2 === 0) part(0.46, 0.09, 0.79, 0.23, oak, m.timber);
    wheel.cyl(
      m.brass,
      gold,
      -Math.sin(a) * 0.83,
      Math.cos(a) * 0.83,
      0.259,
      0.033,
      0.042,
      0.033,
      8,
      Math.PI / 2,
    );
  }
  for (const s of [-1, 1]) {
    wheel.ring(m.timber, oak, 0, 0, 0.193 * s, 0.837, 0.072);
    wheel.ring(m.brass, bronze, 0, 0, 0.247 * s, 0.87, 0.019);
    wheel.ring(m.brass, gold, 0, 0, 0.247 * s, 0.793, 0.013);
  }
  wheel.cyl(m.brass, bronze, 0, 0, 0, 0.27, 0.63, 0.27, 24, Math.PI / 2);
  wheel.ring(m.brass, gold, 0, 0, 0.327, 0.232, 0.017);
  wheel.cyl(m.iron, iron, 0, 0, 0.34, 0.138, 0.1, 0.138, 8, Math.PI / 2);
  const drum = wheel.finish(root, x, y, z);
  const driver = cog(root, m, clutch.x, clutch.y, z + 0.23, 0.412, 21);
  const pin = cog(root, m, clutch.x, 3.34, z - 0.085, 0.192, 12);
  const engaged = glow(root, clutch.x, clutch.y, z + 0.367, 0.89, fire, 0.72);
  const links = new T.InstancedMesh(
    new T.BoxGeometry(0.065, 0.065, 0.066),
    new T.MeshStandardMaterial({ color: 0xbd884b }),
    16,
  );
  root.add(links);
  const drops = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({
      color: 0xa9eaff,
      roughness: 0.18,
      metalness: 0.34,
      transparent: true,
      opacity: 0.8,
      emissive: 0x214457,
      depthWrite: false,
    }),
    152,
  );
  const sheet = cascade(root, water.x, 3.42, z + 0.03, 0.31, 1.53);
  const tail = cascade(root, water.x - 0.11, 1.94, z - 0.04, 0.24, 1.58);
  root.add(drops);
  drops.frustumCulled = links.frustumCulled = false;
  let last = -1;
  const mat = new T.Matrix4();
  const mist = glow(root, water.x, 2.04, z, 0.91, 0x95d7ff, 0.42);
  return (game: Puzzle) => {
    const { mill, time } = game;
    drum.rotation.z = mill.angle;
    driver.rotation.z = mill.shaft;
    pin.rotation.z = -mill.shaft * 2;
    engaged.material.opacity = time.left('clutch') ? 0.82 : 0.15;
    mist.material.opacity = time.left('water') ? 0.66 : 0.27;
    const moment = time.used('water');
    if (moment === last) return;
    last = moment;
    sheet(moment);
    tail(moment);
    for (let i = 0; i < 16; i++) {
      const s = i < 8 ? 1 : -1,
        u = ((i % 8) / 8 + mill.angle * 0.15) % 1;
      links.setMatrixAt(
        i,
        mat.makeTranslation(
          -1.407 + s * (u - 0.5) * 1.805,
          1.412 + s * 0.26 + s * (u - 0.5) * 0.06,
          z + 0.28,
        ),
      );
    }
    links.instanceMatrix.needsUpdate = true;
    const flow = time.used('water');
    mill.drops.forEach((d, i) => {
      const xx = water.x + 0.049 * ((i % 3) - 1) + 0.034 * Math.sin(i * 27.34) + d.age * 0.12;
      const zz = z + 0.118 * Math.cos(21.4 * i);
      const size = 0.003 + (0.013 * (i % 5)) / 5;
      drops.setMatrixAt(i, mat.makeScale(size, d.v * 0.013, size).setPosition(xx, d.y, zz));
    });
    for (let i = 0; i < 80; i++) {
      const u = (i * 0.741 + flow * 1.37) % 1,
        s = 0.006 + 0.012 * (1 - u);
      const splash = i % 3 === 0;
      drops.setMatrixAt(
        72 + i,
        mat
          .makeScale(s, s * 1.54, s)
          .setPosition(
            water.x + 0.1 + u * (0.68 * Math.cos(i * 3.26) - 0.4),
            splash ? 0.36 + 1.62 * u * (1 - u) : 1.98 + 0.46 * u - 2.09 * u * u,
            z + 0.18 + u * 0.42 * Math.sin(i * 2.74),
          ),
      );
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}
export function assemblies(scene: T.Scene, m: Mats) {
  const groups = [new T.Group(), new T.Group(), new T.Group(), new T.Group()];
  const stones = new Map<Stone, ReturnType<typeof stone>>(),
    plates: ReturnType<typeof plate>[] = [];
  for (const stage of [2, 3, 5] as const) {
    const root = groups[stage - 2];
    scene.add(root);
    for (const id of rocks[stage]) {
      stones.set(id, stone(root, m, id));
      if (id !== 'stop') plates.push(plate(root, m, id));
    }
    const p = new Parts();
    if (stage === 5) continue;
    // Interrupted avalanche and the broken timbers above the pressure plates.
    if (stage === 2) {
      for (let i = 0; i < 66; i++) {
        const x = random() * 6.96 - 3.48;
        const r = 0.016 + random() ** 3 * 0.109;
        p.add(
          new T.DodecahedronGeometry(r),
          m.rock,
          0x7b736a,
          x,
          1.24 + random() * 2.8,
          -1.58 - random() * 0.71,
          random(),
          random(),
        );
      }
      for (const s of [-1, 1]) {
        // Broken rafters still attached to their outer wall plates.
        p.box(m.timber, oak, s * 4.89, 4.12, -1.49, 0.58, 0.39, 0.48, 0.012);
        p.box(m.timber, oak, 3.47 * s, 3.82, -1.49, 2.63, 0.22, 0.27, 0.022, s * 0.22);
        for (let j = 0; j < 3; j++)
          p.box(
            m.brass,
            bronze,
            s * (2.76 + j * 0.17),
            3.82 + (2.76 + j * 0.17 - 3.47) * 0.22,
            -1.49,
            0.05,
            0.25,
            0.31,
            0,
            s * 0.22,
          );
      }
      for (const id of ['west', 'east', 'center'] as const) {
        const a = pads[id];
        p.box(m.brass, bronze, a.x, 0.014, -2.72, 0.04, 0.019, 2.64);
        p.box(m.brass, gold, a.x, 0.025, -2.72, 0.009, 0.008, 2.64);
      }
      p.box(m.brass, bronze, 0.58, 0.018, -4.012, 5.87, 0.029, 0.062);
    } else {
      p.box(m.brass, gold, 3.1, 0.018, -2.32, 0.039, 0.028, 3.06);
    }
    p.finish(root);
  }
  const mill = millwork(groups[1], m);
  // A brass cup and arc of tea arrested just off a tea chest.
  const meal = new T.Group();
  scene.add(meal);
  const tea = new Parts();
  tea.cyl(m.brass, bronze, 0, 0, 0, 0.078, 0.161, 0.105);
  tea.ring(m.brass, gold, 0, 0.081, 0, 0.105, 0.01, 0, Math.PI / 2);
  tea.ring(m.brass, gold, -0.108, 0.017, 0, 0.053, 0.011);
  tea.finish(meal, -3.68, 0.77, 2.38).rotation.z = -1.07;
  for (let i = 0; i < 22; i++)
    tea.add(
      new T.IcosahedronGeometry(0.009 + random() * 0.012, 1),
      m.brass,
      0xca8542,
      -3.57 + i * 0.025,
      0.848 - 0.00096 * i * i,
      2.39 + random() * 0.098,
    );
  tea.finish(meal);
  return (game: Puzzle, physics: Physics) => {
    meal.visible = game.stage === 1;
    groups[3].visible = game.stage === 5 && !game.time.outcome;
    groups[0].visible = game.stage === 2;
    groups[1].visible = game.stage === 3;
    let stopped: Stone | undefined;
    for (const id of rocks[game.stage]) if (stones.get(id)!(physics)) stopped = id;
    for (const update of plates) update(physics);
    if (game.stage === 3) mill(game);
    return stopped;
  };
}
