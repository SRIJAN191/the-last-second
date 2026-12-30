import { tracks, type Cue } from './dialogue';
import music from './score.mp3?inline';

const recordings = import.meta.glob<string>('./voice/*.mp3', {
  query: '?inline',
  import: 'default',
  eager: true,
});
// Base64 decoding in typed arrays avoids one JS callback per compressed byte.
async function decode(ctx: OfflineAudioContext, url: string) {
  if (!url.startsWith('data:')) return ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
  const b64 = url.slice(url.indexOf(',') + 1);
  const native = (Uint8Array as unknown as { fromBase64?: (s: string) => Uint8Array<ArrayBuffer> })
    .fromBase64;
  if (native) return ctx.decodeAudioData(native(b64).buffer);
  const raw = atob(b64),
    bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return ctx.decodeAudioData(bytes.buffer);
}
export async function decodeVoices() {
  const bank: { voices: Map<Cue, AudioBuffer>; score?: AudioBuffer } = { voices: new Map() };
  try {
    const ctx = new OfflineAudioContext(1, 1, 24000);
    const jobs = Object.entries(recordings);
    jobs.unshift(['score', music]);
    async function worker() {
      while (jobs.length) {
        const [path, url] = jobs.shift()!;
        try {
          const clip = await decode(ctx, url);
          if (path === 'score') {
            bank.score = clip;
            continue;
          }
          const id = path.split('/').pop()!.split('.')[0] as Cue;
          if (Math.abs(clip.duration - tracks[id].duration) < 0.1) bank.voices.set(id, clip);
        } catch {
          /* Individual codec errors retain the independent timed text. */
        }
      }
    }
    await Promise.all([worker(), worker(), worker()]);
  } catch {
    /* Web Audio is optional. */
  }
  return bank;
}
