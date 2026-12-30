export const well = { x: -1.72, y: 1.54, z: -1.18 };
export const gear = { x: 3.52, y: 1.48, z: -3.88 };
export const doorX = 1.56;
export const travel = 2.14;
export const eye = 1.59;
export const reach = 3.05;
export type Target = 'source' | 'door' | Receiver;
export const boxes = [
  // x,y,z,width,height,depth
  [-5.17, 2, 0, 0.52, 6, 9.5],
  [5.17, 2, 0, 0.52, 6, 9.5],
  [0, 2, 4.68, 10, 6, 0.54],
  [-2.28, 2, -4.64, 5.69, 6, 0.54],
  [3.83, 2, -4.64, 2.55, 6, 0.54],
  [0, 2, -5.6, 11, 6, 0.3],
  [-0.02, 2, -5, 1.2, 6, 1],
  [3.12, 2, -5, 1.2, 6, 1],
  [gear.x, 1.5, -4.15, 1.52, 3, 0.82],
  [-4.68, 1.5, 0.34, 0.56, 4, 0.55],
  [4.68, 1.5, 0.34, 0.56, 4, 0.55],
  [-4.47, 0.57, 2.67, 1.03, 1.15, 2.05],
  [4.45, 0.55, 2.85, 1, 1.1, 1.85],
  [-2.3, 0.48, -4.1, 4, 0.96, 0.64],
];

export type Stage = 1 | 2 | 3 | 4 | 5;
export const chapters = [
  '',
  'The Awakening',
  'The Silent Village',
  'The Watermill',
  'The Clockmaker’s Tower',
  'The Last Second',
];
export const millSource = { x: -3.45, y: 1.54, z: 1.65 };
export const water = { x: -3.13, y: 2.61, z: -2.48 };
export const rotor = { x: -2.31, y: 1.38, z: -2.48 };
export const clutch = { x: -0.5, y: 1.44, z: -2.48 };
export const millBox = [-2.06, 0.48, -2.5, 4.06, 0.96, 1.27];
export const pads = {
  hammer: { x: 0, z: -0.85, r: 0.62 },
  west: { x: -2.32, z: -1.4, r: 0.64 },
  east: { x: 2.29, z: -1.4, r: 0.64 },
  center: { x: -0.42, z: -1.4, r: 0.48 },
  brake: { x: 3.1, z: -0.8, r: 0.65 },
};
export type Pad = keyof typeof pads;
export const bodies = {
  hammer: { x: -2.18, y: 3.38, z: -0.85, r: 0.34, vx: 2.85 },
  west: { x: -2.32, y: 2.68, z: -1.4, r: 0.31, vx: 0 },
  east: { x: 2.29, y: 2.94, z: -1.4, r: 0.31, vx: 0 },
  center: { x: -1.13, y: 3.45, z: -1.4, r: 0.403, vx: 2.15 },
  stop: { x: 0.79, y: 1.27, z: -1.4, r: 0.31, vx: 2.25 },
  brake: { x: 3.1, y: 2.84, z: -0.8, r: 0.36, vx: 0 },
};
export type Stone = keyof typeof bodies;
export const rocks: Record<Stage, Stone[]> = {
  1: [],
  2: ['west', 'east', 'center', 'stop'],
  3: ['brake'],
  4: [],
  5: ['hammer'],
};
export const receivers = [
  'gear',
  'west',
  'east',
  'center',
  'stop',
  'brake',
  'water',
  'clutch',
  'pendulum',
  'drive',
  'anchor',
  'hammer',
] as const;
export type Receiver = (typeof receivers)[number];
export const names: Record<Target, string> = {
  source: 'Time relic',
  hammer: 'Avalanche hammer',
  pendulum: 'Pendulum',
  drive: 'Flywheel',
  anchor: 'Rock anchors',
  gear: 'Gate wheel',
  door: 'Gate',
  west: 'West stone',
  east: 'East stone',
  stop: 'Iron stop',
  center: 'Crown stone',
  water: 'Hanging stream',
  brake: 'Brake weight',
  clutch: 'Drive clutch',
};
