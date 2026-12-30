import { Paradox, type Ending } from './paradox.ts';
import { Timeline, LIFT } from './time.ts';
import {
  doorX,
  names,
  rocks,
  type Target,
  type Stage,
  type Receiver,
  type Stone,
} from './layout.ts';
import type { Physics } from './physics.ts';
import { Mill } from './mill.ts';
export const fmt = (n: number) => String(Math.round(n * 100) / 100);
export class Puzzle {
  readonly time: Timeline;
  readonly stage: Stage;
  readonly carry: number;
  readonly mill = new Mill();
  readonly mechanism = new Paradox();
  get hit() {
    return this.strike;
  }
  private strike = false;
  get ready() {
    return this.stage === 5 && this.mechanism.ready;
  }
  decide(outcome: Ending) {
    return this.ready && this.time.route(outcome);
  }
  selected: number;
  complete = false;
  hints = false;
  pathZ = 3.4;
  private pathX = 0;
  get exploring() {
    return (
      (this.stage === 2 && (this.pathZ > 4.9 || Math.abs(this.pathX) > 4.88)) ||
      ((this.stage === 3 || this.stage === 4) && this.pathZ > 4.6)
    );
  }
  private ratchet = 0;
  private brake = false;
  private sides = 0;
  private crown = false;
  constructor(stage: Stage = 1, carry = 0) {
    this.stage = stage;
    this.carry = carry;
    this.time = new Timeline(stage === 1 ? 8 : stage === 2 ? 0 : 9, carry);
    this.selected = stage === 1 ? 2 : stage === 2 ? 0.5 : 1;
  }
  get fraction() {
    if (this.stage === 4) return this.mechanism.teeth / 60;
    if (this.stage === 5) return this.mechanism.coupled / 90;
    return this.stage === 1
      ? this.time.fraction
      : this.stage === 2
        ? this.ratchet / 120
        : this.mill.progress;
  }
  get open() {
    return this.fraction >= 1;
  }
  get released() {
    return this.brake;
  }
  get outerCount() {
    return this.sides;
  }
  get latched() {
    return this.crown || this.sides === 2;
  }
  get turning() {
    if (this.stage >= 4)
      return (
        !this.open &&
        !!this.time.left('drive') &&
        (this.stage === 4
          ? this.mechanism.aligned(this.time)
          : this.hit && !!this.time.left('anchor'))
      );
    return this.stage === 1
      ? !!this.time.queued
      : this.stage === 2
        ? this.latched && !this.open
        : !!this.time.left('water') && !!this.time.left('clutch') && !this.open;
  }
  adjust(delta: number) {
    if (!Number.isFinite(delta) || !delta) return;
    const unit = this.stage === 1 ? 1 : 0.25;
    this.selected = Math.min(
      this.stage === 2 ? 2 : 8,
      Math.max(unit, this.selected + Math.sign(delta) * unit),
    );
  }
  checkExit(x: number, z: number) {
    this.pathZ = z;
    this.pathX = x;
    this.complete =
      this.stage !== 5 &&
      this.open &&
      (this.stage === 3 ? z < -10 : Math.abs(x - doorX) < 1 && z < -4.29);
  }
  step(physics: Physics, dx: number, dz: number) {
    const t = this.time;
    physics.sync(t);
    if (this.stage === 3) this.mill.tick(this.brake && !!t.left('water'), !!t.left('clutch'));
    if (this.stage === 2 && this.latched) this.ratchet = Math.min(120, this.ratchet + 1);
    const pinned = this.mechanism.secured;
    this.mechanism.tick(this.stage, t, this.hit);
    t.tick(pinned ? 'drive' : undefined);
    physics.move(dx, dz, this.fraction);
    physics.sync(t);
    const hit = physics.struck;
    this.sides = Number(hit.has('west')) + Number(hit.has('east'));
    this.crown = hit.has('center');
    this.brake = hit.has('brake');
    this.strike = hit.has('hammer');
    const pos = physics.position;
    this.checkExit(pos.x, pos.z);
  }
  get task() {
    const t = this.time;
    if (
      !this.exploring &&
      !this.open &&
      !this.latched &&
      !t.available &&
      t.held < 0.25 &&
      !t.recoverable &&
      !this.turning
    )
      return 'No usable time left  ·  T to retry this area';
    if (this.stage === 5) return this.mechanism.task(5, t, this.hit);
    if (this.open)
      return this.stage === 3 ? 'Follow the path to the tower' : 'Step through the gate';
    if (this.stage === 4)
      return this.exploring
        ? 'Climb the ramp into the clock tower'
        : this.mechanism.task(4, t, false);
    if (this.exploring)
      return this.stage === 2
        ? 'Find the broken crossing beyond the shrine'
        : 'Cross the bridge into the mill';
    if (this.stage === 1) {
      if (t.available) return 'Find the amber relic';
      return !t.demand ? 'Wait for the gate to rise' : 'Power the brass wheel';
    }
    if (this.stage === 2) {
      if (this.latched) return 'The counterweight is lifting the gate';
      if (this.sides) return 'Strike the other outer plate';
      return 'Strike both outer plates or the crown plate';
    }
    if (t.available && t.held < 10 && !this.brake && !t.left('brake'))
      return 'Extract time from the relic on the left';
    if (!this.brake) return 'Drop the brake weight on the right';
    if (!t.left('water')) return 'Release the stream above the wheel';
    if (!t.left('clutch')) return 'Engage the clutch beside the wheel';
    return 'Keep the drive turning';
  }
  get tip() {
    const t = this.time;
    if (this.stage >= 4) {
      if (this.exploring) return 'Follow the lanterns   ·   V   Read nearby echoes';
      if (this.stage === 4 && this.open) return 'The upper vault is open';
      return this.hints
        ? this.mechanism.hint(this.stage, this.hit)
        : this.stage === 4
          ? 'Only the gold arc turns the lock   ·   C   Reclaim   ·   H   Hint'
          : 'Keep 1 s in the flywheel   ·   H   Hint   ·   T   Retry';
    }
    if (this.stage === 1 || this.open || this.latched) return '';
    if (this.exploring)
      return this.hints
        ? this.stage === 2
          ? 'Follow the brass inlay past the white shrine.'
          : 'Look for the amber relic inside on the left.'
        : 'H   Hint';
    if (this.turning) return 'The two mechanisms are running together';
    if (!this.hints)
      return this.stage === 2
        ? 'Match the markings.   ·   H   Hint     T   Retry'
        : 'H   Hint     ·     T   Retry area';
    if (!t.held && !t.available) return 'Out of time?   T   Retry area';
    if (this.stage === 2) return 'The iron stop can deflect the crown stone.   ·   T   Retry';
    if (!this.brake) return 'The brake releases on impact.   ·   T   Retry';
    return 'Try 5 s of water, then 3 s of clutch while it flows.   ·   T   Retry';
  }
  private blocked(target: Receiver) {
    if (this.stage === 4 && !this.open && (target === 'pendulum' || target === 'drive')) return '';
    if (this.stage === 5 && !this.open) {
      if (target === 'hammer') return this.hit ? 'Seal struck' : '';
      if (target === 'drive' || target === 'anchor') return this.hit ? '' : 'Strike the seal first';
    }
    if (this.open || this.latched) return this.task;
    if (this.stage === 1) return target !== 'gear' ? 'Find the wheel' : '';
    if (target === 'gear')
      return this.stage === 2
        ? 'The floor plates drive this wheel'
        : 'Use the clutch beside the waterwheel';
    if (this.stage === 3 && (target === 'water' || target === 'clutch')) {
      if (!this.brake) return 'Release the brake first';
      return '';
    }
    if (!rocks[this.stage].includes(target as Stone)) return 'Out of reach';
    if (target === 'brake' && this.brake) return 'Brake released';
    return '';
  }
  act(key: string, target: Target | null, near: boolean) {
    if (key === 'KeyC') {
      if (!target || !near || target === 'source' || target === 'door' || target === 'gear')
        return 'Aim at a powered mechanism or weight';
      const got = this.mechanism.reclaim(this.time, target);
      return got
        ? '+' + fmt(got) + ' s  ·  Reclaimed'
        : this.time.left(target)
          ? 'Reservoir full'
          : 'No unused time';
    }
    if (!target) return this.task;
    if (!near) return 'Move closer';
    if (target === 'door')
      return this.open ? this.task : this.stage === 1 ? 'Aim at the wheel to the right' : this.task;
    if (target === 'source') {
      if (this.stage === 5 && this.open) return this.task;
      if (key !== 'KeyE') return 'Press E to extract';
      const received = this.time.extract();
      return received
        ? '+' + fmt(received) + ' s  ·  Time extracted'
        : this.time.available
          ? 'Reservoir full'
          : 'Relic depleted';
    }
    const blocked = this.blocked(target);
    if (blocked) return blocked;
    if (key !== 'KeyQ') return 'Press Q to transfer';
    const sent = this.time.transfer(this.selected, target);
    switch (sent) {
      case 'funded':
        return this.task;
      case 'empty':
        return this.time.available
          ? 'No time stored  ·  Extract from the relic'
          : 'Empty  ·  T to retry area';
      case 'insufficient':
        return 'Insufficient time  ·  Scroll to reduce';
      default:
        return fmt(sent) + ' s transferred';
    }
  }
  hint(target: Target | null, near: boolean) {
    const t = this.time;
    if (!target) return '';
    if (target === 'door')
      return this.open
        ? this.task
        : this.stage === 1
          ? 'Gate lift  ·  Wheel on the right'
          : this.task;
    if (!near) return 'Move closer';
    if (target === 'source' && this.stage === 5 && this.open) return this.task;
    if (target === 'source')
      return !t.available
        ? 'Relic depleted'
        : t.held === 10
          ? 'Reservoir full'
          : '[E]  Extract ' + fmt(Math.min(t.available, 10 - t.held)) + ' s';
    if (target !== 'gear' && t.left(target) && t.held === 10)
      return !this.blocked(target)
        ? '[Q]  Add ' + fmt(this.selected) + ' s   ·   Reservoir full'
        : this.task;
    if (target !== 'gear' && t.left(target))
      return (
        '[C]  Reclaim ' +
        fmt(Math.min(10 - t.held, t.left(target))) +
        ' s' +
        (!this.blocked(target) && this.selected <= t.held
          ? '   ·   [Q]  Add ' + fmt(this.selected) + ' s'
          : '')
      );
    const blocked = this.blocked(target);
    if (blocked) return blocked;
    if (target === 'gear' && !t.demand) return 'Lifting gate';
    if (!t.held)
      return t.available ? 'Empty reservoir  ·  Find the relic' : 'Empty  ·  T to retry area';
    if (this.selected > t.held) return 'Insufficient time  ·  Scroll to reduce';
    if (target === 'gear')
      return (
        '[Q]  Transfer ' + Math.min(t.demand, this.selected) + ' s   ·   ' + t.demand + ' s needed'
      );
    return '[Q]  ' + (t.left(target) ? 'Add ' : 'Transfer ') + fmt(this.selected) + ' s';
  }
  status(target: Target | null) {
    if (!target) return '';
    const t = this.time;
    if (target === 'source')
      return names.source + '  ·  ' + (t.available ? fmt(t.available) + ' s stored' : 'Depleted');
    if (target === 'door' || (target === 'gear' && this.stage !== 1))
      return this.open ? 'Gate open' : this.turning ? 'Lifting' : 'Locked';
    const remain = t.left(target);
    let state = remain
      ? 'Active  ·  ' + (Math.ceil(remain * 100) / 100).toFixed(2) + ' s'
      : 'Frozen';
    if (target === 'drive' && this.mechanism.secured)
      return 'Spring locked  ·  ' + fmt(remain) + ' s unused';
    if (!remain && target === 'gear' && this.open) state = 'Open';
    if (this.stage === 3 && !this.brake && (target === 'clutch' || target === 'water'))
      state = 'Brake locked';
    if (!remain && target === 'brake' && this.brake) state = 'Released';
    return names[target] + '  ·  ' + state;
  }
  get liftStatus() {
    const t = this.time;
    if (this.stage === 5)
      return this.open
        ? 'Anchors locked'
        : !this.hit
          ? 'Seal open'
          : 'Anchors ' +
            Math.floor(this.fraction * 100) +
            '%   ·   Wheel ' +
            fmt(t.left('drive')) +
            ' s';
    if (this.open) return 'Gate open';
    if (this.stage === 4)
      return (
        (this.mechanism.aligned(t) ? 'Aligned' : 'Off centre') +
        '   ·   Lock ' +
        Math.floor(this.fraction * 100) +
        '%'
      );
    if (this.stage === 2)
      return this.latched
        ? this.crown
          ? 'Crown engaged'
          : 'Twin seals engaged'
        : 'Outer seals  ·  ' + this.sides + ' / 2';
    if (this.stage === 3) {
      if (!this.brake) return 'Brake locked';
      const timer = (id: Receiver) => (Math.ceil(t.left(id) * 10) / 10).toFixed(1);
      return (
        'Flow ' +
        timer('water') +
        ' s   ·   Clutch ' +
        timer('clutch') +
        ' s   ·   Lift ' +
        Math.floor(this.fraction * 100) +
        '%'
      );
    }
    return t.phase === 'active'
      ? 'Lifting  ·  ' + (Math.ceil(t.queued * 10) / 10).toFixed(1) + ' s left'
      : 'Frozen  ·  ' + t.elapsed + ' / ' + LIFT + ' s';
  }
}
