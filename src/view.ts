import { filaments } from './filaments';
import { cut } from './cinema';
import { lightStudy } from './light';
import { district } from './district';
import { Quality } from './quality';
import { tower } from './tower';
import { elevation, ramp } from './routes';
import * as T from 'three';
import { load, materials } from './art';
import { room } from './room';
import { lift, relic } from './machines';
import { assemblies } from './assemblies';
import { ripple } from './ripple';
import {
  well,
  gear,
  doorX,
  reach,
  type Target,
  type Receiver,
  travel,
  eye,
  millSource,
  rocks,
  bodies,
  water,
  clutch,
  rotor,
} from './layout';
import type { Puzzle } from './puzzle';
import type { Physics } from './physics';

export async function createView() {
  const renderer = new T.WebGLRenderer({
    canvas: document.querySelector('canvas')!,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(67, 1, 0.035, 100);
  const assets = await load(),
    m = materials(assets);
  const dress = room(scene, m, assets.sky),
    altar = new T.Group();
  scene.add(altar);
  const source = relic(altar, m),
    motorRoot = new T.Group(),
    motor = lift(motorRoot, m),
    update = assemblies(scene, m),
    wave = ripple(renderer);
  scene.add(motorRoot);
  const landscape = district(scene, m),
    spire = tower(scene, m);
  const light = lightStudy(scene),
    sparks = filaments(scene);
  const quality = new Quality(renderer, scene);
  const ray = new T.Ray(),
    hit = new T.Vector3(),
    box = new T.Box3(),
    sphere = new T.Sphere(),
    center = new T.Vector3(),
    size = new T.Vector3();
  let stage = 0;
  function resize() {
    quality.resize();
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();
  function pose(x: number, z: number, pitch: number, yaw: number, chapter: number) {
    camera.position.set(x, eye + (chapter === 2 ? elevation(z) : chapter === 4 ? ramp(z) : 0), z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  function aim(game: Puzzle, physics: Physics) {
    if (game.exploring || camera.position.z < -4.64) return { target: null, near: false };
    ray.origin.copy(camera.position);
    camera.getWorldDirection(ray.direction);
    let target: Target | null = null,
      distance = Infinity;
    const test = (id: Target, point: T.Vector3 | null) => {
      if (!point) return;
      const d = point.distanceTo(ray.origin);
      if (d < distance) {
        target = id;
        distance = d;
      }
    };
    const bounds = (
      id: Target,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) => {
      box.setFromCenterAndSize(center.set(x, y, z), size.set(w, h, d));
      test(id, ray.intersectBox(box, hit));
    };
    const origin = game.stage === 1 ? well : millSource;
    if (game.stage !== 2) bounds('source', origin.x, 1.11, origin.z, 1.24, 2.22, 1.04);
    if (game.stage < 4) bounds('gear', gear.x, 1.64, gear.z, 1.46, 2.24, 0.45);
    if (game.stage >= 4) {
      bounds('drive', game.stage === 4 ? 3.25 : 2.65, 1.87, -2.1, 2.08, 2.41, 0.61);
      if (game.stage === 4) bounds('pendulum', -2.13, 2.22, -2.29, 3.4, 3.45, 0.71);
      else bounds('anchor', -2.65, 1.72, -2.19, 2.06, 2.26, 0.61);
    }
    if (game.stage !== 5)
      bounds('door', doorX, game.fraction * travel + 1.43, -4.32, 2.02, 2.86, 0.54);
    for (const id of rocks[game.stage]) {
      const { position } = physics.state(id);
      if (id === 'stop') bounds(id, position.x, position.y, position.z, 0.67, 0.67, 0.67);
      else {
        sphere.center.copy(position);
        sphere.radius = bodies[id].r + 0.072;
        test(id, ray.intersectSphere(sphere, hit));
      }
    }
    if (game.stage === 3) {
      bounds('clutch', clutch.x, clutch.y, clutch.z + 0.23, 1.04, 1.12, 0.54);
      bounds('water', water.x, water.y, water.z, 0.64, 1.66, 0.62);
      bounds('water', rotor.x, rotor.y, rotor.z, 2.06, 2.03, 0.58);
    }
    return {
      target: target as Target | null,
      near: distance <= (game.stage === 1 ? reach : game.stage >= 4 ? 5.65 : 4.15),
    };
  }
  return {
    // Prime the street materials against the same outdoor light layout that
    // the film and the playable lane share. Do not touch live simulation state.
    async prepareVillage() {
      const outdoors = new T.Scene();
      outdoors.fog = scene.fog;
      for (const child of scene.children)
        if (child instanceof T.DirectionalLight || child instanceof T.HemisphereLight)
          outdoors.add(child.clone());
      await renderer.compileAsync(landscape.streets, camera, outdoors);
      const maps = new Set<T.Texture>();
      landscape.streets.traverse((o) => {
        if (o instanceof T.Mesh && o.material?.map) maps.add(o.material.map);
      });
      for (const map of maps) renderer.initTexture(map);
      for (const light of outdoors.children)
        if (light instanceof T.DirectionalLight) light.shadow.dispose();
    },
    diagnostics() {
      const stats = renderer.info.render;
      return (
        renderer.domElement.width +
        ' × ' +
        renderer.domElement.height +
        '   ·   ' +
        stats.calls +
        ' draws   ·   ' +
        Math.round(stats.triangles / 1000) +
        'k triangles   ·   ' +
        (renderer.info.programs?.length ?? 0) +
        ' programs'
      );
    },
    fov: 67,
    reduced: false,
    pose,
    quality,
    aim,
    project(at: { x: number; y: number; z: number }) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      center.copy(at).applyMatrix4(camera.matrixWorldInverse);
      const behind = center.z >= 0;
      if (behind) center.set(center.x || 0.01, 0, -0.01);
      center.applyMatrix4(camera.projectionMatrix);
      const x = center.x * 50,
        y = -center.y * 50;
      const scale = Math.max(1, Math.abs(x) / 43, Math.abs(y) / 31);
      return {
        x: 50 + (behind ? Math.sign(x) * 43 : x / scale),
        y: 50 + y / scale,
        edge: behind || scale > 1,
        angle: Math.atan2(y, x * camera.aspect),
      };
    },
    expire(at: { x: number; y: number; z: number }, now: number) {
      center.copy(at).project(camera);
      if (center.z < 1) wave.fire(now, 0.5 + 0.5 * center.x, 0.5 + 0.5 * center.y, -1);
    },
    trigger(now: number, pull = true) {
      wave.fire(now, 0.5, 0.5, pull ? 1 : 0);
    },
    reset() {
      wave.reset();
      stage = 0;
    },
    render(
      game: Puzzle,
      physics: Physics,
      seconds: number,
      title: boolean,
      end = 0,
      intro = false,
      choice = false,
    ) {
      const outcome = game.time.outcome;
      const shot = cut(end, intro);
      const chapter = intro ? [2, 4, 1][shot] : outcome && end >= 3.6 ? 2 : game.stage;
      if (stage !== chapter) {
        stage = chapter;
        dress.light(stage);
        altar.position.set(
          stage >= 3 ? millSource.x - well.x : 0,
          0,
          stage >= 3 ? millSource.z - well.z : 0,
        );
        altar.visible = stage !== 2;
        renderer.shadowMap.needsUpdate = true;
      }
      const aspect = camera.aspect;
      camera.fov = title ? Math.max(34, Math.min(54, 60 / aspect)) : this.fov;
      if (title) {
        const f = Math.tan((camera.fov * Math.PI) / 360),
          dist = 1.04 / f;
        camera.position.set(well.x - 0.59 * dist, 1.64, well.z + dist);
        camera.rotation.set(-0.065, Math.atan(0.47 * f * aspect) - Math.atan(0.59), 0, 'YXZ');
      }
      const flow = outcome === 'restore' ? Math.max(0, end - 3.6) : 0;
      // Shot and focus distances are in the same coordinate system as gameplay.
      if (intro) {
        const s = this.reduced ? 1.5 : end - [0, 3.2, 6.6][shot];
        // Preserve horizontal framing on narrow desktop windows.
        const base = shot === 0 ? 43 : shot === 1 ? 48 : 42;
        camera.fov = T.MathUtils.radToDeg(
          2 *
            Math.atan(
              Math.tan(T.MathUtils.degToRad(base / 2)) * Math.max(1, Math.min(1.28, 1.6 / aspect)),
            ),
        );
        if (shot === 0) {
          camera.position.set(3.21 + s * 0.17, 1.48 - s * 0.049, 7.51 - s * 0.076);
          camera.lookAt(5.98, 1.075, 8.21);
        } else if (shot === 1) {
          camera.position.set(-1.09 + s * 0.21, 3.76 + s * 0.67, 12.11 - s * 0.62);
          camera.lookAt(0, 6.24, 5.12);
        } else {
          camera.position.set(-1.31 + s * 0.25, 1.48 + s * 0.108, 0.14 + s * 0.61);
          camera.lookAt(-1.64 + s * 0.31, 1.57, -1.21);
        }
      }
      if (choice) {
        camera.position.set(0.91, 2.16, 1.1);
        camera.fov = 50;
        camera.lookAt(-2.27, 2.35, -2.78);
      }
      if (outcome) {
        camera.fov = shot === 0 ? 54 : shot === 1 ? 60 : 48;
        const t = this.reduced ? [1.7, 5.6, 10][shot] : Math.min(end, 12.5);
        if (end < 3.6) {
          camera.position.set(0.2 * Math.sin(t), 2.1 + 0.52 * t, 1.6 - 0.46 * t);
          camera.lookAt(0, 2.42 + Math.min(1, t * 0.39) * 1.6, -3);
        } else if (end < 8) {
          const s = t - 3.6;
          camera.position.set(0.21 + s * 0.21, 4.31 - 0.34 * s, 19.98 - s * 1.29);
          camera.lookAt(-0.88, 2.16, 7);
        } else {
          const s = t - 8;
          camera.position.set(3.04 + 0.191 * s, 1.59 - 0.057 * s, 7.19 - 0.128 * s);
          camera.lookAt(6.24, 1.096, 8.28 + 0.046 * s);
        }
        dress.grade(outcome === 'restore', Math.min(1, end / 3));
      }
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      dress.dome.position.copy(camera.position);
      light(stage, quality.level);
      landscape.update(stage, game.fraction, camera, quality.level, flow);
      spire(game, stage, end);
      motorRoot.visible = stage !== 5 && !outcome && (!intro || shot === 2);
      altar.visible = stage !== 2 && (!intro || shot === 2);
      source(game.time, seconds);
      motor(game.fraction, game.turning, stage === 2);
      const frozen = update(game, physics);
      sparks(game, physics, !this.reduced && quality.level > 0 && !intro && !outcome && !choice);
      quality.tint();
      renderer.info.reset();
      renderer.render(scene, camera);
      if (frozen) {
        center.copy(physics.state(frozen).position).project(camera);
        if (center.z < 1) wave.fire(seconds, center.x * 0.5 + 0.5, center.y * 0.5 + 0.5, -1);
      }
      if (!title && !outcome && !intro && !choice && !this.reduced) wave.draw(seconds);
    },
    dispose() {
      removeEventListener('resize', resize);
      quality.dispose();
      const resources = new Set<T.BufferGeometry | T.Texture | T.Material>();
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.DirectionalLight) o.shadow.dispose();
        if (
          o instanceof T.Mesh ||
          o instanceof T.Points ||
          o instanceof T.Line ||
          o instanceof T.Sprite
        ) {
          resources.add(o.geometry);
          for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
            resources.add(mat);
            if (mat.map) resources.add(mat.map);
          }
        }
      });
      for (const resource of resources) resource.dispose();
      scene.userData.skyLight.dispose();
      wave.dispose();
      renderer.dispose();
    },
  };
}
