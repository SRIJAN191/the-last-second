// Collected only while the player has enabled the meter. Times are CPU-side
// simulation and animation callback intervals, never GPU execution times.
export class Meter {
  private intervals = new Float32Array(180);
  private count = 0;
  private next = 0;
  private steps = 0;
  private duration = 0;
  clear() {
    this.count = this.next = this.steps = this.duration = 0;
  }
  frame(dt: number) {
    if (dt <= 0 || !Number.isFinite(dt)) return;
    this.intervals[this.next++] = dt * 1000;
    this.next %= this.intervals.length;
    this.count = Math.min(this.count + 1, this.intervals.length);
  }
  simulation(ms: number, ticks: number) {
    this.duration += ms;
    this.steps += ticks;
  }
  summary(fps: number) {
    const times = this.intervals.slice(0, this.count).sort();
    const p95 = times[Math.max(0, Math.ceil(this.count * 0.95) - 1)] ?? 0;
    const step = this.steps ? this.duration / this.steps : 0;
    this.duration = this.steps = 0;
    return (
      fps.toFixed(1) +
      ' FPS   ·   p95 ' +
      Math.round(p95) +
      ' ms   ·   ' +
      step.toFixed(2) +
      ' ms/tick'
    );
  }
}
