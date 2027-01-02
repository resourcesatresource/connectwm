import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const BURST_EVENT = "connectwm:newyear-burst";
const DRIFT_BINS = 72;
const MAX_DRIFT_HEIGHT = 11;
const INITIAL_DRIFT_BASE = 3.2;

type Mote = {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  sway: number;
  alpha: number;
  tintIndex: number;
};

type SnowPuff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
};

type ConfettiPiece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  tilt: number;
  vtilt: number;
  color: string;
  shape: "rect" | "circle" | "ribbon";
  life: number;
  maxLife: number;
};

type BurstDetail = {
  x?: number;
  y?: number;
  reduceSnow?: boolean;
};

const LIGHT_SNOW_MOTES = ["#6b88a8", "#84a2c0", "#5f7d9e", "#9db6cf"];
const DARK_SNOW_MOTES = ["#cbd5e1", "#e2e8f0", "#f1f5f9", "#ffffff"];
const LIGHT_SNOW_BURST = ["#6b88a8", "#90acc8", "#c2d4e6", "#ffffff"];
const DARK_SNOW_BURST = ["#ffffff", "#e8eef5", "#cbd5e1", "#f8fafc"];
const CONFETTI_PALETTE = [
  "#c8a96a",
  "#e6cfa0",
  "#94a3b8",
  "#e2e8f0",
  "#5f9e8f",
  "#d98f7a",
  "#ffffff",
];

function isDarkMode(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function prefersReducedMotion(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function seedDrift(): Float32Array {
  const drift = new Float32Array(DRIFT_BINS);
  for (let i = 0; i < DRIFT_BINS; i++) {
    const t = i / (DRIFT_BINS - 1);
    const wave =
      Math.sin(t * Math.PI * 3.1 + 0.5) * 1.1 +
      Math.sin(t * Math.PI * 7.2 + 1.4) * 0.45;
    drift[i] = Math.max(
      1.2,
      Math.min(MAX_DRIFT_HEIGHT, INITIAL_DRIFT_BASE + wave)
    );
  }
  return drift;
}

function smoothDrift(drift: Float32Array, passes = 1) {
  for (let p = 0; p < passes; p++) {
    const prev = drift.slice();
    for (let i = 1; i < DRIFT_BINS - 1; i++) {
      drift[i] = prev[i - 1] * 0.16 + prev[i] * 0.68 + prev[i + 1] * 0.16;
    }
    drift[0] = prev[0] * 0.8 + prev[1] * 0.2;
    drift[DRIFT_BINS - 1] =
      prev[DRIFT_BINS - 1] * 0.8 + prev[DRIFT_BINS - 2] * 0.2;
  }
}

function drawDriftPath(
  ctx: CanvasRenderingContext2D,
  drift: Float32Array,
  width: number,
  height: number,
  scaleY = 1,
  offsetY = 0
) {
  ctx.beginPath();
  ctx.moveTo(0, height);
  const stepX = width / (DRIFT_BINS - 1);
  ctx.lineTo(0, height - drift[0] * scaleY + offsetY);
  for (let i = 1; i < DRIFT_BINS - 1; i++) {
    const xCurr = i * stepX;
    const yCurr = height - drift[i] * scaleY + offsetY;
    const xNext = (i + 1) * stepX;
    const yNext = height - drift[i + 1] * scaleY + offsetY;
    ctx.quadraticCurveTo(
      xCurr,
      yCurr,
      (xCurr + xNext) * 0.5,
      (yCurr + yNext) * 0.5
    );
  }
  ctx.lineTo(width, height - drift[DRIFT_BINS - 1] * scaleY + offsetY);
  ctx.lineTo(width, height);
  ctx.closePath();
}

function drawDriftCrest(
  ctx: CanvasRenderingContext2D,
  drift: Float32Array,
  width: number,
  height: number
) {
  ctx.beginPath();
  const stepX = width / (DRIFT_BINS - 1);
  ctx.moveTo(0, height - drift[0]);
  for (let i = 1; i < DRIFT_BINS - 1; i++) {
    const xCurr = i * stepX;
    const yCurr = height - drift[i];
    const xNext = (i + 1) * stepX;
    const yNext = height - drift[i + 1];
    ctx.quadraticCurveTo(
      xCurr,
      yCurr,
      (xCurr + xNext) * 0.5,
      (yCurr + yNext) * 0.5
    );
  }
  ctx.lineTo(width, height - drift[DRIFT_BINS - 1]);
  ctx.stroke();
}

export function triggerNewYearBurst(
  originX?: number,
  originY?: number,
  options?: { reduceSnow?: boolean }
) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<BurstDetail>(BURST_EVENT, {
      detail: {
        x: originX,
        y: originY,
        reduceSnow: options?.reduceSnow ?? true,
      },
    })
  );
}

