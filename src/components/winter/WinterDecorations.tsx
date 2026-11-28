import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { WinterBanner } from "./WinterBanner";
import { findSnowCapTargets, visibleOpacity } from "./snowCaps";
import {
  ballMaxRadius,
  drawBall,
  drawCap,
  makeCap,
  pushCap,
  stepCap,
  takeAllSnow,
  SWEEP_ZONE_ABOVE,
  type Cap,
  type Drop,
} from "./snowball";
import { ballRadius } from "./snowSweep";
import { repelForce } from "./snowRepel";
import { makeCrystalSprite, makeSoftSprite, type Sprite } from "./snowSprites";

// Seasonal winter layer: switched on with one line in App.tsx, removed the same way in spring.

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const HIDDEN_ON = ["/admin", "/signin"];

interface Flake {
  x: number;
  y: number;
  /** Drawn width in px */
  size: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
  rotation: number;
  spin: number;
  sprite: Sprite;
  /** Extra speed from being pushed away by the mouse; fades back to 0 */
  vx: number;
  vy: number;
}

interface Debris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION_QUERY).matches;

interface Sprites {
  soft: Sprite[];
  crystal: Sprite[];
}

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/**
 * One flake at a random depth: far flakes are tiny, faint and slow; near ones are bigger,
 * brighter and faster, and some of the nearest are proper six-armed crystals that turn as they fall.
 */
const makeFlake = (w: number, h: number, anywhere: boolean, sprites: Sprites): Flake => {
  const depth = Math.random() ** 1.6; // more far-away flakes than close ones
  const crystal = depth > 0.6 && Math.random() < 0.55;
  const size = crystal ? 11 + Math.random() * 11 : 4 + depth * 13;
  return {
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -size,
    size,
    speed: crystal ? 0.55 + Math.random() * 0.45 : 0.18 + depth * 0.75,
    drift: 0.2 + depth * 0.8,
    phase: Math.random() * Math.PI * 2,
    alpha: crystal ? 0.8 + Math.random() * 0.2 : 0.35 + depth * 0.55,
    rotation: Math.random() * Math.PI,
    spin: crystal ? (Math.random() - 0.5) * 0.02 : 0,
    sprite: crystal ? pick(sprites.crystal) : pick(sprites.soft),
    vx: 0,
    vy: 0,
  };
};

