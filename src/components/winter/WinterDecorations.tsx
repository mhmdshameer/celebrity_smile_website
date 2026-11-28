import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { WinterBanner } from "./WinterBanner";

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
    let frame = 0;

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
      draw();
      frame = requestAnimationFrame(tick);
    };

    // Pause while the tab is hidden so phones don't burn battery
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!still && document.visibilityState === "visible") frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (!still) frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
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
