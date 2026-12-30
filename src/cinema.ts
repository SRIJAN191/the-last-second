import type { Ending } from './paradox.ts';
export const openingLength = 9.6,
  endingLength = 12.5;
export function cut(t: number, opening: boolean) {
  const a = opening ? 3.2 : 3.6,
    b = opening ? 6.6 : 8;
  return t < a ? 0 : t < b ? 1 : 2;
}
export function caption(t: number, ending?: Ending) {
  const shot = cut(t, !ending);
  if (!ending)
    return [
      '“Ama, I poured your tea. You promised you’d be home by noon.”',
      'At 11:59:59 the ridge gave way. Then everything stopped.',
      'Only you can move. The Clockmaker left you one way out.',
    ][shot];
  if (ending === 'restore')
    return [
      t < 2.25
        ? '11:59:59   ·   The last tooth turns.'
        : '12:00:00   ·   The first bell in the valley.',
      'The anchors take the weight of the mountain.',
      '“Ama? I kept yours warm.”',
    ][shot];
  return [
    '11:59:59   ·   The relay seals.',
    'No stone falls. No bell rings.',
    'The tea will never grow cold.',
  ][shot];
}
export function dissolve(t: number, opening: boolean) {
  const [a, b, c] = opening ? [3.2, 6.6, openingLength] : [3.6, 8, endingLength];
  const distance = Math.min(t, Math.abs(a - t), Math.abs(b - t), c - t);
  return Math.min(1, Math.max(0, 1 - distance / 0.24));
}
