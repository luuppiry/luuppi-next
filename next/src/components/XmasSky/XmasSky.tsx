'use client';

import { useTheme } from '@/providers/ThemeProvider';
import { useEffect, useRef, useState } from 'react';
import ReactSnowfall from 'react-snowfall';
import { ShootingStars } from './ShootingStars';

import styles from './XmasSky.module.css';

const DESKTOP_SCALE = 0.5;
const MOBILE_SCALE = 0.75;
const MOBILE_BREAKPOINT = 700;
const MOBILE_FRAME_MS = 1000 / 30;
const COL = 1;
const SPRITE_H = 256;

// Reference desktop size used to keep star density consistent.
const REF_AREA = 1280 * 720;

const CURTAINS = [
  { base: 0.28, hue: 0, speed: 1, amp: 0.07, height: 0.42, alpha: 0.95 },
  { base: 0.36, hue: 22, speed: 0.7, amp: 0.09, height: 0.34, alpha: 0.7 },
  { base: 0.21, hue: -25, speed: 1.35, amp: 0.06, height: 0.3, alpha: 0.65 },
];

const MOBILE_CURTAINS = CURTAINS.map((c) => ({
  ...c,
  amp: c.amp * 0.8,
  height: c.height * 0.6,
  alpha: c.alpha * 0.8,
}));

type SkyStar = {
  x: number;
  y: number;
  r: number;
  a: number;
  speed: number;
  phase: number;
  bright: boolean;
};

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Deterministic star field so positions are stable across resizes. */
function buildStars(w: number, h: number, scale: number): SkyStar[] {
  let seed = 12345;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Canvas pixels per "half-res unit", keeps star size constant in CSS px.
  const px = scale / DESKTOP_SCALE;
  // Fewer stars on small screens so they don't look crowded.
  const density = Math.min(1, (w * h) / (scale * scale) / REF_AREA);
  const count = Math.max(70, Math.round(180 * density));
  const brightCount = Math.max(10, Math.round(22 * density));

  const stars: SkyStar[] = [];

  for (let i = 0; i < count; i++) {
    stars.push({
      x: random() * w,
      y: random() * h * 0.85,
      r: (random() * 1.1 + 0.3) * px,
      a: random() * 0.5 + 0.35,
      speed: 0.8 + random() * 0.8,
      phase: i * 2.4,
      bright: false,
    });
  }

  for (let i = 0; i < brightCount; i++) {
    stars.push({
      x: random() * w,
      y: random() * h * 0.75,
      r: 1.1 * px,
      a: 0.8,
      speed: 1.2,
      phase: i * 3,
      bright: true,
    });
  }

  return stars;
}

