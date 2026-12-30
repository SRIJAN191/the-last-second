import { HZ } from './time.ts';
// Lagrangian water parcels. A periodic inlet seeds a suspended jet, including
// the drops already in flight at the instant of the catastrophe.
const g = 9.81,
  start = 3.39,
  lip = 1.95,
  dt = 1 / HZ;
export class Mill {
  drops = Array.from({ length: 72 }, (_, i) => {
    const age = (i % 24) / 60;
    return { y: start - 1.55 * age - 0.5 * g * age * age, v: 1.55 + g * age, age };
  });
  angle = 0;
  speed = 0;
  shaft = 0;
  impacts = 0;
  get progress() {
    return Math.min(1, this.shaft / (Math.PI * 2));
  }
  tick(flow: boolean, coupled: boolean) {
    if (!flow) return;
    let impulse = 0;
    for (const d of this.drops) {
      d.v += g * dt;
      d.y -= d.v * dt;
      d.age += dt;
      if (d.y <= lip) {
        impulse += d.v * 0.0049;
        this.impacts++;
        d.y = start;
        d.v = 1.55;
        d.age = 0;
      }
    }
    // Momentum flux accelerates the drum. Its load increases under clutch.
    this.speed = (this.speed + impulse) * Math.exp(-(coupled ? 1.7 : 1.35) * dt);
    const rotation = this.speed * dt;
    this.angle += rotation;
    if (coupled) this.shaft += rotation * 0.99;
  }
}
