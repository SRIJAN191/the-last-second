import * as T from 'three';
import {
  Parts,
  Mats,
  TAU,
  random,
  bronze,
  gold,
  oak,
  iron,
  glow,
  lamp,
  painted,
  halo,
} from './art';
import { doorX, well } from './layout';

function masonry(
  p: Parts,
  m: Mats,
  start: number,
  end: number,
  z: number,
  bottom: number,
  rows: number,
) {
  for (let j = 0; j < rows; j++) {
    let l = start;
    while (l < end - 0.01) {
      let w = 0.58 + random() * 0.74;
      if (l + w > end - 0.4) w = end - l;
      const tint = [0xaca7a0, 0xc5bbae, 0xded4c2, 0xb8b5b0, 0x9c9b94][Math.floor(random() * 5)];
      p.box(
        m.rock,
        tint,
        l + w / 2,
        bottom + j * 0.36 + 0.18,
        z + random() * 0.046,
        w - 0.006,
        0.356,
        0.46,
        0.012 + random() * 0.01,
        (random() - 0.5) * 0.017,
      );
      l += w;
    }
  }
  p.box(
    m.rock,
    0x504b49,
    (start + end) / 2,
    bottom + rows * 0.18,
    z - 0.05,
    end - start,
    0.36 * rows,
    0.41,
  );
}
function cloth(scene: T.Object3D) {
  const palette = [0x325780, 0xe4d7af, 0x9f3726, 0x246455, 0xd09930];
  const flag = painted(192, 240, (c) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 192, 240);
    c.strokeStyle = '#877869';
    c.lineWidth = 3;
    c.strokeRect(10, 11, 172, 215);
    c.strokeRect(16, 17, 160, 203);
    for (let j = 0; j < 17; j++)
      for (let i = 0; i < 16; i++) {
        if (j > 3 && j < 13 && i > 1 && i < 14) continue;
        const x = 22 + i * 9,
          y = 25 + j * 11;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 7, y);
        c.lineTo(x + random() * 6, y + 8);
        c.stroke();
      }
    c.translate(96, 119);
    c.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      c.rotate(TAU / 8);
      c.strokeRect(-10, -10, 43, 43);
    }
    c.beginPath();
    c.arc(0, 0, 48, 0, TAU);
    c.stroke();
  });
  const p = new Parts(),
    fabric = new T.MeshStandardMaterial({
      map: flag,
      side: T.DoubleSide,
      vertexColors: true,
      emissive: 0x16100a,
    });
  for (let row = 0; row < 2; row++) {
    const path = new T.QuadraticBezierCurve3(
      new T.Vector3(-5, 3.93, row ? -1.65 : -3.8),
      new T.Vector3(-1, row ? 2.44 : 2.65, row ? -1.23 : -4.1),
      new T.Vector3(5, 4.1, row ? 1.65 : -3.48),
    );
    p.add(
      new T.TubeGeometry(path, 40, 0.011, 5),
      new T.MeshStandardMaterial({ vertexColors: true }),
      0x705137,
      0,
      0,
      0,
    );
    for (let i = 0; i < 22; i++) {
      const t = (i + 0.5) / 22,
        o = path.getPoint(t),
        h = 0.44 + random() * 0.15;
      const g = new T.PlaneGeometry(0.359, h, 10, 6),
        pos = g.attributes.position;
      const angle = Math.atan2(path.getTangent(t).y, path.getTangent(t).x);
      for (let j = 0; j < pos.count; j++) {
        const u = pos.getX(j),
          v = pos.getY(j) - h * 0.5;
        pos.setXYZ(j, u, v, 0.029 * Math.sin(35 * u + v) + v * 0.12);
      }
      g.computeVertexNormals();
      p.add(
        g,
        fabric,
        palette[(i + row * 2) % 5],
        o.x,
        o.y,
        o.z,
        random() * 0.56 - 0.28,
        -Math.atan2(path.getTangent(t).z, path.getTangent(t).x),
        angle,
      );
    }
  }
  const flags = p.finish(scene);
  const rug = painted(512, 1024, (c) => {
    c.fillStyle = '#9e4331';
    c.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = ['#c5944d', '#472e26', '#1f4342'][i % 3];
      c.lineWidth = i === 2 ? 18 : 5;
      const t = 4 + i * 9;
      c.strokeRect(t, t, 512 - t * 2, 1024 - t * 2);
    }
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(256, 215 + 300 * j);
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4);
        c.strokeStyle = '#d3a25e';
        c.lineWidth = 6;
        c.strokeRect(-101, -101, 202, 202);
        c.strokeStyle = '#583429';
        c.strokeRect(-49, -49, 98, 98);
        c.fillStyle = '#cf9958';
        c.fillRect(-8, 119, 16, 16);
      }
      c.restore();
    }
    for (let j = 0; j < 1024; j += 3) {
      c.fillStyle = 'rgba(30,15,10,.22)';
      c.fillRect(0, j, 512, 1);
    }
  });
  const carpet = new T.Mesh(
    new T.PlaneGeometry(1.86, 4.95),
    new T.MeshStandardMaterial({ map: rug, color: 0xbab6ae }),
  );
  carpet.position.set(doorX, 0.013, -1.41);
  carpet.rotation.x = -Math.PI / 2;
  carpet.receiveShadow = true;
  scene.add(carpet);
  return { flags, carpet };
}