/** Static part of the sky, rendered once per resize instead of every frame. */
function buildSkyBackground(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Deep midnight-blue gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#020617');
  sky.addColorStop(0.45, '#07152d');
  sky.addColorStop(1, '#101b35');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle atmospheric glow near the horizon.
  const glow = ctx.createRadialGradient(
    w * 0.5,
    h * 0.35,
    0,
    w * 0.5,
    h * 0.35,
    h * 0.8,
  );
  glow.addColorStop(0, 'rgba(25, 65, 100, 0.12)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  return c;
}

function drawStars(
  ctx: CanvasRenderingContext2D,
  stars: SkyStar[],
  t: number,
  scale: number,
) {
  const px = scale / DESKTOP_SCALE;

  for (const s of stars) {
    if (s.bright) {
      const twinkle = 0.65 + 0.35 * Math.sin(t * s.speed + s.phase);

      ctx.fillStyle = '#b9dcff';
      ctx.globalAlpha = twinkle * 0.16;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r + 3 * px, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = twinkle * s.a;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const twinkle = 0.7 + 0.3 * Math.sin(t * s.speed + s.phase);
      ctx.fillStyle = '#dcecff';
      ctx.globalAlpha = s.a * twinkle;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalAlpha = 1;
}

function makeSprite(hue: number) {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = SPRITE_H;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, SPRITE_H);
  grad.addColorStop(0, `hsla(${285 + hue}, 90%, 60%, 0)`);
  grad.addColorStop(0.3, `hsla(${280 + hue}, 90%, 62%, 0.18)`);
  grad.addColorStop(0.65, `hsla(${170 + hue}, 90%, 55%, 0.55)`);
  grad.addColorStop(0.9, `hsla(${140 + hue}, 100%, 66%, 0.95)`);
  grad.addColorStop(1, `hsla(${140 + hue}, 100%, 70%, 0.12)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 1, SPRITE_H);
  return c;
}

function AuroraCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const sprites = CURTAINS.map((c) => makeSprite(c.hue));

    let w = 0;
    let h = 0;
    let raf = 0;
    let lastCssW = 0;
    let lastCssH = 0;
    let lastFrame = 0;

    let isMobile = false;
    let scale = DESKTOP_SCALE;
    let curtains = CURTAINS;
    let bg: HTMLCanvasElement | null = null;
    let stars: SkyStar[] = [];

    // Frequency multipliers. All 1 on desktop; reduced on narrow screens so
    // the curtain edge isn't steeper per column than it is on desktop.
    let fe = 1; // edge waves
    let fp = 1; // bright patches
    let fr = 1; // ray striations

    const draw = (ms: number) => {
      if (!bg) return;
      const t = ms / 1000;

      // Night sky + stars.
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.drawImage(bg, 0, 0);
      drawStars(ctx, stars, t, scale);

      // Aurora on top, additive.
      ctx.globalCompositeOperation = 'lighter';

      curtains.forEach((c, k) => {
        const s = t * c.speed;
        const p = k * 2.1;
        for (let x = 0; x < w; x += COL) {
          const u = x / w;
          // Lower edge of the curtain: two waves moving in opposite directions.
          const y =
            h * (c.base + c.amp * Math.sin(u * 5 * fe + s * 0.5 + p)) +
            h * c.amp * 0.5 * Math.sin(u * 11 * fe - s * 0.8 + p * 2);
          // Bright patches that drift along the curtain.
          const wave =
            0.5 +
            0.5 *
              Math.sin(u * 7 * fp - s * 0.6 + p) *
              Math.sin(u * 3.3 * fp + s * 0.35);
          const intensity = Math.pow(wave, 1.6);
          // Fine vertical striations, plus a quick shimmer.
          const ray =
            0.65 + 0.35 * Math.sin(u * 160 * fr + Math.sin(u * 9 * fe + s) * 4);
          const flicker = 0.9 + 0.1 * Math.sin(s * 5 + u * 40);

          const alpha = c.alpha * intensity * ray * flicker;
          if (alpha < 0.02) continue;

          const height = h * c.height * (0.4 + 0.6 * intensity);
          ctx.globalAlpha = Math.min(alpha, 1);
          ctx.drawImage(
            sprites[k],
            0,
            0,
            1,
            SPRITE_H,
            x,
            y - height,
            COL,
            height,
          );
        }
      });

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (isMobile && ms - lastFrame < MOBILE_FRAME_MS) return;
      lastFrame = ms;
      draw(ms);
    };

    const resize = () => {
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;

      // Mobile browsers fire resize when the URL bar collapses. Ignore small
      // height-only changes so the sky doesn't rebuild and jump mid-scroll.
      if (
        w &&
        cssW <= MOBILE_BREAKPOINT &&
        Math.abs(cssW - lastCssW) < 2 &&
        Math.abs(cssH - lastCssH) < 150
      ) {
        return;
      }
      lastCssW = cssW;
      lastCssH = cssH;

      isMobile = cssW <= MOBILE_BREAKPOINT;
      scale = isMobile ? MOBILE_SCALE : DESKTOP_SCALE;
      curtains = isMobile ? MOBILE_CURTAINS : CURTAINS;

      w = canvas.width = Math.ceil(cssW * scale);
      h = canvas.height = Math.ceil(cssH * scale);

      // Resizing a canvas resets its state.
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Keep wave slope per column roughly equal to desktop (16:9).
      const aspect = cssW / cssH;
      fe = clamp(aspect / 1.5, 0.45, 1);
      fp = clamp(aspect / 1.2, 0.6, 1);
      // Ray striation width stays roughly constant in CSS px.
      fr = clamp(cssW / 1200, 0.35, 1);

      bg = buildSkyBackground(w, h);
      stars = buildStars(w, h, scale);

      if (reduce) draw(4000);
    };

    resize();
    window.addEventListener('resize', resize);
    if (!reduce) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className={styles.canvas} />;
}

function Aurora() {
  return (
    <div aria-hidden="true" className={styles.layer}>
      <AuroraCanvas />
      <ShootingStars />
    </div>
  );
}

function Snow() {
  return (
    <ReactSnowfall
      style={{
        position: 'fixed',
        width: '100vw',
        height: '100vh',
        zIndex: 9999,
        pointerEvents: 'none',
      }}
    />
  );
}
export default function XmasSky() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return resolvedTheme === 'dark' ? <Aurora /> : <Snow />;
}
