import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import stone from './art/stone.jpg';
import grain from './art/grain.jpg';
import peaks from './art/peaks.jpg';

let seed = 579;
export const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
export const TAU = Math.PI * 2;
export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  return map;
}
export const halo = painted(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, a] of [
    [0, 1],
    [0.08, 0.76],
    [0.2, 0.4],
    [0.45, 0.12],
    [0.75, 0.025],
    [1, 0],
  ])
    g.addColorStop(p, 'rgba(255,255,255,' + a + ')');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
export async function load() {
  const loader = new T.TextureLoader();
  const [rock, timber, sky] = await Promise.all(
    [stone, grain, peaks].map((file) => loader.loadAsync(file)),
  );
  for (const map of [rock, timber, sky]) {
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 2;
    map.wrapS = map.wrapT = T.RepeatWrapping;
  }
  return { rock, timber, sky };
}

export function materials({ rock, timber }: Awaited<ReturnType<typeof load>>) {
  const pbr = (opts: T.MeshStandardMaterialParameters) =>
    new T.MeshStandardMaterial({ ...opts, vertexColors: true });
  const patina = painted(512, 512, (c) => {
    c.fillStyle = '#fff5e1';
    c.fillRect(0, 0, 512, 512);
    c.globalAlpha = 0.27;
    c.drawImage(rock.image, 0, 0, 512, 512);
    c.globalAlpha = 0.12;
    c.drawImage(timber.image, 0, 0, 512, 512);
  });
  patina.wrapS = patina.wrapT = T.RepeatWrapping;
  return {
    rock: pbr({ map: rock, bumpMap: rock, bumpScale: 0.041, roughness: 0.89 }),
    timber: pbr({ map: timber, bumpMap: timber, bumpScale: 0.017, roughness: 0.77 }),
    brass: pbr({ map: patina, metalness: 0.71, roughness: 0.28, bumpMap: rock, bumpScale: 0.003 }),
    iron: pbr({ metalness: 0.48, roughness: 0.61 }),
    paint: pbr({ roughness: 0.89 }),
    light: new T.MeshBasicMaterial({ vertexColors: true }),
    fire: new T.MeshBasicMaterial({ vertexColors: true }),
    power: new T.MeshBasicMaterial({ vertexColors: true }),
  };
}
export type Mats = ReturnType<typeof materials>;
export const gold = 0xe8ac55,
  bronze = 0x99612d,
  iron = 0x322d2b,
  oak = 0xab7553;
type Mat = T.Material;

// Bake static pieces into one draw call per material per moving assembly.
export class Parts {
  private buckets = new Map<Mat, T.BufferGeometry[]>();
  add(
    g: T.BufferGeometry,
    m: Mat,
    color: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    // Keep shared sphere, cylinder and torus vertices through material batching.
    if (!g.index) {
      const index = new Uint16Array(g.attributes.position.count);
      for (let i = 0; i < index.length; i++) index[i] = i;
      g.setIndex(new T.BufferAttribute(index, 1));
    }
    const n = g.attributes.position.count;
    const a = new Uint8ClampedArray(n * 3),
      tint = new T.Color(color);
    // Bake a dark seam under stone courses and exposed timber edges.
    const relief = m instanceof T.MeshStandardMaterial && m.roughness > 0.72 && g.attributes.uv;
    for (let i = 0; i < n; i++) {
      let weight = 1;
      if (relief) {
        const u = g.attributes.position.getY(i);
        weight = 0.91 + 0.085 * Math.tanh(u * 11) + 0.04 * g.attributes.normal.getY(i);
      }
      a[3 * i] = Math.round(tint.r * weight * 255);
      a[3 * i + 1] = Math.round(tint.g * weight * 255);
      a[3 * i + 2] = Math.round(tint.b * weight * 255);
    }
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(a.buffer), 3, true));
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')));
    g.translate(x, y, z);
    if (!this.buckets.has(m)) this.buckets.set(m, []);
    this.buckets.get(m)!.push(g);
  }
  box(
    m: Mat,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    const g = r >= 0.018 ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
    const uv = g.attributes.uv,
      a = random(),
      b = random();
    for (let i = 0; i < uv.count; i++) {
      const side = i < uv.count / 3,
        top = i >= uv.count / 3 && i < (2 * uv.count) / 3;
      const u = (uv.getX(i) * (side ? d : w)) / 1.8,
        v = (uv.getY(i) * (top ? d : h)) / 1.8;
      uv.setXY(i, a + (h > w && !top ? v : u), b + (h > w && !top ? u : v));
    }
    this.add(g, m, c, x, y, z, rx, ry, rz);
  }
  cyl(
    m: Mat,
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = r,
    segments = 36,
    rx = 0,
  ) {
    this.add(
      new T.CylinderGeometry(top, r, h, segments === 36 && Math.max(top, r) < 0.14 ? 18 : segments),
      m,
      c,
      x,
      y,
      z,
      rx,
    );
  }
  ring(m: Mat, c: number, x: number, y: number, z: number, r: number, t: number, ry = 0, rx = 0) {
    this.add(
      new T.TorusGeometry(
        r,
        t,
        t < 0.02 ? 4 : 6,
        r < 0.12 ? 14 : r < 0.21 ? 20 : r < 0.51 ? 38 : 58,
      ),
      m,
      c,
      x,
      y,
      z,
      rx,
      ry,
    );
  }
  append(parts: Parts, yaw: number) {
    for (const [material, geos] of parts.buckets) {
      if (!this.buckets.has(material)) this.buckets.set(material, []);
      for (const geo of geos) this.buckets.get(material)!.push(geo.rotateY(yaw));
    }
    parts.buckets.clear();
  }
  finish(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const group = new T.Group();
    for (const [mat, items] of this.buckets) {
      const mesh = new T.Mesh(mergeGeometries(items), mat);
      mesh.receiveShadow = !(mat instanceof T.MeshBasicMaterial);
      mesh.castShadow =
        mesh.receiveShadow && !(mat instanceof T.MeshStandardMaterial && mat.metalness > 0.4);
      group.add(mesh);
    }
    group.position.set(x, y, z);
    parent.add(group);
    this.buckets.clear();
    return group;
  }
}
export function glow(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  size: number,
  color: number,
  opacity: number,
) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  s.scale.setScalar(size);
  s.position.set(x, y, z);
  parent.add(s);
  return s;
}
export function lamp(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  c: number,
  i: number,
  d: number,
) {
  const l = new T.PointLight(c, i, d, 1.65);
  l.position.set(x, y, z);
  parent.add(l);
  return l;
}
