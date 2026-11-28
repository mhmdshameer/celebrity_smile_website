// Pre-drawn snowflake images, so each frame only copies pictures instead of re-drawing shapes.

export type Sprite = HTMLCanvasElement;

const SPRITE_SIZE = 64;

const makeCanvas = () => {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  return canvas;
};

/** A soft, fuzzy clump of snow: bright in the middle, melting into nothing at the edge. */
export const makeSoftSprite = (tint: string): Sprite | null => {
  const canvas = makeCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const c = SPRITE_SIZE / 2;
  const glow = ctx.createRadialGradient(c, c, 0, c, c, c);
  glow.addColorStop(0, `rgba(${tint}, 1)`);
  glow.addColorStop(0.35, `rgba(${tint}, 0.85)`);
  glow.addColorStop(0.7, `rgba(${tint}, 0.25)`);
  glow.addColorStop(1, `rgba(${tint}, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return canvas;
};

/**
 * A six-armed ice crystal. `variant` changes where the side branches sit and how long
 * they are, so neighbouring flakes don't look identical.
 */
export const makeCrystalSprite = (variant: number): Sprite | null => {
  const canvas = makeCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const c = SPRITE_SIZE / 2;
  const arm = c * 0.82;
  const branches =
    variant % 3 === 0
      ? [{ at: 0.45, len: 0.32 }, { at: 0.72, len: 0.2 }]
      : variant % 3 === 1
        ? [{ at: 0.35, len: 0.22 }, { at: 0.6, len: 0.3 }, { at: 0.82, len: 0.14 }]
        : [{ at: 0.55, len: 0.38 }];

  ctx.translate(c, c);
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.97)";
  ctx.lineWidth = 2.6;
  // A cool blue edge so white flakes still read against white page sections
  ctx.shadowColor = "rgba(110, 145, 190, 0.75)";
  ctx.shadowBlur = 3;

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -arm);
    for (const { at, len } of branches) {
      const y = -arm * at;
      const l = arm * len;
      ctx.moveTo(0, y);
      ctx.lineTo(-l * 0.7, y - l * 0.7);
      ctx.moveTo(0, y);
      ctx.lineTo(l * 0.7, y - l * 0.7);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Small bright hexagonal heart
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    ctx.lineTo(Math.sin(a) * 4, -Math.cos(a) * 4);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 255, 255, 1)";
  ctx.fill();
  return canvas;
};
