import { openingLength, endingLength } from './cinema.ts';
import { echoes } from './story.ts';

export type Film = 'intro' | 'restore' | 'preserve';
export const chapters = ['power', 'village', 'mill', 'tower', 'engine'] as const;
export const memories = ['cup', 'jar', 'letter', 'watch'] as const;
export type Cue = Film | (typeof chapters)[number] | (typeof memories)[number];
type Line = readonly [start: number, text: string, speaker?: string];
type Track = { duration: number; lines: readonly Line[] };
export const tracks: Record<Cue, Track> = {
  intro: {
    duration: 31,
    lines: [
      [0.5, 'Every village has a story.'],
      [3.62, 'Ours ended before it could be told.'],
      [7.53, 'At one second before noon, the mountain began to fall.'],
      [13.16, 'I could not stop the mountain.'],
      [16.26, 'So I stopped time itself.'],
      [19.6, 'But time cannot be created.'],
      [22.48, 'It can only be borrowed.'],
      [25.21, 'And now, stranger,'],
      [27.64, 'the last second belongs to you.'],
    ],
  },
  restore: {
    duration: 13,
    lines: [
      [0.48, 'The clock moves again.'],
      [3.48, 'What comes after this second, we cannot know.'],
      [7.96, 'But at last, the future belongs to them.'],
    ],
  },
  preserve: {
    duration: 14.55,
    lines: [
      [0.46, 'The mountain will never fall.'],
      [4, 'The bells will never ring.'],
      [7.34, 'I wanted to give them tomorrow.'],
      [10.45, 'Instead, I gave them forever.'],
    ],
  },
  power: {
    duration: 4.65,
    lines: [
      [0.42, 'You can feel it now.'],
      [2.6, 'A second has weight.'],
    ],
  },
  village: { duration: 4.03, lines: [[0.43, 'I knew every footstep on this street.']] },
  mill: { duration: 4.2, lines: [[0.45, 'That wheel fed forty families.']] },
  tower: { duration: 4.51, lines: [[0.45, 'I built this clock to count our days.']] },
  engine: {
    duration: 5.65,
    lines: [
      [0.43, 'One second from every life.'],
      [3, 'All of them, here.'],
    ],
  },
  cup: {
    duration: 6,
    lines: [
      [0.28, 'Two cups, Ama.', 'Daughter'],
      [2.5, 'You said you’d be home by noon.', 'Daughter'],
    ],
  },
  jar: { duration: 6.8, lines: [[0, echoes[1].text, 'Written memory']] },
  letter: {
    duration: 12.6,
    lines: [
      [0.39, 'My child, I rewound the old disaster engine.', 'Letter reader'],
      [4.85, 'I borrowed one second from every living thing.', 'Letter reader'],
      [8.9, 'The slide stopped. So did you.'],
    ],
  },
  watch: {
    duration: 12.1,
    lines: [
      [0.41, 'You carry my missing relay.', 'Letter reader'],
      [3.36, 'Set the anchors.', 'Letter reader'],
      [5.2, 'One returned second can bring us back to the world.', 'Letter reader'],
      [8.97, 'I can’t promise the ridge will hold.'],
    ],
  },
};
export function subtitle(id: Cue, t: number) {
  const { duration, lines } = tracks[id];
  if (t >= duration || t < 0) return;
  for (let i = lines.length - 1; i >= 0; i--) {
    const [start, text, speaker = 'Clockmaker'] = lines[i];
    if (t >= start) return { speaker, text };
  }
}
// Map recorded pauses onto the original shot boundaries and moving props.
export const edits = {
  intro: [0, 7.03, 19.23, 31],
  restore: [0, 3.12, 7.65, 13],
  preserve: [0, 3.61, 7.02, 14.55],
};
export function filmTime(id: Film, t: number) {
  const a = edits[id],
    b = id === 'intro' ? [0, 3.2, 6.6, openingLength] : [0, 3.6, 8, endingLength];
  for (let i = 0; i < 3; i++)
    if (t < a[i + 1]) return b[i] + ((b[i + 1] - b[i]) * Math.max(0, t - a[i])) / (a[i + 1] - a[i]);
  return b[3];
}
export function voicePercent(raw: unknown) {
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.min(100, Math.max(0, Math.round(raw)))
    : 90;
}
