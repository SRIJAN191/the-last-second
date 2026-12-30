import { HZ, type Timeline } from './time.ts';
import type { Receiver } from './layout.ts';
export type Ending = 'restore' | 'preserve';

// A four-second balance and a toothed escapement. Only drive rotation
// inside the fork's acceptance arc advances the gate ratchet.
export class Paradox {
  teeth = 0;
  coupled = 0;
  returned = 0;
  get alignedGate() {
    return this.teeth >= HZ;
  }
  get secured() {
    return this.coupled >= 90;
  }
  get ready() {
    return this.returned >= HZ;
  }
  angle(t: Timeline) {
    return 0.69 * Math.cos((t.used('pendulum') * Math.PI) / 2);
  }
  aligned(t: Timeline) {
    return Math.abs(this.angle(t)) <= 0.35;
  }
  tick(stage: number, t: Timeline, hit: boolean) {
    if (stage === 4 && t.left('drive') && this.aligned(t) && !this.alignedGate) this.teeth++;
    if (stage === 5 && hit && t.left('drive') && t.left('anchor') && !this.secured) {
      this.coupled++;
      // At full travel a mechanical pawl traps the unused spring charge.
      // Without one spare second, the last tooth cannot lock.
      if (this.secured && t.left('drive') < 1 + 1 / HZ) this.coupled--;
    }
  }
  reclaim(t: Timeline, id: Receiver) {
    const got = t.recover(id);
    if (this.secured && id === 'drive') this.returned += Math.round(got * HZ);
    return got;
  }
  task(stage: number, t: Timeline, hit: boolean) {
    if (this.ready) return 'Choose the fate of the village';
    if (this.secured && t.held > 9) return 'Reservoir full  ·  T to retry without the extra extraction';
    if (this.secured) return 'Aim at the flywheel and press C to return its charge';
    if (!t.held && !t.available && !t.left('drive') && !t.left('anchor'))
      return 'Out of time  ·  T to retry';
    if (
      t.available &&
      t.held < 9 &&
      !this.teeth &&
      !hit &&
      !t.used('pendulum') &&
      !t.left('hammer') &&
      !t.left('pendulum')
    )
      return 'Extract time from the amber relic';
    if (stage === 4) {
      if (!this.aligned(t)) return 'Swing the pendulum into the gold fork';
      return 'Turn the right flywheel while the fork is aligned';
    }
    if (!hit) return 'Drop the moving hammer onto the floor seal';
    if (!t.left('drive')) return 'Wind the right flywheel with time to spare';
    if (t.left('drive') < 1 + (90 - this.coupled) / HZ)
      return 'Add time to the flywheel to leave 1 s in reserve';
    return t.left('anchor')
      ? 'Hold the drive until the anchors lock'
      : 'Engage the left anchors before the flywheel stops';
  }
  hint(stage: number, hit: boolean) {
    if (stage === 4)
      return 'Give the pendulum 1 s. Let it stop in the fork. Then give the flywheel 1 s.';
    if (!hit) return 'Give the hammer 1 s. Its sideways momentum carries it onto the seal.';
    if (this.secured) return 'C draws unused time from the locked spring to switch the village circuit.';
    return 'Give the flywheel 6 s, then the anchors 2 s within 3 s. Save 1 s in the wheel for the relay.';
  }
}
