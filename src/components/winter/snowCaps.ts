// Helpers for the snow that piles up on the pink buttons

/** How long a cap takes to build back up after it is knocked off */
export const CAP_GROW_MS = 6000;

/** True for the solid brand pink used by the site's main buttons (#FD3DB5 and close shades). */
export const isBrandPink = (color: string): boolean => {
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return false;
  const [r, g, b] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const alpha = match[4] === undefined ? 1 : Number(match[4]);
  return alpha > 0.9 && r > 230 && g < 110 && b > 150 && b < 215;
};

/** Pink buttons and links on the page; add data-no-snowcap to opt one out. */
export const findSnowCapTargets = (root: ParentNode = document): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>("button, a")).filter(
    (el) => !el.hasAttribute("data-no-snowcap") && isBrandPink(getComputedStyle(el).backgroundColor),
  );

/**
 * How visible an element really is on screen (0 to 1): its own opacity times every parent's,
 * and 0 when hidden. Lets the snow fade in and out with buttons that only appear on hover.
 */
export const visibleOpacity = (el: HTMLElement): number => {
  if (getComputedStyle(el).visibility === "hidden") return 0;
  let opacity = 1;
  for (let node: HTMLElement | null = el; node && opacity > 0; node = node.parentElement) {
    const value = parseFloat(getComputedStyle(node).opacity);
    if (!Number.isNaN(value)) opacity *= value;
  }
  return opacity;
};

/** 0 → 1 as the cap builds up, easing out so it settles gently. */
export const capFill = (startedAt: number, now: number): number => {
  const t = Math.min(Math.max((now - startedAt) / CAP_GROW_MS, 0), 1);
  return 1 - (1 - t) ** 2;
};