export function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest("a, button, input, select, textarea, [role='menuitem']")
  );
}

export const NewYearAmbient: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    const context = ctx;

    const reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let raf = 0;
    let motes: Mote[] = [];
    let puffs: SnowPuff[] = [];
    const drift = seedDrift();

    const makeMote = (randomY: boolean): Mote => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -4,
        r: 0.8 + depth * 1.35,
        vy: 0.16 + depth * 0.28,
        vx: (Math.random() - 0.5) * 0.16,
        phase: Math.random() * Math.PI * 2,
        sway: 0.08 + depth * 0.16,
        alpha: 0.28 + depth * 0.42,
        tintIndex: Math.floor(Math.random() * 4),
      };
    };

    const depositAt = (x: number, amount: number) => {
      const normalized = Math.max(0, Math.min(1, x / Math.max(1, width)));
      const center = Math.round(normalized * (DRIFT_BINS - 1));
      const radius = 3;
      for (let offset = -radius; offset <= radius; offset++) {
        const idx = center + offset;
        if (idx < 0 || idx >= DRIFT_BINS) continue;
        const falloff = Math.cos((offset / (radius + 1)) * (Math.PI / 2));
        drift[idx] = Math.min(MAX_DRIFT_HEIGHT, drift[idx] + amount * falloff);
      }
      smoothDrift(drift, 1);
    };

    const scoopAt = (x: number): number => {
      const normalized = Math.max(0, Math.min(1, x / Math.max(1, width)));
      const center = Math.round(normalized * (DRIFT_BINS - 1));
      const radius = 8;
      let scooped = 0;
      for (let offset = -radius; offset <= radius; offset++) {
        const idx = center + offset;
        if (idx < 0 || idx >= DRIFT_BINS) continue;
        const falloff = Math.pow(
          Math.cos((offset / (radius + 1)) * (Math.PI / 2)),
          1.4
        );
        const remove = drift[idx] * 0.78 * falloff;
        drift[idx] = Math.max(0.25, drift[idx] - remove);
        scooped += remove;
      }
      smoothDrift(drift, 1);
      return scooped;
    };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect?.width ?? window.innerWidth));
      height = Math.max(1, Math.floor(rect?.height ?? 60));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(30, Math.max(18, Math.floor(width / 42)));
      if (motes.length === 0) {
        motes = Array.from({ length: count }, () => makeMote(true));
      } else if (motes.length < count) {
        while (motes.length < count) motes.push(makeMote(true));
      } else {
        motes.length = count;
      }
    };

    const spawnBurst = (event: Event) => {
      if (reduced) return;
      const rect = canvas.getBoundingClientRect();
      const detail = (event as CustomEvent<BurstDetail>).detail;
      const cx =
        typeof detail?.x === "number"
          ? Math.max(16, Math.min(width - 16, detail.x - rect.left))
          : width * 0.5;
      const scooped = detail?.reduceSnow === false ? 0 : scoopAt(cx);
      const binIdx = Math.max(
        0,
        Math.min(
          DRIFT_BINS - 1,
          Math.round((cx / Math.max(1, width)) * (DRIFT_BINS - 1))
        )
      );
      const cy = Math.max(
        height - drift[binIdx] - 2,
        height - MAX_DRIFT_HEIGHT - 4
      );

      const count = Math.min(
        34,
        Math.max(16, Math.round(16 + scooped * 0.8))
      );

      const dark = isDarkMode();
      const burstPalette = dark ? DARK_SNOW_BURST : LIGHT_SNOW_BURST;

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.12 - Math.random() * Math.PI * 0.76;
        const speed = 1.1 + Math.random() * 2.5;
        const maxLife = 34 + Math.random() * 24;
        puffs.push({
          x: cx + (Math.random() - 0.5) * 26,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.45,
          r: 1.2 + Math.random() * 2,
          life: maxLife,
          maxLife,
          color: burstPalette[i % burstPalette.length],
        });
      }
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      const dark = isDarkMode();
      const palette = dark ? DARK_SNOW_MOTES : LIGHT_SNOW_MOTES;
      const t = time * 0.0009;

      for (const m of motes) {
        if (!reduced) {
          m.y += m.vy;
          m.x += m.vx + Math.sin(t + m.phase) * m.sway;
          const bin = Math.max(
            0,
            Math.min(
              DRIFT_BINS - 1,
              Math.round((m.x / Math.max(1, width)) * (DRIFT_BINS - 1))
            )
          );
          if (m.y >= height - drift[bin] + 0.5) {
            depositAt(m.x, m.r * 0.22);
            m.y = -4;
            m.x = Math.random() * width;
          }
          if (m.x > width + 6) m.x = -6;
          if (m.x < -6) m.x = width + 6;
        }
        const twinkle = reduced ? 1 : 0.78 + Math.sin(t * 2 + m.phase) * 0.22;
        context.globalAlpha = (dark ? m.alpha * 0.85 : Math.min(0.95, m.alpha + 0.28)) * twinkle;
        context.fillStyle = palette[m.tintIndex % palette.length];
        context.beginPath();
        context.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        context.fill();
        if (!dark && m.r > 1.3) {
          context.globalAlpha = Math.min(0.95, m.alpha + 0.35) * twinkle;
          context.fillStyle = "#ffffff";
          context.beginPath();
          context.arc(m.x, m.y, m.r * 0.52, 0, Math.PI * 2);
          context.fill();
        }
      }

      // Deposited snow drift
      context.globalAlpha = 1;
      drawDriftPath(context, drift, width, height, 1.24, -0.6);
      context.fillStyle = dark
        ? "rgba(218, 228, 240, 0.14)"
        : "rgba(130, 158, 190, 0.34)";
      context.fill();

      drawDriftPath(context, drift, width, height, 1, 0);
      context.fillStyle = dark
        ? "rgba(242, 246, 252, 0.34)"
        : "rgba(255, 255, 255, 0.96)";
      context.fill();

      drawDriftCrest(context, drift, width, height);
      context.strokeStyle = dark
        ? "rgba(248, 250, 252, 0.32)"
        : "rgba(107, 136, 168, 0.45)";
      context.lineWidth = 1;
      context.stroke();

      if (puffs.length > 0) {
        puffs = puffs.filter((p) => {
          p.life -= 1;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.055;
          p.vx *= 0.97;
          const progress = Math.max(0, p.life / p.maxLife);
          context.globalAlpha = progress * 0.92;
          context.fillStyle = p.color;
          context.beginPath();
          context.arc(p.x, p.y, p.r * 0.82, 0, Math.PI * 2);
          context.fill();
          return p.life > 0;
        });
      }

      context.globalAlpha = 1;
      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    resize();
    draw(0);
    window.addEventListener("resize", resize);
    window.addEventListener(BURST_EVENT, spawnBurst);

    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        if (reduced) draw(0);
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener(BURST_EVENT, spawnBurst);
      observer?.disconnect();
    };
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};

