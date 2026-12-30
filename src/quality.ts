import * as T from 'three';
// Bound the cost of fragment shading independently of the HUD resolution.
export const presets = [
  { name: 'Low', width: 880, dpr: 0.74, shadow: 0, floor: 0.48 },
  { name: 'Medium', width: 1480, dpr: 1.12, shadow: 1024, floor: 0.62 },
  { name: 'High', width: 2160, dpr: 1.6, shadow: 2048, floor: 0.75 },
];
export class Quality {
  level = 1;
  private scale = 1;
  private bufferKey = '';
  private duration = 0;
  private frames = 0;
  private streak = 0;
  private renderer: T.WebGLRenderer;
  private sun: T.DirectionalLight;
  // On Low, skip environment lookups on all opaque surfaces.
  private cheap = new Map<T.MeshStandardMaterial, T.MeshLambertMaterial>();
  private surfaces = new Map<T.Mesh, T.MeshStandardMaterial>();
  private materials = new Map<T.MeshStandardMaterial, T.Texture | null>();
  constructor(renderer: T.WebGLRenderer, scene: T.Scene) {
    this.renderer = renderer;
    this.sun = scene.children.find((o) => o instanceof T.DirectionalLight) as T.DirectionalLight;
    scene.traverse((o) => {
      if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && o.material.bumpMap)
        this.materials.set(o.material, o.material.bumpMap);
    });
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
      const mat = o.material;
      if (mat.transparent) return;
      if (!this.cheap.has(mat))
        this.cheap.set(
          mat,
          new T.MeshLambertMaterial({
            map: mat.map,
            vertexColors: mat.vertexColors,
            side: mat.side,
            emissive: mat.emissive,
          }),
        );
      this.surfaces.set(o, mat);
    });
    this.set(1);
  }
  set(level: number) {
    if (!Number.isInteger(level) || !presets[level]) return;
    this.level = level;
    for (const [mesh, mat] of this.surfaces)
      mesh.material = level === 0 ? this.cheap.get(mat)! : mat;
    const { shadow } = presets[level];
    this.renderer.shadowMap.enabled = shadow > 0;
    const s = this.sun.shadow;
    s.map?.dispose();
    s.map = null;
    s.mapSize.set(shadow || 1, shadow || 1);
    this.renderer.shadowMap.needsUpdate = true;
    for (const [mat, bump] of this.materials) {
      mat.bumpMap = level === 0 ? null : bump;
      mat.needsUpdate = true;
    }
    this.frames = this.duration = this.streak = 0;
    this.scale = 1;
    this.resize();
  }
  tint() {
    if (this.level === 0) for (const [base, mat] of this.cheap) mat.color.copy(base.color);
  }
  dispose() {
    for (const [mesh, mat] of this.surfaces) mesh.material = mat;
    for (const mat of this.cheap.values()) mat.dispose();
  }
  resize() {
    const preset = presets[this.level];
    // setDrawingBufferSize avoids reallocating the WebGL attachments twice.
    const ratio =
      Math.min(
        preset.dpr,
        devicePixelRatio,
        preset.width / innerWidth,
        (preset.width * 0.75) / innerHeight,
      ) * this.scale;
    const key = innerWidth + 'x' + innerHeight + '@' + ratio;
    if (this.bufferKey === key) return;
    this.bufferKey = key;
    if (this.renderer.setDrawingBufferSize)
      this.renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio);
    else {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(innerWidth, innerHeight);
    }
  }
  sample(dt: number, report: (fps: number) => void) {
    if (dt <= 0 || !Number.isFinite(dt)) return;
    this.duration += dt;
    this.frames++;
    if (this.duration < 0.9) return;
    const fps = this.frames / this.duration;
    report(fps);
    const direction = fps < 38 ? -1 : fps > 56 ? 1 : 0;
    this.streak = this.streak * direction > 0 ? this.streak + direction : direction;
    if (this.streak <= -2 || this.streak >= 5) {
      const next = Math.max(presets[this.level].floor, Math.min(1, this.scale + direction * 0.13));
      if (Math.abs(this.scale - next) > 0.001) {
        this.scale = next;
        this.resize();
      }
      this.streak = 0;
    }
    this.frames = this.duration = 0;
  }
}
