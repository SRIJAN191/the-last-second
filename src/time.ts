import { receivers, type Receiver } from './layout.ts';
export const HZ = 60;
export const CAPACITY = 10;
export const SOURCE = 8;
export const LIFT = 6;
export type Transfer = number | 'empty' | 'funded' | 'insufficient';
// The ledger uses ticks exclusively. UI seconds must resolve to exact ticks.
export class Timeline {
  private well: number;
  private tank: number;
  private routed = 0;
  private decision?: 'restore' | 'preserve';
  private accounts = new Map(receivers.map((id) => [id, { credit: 0, spent: 0 }]));
  constructor(supply = SOURCE, carry = 0) {
    if (
      !Number.isSafeInteger(supply * HZ) ||
      !Number.isSafeInteger(Math.round(carry * HZ)) ||
      Math.abs(carry * HZ - Math.round(carry * HZ)) > 1e-8 ||
      carry < 0 ||
      carry > CAPACITY ||
      supply < 0
    )
      throw RangeError('Invalid supply');
    this.well = supply * HZ;
    this.tank = Math.round(carry * HZ);
  }
  get available() {
    return this.well / HZ;
  }
  get held() {
    return this.tank / HZ;
  }
  get queued() {
    return this.left('gear');
  }
  get elapsed() {
    return this.used('gear');
  }
  get fraction() {
    return this.elapsed / LIFT;
  }
  get demand() {
    const { spent, credit } = this.accounts.get('gear')!;
    return (LIFT * HZ - spent - credit) / HZ;
  }
  get phase() {
    return this.queued ? 'active' : this.fraction === 1 ? 'open' : 'frozen';
  }
  get sourcePhase() {
    return this.well ? 'frozen' : 'depleted';
  }
  left(id: Receiver) {
    return this.accounts.get(id)!.credit / HZ;
  }
  used(id: Receiver) {
    return this.accounts.get(id)!.spent / HZ;
  }
  get recoverable() {
    return receivers.some((id) => id !== 'gear' && this.accounts.get(id)!.credit > 0);
  }
  get totalTicks() {
    let sum = this.well + this.tank + this.routed;
    for (const a of this.accounts.values()) sum += a.credit + a.spent;
    return sum;
  }
  get outcome() {
    return this.decision;
  }
  get committed() {
    return this.routed / HZ;
  }
  // The final relay consumes the tank and unspent machine credit once.
  route(choice: 'restore' | 'preserve') {
    if ((choice !== 'preserve' && choice !== 'restore') || this.decision || this.tank < HZ)
      return false;
    this.decision = choice;
    this.routed = this.tank;
    this.tank = 0;
    for (const a of this.accounts.values()) {
      this.routed += a.credit;
      a.credit = 0;
    }
    return true;
  }
  recover(id: Receiver) {
    const a = this.accounts.get(id);
    if (!a || id === 'gear' || this.decision) return 0;
    const refund = Math.min(a.credit, CAPACITY * HZ - this.tank);
    this.tank += refund;
    a.credit -= refund;
    return refund / HZ;
  }
  extract() {
    if (this.decision) return 0;
    const amount = Math.min(this.well, CAPACITY * HZ - this.tank);
    this.tank += amount;
    this.well -= amount;
    return amount / HZ;
  }
  transfer(seconds: number, id: Receiver = 'gear'): Transfer {
    if (this.decision) return 'funded';
    const ticks = seconds * HZ;
    if (!Number.isSafeInteger(ticks) || ticks <= 0 || ticks % 15 !== 0)
      throw RangeError('Use positive quarter seconds');
    const account = this.accounts.get(id);
    if (!account) throw RangeError('Unknown receiver');
    const amount = id === 'gear' ? Math.min(ticks, this.demand * HZ) : ticks;
    if (!amount) return 'funded';
    if (!this.tank) return 'empty';
    if (this.tank < ticks) return 'insufficient';
    this.tank -= amount;
    account.credit += amount;
    return amount / HZ;
  }
  tick(held?: Receiver) {
    for (const [id, a] of this.accounts) {
      if (id === held) continue;
      if (a.credit) {
        a.credit--;
        a.spent++;
      }
    }
  }
}
// Feed elapsed seconds only while playing. Fractional remainders survive pause.
export class Clock {
  private remainder = 0;
  advance(seconds: number, step: () => void) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    this.remainder += seconds * HZ;
    while (this.remainder >= 1 - 1e-9) {
      step();
      this.remainder--;
    }
  }
}
