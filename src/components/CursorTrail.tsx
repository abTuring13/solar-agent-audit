import { useEffect, useRef } from "react";

// Premium, subtle cursor trail: a soft electric/amber radial glow that follows
// the cursor like a flashlight over the dark canvas, plus faint 1–2px "data node"
// dots that fade and shrink over ~400ms. Fixed, full-viewport, pointer-events:none,
// painted behind the app content. No-ops on touch devices and reduced-motion.
interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  hue: "electric" | "amber";
  r: number;
}

const ELECTRIC = "91, 140, 255";
const AMBER = "245, 158, 11";
const LIFE = 420; // ms

export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia?.("(pointer: fine)").matches;
    if (reduce || !fine) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const nodes: Node[] = [];
    const glow = { x: -999, y: -999, tx: -999, ty: -999, active: false };
    let lastSpawn = 0;
    let toggle = false;

    const onMove = (e: MouseEvent) => {
      glow.tx = e.clientX;
      glow.ty = e.clientY;
      glow.active = true;
      const now = performance.now();
      if (now - lastSpawn > 16 && nodes.length < 90) {
        lastSpawn = now;
        toggle = !toggle;
        nodes.push({
          x: e.clientX + (Math.random() - 0.5) * 6,
          y: e.clientY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          born: now,
          hue: toggle ? "electric" : "amber",
          r: 0.8 + Math.random() * 1.2,
        });
      }
    };
    const onLeave = () => { glow.active = false; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseout", onLeave);

    let raf = 0;
    const tick = () => {
      const now = performance.now();
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // flashlight glow eased toward cursor
      if (glow.x < -500) { glow.x = glow.tx; glow.y = glow.ty; }
      glow.x += (glow.tx - glow.x) * 0.18;
      glow.y += (glow.ty - glow.y) * 0.18;
      if (glow.active) {
        const g = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, 180);
        g.addColorStop(0, `rgba(${ELECTRIC}, 0.06)`);
        g.addColorStop(0.5, `rgba(${ELECTRIC}, 0.025)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(glow.x - 180, glow.y - 180, 360, 360);
      }

      // data-node dots
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        const age = now - n.born;
        if (age >= LIFE) { nodes.splice(i, 1); continue; }
        const t = age / LIFE;
        const alpha = (1 - t) * 0.7;
        const scale = 1 - t * 0.6;
        n.x += n.vx;
        n.y += n.vy;
        const rgb = n.hue === "electric" ? ELECTRIC : AMBER;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
        ctx.shadowColor = `rgba(${rgb}, ${alpha})`;
        ctx.shadowBlur = 4;
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseout", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
      style={{ mixBlendMode: "screen" }}
    />
  );
}