export function room(scene: T.Scene, m: Mats, sky: T.Texture) {
  scene.background = new T.Color(0xdcebf4);
  scene.fog = new T.FogExp2(0x8da8ba, 0.038);
  const mountains = new T.MeshBasicMaterial({ map: sky, fog: false, side: T.BackSide });
  sky.wrapT = T.ClampToEdgeWrapping;
  const domeGeo = new T.SphereGeometry(88, 64, 32);
  const uv = domeGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    uv.setXY(i, Math.abs(2 * u - 1), 0.467 + (v - 0.5) * 1.98);
  }
  const dome = new T.Mesh(domeGeo, mountains);
  dome.renderOrder = 100;
  scene.add(dome);
  const shell = new T.Group();
  scene.add(shell);
  const p = new Parts();
  masonry(p, m, -5.26, -4.34, -4.68, 0, 12);
  masonry(p, m, -0.31, 0.6, -4.68, 0, 12);
  masonry(p, m, 2.5, 5.26, -4.68, 0, 12);
  masonry(p, m, -4.34, -0.31, -4.68, 0, 2);
  masonry(p, m, -4.34, -0.31, -4.68, 3.6, 2);
  masonry(p, m, 0.6, 2.5, -4.68, 2.88, 4);
  p.box(m.timber, oak, -2.32, 0.805, -4.22, 4.19, 0.17, 0.97, 0.028);
  for (const x of [-4.31, -0.33, 0.45, 2.67]) {
    p.box(m.timber, oak, x, 2, -4.26, 0.32, 4, 0.49, 0.018);
    for (const y of [0.19, 0.32, 2.65, 2.78, 3.54])
      p.box(m.brass, bronze, x, y, -4.26, 0.36, 0.059, 0.53, 0.009);
    for (const s of [-1, 1])
      p.box(m.timber, oak, x + s * 0.14, 3.26, -4.24, 0.135, 0.79, 0.29, 0.01, s * -0.69);
  }
  p.box(m.timber, oak, doorX, 2.94, -4.19, 2.79, 0.41, 0.53, 0.02);
  for (const y of [2.78, 3.09, 3.54]) p.box(m.brass, bronze, doorX, y, -3.91, 2.9, 0.036, 0.025);
  p.box(m.timber, oak, -2.34, 3.66, -4.24, 4.33, 0.24, 0.45);
  for (let i = 0; i < 14; i++)
    p.box(m.timber, oak, -4.13 + i * 0.276, 3.45, -4.25, 0.15, 0.22, 0.27, 0.01);
  p.box(m.rock, 0xa8a6a4, 0, -0.16, -5.52, 10, 0.3, 2.28);
  // Raised jambs continue through the exit
  for (const x of [0.35, 2.77]) p.box(m.rock, 0xc6b598, x, 1.47, -4.95, 0.51, 3, 1.03);
  p.finish(shell);

  for (const sign of [-1, 1]) {
    if (sign === 1) {
      masonry(p, m, -4.6, -3.61, -5.18, 0, 12);
      masonry(p, m, -3.61, -0.18, -5.18, 0, 3);
      masonry(p, m, -3.61, -0.18, -5.18, 3.6, 2);
      masonry(p, m, -0.18, 4.65, -5.18, 0, 12);
      for (const x of [-3.6, -2, -0.22]) p.box(m.timber, oak, x, 2.26, -4.95, 0.19, 2.56, 0.32);
      p.box(m.timber, oak, -1.91, 1.11, -4.94, 3.69, 0.158, 0.49);
    } else masonry(p, m, -4.65, 4.65, -5.18, 0, 12);
    const side = p.finish(shell);
    side.rotation.y = (sign * Math.PI) / 2;
  }
  masonry(p, m, -5.1, 5.1, -4.7, 0, 12);
  p.finish(shell).rotation.y = Math.PI;
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 10; i++) {
      p.box(
        m.rock,
        [0xc9bdad, 0xada9a0, 0xb4aba1, 0x9d9fa0][Math.floor(random() * 4)],
        -5.25 + i * 1.18 + (j % 2) * 0.59,
        -0.101,
        -4.35 + j * 0.793,
        1.176,
        0.2,
        0.788,
        0.015,
      );
    }
  p.box(m.rock, 0x423a36, 0, -0.15, 0, 10, 0.22, 9);
  p.finish(shell);
  for (let i = 0; i < 20; i++) p.box(m.timber, oak, -4.75 + i * 0.5, 4.12, 0, 0.5, 0.25, 9.4);
  for (let i = 0; i < 6; i++) p.box(m.timber, oak, 0, 3.8, -4.24 + i * 1.7, 10, 0.34, 0.31, 0.02);
  p.finish(shell);
  for (const s of [-1, 1]) {
    p.box(m.timber, oak, s * 4.71, 2, 0.34, 0.43, 4, 0.46, 0.024);
    p.box(m.timber, oak, s * 4.77, 3.58, 0, 0.39, 0.35, 9.2);
    for (const y of [0.17, 0.4, 3.12, 3.32])
      p.box(m.brass, bronze, s * 4.71, y, 0.34, 0.46, 0.08, 0.49);
    const x = s * 4.51;
    p.box(m.timber, oak, x, 0.39, 2.76, 0.92, 0.76, 1.89, 0.036);
    p.box(m.timber, oak, x, 0.82, 2.76, 0.98, 0.13, 1.95, 0.023);
    for (const z of [2, 3.5]) p.box(m.iron, iron, x, 0.478, z, 0.995, 0.86, 0.09);
    for (let i = 0; i < 3; i++) {
      const z = 2.28 + i * 0.46;
      p.cyl(m.brass, bronze, x, 1.16, z, 0.168, 0.47);
      for (const y of [0.93, 1, 1.3, 1.39]) p.cyl(m.brass, gold, x, y, z, 0.182, 0.024);
      p.cyl(m.brass, bronze, x, 1.48, z, 0.182, 0.16, 0.013);
    }
  }
  for (const [x, y, z] of [
    [-3.93, 0.91, -4.09],
    [-3.71, 0.91, -4.01],
    [-0.73, 0.91, -4.1],
    [0.09, 0.01, -3.88],
    [0.29, 0.01, -3.76],
    [2.75, 0.01, -3.79],
    [-4.48, 0.9, 3.41],
    [4.48, 0.9, 3.41],
  ]) {
    p.cyl(m.brass, bronze, x, y + 0.05, z, 0.076, 0.1, 0.037);
    p.cyl(m.brass, gold, x, y + 0.112, z, 0.042, 0.046, 0.087);
    p.add(
      new T.OctahedronGeometry(1).scale(0.023, 0.061, 0.023),
      m.light,
      0xffed92,
      x,
      y + 0.19,
      z,
    );
    glow(shell, x, y + 0.192, z, 0.64, 0xff922d, 0.85);
  }
  for (const [x, y, z] of [
    [-3.76, 1.28, -4.03],
    [0.25, 0.42, -3.64],
    [2.87, 0.43, -3.72],
  ]) {
    glow(shell, x, y - 0.16, z, 0.97, 0xff8d37, 0.31);
  }
  // Suspended glassy drops under the lintel
  for (let i = 0; i < 40; i++) {
    const r = 0.005 + random() ** 3 * 0.035;
    p.add(
      new T.IcosahedronGeometry(r, 1),
      m.brass,
      0xb8e2ee,
      -3.47 + random() * 0.58,
      0.98 + random() * 2.4,
      -3.65 + random() * 0.45,
    );
  }
  p.finish(shell);
  const { flags, carpet } = cloth(shell);
  const motes = [];
  for (let i = 0; i < 590; i++)
    motes.push(random() * 9.5 - 4.75, random() * 3.8, random() * 8.6 - 4.3);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(motes, 3));
  shell.add(
    new T.Points(
      g,
      new T.PointsMaterial({
        size: 0.031,
        color: 0xffedcb,
        map: halo,
        opacity: 0.94,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  const contact = new T.Mesh(
    new T.PlaneGeometry(3.1, 3.1),
    new T.MeshBasicMaterial({
      map: halo,
      color: 0x090602,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(well.x, 0.012, well.z);
  shell.add(contact);
  scene.add(new T.HemisphereLight(0xe0eeff, 0xab8871, 1.16));
  const sun = new T.DirectionalLight(0xffefd0, 3.45);
  sun.position.set(-6, 5.5, -7.9);
  sun.target.position.set(1, 0, 1.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, bottom: -7, top: 7, near: 0.1, far: 24 });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00022;
  scene.add(sun, sun.target);
  lamp(shell, -2.49, 2.59, -3.76, 0xc9e8ff, 5.4, 6.7);
  lamp(shell, -4.51, 2.45, -1.62, 0xcde6ff, 4.2, 6);
  const skyLight = painted(256, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    for (const [stop, color] of [
      [0, '#58493c'],
      [0.46, '#524431'],
      [0.5, '#f7eacf'],
      [0.57, '#8091a3'],
      [1, '#becfea'],
    ] as const)
      g.addColorStop(stop, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = '#fff';
    c.fillRect(42, 29, 27, 47);
    c.fillRect(179, 38, 12, 47);
  });
  skyLight.mapping = T.EquirectangularReflectionMapping;
  // Reserve the reflection lookup for metal. Matte surfaces use the sky fill.
  for (const metal of [m.brass, m.iron]) {
    metal.envMap = skyLight;
    metal.envMapIntensity = 0.42;
  }
  scene.userData.skyLight = skyLight;
  scene.environmentIntensity = 0.38;
  const dayLight = scene.children.find((o) => o instanceof T.HemisphereLight) as T.HemisphereLight;
  return {
    dome,
    grade: (restore: boolean, k: number) => {
      sun.color.setHex(restore ? 0xffdaa2 : 0x94b9e3);
      sun.intensity = restore ? 2.1 + 1.17 * k : 1.9 - 1.41 * k;
      dayLight.color.setHex(restore ? 0xfff0db : 0x7d9ed4);
      dayLight.intensity = restore ? 1.8 : 1.17;
      mountains.color.setHex(restore ? 0xffebd4 : 0x7790bf);
    },
    light: (stage: number) => {
      shell.visible = stage === 1;
      dayLight.intensity = stage === 2 ? 1.87 : stage === 3 ? 1.49 : 1.37;
      dayLight.color.setHex(stage === 2 ? 0xbcd4fa : 0xcbe4ff);
      sun.color.setHex(stage === 2 ? 0xffdca5 : stage === 3 ? 0xffe9cd : 0xffefd0);
      sun.intensity = stage === 2 ? 3.12 : 4.12;
      const span = stage === 2 ? 18 : stage === 3 ? 13 : 9;
      const focus = stage === 2 ? 8 : 0;
      sun.position.set(stage === 1 ? -9 : 13, 13, focus + (stage === 1 ? -17 : 8));
      sun.target.position.set(0, 0, focus);
      Object.assign(sun.shadow.camera, {
        left: -span,
        right: span,
        top: span,
        bottom: -span,
        near: 0.1,
        far: 52,
      });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = 0.027;
      scene.fog = new T.FogExp2(
        stage === 2 ? 0xdac9b3 : 0x819bab,
        stage === 1 ? 0.042 : stage === 2 ? 0.029 : 0.035,
      );
      mountains.color.setHex(stage === 2 ? 0xfff1d8 : 0xffffff);
      m.rock.color.setHex(stage === 2 ? 0xd1bfa8 : stage === 3 ? 0xbfc7c8 : 0xe6ded4);
      m.timber.color.setHex(stage === 3 ? 0xffe8ce : 0xf5e8d9);
    },
  };
}
