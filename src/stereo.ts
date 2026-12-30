export type Origin = { x: number; z: number };
export function spatial(x: number, z: number, yaw: number, at: Origin) {
  const dx = at.x - x,
    dz = at.z - z,
    distance = Math.hypot(dx, dz);
  const right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const ahead = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
  return {
    pan: (0.88 * right) / Math.max(1, distance),
    gain: 1 / (1 + 0.13 * Math.max(0, distance - 1.5)),
    cutoff: ahead < 0 ? 2900 : 15000,
  };
}
