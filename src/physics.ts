import { obstacles } from './routes.ts';
import R from '@dimforge/rapier3d-compat';
import {
  doorX,
  travel,
  well,
  millSource,
  rocks,
  bodies,
  pads,
  type Stage,
  type Stone,
  type Pad,
} from './layout.ts';
import { HZ, type Timeline } from './time.ts';

class TemporalBody {
  readonly body: R.RigidBody;
  readonly collider: R.Collider;
  private linear: R.Vector;
  private spin: R.Vector;
  active = false;
  constructor(world: R.World, id: Stone) {
    const { x, y, z, r, vx } = bodies[id];
    this.body = world.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(x, y, z).setCanSleep(false).setCcdEnabled(true),
    );
    this.linear = { x: vx, y: 0, z: 0 };
    this.spin = id === 'stop' ? { x: 0, y: 0, z: 0 } : { x: 0.73, y: -0.51, z: -1.52 };
    const shape = id === 'stop' ? R.ColliderDesc.cuboid(r, r, r) : R.ColliderDesc.ball(r);
    this.collider = world.createCollider(
      shape
        .setDensity(id === 'center' ? 22 : 10)
        .setFriction(0.48)
        .setRestitution(0.04),
      this.body,
    );
  }
  setActive(enabled: boolean) {
    if (this.active === enabled) return;
    if (enabled) {
      this.body.setBodyType(R.RigidBodyType.Dynamic, true);
      this.body.setLinvel(this.linear, true);
      this.body.setAngvel(this.spin, true);
    } else {
      // A fixed collider can still receive contacts but cannot accumulate impulses.
      this.linear = this.body.linvel();
      this.spin = this.body.angvel();
      this.body.setBodyType(R.RigidBodyType.Fixed, true);
    }
    this.active = enabled;
  }
  state() {
    return {
      position: this.body.translation(),
      rotation: this.body.rotation(),
      velocity: this.active ? this.body.linvel() : this.linear,
      angular: this.active ? this.body.angvel() : this.spin,
      active: this.active,
    };
  }
}
export class Physics {
  private world = new R.World({ x: 0, y: -9.81, z: 0 });
  private controller = this.world.createCharacterController(0.015);
  private player = this.world.createCollider(
    R.ColliderDesc.capsule(0.61, 0.295).setTranslation(0, 0.92, 3.4),
  );
  private gate = this.world.createCollider(R.ColliderDesc.cuboid(1.02, 1.43, 0.18));
  private plates = new Map<Pad, R.Collider>();
  private stones = new Map<Stone, TemporalBody>();
  readonly struck = new Set<Pad>();
  readonly stage: Stage;
  constructor(stage: Stage = 1) {
    this.stage = stage;
    for (const [x, y, z, w, h, d] of obstacles(stage))
      this.world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z));
    const src = stage === 1 ? well : millSource;
    if (stage !== 2)
      this.world.createCollider(R.ColliderDesc.cylinder(1.25, 0.66).setTranslation(src.x, 1.25, src.z));
    this.world.createCollider(R.ColliderDesc.cuboid(6, 0.1, 6).setTranslation(0, -0.1, 0));
    if (stage === 2) {
      for (const [x, z, w, d] of [
        [0, 14, 12, 8],
        [-9, 0, 3, 6],
        [9, 0, 3, 6],
      ])
        this.world.createCollider(R.ColliderDesc.cuboid(w, 0.1, d).setTranslation(x, -0.1, z));
    }
    if (stage === 4)
      this.world.createCollider(R.ColliderDesc.cuboid(2, 0.1, 4.25).setTranslation(0, -0.1, 10.25));
    if (stage === 3)
      for (const z of [-9, 9])
        this.world.createCollider(R.ColliderDesc.cuboid(6, 0.1, 3).setTranslation(0, -0.1, z));
    this.world.timestep = 1 / HZ;
    for (const id of rocks[stage]) {
      if (id === 'stop') continue;
      const { x, z, r } = pads[id];
      const floor = this.world.createCollider(
        R.ColliderDesc.cylinder(0.052, r).setTranslation(x, 0.052, z),
      );
      this.plates.set(id, floor);
    }
    this.reset();
  }
  reset(x = 0, z = 3.4) {
    for (const s of this.stones.values()) this.world.removeRigidBody(s.body);
    this.stones.clear();
    this.struck.clear();
    for (const id of rocks[this.stage]) this.stones.set(id, new TemporalBody(this.world, id));
    this.player.setTranslation({ x, y: 0.92, z });
    this.raise(0);
    this.world.step();
  }
  dispose() {
    this.world.free();
  }
  state(id: Stone) {
    return this.stones.get(id)!.state();
  }
  private raise(fraction: number) {
    this.gate.setTranslation({ x: doorX, y: 1.43 + travel * fraction, z: -4.38 });
  }
  sync(t: Timeline) {
    for (const [id, s] of this.stones) s.setActive(t.left(id) > 0);
  }
  move(dx: number, dz: number, fraction: number) {
    this.raise(fraction);
    this.world.step();
    for (const [id, plate] of this.plates) {
      if (this.struck.has(id)) continue;
      for (const [name, s] of this.stones) {
        if (!s.active || name === 'stop' || (id === 'center' && s.body.mass() < 4)) continue;
        this.world.contactPair(plate, s.collider, (manifold) => {
          const pos = s.body.translation(),
            pad = pads[id];
          if (
            manifold.numSolverContacts() &&
            pos.y > 0.2 &&
            Math.hypot(pos.x - pad.x, pos.z - pad.z) <= pad.r
          )
            this.struck.add(id);
        });
      }
    }
    if (!dx && !dz) return;
    this.controller.computeColliderMovement(this.player, { x: dx, y: 0, z: dz });
    const d = this.controller.computedMovement(),
      p = this.position;
    this.player.setTranslation({ x: p.x + d.x, y: 0.92, z: p.z + d.z });
  }
  get position() {
    return this.player.translation();
  }
}
