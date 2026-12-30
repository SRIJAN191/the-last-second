import { boxes, doorX, millBox, type Stage } from './layout.ts';
// Chapter-local coordinates keep Rapier trajectories identical to v0.2.
export const entries = { 1: 3.4, 2: 21.7, 3: 11.7, 4: 13.5, 5: 3.4 };
export const elevation = (z: number) => Math.max(0, Math.min(2.2, (z - 12) * 0.275));
export const homes = [
  // footprint center, width, depth, height above front step, wall tint, facing
  [-6.75, 17.6, 5.3, 4.7, 4.7, 0xffe7bb, 1],
  [6.7, 18, 5.1, 4, 4.3, 0xe0af7e, -1],
  [-5.85, 10.8, 3.5, 4.3, 5.45, 0xeee0be, 1],
  [5.75, 11.45, 3.6, 4.05, 3.48, 0xffefd1, -1],
  [-8.72, 4.56, 4.28, 4.32, 3.33, 0xc97a55, 0],
  [7.98, 2.57, 5.1, 4.28, 5.25, 0xfaddb3, 0],
  [-6.65, -1.93, 3.8, 4.2, 6.15, 0xf3d5aa, 1],
  [6.83, -1.96, 3.55, 4.35, 3.3, 0xdb9b70, -1],
];
export const shrine = [-2.34, 10.81];
export const table = [6.45, 8.6];
export const jars = [-4.91, 7.96];
export const spring = [9.94, 6.86];
const wall = (x: number, z: number, w: number, d: number) => [x, 2, z, w, 7, d];
const arch = [boxes[3], boxes[4], boxes[6], boxes[7], boxes[8]];
export function obstacles(stage: Stage) {
  if (stage === 1) return boxes;
  if (stage === 4)
    return [
      boxes[0],
      boxes[1],
      ...arch,
      wall(-3.2, 4.48, 4.27, 0.49),
      wall(3.2, 4.48, 4.27, 0.49),
      wall(-1.53, 9, 0.28, 9.4),
      wall(1.53, 9, 0.28, 9.4),
      wall(0, 14.18, 3.5, 0.38),
      wall(-2.13, -2.71, 3.55, 1.31),
      wall(3.25, -2.48, 1.95, 1.38),
      wall(2.65, 2.91, 0.72, 0.72),
    ];
  if (stage === 5)
    return [
      boxes[0],
      boxes[1],
      boxes[2],
      wall(0, -4.63, 10, 0.5),
      wall(-2.65, -2.72, 2.27, 1.23),
      wall(2.65, -2.72, 2.27, 1.23),
      wall(0, -3.25, 2.51, 2.16),
    ];

  if (stage === 2)
    return [
      ...arch,
      wall(-7.8, -4.64, 7, 0.6),
      wall(7.8, -4.64, 7, 0.6),
      wall(0, 22.28, 23, 0.4),
      wall(-11.22, 9, 0.6, 27),
      wall(11.22, 9, 0.6, 27),
      ...homes.map(([x, z, w, d]) => wall(x, z, w + 0.12, d + 0.12)),
      wall(shrine[0], shrine[1], 1.58, 1.58),
      wall(table[0], table[1], 1.93, 0.91),
      wall(table[0]-1.21,table[1],.41,.50),
      wall(jars[0], jars[1], 1.42, 0.92),
      wall(spring[0], spring[1], 2.09, 3.36),
      wall(2.92, 10.56, 0.64, 0.64),
      wall(-4.84, -1.44, 0.56, 0.56),
      wall(4.84, -1.44, 0.56, 0.56),
    ];
  return [
    ...arch,
    millBox,
    wall(2.65, 2.91, 0.72, 0.72),
    boxes[0],
    boxes[1],
    wall(-3, 4.52, 4.34, 0.5),
    wall(3, 4.52, 4.34, 0.5),
    wall(-1.45, 8.36, 0.33, 8.32),
    wall(1.45, 8.36, 0.33, 8.32),
    wall(0, 12.38, 4, 0.45),
    wall(doorX - 1.48, -8.09, 0.4, 7),
    wall(doorX + 1.48, -8.09, 0.4, 7),
    wall(doorX, -11.7, 3.45, 0.36),
    wall(-4.37, 0.05, 1, 2.1),
    wall(4.49, 2.2, 0.93, 2.39),
  ];
}
export const newOrigin = (stage: Stage, x: number, z: number) => ({
  x: x - doorX,
  z: z + (stage === 2 ? 26 : stage === 3 ? 16 : 23.5),
});
export const ramp = (z: number) => -Math.max(0, z - 4.5) * 0.172;