const FullScreenCelebration: React.FC<{
  year: number;
  burstKey: number;
  onComplete: () => void;
}> = ({ year, burstKey, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const dismissTimer = window.setTimeout(onComplete, 4200);
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion()) {
      return () => window.clearTimeout(dismissTimer);
    }

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) {
      return () => window.clearTimeout(dismissTimer);
    }
    const context = ctx;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pieces: ConfettiPiece[] = [];
    const spawn = (
      ox: number,
      oy: number,
      angleBase: number,
      spread: number,
      count: number
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = angleBase + (Math.random() - 0.5) * spread;
        const speed = 8 + Math.random() * 12;
        const maxLife = 135 + Math.random() * 60;
        const roll = i % 5;
        pieces.push({
          x: ox + (Math.random() - 0.5) * 28,
          y: oy + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: roll === 4 ? 14 + Math.random() * 8 : 7 + Math.random() * 5,
          h: roll === 4 ? 3.5 : 4.5 + Math.random() * 4.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.24,
          tilt: Math.random() * Math.PI * 2,
          vtilt: 0.08 + Math.random() * 0.14,
          color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length],
          shape: roll === 3 ? "circle" : roll === 4 ? "ribbon" : "rect",
          life: maxLife,
          maxLife,
        });
      }
    };

    // Full-screen cannons blooming around the centered greeting card
    spawn(width * 0.14, height * 0.62, -Math.PI * 0.34, 0.72, 46);
    spawn(width * 0.86, height * 0.62, -Math.PI * 0.66, 0.72, 46);
    spawn(width * 0.5, height * 0.56, -Math.PI * 0.5, 1.35, 50);

    let raf = 0;
    const tick = () => {
      context.clearRect(0, 0, width, height);
      let alive = 0;
      for (const p of pieces) {
        if (p.life <= 0) continue;
        p.life -= 1;
        p.vy += 0.25;
        p.vx *= 0.986;
        p.vy *= 0.986;
        p.x += p.vx + Math.sin(p.tilt) * 0.9;
        p.y += p.vy;
        p.rot += p.vrot;
        p.tilt += p.vtilt;
        if (p.y > height + 40) {
          p.life = 0;
          continue;
        }
        alive++;
        const alpha = Math.min(1, p.life / (p.maxLife * 0.35));
        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.rot);
        context.scale(1, Math.cos(p.tilt));
        context.globalAlpha = alpha;
        context.fillStyle = p.color;
        if (p.shape === "circle") {
          context.beginPath();
          context.arc(0, 0, p.w * 0.38, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        context.restore();
      }
      context.globalAlpha = 1;
      if (alive > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(dismissTimer);
      cancelAnimationFrame(raf);
    };
  }, [burstKey, onComplete]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-[9998] h-screen w-screen"
        aria-hidden="true"
      />
      <div
        role="status"
        aria-live="polite"
        onClick={onComplete}
        className="ny-greeting-toast fixed left-1/2 top-1/2 z-[9999] w-[min(92vw,410px)] -translate-x-1/2 -translate-y-1/2 cursor-pointer"
        title="Click to dismiss"
      >
        <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card/95 p-4 text-card-foreground shadow-2xl backdrop-blur-xl">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-8 -top-10 h-28 w-40 rounded-full bg-[radial-gradient(circle,_hsl(var(--primary)/0.16),_transparent_70%)]"
          />
          <div className="relative flex items-start gap-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-primary text-primary-foreground shadow-sm">
              <img
                src={`${process.env.PUBLIC_URL}/icons/favicon.jpg`}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                ConnectWM · {year}
              </p>
              <p className="mt-0.5 text-lg font-semibold leading-snug tracking-tight text-foreground">
                Happy New Year, {year}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Here&apos;s to new connections, shared links, and everything
                you&apos;ll build next.
              </p>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="ny-toast-progress mt-3.5 h-[2px] w-full overflow-hidden rounded-full bg-border/60"
          >
            <div className="ny-toast-progress-bar h-full w-full origin-left rounded-full bg-primary/70" />
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

export const NewYearPill: React.FC<{ year: number }> = ({ year }) => {
  const [celebrationKey, setCelebrationKey] = useState(0);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    triggerNewYearBurst(
      event.clientX || rect.left + rect.width / 2,
      event.clientY || rect.top + rect.height / 2,
      { reduceSnow: true }
    );
    setCelebrationKey((k) => k + 1);
  };

  const handleComplete = React.useCallback(() => {
    setCelebrationKey(0);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Happy New Year ${year}. Click to celebrate.`}
        title={`Happy New Year ${year}`}
        className="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-border/80 bg-background/60 px-3 text-xs font-medium tabular-nums tracking-[0.06em] text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted/60 hover:text-foreground active:scale-[0.98] motion-reduce:transition-none"
      >
        {year}
      </button>
      {celebrationKey > 0 && (
        <FullScreenCelebration
          key={celebrationKey}
          year={year}
          burstKey={celebrationKey}
          onComplete={handleComplete}
        />
      )}
    </>
  );
};
