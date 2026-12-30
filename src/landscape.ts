import * as T from 'three';
import { Parts, type Mats, TAU, painted, random, halo, oak, bronze, gold, iron } from './art';
import { elevation } from './routes';
export const umber = 0x694233,
  red = 0x983c28,
  cream = 0xffe3b9;
export const pick = <A>(a: A[]) => a[Math.floor(random() * a.length)];
export const span = (a: number, b: number) => a + (b - a) * random();

export function atlas(m: Mats) {
  const grain = m.rock.map!.image;
  const finish = (map: T.Texture, bumpScale: number) => {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale,
      roughness: 0.94,
      vertexColors: true,
    });
  };
  const plaster = painted(1024, 1024, (c) => {
    c.fillStyle = '#ecddc4';
    c.fillRect(0, 0, 1024, 1024);
    c.globalAlpha = 0.4;
    c.drawImage(grain, 0, 0, 1024, 1024);
    c.globalAlpha = 1;
    for (let i = 0; i < 5100; i++) {
      const x = random() * 1024,
        y = random() * 1024;
      c.fillStyle = pick(['#51321810', '#fffbe31d', '#975a3525']);
      c.fillRect(x, y, span(1, 22), span(1, 5));
    }
    for (let i = 0; i < 24; i++) {
      c.lineWidth = span(0.7, 2.3);
      c.strokeStyle = '#502e1750';
      c.beginPath();
      let x = random() * 1024,
        y = random() * 1024;
      c.moveTo(x, y);
      for (let j = 0; j < 9; j++) {
        x += span(-15, 15);
        y += span(3, 15);
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });
  const paving = painted(1536, 1536, (c) => {
    c.fillStyle = '#6d5a45';
    c.fillRect(0, 0, 1536, 1536);
    for (let j = 0; j < 13; j++) {
      const height = 1536 / 13;
      let x = -random() * 205;
      while (x < 1536) {
        const y = j * height,
          w = span(115, 335);
        for (const shift of [-1536, 0, 1536]) {
          const l = x + shift + 2,
            t = y + 1,
            r = l + w - 4,
            b = t + height - 3;
          c.fillStyle = pick(['#b2a08a', '#c7b6a5', '#9a8874', '#b4a597', '#c7b7a4', '#c3b3a0']);
          c.strokeStyle = '#826c55';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(l + 14, t + 2);
          c.lineTo(r - random() * 22, t + 1);
          c.lineTo(r, t + random() * 23);
          c.lineTo(r - random() * 6, b - 10);
          c.lineTo(r - 21, b);
          c.lineTo(l + random() * 25, b - 2);
          c.lineTo(l, b - random() * 18);
          c.lineTo(l + 2, t + 18);
          c.closePath();
          c.fill();
          c.stroke();
          c.beginPath();
          c.moveTo(l + 7, b - 20);
          c.lineTo(l + 6, t + 19);
          c.lineTo(l + 17, t + 6);
          c.lineTo(r - 21, t + 5);
          c.strokeStyle = '#fff1d44d';
          c.lineWidth = 5;
          c.stroke();
        }
        x += w;
      }
    }
    c.globalCompositeOperation = 'overlay';
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) c.drawImage(grain, i * 768, j * 768, 768, 768);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.18;
    c.drawImage(grain, 0, 0, 1536, 1536);
  });
  const textile = painted(256, 320, (c) => {
    c.fillStyle = '#fffbec';
    c.fillRect(0, 0, 256, 320);
    c.strokeStyle = '#6e503b';
    c.lineWidth = 4;
    for (let i = 0; i < 3; i++) c.strokeRect(8 + i * 7, 9 + i * 7, 240 - i * 14, 302 - i * 14);
    for (let i = 0; i < 145; i++) {
      const x = random() * 250;
      c.fillStyle = '#79524411';
      c.fillRect(x, 0, 2, 320);
    }
    c.translate(128, 160);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      c.strokeRect(-49, -49, 98, 98);
      c.beginPath();
      c.moveTo(0, -93);
      c.lineTo(23, -61);
      c.lineTo(-23, -61);
      c.closePath();
      c.stroke();
    }
    for (const sign of [-1, 1])
      for (let i = -4; i <= 4; i++) c.strokeRect(i * 21 - 3, sign * 115 - 5, 8, 10);
  });
  const cloth = new T.MeshStandardMaterial({
    map: textile,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
    emissive: 0x160e09,
  });
  return {
    ...m,
    plaster: finish(plaster, 0.011),
    tiles: finish(paving, 0.033),
    cloth,
    shade: new T.MeshBasicMaterial({
      map: halo,
      vertexColors: true,
      color: 0x1f100a,
      transparent: true,
      depthWrite: false,
      opacity: 0.79,
    }),
  };
}
export type Palette = ReturnType<typeof atlas>;
export function shade(p: Parts, m: Palette, x: number, z: number, w: number, d: number, y = 0.019) {
  p.add(new T.PlaneGeometry(w, d), m.shade, 0xffffff, x, y, z, -Math.PI / 2);
}
export function street(
  parent: T.Object3D,
  m: Palette,
  w: number,
  lo: number,
  hi: number,
  slope = false,
) {
  const p = new Parts(),
    height = hi - lo;
  const g = new T.PlaneGeometry(w, height, Math.ceil(w * 1.5), Math.ceil(height * 1.5));
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i) + (hi + lo) / 2;
    pos.setY(i, (slope ? elevation(z) : 0) + (z < 4 ? 0.002 : span(-0.021, 0.017)));
    uv.setXY(i, x / 5.7 + Math.sin(z * 0.8 + x * 0.5) * 0.021, z / 5.7 + Math.cos(x * 1.3) * 0.015);
  }
  g.computeVertexNormals();
  p.add(g, m.tiles, 0xeadac6, 0, -0.004, (hi + lo) / 2);
  p.finish(parent);
}
export function flags(
  p: Parts,
  m: Palette,
  start: number[],
  end: number[],
  count: number,
  drop: number,
  scale = 1,
) {
  const [x, y, z] = start,
    [a, b, c] = end,
    colors = [0x335b92, 0xf6eed8, 0xc4482b, 0x2b8875, 0xefa937];
  const point = (u: number) =>
    new T.Vector3(x + (a - x) * u, y + (b - y) * u - drop * 4 * u * (1 - u), z + (c - z) * u);
  const path = new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => point(i / 8)));
  p.add(new T.TubeGeometry(path, 24, 0.012, 4), m.timber, umber, 0, 0, 0);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count,
      o = point(u),
      h = span(0.43, 0.63) * scale,
      w = (Math.hypot(a - x, c - z) / count) * 0.84;
    const g = new T.PlaneGeometry(w, h, 6, 4),
      v = g.attributes.position;
    const skew = span(-0.36, 0.36);
    for (let k = 0; k < v.count; k++) {
      const t = v.getX(k),
        r = h * 0.5 - v.getY(k);
      v.setXYZ(
        k,
        t + skew * r,
        -r + 0.021 * Math.sin(t * 19 + i) * r,
        0.5 * r * Math.sin(i * 0.86) + r * 0.123 * Math.sin(t * 27 + i + r * 6),
      );
    }
    g.computeVertexNormals();
    p.add(
      g,
      m.cloth,
      colors[i % 5],
      o.x,
      o.y,
      o.z,
      0,
      -Math.atan2(c - z, a - x),
      Math.atan2(b - y - drop * 4 * (1 - 2 * u), Math.hypot(a - x, c - z)),
    );
  }
}
export function portal(
  p: Parts,
  m: Palette,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  isDoor = false,
) {
  p.box(m.timber, 0x32201b, x, y, z, w + 0.18, h + 0.19, 0.14);
  p.box(m.paint, 0x191716, x, y, z + 0.072, w, h, 0.026);
  for (const s of [-1, 1]) {
    p.box(m.timber, 0xad7450, x + (s * w) / 2, y, z + 0.115, 0.079, h + 0.21, 0.125);
    p.box(m.paint, red, x + s * (w / 2 + 0.059), y, z + 0.086, 0.036, h + 0.23, 0.072);
    p.box(m.timber, oak, x, y + (s * h) / 2, z + 0.14, w + 0.29, 0.097, 0.17);
  }
  p.box(m.timber, 0x794332, x, y + h / 2 + 0.129, z + 0.143, w + 0.48, 0.093, 0.37);
  p.box(m.paint, red, x, y + h / 2 + 0.2, z + 0.107, w + 0.39, 0.05, 0.3);
  for (let j = -2; j <= 2; j++)
    p.box(m.timber, oak, x + j * w * 0.2, y + h / 2 + 0.066, z + 0.219, 0.069, 0.078, 0.13);
  if (isDoor) {
    for (let i = 0; i < 9; i++)
      p.box(
        m.timber,
        i % 3 ? 0x87553d : 0x734c39,
        x + ((i - 4) * w) / 9,
        y,
        z + 0.09,
        w / 9 - 0.01,
        h - 0.06,
        0.049,
      );
    for (const s of [-1, 1]) {
      p.box(m.iron, iron, x, y + s * h * 0.33, z + 0.129, w - 0.065, 0.072, 0.03);
      p.ring(m.brass, bronze, x + s * 0.104, y, z + 0.151, 0.061, 0.013);
    }
  } else {
    for (let j = -2; j <= 2; j++)
      p.box(
        m.timber,
        j === 0 ? oak : 0x6a4031,
        x + j * w * 0.16,
        y,
        z + 0.113,
        j === 0 ? 0.067 : 0.029,
        h,
        0.04,
      );
    p.box(m.timber, oak, x, y + h * 0.17, z + 0.132, w, 0.048, 0.05);
    for (let j = -2; j <= 2; j++)
      p.box(
        m.paint,
        0xe4bb7a,
        x + j * w * 0.16,
        y + h * 0.37,
        z + 0.156,
        0.035,
        0.035,
        0.016,
        0,
        0.785,
      );
  }
}
export function house(
  root: T.Group,
  m: Palette,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  tint: number,
  facing: number,
  base = 0,
) {
  const p = new Parts(),
    front = facing ? d : w,
    depth = facing ? w : d;
  // Consolidate tiny door hardware and plaster trim into the facade batches.
  m = { ...m, iron: m.timber, brass: m.timber, paint: m.plaster };
  const floors = h > 4.25 ? 2 : 1;
  const foundation = 1.4 + base;
  p.box(
    m.rock,
    0x9b8872,
    0,
    0.32 - foundation / 2,
    0,
    front + 0.16,
    foundation + 0.43,
    depth + 0.16,
  );
  const g = new T.BoxGeometry(front, h - 0.26, depth, 4, 4, 4);
  const v = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < v.count; i++) {
    const k = (v.getY(i) / (h - 0.26) + 0.5) * 0.042;
    v.setXYZ(i, v.getX(i) * (1 - k), v.getY(i), v.getZ(i) * (1 - k));
    uv.setXY(i, uv.getX(i) * 1.62, uv.getY(i) * 1.8);
  }
  p.add(g, m.plaster, tint, 0, (h + 0.26) / 2, 0);
  for (const [dy, out, thick, mat, color] of [
    [0.5, 0.04, 0.16, m.paint, 0xb7a083],
    [h - 0.34, 0.03, 0.27, m.plaster, red],
    [h - 0.185, 0.12, 0.053, m.timber, oak],
    [h - 0.08, 0.3, 0.137, m.timber, umber],
    [h + 0.038, 0.38, 0.105, m.plaster, tint],
    [h + 0.21, 0.07, 0.28, m.plaster, tint],
  ] as const)
    p.box(mat, color, 0, dy, 0, front + out, thick, depth + out);
  for (let i = 0; i < front / 0.296; i++)
    p.cyl(
      m.timber,
      oak,
      -front / 2 + 0.12 + i * 0.293,
      h - 0.16,
      depth / 2 + 0.056,
      0.06,
      0.277,
      0.06,
      7,
      Math.PI / 2,
    );
  for (let side = 0; side < 4; side++) {
    const f = side % 2 ? depth : front,
      b = side % 2 ? front : depth;
    const q = new Parts();
    for (let n = 0; n < floors; n++) {
      const nwin = f >= 4 ? 2 : 1;
      if (n === 0 && side === 0) portal(q, m, -f * 0.15, 1, b / 2, 1.04, 1.98, true);
      if (n === 0 && side === 0) {
        if (f > 3.72) portal(q, m, f * 0.265, 1.43, b / 2, 0.58, 0.65);
      } else {
        for (let i = 0; i < nwin; i++)
          portal(
            q,
            m,
            (i - (nwin - 1) / 2) * 1.81,
            n === 0 ? 1.55 : h - 1.42,
            b / 2 - (n ? 0.056 : 0),
            nwin === 1 ? 1.32 : 1.04,
            n ? 0.91 : 0.76,
          );
      }
    }
    if (side === 0 && floors > 1) {
      q.box(m.timber, oak, 0, h - 2.04, b / 2 + 0.28, f * 0.91, 0.14, 0.81);
      for (let j = -5; j <= 5; j++) {
        q.box(m.timber, umber, j * f * 0.079, h - 1.73, b / 2 + 0.593, 0.05, 0.61, 0.061);
        if (j % 2 === 0)
          q.box(m.timber, oak, j * f * 0.079, h - 2.27, b / 2 + 0.16, 0.11, 0.59, 0.12, 0, 0, 0.78);
      }
      q.box(m.timber, oak, 0, h - 1.435, b / 2 + 0.593, f * 0.87, 0.083, 0.092);
      q.box(
        m.cloth,
        pick([red, 0x264963, 0x9d6127]),
        f * 0.205,
        h - 1.788,
        b / 2 + 0.652,
        0.73,
        0.79,
        0.024,
      );
    }
    // Copy each facade into the same batch in building coordinates.
    p.append(q, (side * Math.PI) / 2);
  }
  for (let i = 0; i < 3; i++) {
    const a = span(-front * 0.32, front * 0.32),
      b = span(-depth * 0.32, depth * 0.32);
    // Keep the irregular silhouette but batch the interior of the woodpile.
    p.box(m.timber, umber, a + 0.23, h + 0.41, b, 0.57, 0.18, 0.84);
    for (let k = 0; k < 13; k++) {
      const tint = pick([oak, umber, 0x86644d]),
        length = span(0.72, 1.16);
      if (k < 10) continue;
      p.cyl(
        m.timber,
        tint,
        a + (k % 5) * 0.116,
        h + 0.38 + 0.105 * Math.floor(k / 5),
        b,
        0.068,
        length,
        0.063,
        6,
        Math.PI / 2,
      );
    }
  }
  p.box(m.plaster, 0xc99875, front * 0.29, h + 0.55, -depth * 0.18, 0.46, 1.08, 0.42);
  p.box(m.timber, umber, front * 0.29, h + 1.15, -depth * 0.18, 0.63, 0.16, 0.61);
  // A small upper drying room breaks the roofline on larger houses.
  function terrace() {
    if (h < 4.6 || (x < -6 && z < 0)) return;
    p.box(m.plaster, tint, -front * 0.17, h + 0.8, -0.36, front * 0.53, 1.33, depth * 0.55);
    p.box(m.timber, umber, -front * 0.17, h + 1.51, -0.36, front * 0.59, 0.15, depth * 0.63);
    for (const s of [-1, 1])
      p.box(
        m.timber,
        0x391e18,
        -front * 0.17 + s * 0.38,
        h + 0.93,
        depth * 0.275 - 0.36,
        0.46,
        0.52,
        0.1,
      );
  }
  terrace();
  const building = p.finish(root, x, base, z);
  building.rotation.y = (facing * Math.PI) / 2;
  // A cheaper silhouette retains the openings, roofline and horizontal bands.
  // Reuse the facade dimensions to keep the two representations aligned.
  p.box(m.plaster, tint, 0, (h - 1) / 2, 0, front, h + 1, depth);
  p.box(m.plaster, red, 0, h - 0.34, 0, front + 0.04, 0.27, depth + 0.04);
  p.box(m.timber, umber, 0, h - 0.08, 0, front + 0.3, 0.137, depth + 0.3);
  p.box(m.plaster, tint, 0, h + 0.17, 0, front + 0.1, 0.32, depth + 0.1);
  p.box(m.plaster, 0xc99875, front * 0.29, h + 0.55, -depth * 0.18, 0.46, 1.08, 0.42);
  for (let side = 0; side < 4; side++) {
    const f = side % 2 ? depth : front,
      b = side % 2 ? front : depth;
    const q = new Parts();
    for (let n = 0; n < floors; n++) {
      if (!side && !n) {
        q.box(m.timber, umber, -f * 0.15, 1, b / 2, 1.12, 2.1, 0.18);
        if (f > 3.72) q.box(m.timber, umber, f * 0.265, 1.43, b / 2, 0.64, 0.72, 0.19);
      } else {
        const count = f >= 4 ? 2 : 1;
        for (let j = 0; j < count; j++) {
          const x = (j - (count - 1) / 2) * 1.81,
            y = n ? h - 1.42 : 1.55;
          q.box(m.timber, 0x412819, x, y, b / 2, count === 1 ? 1.41 : 1.13, n ? 1 : 0.84, 0.16);
          q.box(m.timber, oak, x, y + 0.51, b / 2, 1.55, 0.09, 0.38);
        }
      }
    }
    if (!side && floors > 1) q.box(m.timber, oak, 0, h - 2.04, b / 2 + 0.28, f * 0.91, 0.14, 0.81);
    p.append(q, (side * Math.PI) / 2);
  }
  terrace();
  const far = p.finish(root, x, base, z);
  far.rotation.y = building.rotation.y;
  return { building, far };
}
// Layered cliffs with bands of exposed sediment and terraces behind the village.
export function cliffs(parent: T.Group, m: Palette) {
  const p = new Parts();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const z = 23 - i * 2.7,
        dist = span(14, 21),
        h = span(1.7, 5) + Math.sin(i * 0.5) * 1.7;
      p.add(
        new T.CylinderGeometry(span(1.48, 2.4), span(3.8, 5), h + 12, 7, 3),
        m.rock,
        pick([0xbda080, 0xc19870, 0xb08469]),
        s * dist,
        h / 2 - 6,
        z,
        0,
        random() * 2,
        s * span(-0.15, 0.15),
      );
      if (i % 2 === 0) {
        for (let j = 0; j < 4; j++)
          p.box(
            m.plaster,
            j % 2 ? 0xb7916c : 0xc5a174,
            s * (dist + 2 + j),
            (h + 0.79 * j - 11) / 2,
            z,
            7 - j,
            h + 0.79 * j + 12,
            5.4,
          );
      }
    }
  }
  p.finish(parent);
}
