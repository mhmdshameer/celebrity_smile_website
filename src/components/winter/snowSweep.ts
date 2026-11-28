// Maths for sweeping a button's snow into a ball. Each pile is stored as a level (0 to 1)
// at COLUMNS points along the button's top edge.
import { CAP_GROW_MS } from "./snowCaps";

export const COLUMNS = 24;

/** 0 → 1, easing out so building snow settles gently. */
export const easeOut = (t: number): number => {
  const c = Math.min(Math.max(t, 0), 1);
  return 1 - (1 - c) ** 2;
};

/** Builds every point back up by the time passed; empty to full takes CAP_GROW_MS. */
export const growLevels = (levels: number[], dtMs: number): void => {
  const step = dtMs / CAP_GROW_MS;
  for (let i = 0; i < levels.length; i++) levels[i] = Math.min(1, levels[i] + step);
};

/** Which point along the top a position (px from the button's left edge) is over. */
export const columnAt = (x: number, width: number): number =>
  Math.min(COLUMNS - 1, Math.max(0, Math.round((x / width) * COLUMNS)));

/** Scoops up every point between two columns (either order); returns how much snow was collected. */
export const sweepColumns = (levels: number[], from: number, to: number): number => {
  let collected = 0;
  for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
    collected += levels[i];
    levels[i] = 0;
  }
  return collected;
};

/** The snowball grows with what it has collected, up to maxRadius. */
export const ballRadius = (mass: number, maxRadius: number): number =>
  Math.min(maxRadius, 2.5 + 2.2 * Math.sqrt(mass));
