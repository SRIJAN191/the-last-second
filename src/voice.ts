import { tracks, type Cue } from './dialogue.ts';

// One transport for captions, camera and speech. No async starts after scene changes.
export class Voice {
  private node?: AudioBufferSourceNode;
  private start = 0;
  private offset = 0;
  private paused = false;
  private gain = 0.9;
  private ctx?: AudioContext;
  private send?: GainNode;
  private world?: GainNode;
  private room?: ConvolverNode;
  private impulse?: AudioBuffer;
  private readonly clips: Map<Cue, AudioBuffer>;
  active?: Cue;
  onSpeech?: (speaking: boolean) => void;
  constructor(clips = new Map<Cue, AudioBuffer>()) {
    this.clips = clips;
  }
  connect(ctx: AudioContext, world: GainNode, out: AudioNode, impulse: AudioBuffer) {
    this.ctx = ctx;
    this.world = world;
    this.send = ctx.createGain();
    this.send.gain.value = this.gain;
    this.send.connect(out);
    this.impulse = impulse;
  }
  level(gain: number) {
    this.gain = gain;
    if (this.send) this.send.gain.setTargetAtTime(gain, this.ctx!.currentTime, 0.012);
    this.duck();
  }
  private duck() {
    if (!this.world) return;
    const lower = this.node && this.gain > 0;
    this.onSpeech?.(!!lower);
    this.world.gain.setTargetAtTime(lower ? 0.35 : 1, this.ctx!.currentTime, lower ? 0.04 : 0.18);
  }
  private now() {
    return this.node ? this.ctx!.currentTime : performance.now() / 1000;
  }
  get time() {
    return this.offset + (this.paused || !this.active ? 0 : Math.max(0, this.now() - this.start));
  }
  play(id: Cue) {
    this.cancel();
    this.active = id;
    this.resume();
  }
  private release() {
    this.node?.stop();
    this.node?.disconnect();
    this.room?.disconnect();
    this.node = this.room = undefined;
    this.duck();
  }
  pause() {
    if (!this.active || this.paused) return;
    this.offset = this.time;
    this.paused = true;
    this.release();
  }
  resume() {
    if (!this.active || !this.paused) return;
    const c = this.ctx,
      buffer = this.clips.get(this.active);
    this.paused = false;
    if (c && this.send && buffer && this.offset < buffer.duration && c.state !== 'closed') {
      const src = (this.node = c.createBufferSource());
      src.buffer = buffer;
      src.connect(this.send);
      const room = (this.room = c.createConvolver());
      room.buffer = this.impulse!;
      const wet = c.createGain();
      wet.gain.value = ['watch', 'letter', 'cup'].includes(this.active) ? 0.19 : 0.085;
      src.connect(room).connect(wet).connect(this.send);
      this.duck();
      this.start = c.currentTime;
      src.start(this.start, this.offset);
    } else this.start = this.now();
  }
  cancel() {
    this.release();
    this.active = undefined;
    this.offset = 0;
    this.paused = true;
  }
  update() {
    if (this.active && this.time >= tracks[this.active].duration) this.cancel();
    return this.active;
  }
}