const Snow = ({ still }: { still: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Mostly white, a few with a whisper of the brand pink
    const soft = ["255, 255, 255", "255, 255, 255", "255, 255, 255", "253, 214, 238"]
      .map(makeSoftSprite)
      .filter((s): s is Sprite => s !== null);
    const crystal = [0, 1, 2].map(makeCrystalSprite).filter((s): s is Sprite => s !== null);
    if (soft.length === 0 || crystal.length === 0) return;
    const sprites: Sprites = { soft, crystal };

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let debris: Debris[] = [];
    let drops: Drop[] = [];
    let lastTick = performance.now();
    let frame = 0;
    const caps = new Map<HTMLElement, Cap>();
    const misses = new Map<HTMLElement, number>();

    // Pick up pink buttons as pages change; new ones start with no snow and let it build up.
    // A button's snow only goes when it is swept or tapped off: hovering or pressing changes
    // its pink for a moment, so it keeps its pile then, and has to miss two checks in a row
    // (or leave the page) before the pile is dropped.
    const refreshTargets = () => {
      const targets = findSnowCapTargets();
      const now = performance.now();
      for (const el of targets) {
        if (!caps.has(el)) caps.set(el, makeCap(now));
        misses.delete(el);
      }
      for (const el of caps.keys()) {
        if (targets.includes(el)) continue;
        if (el.isConnected && el.matches(":hover, :active, :focus-visible")) continue;
        const missed = (misses.get(el) ?? 0) + 1;
        if (el.isConnected && missed < 2) {
          misses.set(el, missed);
        } else {
          caps.delete(el);
          misses.delete(el);
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        ctx.globalAlpha = f.alpha;
        if (f.spin === 0) {
          ctx.drawImage(f.sprite, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
        } else {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rotation);
          ctx.drawImage(f.sprite, -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      if (still) return;

      for (const [el, cap] of caps) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.bottom < 0 || rect.top > h) continue;
        // Buttons that are faded out (e.g. only shown on hover) carry their snow out with them
        const opacity = visibleOpacity(el);
        if (opacity < 0.02) continue;
        ctx.globalAlpha = opacity;
        drawCap(ctx, rect, cap);
        if (cap.ball) {
          const r = ballRadius(cap.ball.mass, ballMaxRadius(rect));
          drawBall(ctx, rect.left + cap.ball.x, rect.top - r + 1.5, r, cap.ball.angle);
        }
        ctx.globalAlpha = 1;
      }
      for (const d of drops) drawBall(ctx, d.x, d.y, d.r, d.angle);
      for (const d of debris) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${d.alpha})`;
        ctx.fill();
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = still ? 14 : w < 768 ? 20 : 45;
      // Still mode keeps a few flakes resting near the top instead of falling
      flakes = Array.from({ length: count }, () => makeFlake(w, still ? h * 0.25 : h, true, sprites));
      draw();
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(now - lastTick, 50);
      lastTick = now;
      for (const [el, cap] of caps) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0) stepCap(cap, rect, dt, now, drops);
      }
      // Balls that tipped off a button fall, then burst into a puff of snow
      for (const d of drops) {
        d.vy += 0.35;
        d.x += d.vx;
        d.y += d.vy;
        d.angle += d.vx / d.r;
        d.age += 1;
        if (d.age > 30) burst(d.x, d.y, Math.min(40, 6 + Math.round(d.mass * 2)), d.r);
      }
      drops = drops.filter((d) => d.age <= 30 && d.y < h + 30);
      for (const f of flakes) {
        if (pointer) {
          const { ax, ay } = repelForce(f.x, f.y, pointer.x, pointer.y);
          f.vx += ax;
          f.vy += ay;
        }
        f.vx *= 0.92;
        f.vy *= 0.92;
        f.phase += 0.01;
        f.y += f.speed + f.vy;
        f.x += Math.sin(f.phase) * f.drift * 0.5 + f.vx;
        f.rotation += f.spin + f.vx * 0.01;
        if (f.y > h + f.size) Object.assign(f, makeFlake(w, h, false, sprites));
        if (f.x > w + f.size) f.x = -f.size;
        if (f.x < -f.size) f.x = w + f.size;
      }
      for (const d of debris) {
        d.vy += 0.12;
        d.x += d.vx;
        d.y += d.vy;
        d.alpha -= 0.008;
      }
      debris = debris.filter((d) => d.alpha > 0 && d.y < h + 10);
      draw();
      frame = requestAnimationFrame(tick);
    };

    const burst = (x: number, y: number, count: number, spread: number) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 0.8 + Math.random() * 2.2;
        debris.push({
          x: x + Math.cos(a) * spread * 0.5,
          y: y + Math.sin(a) * spread * 0.5,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 1.2,
          r: 0.8 + Math.random() * 2,
          alpha: 0.95,
        });
      }
    };

    // Where the mouse is, so nearby flakes can drift out of its way and snow can be swept
    let pointer: { x: number; y: number } | null = null;
    const onPointerMove = (event: PointerEvent) => {
      const prev = pointer;
      pointer = { x: event.clientX, y: event.clientY };
      if (!prev || prev.x === pointer.x) return;
      const now = performance.now();
      for (const [el, cap] of caps) {
        const rect = el.getBoundingClientRect();
        const inZone = (p: { x: number; y: number }) =>
          p.x >= rect.left &&
          p.x <= rect.right &&
          p.y >= rect.top - SWEEP_ZONE_ABOVE &&
          p.y <= rect.bottom;
        // Only a slide that starts and stays over the button sweeps; arriving from elsewhere doesn't
        if (!inZone(prev) || !inZone(pointer) || visibleOpacity(el) < 0.5) continue;
        pushCap(cap, rect, prev.x - rect.left, pointer.x - rect.left, now);
      }
    };
    const onPointerLeave = () => {
      pointer = null;
    };

    // Tapping a snowy button knocks its snow off as a little shower, then it builds up again
    const onPointerDown = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest("button, a");
      const cap = el && caps.get(el as HTMLElement);
      if (!cap || visibleOpacity(el as HTMLElement) < 0.5) return;
      const rect = (el as HTMLElement).getBoundingClientRect();
      const total = takeAllSnow(cap, performance.now());
      const pieces = Math.round(Math.min(40, rect.width / 4, total * 2));
      for (let i = 0; i < pieces; i++) {
        debris.push({
          x: rect.left + Math.random() * rect.width,
          y: rect.top - Math.random() * 8,
          vx: (Math.random() - 0.5) * 2.4,
          vy: -1.5 - Math.random() * 2,
          r: 1 + Math.random() * 2.2,
          alpha: 0.95,
        });
      }
    };

    // Pause while the tab is hidden so phones don't burn battery
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!still && document.visibilityState === "visible") frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    let refreshTimer = 0;
    if (!still) {
      refreshTargets();
      refreshTimer = window.setInterval(refreshTargets, 1500);
      document.addEventListener("pointerdown", onPointerDown, true);
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave);
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(refreshTimer);
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [still]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="winter-snow"
      data-mode={still ? "still" : "falling"}
      aria-hidden
      className="fixed inset-0 z-40 h-screen w-screen"
      style={{ pointerEvents: "none" }}
    />
  );
};

const WinterDecorations = () => {
  const location = useLocation();
  const [still, setStill] = useState(prefersReducedMotion);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = () => setStill(query.matches);
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);

  if (HIDDEN_ON.some((path) => location.pathname.startsWith(path))) return null;

  return (
    <>
      <WinterBanner />
      {/* Frosty glow along the top edge, behind the menu */}
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 z-30 h-40 bg-gradient-to-b from-sky-100/50 via-white/10 to-transparent dark:from-sky-300/10"
        style={{ pointerEvents: "none" }}
      />
      <Snow still={still} />
    </>
  );
};

export default WinterDecorations;
