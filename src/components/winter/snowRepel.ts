// Flakes shy away from the mouse: a gentle push that is strongest right at the cursor
// and fades to nothing at REPEL_RADIUS.

export const REPEL_RADIUS = 120;
const REPEL_STRENGTH = 0.9;

/** The push (added to a flake's sideways/vertical speed this frame) from a pointer at (px, py). */
export const repelForce = (x: number, y: number, px: number, py: number) => {
  const dx = x - px;
  const dy = y - py;
  const dist = Math.hypot(dx, dy);
  if (dist >= REPEL_RADIUS) return { ax: 0, ay: 0 };
  // Right on top of the cursor there is no direction to push, so nudge it sideways
  if (dist < 0.001) return { ax: REPEL_STRENGTH, ay: 0 };
  const push = (1 - dist / REPEL_RADIUS) ** 2 * REPEL_STRENGTH;
  return { ax: (dx / dist) * push, ay: (dy / dist) * push };
};
