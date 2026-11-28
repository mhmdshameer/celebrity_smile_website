// The snow pile on a button, and the snowball you can sweep it into.
// Positions on a cap are px from the button's left edge; drops (balls falling off) use page px.
import { ballRadius, columnAt, COLUMNS, easeOut, growLevels, sweepColumns } from "./snowSweep";

export const CAP_MAX_HEIGHT = 9;
export const REGROW_DELAY_MS = 800;
/** How far above a button the pointer still sweeps its snow */
export const SWEEP_ZONE_ABOVE = 14;

export interface Ball {
  x: number;
  mass: number;
  vx: number;
  angle: number;
  pushedAt: number;
}

export interface Cap {
  /** Fixed lumpy shape along the top, so the pile looks the same as it regrows */
  bumps: number[];
  /** How built-up the snow is (0 to 1) at each point along the top */
  levels: number[];
  touchedAt: number;
  ball: Ball | null;
}

export interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  age: number;
  mass: number;
}

type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;

/** Smooth lumps: a few random heights blended across all the points. */
const makeBumps = (): number[] => {
  const anchors = Array.from({ length: 7 }, () => 0.55 + Math.random() * 0.45);
  return Array.from({ length: COLUMNS }, (_, i) => {
    const t = (i / (COLUMNS - 1)) * (anchors.length - 1);
    const a = Math.floor(t);
    const b = Math.min(anchors.length - 1, a + 1);
    const mix = (1 - Math.cos((t - a) * Math.PI)) / 2;
    // Round off the two ends so the pile doesn't stop in a cliff
    const taper = Math.min(1, (i + 1) / 3, (COLUMNS - i) / 3);
    return (anchors[a] * (1 - mix) + anchors[b] * mix) * taper;
  });
};

export const makeCap = (now: number, full = false): Cap => ({
  bumps: makeBumps(),
  levels: Array<number>(COLUMNS).fill(full ? 1 : 0),
  touchedAt: now,
  ball: null,
});

export const ballMaxRadius = (rect: Box) => Math.min(12, rect.height * 0.42);
const capHeight = (rect: Box) => Math.min(CAP_MAX_HEIGHT, rect.height * 0.35);
const columnX = (i: number, width: number) => {
  const inset = Math.min(6, width * 0.08);
  return inset + (i / (COLUMNS - 1)) * (width - inset * 2);
};

/**
 * The pointer moved sideways from prevX to x over this button: push the ball ahead of it,
 * scooping up the snow it passes. Starts a ball when there is snow to gather.
 */
export const pushCap = (cap: Cap, rect: Box, prevX: number, x: number, now: number): void => {
  const dx = x - prevX;
  if (dx === 0) return;
  const dir = Math.sign(dx);
  const from = Math.min(Math.max(prevX, 0), rect.width);
  const maxR = ballMaxRadius(rect);

  if (!cap.ball) {
    const here = cap.levels[columnAt(from, rect.width)] + cap.levels[columnAt(x, rect.width)];
    if (here < 0.15) return;
    cap.ball = { x: from, mass: 0, vx: 0, angle: 0, pushedAt: now };
  }
  const ball = cap.ball;
  const r = ballRadius(ball.mass, maxR);
  // Only a pointer behind the ball (or touching it) can push it; no jumping across
  if ((ball.x - prevX) * dir < -r) return;
  const target = x + dir * r;
  if ((target - ball.x) * dir <= 0) return;

  ball.mass += sweepColumns(cap.levels, columnAt(ball.x, rect.width), columnAt(target + dir * r, rect.width));
  ball.angle += (target - ball.x) / r;
  ball.x = target;
  ball.vx = Math.max(-12, Math.min(12, dx));
  ball.pushedAt = now;
  cap.touchedAt = now;
};

/** One frame for a cap: regrow snow, let a loose ball roll on and slow down, drop it off an edge. */
export const stepCap = (cap: Cap, rect: Box, dtMs: number, now: number, drops: Drop[]): void => {
  if (now - cap.touchedAt > REGROW_DELAY_MS) growLevels(cap.levels, dtMs);

  const ball = cap.ball;
  if (!ball) return;
  const r = ballRadius(ball.mass, ballMaxRadius(rect));
  if (now - ball.pushedAt > 50) {
    ball.vx *= 0.9;
    if (Math.abs(ball.vx) > 0.05) {
      const dir = Math.sign(ball.vx);
      const from = ball.x;
      ball.x += ball.vx;
      ball.mass += sweepColumns(cap.levels, columnAt(from, rect.width), columnAt(ball.x + dir * r, rect.width));
      ball.angle += ball.vx / r;
      cap.touchedAt = now;
    } else {
      ball.vx = 0;
    }
  }

  if (ball.x > rect.width + r * 0.3 || ball.x < -r * 0.3) {
    const dir = ball.x > 0 ? 1 : -1;
    drops.push({
      x: rect.left + ball.x,
      y: rect.top - r + 1,
      vx: dir * Math.max(1, Math.abs(ball.vx) * 0.6),
      vy: -0.6,
      r,
      angle: ball.angle,
      age: 0,
      mass: ball.mass,
    });
    cap.ball = null;
    cap.touchedAt = now;
  }
};

/** Total snow on the button, ball included; empties it (used when the button is tapped). */
export const takeAllSnow = (cap: Cap, now: number): number => {
  const total = cap.levels.reduce((sum, l) => sum + l, 0) + (cap.ball?.mass ?? 0);
  cap.levels.fill(0);
  cap.ball = null;
  cap.touchedAt = now;
  return total;
};

/** The soft, lumpy pile along the button's top edge. */
export const drawCap = (ctx: CanvasRenderingContext2D, rect: DOMRect, cap: Cap) => {
  const maxH = capHeight(rect);
  const base = rect.top + 1.5;
  const heights = cap.levels.map((l, i) => maxH * cap.bumps[i] * easeOut(l));
  if (heights.every((v) => v < 0.5)) return;

  ctx.beginPath();
  ctx.moveTo(rect.left + columnX(0, rect.width) - 2, base);
  let px = rect.left + columnX(0, rect.width);
  let py = base - heights[0];
  ctx.lineTo(px, py);
  for (let i = 1; i < COLUMNS; i++) {
    const x = rect.left + columnX(i, rect.width);
    const y = base - heights[i];
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    px = x;
    py = y;
  }
  ctx.lineTo(px, py);
  ctx.lineTo(px + 2, base);
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.shadowColor = "rgba(120, 150, 190, 0.45)";
  ctx.shadowBlur = 3;
  ctx.fill();
  ctx.shadowBlur = 0;
};

/** A round snowball with a soft shade and a mark that turns so you can see it rolling. */
export const drawBall = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, angle: number) => {
  const shade = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  shade.addColorStop(0, "rgba(255, 255, 255, 1)");
  shade.addColorStop(0.7, "rgba(244, 248, 252, 1)");
  shade.addColorStop(1, "rgba(212, 225, 240, 1)");
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = shade;
  ctx.shadowColor = "rgba(100, 130, 170, 0.5)";
  ctx.shadowBlur = 4;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(150, 172, 200, 0.55)";
  ctx.lineWidth = Math.max(0.8, r * 0.12);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.6, angle, angle + 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.35, angle + Math.PI, angle + Math.PI + 0.9);
  ctx.stroke();
};
