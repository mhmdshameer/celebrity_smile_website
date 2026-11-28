import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { WinterBanner } from "./WinterBanner";
import { capFill, findSnowCapTargets } from "./snowCaps";

// Seasonal winter layer: switched on with one line in App.tsx, removed the same way in spring.

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const HIDDEN_ON = ["/admin", "/signin"];

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
  tint: string;
}

interface Cap {
  startedAt: number;
  /** Relative bump heights along the top edge, fixed per button so the pile keeps its shape */
  bumps: number[];
}

interface Debris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

const CAP_MAX_HEIGHT = 9;
const REGROW_DELAY_MS = 800;

const makeCap = (startedAt: number): Cap => ({
  startedAt,
  bumps: Array.from({ length: 9 }, () => 0.55 + Math.random() * 0.45),
});

/** A soft, lumpy pile of snow resting on the top edge of a button. */
const drawCap = (ctx: CanvasRenderingContext2D, rect: DOMRect, cap: Cap, fill: number) => {
  const height = Math.min(CAP_MAX_HEIGHT, rect.height * 0.35) * fill;
  if (height < 0.5) return;
  const inset = Math.min(6, rect.width * 0.08);
  const left = rect.left + inset;
  const right = rect.right - inset;
  const base = rect.top + 1.5;
  const step = (right - left) / (cap.bumps.length - 1);

  ctx.beginPath();
  ctx.moveTo(left - 2, base);
  cap.bumps.forEach((bump, i) => {
    const x = left + i * step;
    const y = base - height * bump;
    if (i === 0) ctx.lineTo(x, y);
    else ctx.quadraticCurveTo(x - step / 2, base - height * ((bump + cap.bumps[i - 1]) / 2 + 0.15), x, y);
  });
  ctx.lineTo(right + 2, base);
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.shadowColor = "rgba(120, 150, 190, 0.45)";
  ctx.shadowBlur = 3;
  ctx.fill();
};

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION_QUERY).matches;

const makeFlake = (w: number, h: number, anywhere: boolean): Flake => ({
  x: Math.random() * w,
  y: anywhere ? Math.random() * h : -10,
  r: 1 + Math.random() * 2.4,
  speed: 0.25 + Math.random() * 0.55,
  drift: 0.3 + Math.random() * 0.6,
  phase: Math.random() * Math.PI * 2,
  alpha: 0.45 + Math.random() * 0.45,
  // Mostly white, a few with a whisper of the brand pink
  tint: Math.random() < 0.2 ? "253, 205, 235" : "255, 255, 255",
});

const Snow = ({ still }: { still: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let debris: Debris[] = [];
    let frame = 0;
    const caps = new Map<HTMLElement, Cap>();

    // Pick up pink buttons as pages change; new ones start with no snow and let it build up
    const refreshTargets = () => {
      const targets = findSnowCapTargets();
      const now = performance.now();
      for (const el of targets) if (!caps.has(el)) caps.set(el, makeCap(now));
      for (const el of caps.keys()) if (!targets.includes(el)) caps.delete(el);
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${f.tint}, ${f.alpha})`;
        ctx.shadowColor = "rgba(150, 180, 210, 0.6)";
        ctx.shadowBlur = 2;
        ctx.fill();
      }
      if (still) return;

      const now = performance.now();
      for (const [el, cap] of caps) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.bottom < 0 || rect.top > h) continue;
        drawCap(ctx, rect, cap, capFill(cap.startedAt, now));
      }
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
      flakes = Array.from({ length: count }, () => makeFlake(w, still ? h * 0.25 : h, true));
      draw();
    };

    const tick = () => {
      for (const f of flakes) {
        f.phase += 0.01;
        f.y += f.speed;
        f.x += Math.sin(f.phase) * f.drift * 0.5;
        if (f.y > h + 10) Object.assign(f, makeFlake(w, h, false));
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;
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

    // Tapping a snowy button knocks its snow off as a little shower, then it builds up again
    const onPointerDown = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest("button, a");
      const cap = el && caps.get(el as HTMLElement);
      if (!cap) return;
      const now = performance.now();
      const fill = capFill(cap.startedAt, now);
      const rect = (el as HTMLElement).getBoundingClientRect();
      const pieces = Math.round(fill * Math.min(40, rect.width / 4));
      for (let i = 0; i < pieces; i++) {
        debris.push({
          x: rect.left + Math.random() * rect.width,
          y: rect.top - Math.random() * CAP_MAX_HEIGHT * fill,
          vx: (Math.random() - 0.5) * 2.4,
          vy: -1.5 - Math.random() * 2,
          r: 1 + Math.random() * 2.2,
          alpha: 0.95,
        });
      }
      cap.startedAt = now + REGROW_DELAY_MS;
      cap.bumps = makeCap(0).bumps;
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
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(refreshTimer);
      document.removeEventListener("pointerdown", onPointerDown, true);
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
