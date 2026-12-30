import { HZ } from './time.ts';

export class Controller {
  yaw = 0;
  pitch = -0.081;
  keys = new Set<string>();
  clear() {
    this.keys.clear();
  }
  reset() {
    this.clear();
    this.yaw = 0;
    this.pitch = -0.081;
  }
  look(x: number, y: number) {
    this.yaw -= x * 0.002;
    this.pitch = Math.max(-1.46, Math.min(1.46, this.pitch - y * 0.002));
  }
  movement() {
    const k = (s: string) => Number(this.keys.has(s));
    this.look(13 * (k('ArrowRight') - k('ArrowLeft')), 13 * (k('ArrowDown') - k('ArrowUp')));
    const right = k('KeyD') - k('KeyA'),
      forward = k('KeyW') - k('KeyS');
    const speed = 2.82 / HZ / Math.max(1, Math.hypot(right, forward));
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    return { dx: (right * c - forward * s) * speed, dz: (-forward * c - right * s) * speed };
  }
}
