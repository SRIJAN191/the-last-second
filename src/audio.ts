import { Score } from './score';
import { Voice } from './voice';
import { spatial, type Origin } from './stereo';
import { rotor, gear, millSource, well } from './layout';

type Sound =
  | 'extract'
  | 'power'
  | 'tooth'
  | 'stop'
  | 'deny'
  | 'open'
  | 'freeze'
  | 'echo'
  | 'bell'
  | 'step'
  | 'board'
  | 'return'
  | 'seal'
  | 'stone'
  | 'cup';
type Bus = { input: GainNode; pan: StereoPannerNode; filter: BiquadFilterNode };
// Synthesised one-shots share a short stereo room response. No remote samples.
export class AudioBus {
  readonly voice: Voice;
  readonly score = new Score();
  constructor(
    clips?: ConstructorParameters<typeof Voice>[0],
    private music?: AudioBuffer,
  ) {
    this.voice = new Voice(clips);
    this.voice.onSpeech = (active) => this.score.duck(active);
  }
  private ctx?: AudioContext;
  private master!: GainNode;
  private dry!: GainNode;
  private wet!: GainNode;
  private noise!: AudioBuffer;
  private beds: Bus[] = [];
  private stride = 0;
  private lastStep = -1;
  private duckUntil = 0;
  private enabled = false;
  private quiet = false;
  private volume = 0.8;
  private x = 0;
  private z = 0;
  private yaw = 0;
  private stage = 1;
  private last = new Map<Sound, number>();
  get muted() {
    return this.quiet;
  }
  set muted(v: boolean) {
    this.quiet = v;
    this.enable(this.enabled);
  }
  level(v: number) {
    this.volume = v;
    this.enable(this.enabled);
  }
  enable(value: boolean) {
    this.enabled = value;
    if (this.ctx)
      this.master.gain.setTargetAtTime(
        value && !this.quiet ? this.volume : 0,
        this.ctx.currentTime,
        0.015,
      );
  }
  reset() {
    this.voice.cancel();
    this.score.stop();
    this.stride = 0;
    this.duckUntil = 0;
    this.last.clear();
  }
  dispose() {
    this.voice.cancel();
    this.score.stop();
    void this.ctx?.close();
  }
  private bus() {
    const c = this.ctx!,
      input = c.createGain(),
      filter = c.createBiquadFilter(),
      pan = c.createStereoPanner();
    filter.frequency.value = 16000;
    input.connect(filter).connect(pan).connect(this.dry);
    return { input, filter, pan };
  }
  start() {
    if (!window.AudioContext) return;
    if (!this.ctx) {
      let c: AudioContext;
      try {
        c = this.ctx = new AudioContext();
      } catch {
        return;
      }
      this.master = c.createGain();
      this.master.gain.value = 0;
      this.dry = c.createGain();
      this.wet = c.createGain();
      const limiter = c.createDynamicsCompressor();
      limiter.threshold.value = -11;
      limiter.knee.value = 9;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.004;
      this.dry.connect(limiter).connect(this.master).connect(c.destination);
      const impulse = c.createBuffer(2, Math.floor(c.sampleRate * 0.87), c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const a = impulse.getChannelData(ch);
        for (let i = 0; i < a.length; i++) {
          const t = i / c.sampleRate;
          if (t > 0.018) a[i] = (Math.random() * 2 - 1) * Math.exp(-8 * t);
        }
      }
      this.voice.connect(c, this.dry, limiter, impulse);
      this.score.connect(c, limiter, this.music);
      const room = c.createConvolver();
      room.buffer = impulse;
      this.dry.connect(room).connect(this.wet).connect(limiter);
      this.wet.gain.value = 0.25;
      this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
      const a = this.noise.getChannelData(0);
      for (let j = 0; j < a.length; j++) a[j] = Math.random() * 2 - 1;
      for (const hz of [196, 670, 1950, 3410, 104]) {
        const b = this.bus(),
          src = c.createBufferSource(),
          bp = c.createBiquadFilter();
        src.buffer = this.noise;
        src.loop = true;
        bp.type = 'bandpass';
        bp.frequency.value = hz;
        bp.Q.value = hz === 670 ? 4 : 1.4;
        src.connect(bp).connect(b.input);
        b.input.gain.value = 0;
        src.start(0, Math.random() * 3);
        this.beds.push(b);
      }
    }
    void this.ctx.resume().catch(() => {});
  }
  listen(x: number, z: number, yaw: number, stage: number) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.stage = stage;
  }
  private place(bus: Bus, source: Origin | undefined, level: number, smooth = 0) {
    const p = source
      ? spatial(this.x, this.z, this.yaw, source)
      : { pan: 0, gain: 1, cutoff: 15000 };
    const t = this.ctx!.currentTime;
    for (const [a, v] of [
      [bus.input.gain, p.gain * level],
      [bus.pan.pan, p.pan],
      [bus.filter.frequency, p.cutoff],
    ] as const) {
      if (smooth) a.setTargetAtTime(v, t, smooth);
      else a.value = v;
    }
  }
  mix(stage: number, z: number, progress: number, flow: boolean, running = false, relic = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      outdoor = stage === 2 || Math.abs(z) > 4.6;
    const duck = t < this.duckUntil ? 0.52 : 1;
    const air = duck * (outdoor ? 0.15 : stage === 1 ? 0.021 + 0.1 * progress : 0.036);
    this.wet.gain.setTargetAtTime(outdoor ? 0.085 : stage >= 4 ? 0.45 : 0.26, t, 0.2);
    this.place(this.beds[0], undefined, air * (1 + 0.29 * Math.sin(t * 0.77)), 0.26);
    this.place(
      this.beds[1],
      stage === 1 ? { x: -4, z: -2 } : { x: 3, z: 8 },
      air * (0.45 + 0.24 * Math.sin(t * 0.44)),
      0.33,
    );
    this.place(
      this.beds[2],
      stage === 2 ? { x: 9.91, z: 6.86 } : rotor,
      flow ? 0.22 * duck : 0,
      0.063,
    );
    this.place(
      this.beds[3],
      stage === 1 ? well : millSource,
      relic ? 0.022 * (1 + 0.36 * Math.sin(t * 2.3)) : 0,
      0.14,
    );
    this.place(
      this.beds[4],
      stage >= 4 ? { x: 2.65, z: -2 } : stage === 3 ? rotor : gear,
      running ? 0.34 * duck : 0,
      0.08,
    );
  }
  walk(distance: number, wood: boolean) {
    if (!this.ctx || this.muted) return;
    this.stride += distance;
    if (this.stride < 0.81) return;
    this.stride -= 0.81;
    const t = this.ctx.currentTime;
    if (t - this.lastStep < 0.15) return;
    this.lastStep = t;
    this.cue(wood ? 'board' : 'step');
  }
  cue(kind: Sound, at?: Origin) {
    const c = this.ctx;
    if (!c || this.muted) return;
    const t = c.currentTime;
    if (t - (this.last.get(kind) ?? -1) < 0.052) return;
    this.last.set(kind, t);
    if (
      kind === 'echo' ||
      kind === 'return' ||
      kind === 'power' ||
      kind === 'extract' ||
      kind === 'bell'
    )
      this.duckUntil = t + (kind === 'bell' ? 1.5 : 0.48);
    const bus = this.bus();
    this.place(
      bus,
      at ??
        (kind === 'tooth' || kind === 'open'
          ? this.stage >= 4
            ? { x: 3, z: -2 }
            : gear
          : undefined),
      1,
    );
    const env = (node: AudioNode, amp: number, delay: number, duration: number, attack: number) => {
      const g = c.createGain(),
        s = t + delay;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(amp, s + attack);
      g.gain.exponentialRampToValueAtTime(0.00001, s + duration);
      node.connect(g).connect(bus.input);
    };
    const body = (a: number, b: number, d: number, l: number, delay = 0, attack = 0.006) => {
      const o = c.createOscillator();
      env(o, l, delay, d, attack);
      o.frequency.setValueAtTime(a, t + delay);
      o.frequency.exponentialRampToValueAtTime(b, t + delay + d);
      o.start(t + delay);
      o.stop(t + delay + d + 0.01);
    };
    const grit = (freq: number, d: number, l: number, delay = 0, attack = 0.004, q = 1) => {
      const s = c.createBufferSource(),
        f = c.createBiquadFilter();
      s.buffer = this.noise;
      f.type = 'bandpass';
      f.frequency.value = freq * (0.93 + 0.14 * Math.random());
      f.Q.value = q;
      s.connect(f);
      env(f, l, delay, d, attack);
      s.start(t + delay, Math.random() * 2, d);
    };
    const metal = (hz: number, d: number, l: number, delay = 0) => {
      for (const [ratio, decay, amp] of [
        [1, 1, 1],
        [1.013, 0.65, 0.39],
        [2.73, 0.61, 0.46],
        [4.16, 0.38, 0.24],
        [6.88, 0.21, 0.13],
      ]) {
        body(hz * ratio, hz * ratio * 0.997, d * decay, l * amp, delay);
      }
    };
    switch (kind) {
      case 'board':
      case 'step': {
        const wood = kind === 'board';
        grit(wood ? 320 : 820, 0.23, 0.43);
        grit(wood ? 1350 : 2800, 0.17, 0.089, 0.054);
        body(wood ? 154 : 99, 64, 0.18, 0.084);
        if (wood) body(270, 235, 0.24, 0.036, 0.024);
        break;
      }
      case 'tooth':
        grit(2090, 0.077, 0.19);
        body(216, 67, 0.082, 0.095);
        grit(620, 0.065, 0.16, 0.039);
        break;
      case 'stop':
      case 'stone':
        body(117, 34, 0.62, 0.31);
        grit(276, 0.42, 0.78);
        grit(1850, 0.27, 0.21, 0.022);
        for (let i = 1; i <= 5; i++)
          grit(736 + i * 410, 0.16, 0.26 / i, 0.04 * i + 0.08 * Math.random());
        break;
      case 'deny':
        body(137, 92, 0.13, 0.089);
        grit(631, 0.1, 0.19, 0.08);
        break;
      case 'open':
        grit(175, 0.74, 0.52);
        body(89, 40, 0.84, 0.21);
        metal(362, 1.48, 0.071, 0.071);
        break;
      case 'echo':
        grit(1470, 1.9, 0.078, 0, 0.39);
        metal(502, 2.66, 0.048, 0.23);
        break;
      case 'bell':
        metal(168, 5.6, 0.159);
        grit(820, 0.44, 0.19);
        body(82, 80, 3.2, 0.12);
        break;
      case 'cup':
        metal(1174, 0.59, 0.049);
        metal(867, 0.69, 0.038, 0.092);
        break;
      case 'seal':
        body(230, 28, 1.47, 0.23);
        grit(450, 1.38, 0.33, 0, 0.24);
        grit(2340, 0.19, 0.22, 0.46);
        break;
      case 'freeze':
        grit(4670, 0.26, 0.18);
        metal(1393, 0.74, 0.032);
        body(201, 46, 0.18, 0.114);
        break;
      case 'return':
      case 'extract':
      case 'power': {
        const pull = kind !== 'power';
        grit(1570, 0.68, 0.127, 0, 0.18);
        body(pull ? 106 : 720, pull ? 1180 : 64, 0.64, 0.109, 0, 0.087);
        body(73, 42, 0.51, 0.155, 0.138);
        metal(kind === 'return' ? 818 : pull ? 639 : 346, 1.41, 0.057, 0.205);
        for (let i = 0; i < 5; i++)
          grit(750 + 441 * i, 0.087, 0.176, pull ? 0.35 - i * 0.058 : i * 0.049);
        break;
      }
    }
  }
}
