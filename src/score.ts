import type { Cue } from './dialogue.ts';

// Offset, duration and trim. Short crossings leave the puzzle machinery exposed.
export const cues = {
  intro: [0, 31, 0.62],
  village: [14, 13, 0.55],
  mill: [30.8, 9, 0.46],
  tower: [40, 9, 0.49],
  engine: [47, 8, 0.31],
  restore: [49, 13, 0.38],
  preserve: [0.4, 14.55, 0.46],
} as const;
export type MusicCue = keyof typeof cues;
export const musicPercent = (raw: unknown) =>
  typeof raw === 'number' && Number.isFinite(raw)
    ? Math.min(100, Math.max(0, Math.round(raw)))
    : 65;

export class Score {
  private ctx?: AudioContext;
  private node?: AudioBufferSourceNode;
  private bus?: GainNode;
  private clip?: AudioBuffer;
  private section?: MusicCue;
  private offset = 0;
  private anchor = 0;
  private volume = 0.65;
  private speaking = false;
  connect(c: AudioContext, out: AudioNode, clip?: AudioBuffer) {
    if (!clip) return;
    this.ctx = c;
    this.clip = clip;
    this.bus = c.createGain();
    this.bus.connect(out);
    this.bus.gain.value = this.volume;
  }
  level(v: number) {
    this.volume = v;
    this.duck(this.speaking);
  }
  duck(speaking: boolean) {
    this.speaking = speaking;
    if (this.bus)
      this.bus.gain.setTargetAtTime(
        this.volume * (speaking ? 0.37 : 1),
        this.ctx!.currentTime,
        speaking ? 0.045 : 0.32,
      );
  }
  play(id: Cue) {
    this.stop();
    if (!Object.hasOwn(cues, id)) return;
    this.section = id as MusicCue;
    this.resume();
  }
  resume() {
    const c = this.ctx;
    if (!this.section || !this.clip || !c || this.node) return;
    const [from, len, level] = cues[this.section],
      remaining = len - this.offset;
    if (remaining <= 0.01) {
      this.stop();
      return;
    }
    const s = (this.node = c.createBufferSource()),
      g = c.createGain();
    const t = (this.anchor = c.currentTime);
    s.buffer = this.clip;
    s.connect(g).connect(this.bus!);
    const attack = Math.min(remaining * 0.25, this.offset ? 0.045 : 0.58);
    const release = Math.min(remaining * 0.5, 1.35);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.setValueAtTime(level, t + remaining - release);
    g.gain.linearRampToValueAtTime(0, t + remaining);
    s.onended = () => {
      s.disconnect();
      g.disconnect();
      if (this.node === s) {
        this.node = undefined;
        this.section = undefined;
        this.offset = 0;
      }
    };
    s.start(t, from + this.offset, remaining);
  }
  pause() {
    if (!this.node) return;
    this.offset += this.ctx!.currentTime - this.anchor;
    const old = this.node;
    this.node = undefined;
    old.stop();
    old.disconnect();
  }
  stop() {
    this.pause();
    this.offset = 0;
    this.section = undefined;
  }
}
