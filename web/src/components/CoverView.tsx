import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, X, Search, Bookmark, Plus, Minus } from 'lucide-react';
import type { NovelManifest } from '../types';
import { ambientAudio } from '../utils/ambientAudio';

export type CoverAct = 0 | 1 | 2;

interface CoverViewProps {
  manifest: NovelManifest;
  initialAct: CoverAct;
  lastReadChapter: number | null;
  furthestChapter: number;
  bookCompleted: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenChapter: (id: number, resumePosition?: boolean) => void;
  onResetProgress: () => void;
  onOpenQuoteCard: (text?: string, chId?: number, chTitle?: string, volTitle?: string) => void;
}

const ACT_META: { name: string; num: string; mood: string }[] = [
  { name: '雪岭朱旗', num: '01', mood: '初见 · 安西风雪' },
  { name: '河中落日', num: '02', mood: '西行 · 万里纵深' },
  { name: '南窗旧纸', num: '03', mood: '归海 · 终卷静物' },
];

const RIDGE_PATH =
  'M-5 306 L68 294 94 289 154 309 179 301 212 312 251 309 274 317 300 310 334 315 363 296 384 271 414 270 442 282 463 299 496 275 522 255 551 251 585 267 614 241 644 227 671 219 691 224 711 266 723 308 743 301 770 279 789 312 807 327 831 313 868 296 884 305 925 302 943 286 966 279 988 253 1001 259 1024 278 1048 261 1057 273 1088 246 1120 211 1148 194 1173 211 1194 235 1211 226 1230 233 1257 250 1281 226 1303 218 1354 257 V850 H-5Z';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function toChineseVol(n: number): string {
  return ['一', '二', '三', '四', '五', '六', '七', '八'][n - 1] || String(n);
}

interface BirdSpec {
  dx: number;
  dy: number;
  size: number;
  angle: number;
}

const BIRD_FLOCK: BirdSpec[] = [
  { dx: 0, dy: 0, size: 0.75, angle: -15 },
  { dx: 34, dy: -21, size: 1.1, angle: 15 },
  { dx: 68, dy: -11, size: 0.55, angle: -9 },
  { dx: 89, dy: -40, size: 0.63, angle: 21 },
  { dx: 108, dy: -21, size: 0.37, angle: -23 },
  { dx: 135, dy: -54, size: 0.48, angle: 4 },
  { dx: 165, dy: -47, size: 0.5, angle: -9 },
];

export const CoverView: React.FC<CoverViewProps> = ({
  manifest,
  initialAct,
  lastReadChapter,
  furthestChapter,
  bookCompleted,
  soundOn,
  onToggleSound,
  onOpenChapter,
  onResetProgress,
  onOpenQuoteCard,
}) => {
  const [act, setAct] = useState<CoverAct>(initialAct);
  const [swapKey, setSwapKey] = useState<number>(0);
  const [motionOn, setMotionOn] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 1440, h: 900 });
  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [expandedVol, setExpandedVol] = useState<number>(() => {
    if (!lastReadChapter) return 1;
    const ch = manifest.chapters.find((c) => c.id === lastReadChapter);
    return ch ? ch.volumeId : 1;
  });
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<number, boolean>>({});
  const [tocSearch, setTocSearch] = useState<string>('');

  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerCurrentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Sync act if initialAct changes (e.g. just finished Chapter 80 and returned to cover)
  useEffect(() => {
    setAct(initialAct);
  }, [initialAct]);

  const cycleAct = useCallback((delta: number) => {
    setAct((prev) => ((prev + delta + 3) % 3) as CoverAct);
    setSwapKey((k) => k + 1);
  }, []);

  // Measure live stage aspect ratio for crisp responsive SVG framing
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Smooth 60fps pointer parallax via CSS variables (zero React re-renders!)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    if (!motionOn) {
      el.style.setProperty('--px', '0px');
      el.style.setProperty('--py', '0px');
      return;
    }

    let rafId = 0;
    const tick = () => {
      const cur = pointerCurrentRef.current;
      const tgt = pointerTargetRef.current;
      cur.x += (tgt.x - cur.x) * 0.065;
      cur.y += (tgt.y - cur.y) * 0.065;
      el.style.setProperty('--px', `${cur.x.toFixed(2)}px`);
      el.style.setProperty('--py', `${cur.y.toFixed(2)}px`);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [motionOn]);

  // Foreground atmospheric particle canvas (hard Anxi snow / twilight gold embers / sunlit dust)
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sw = Math.max(1, stageSize.w);
    const sh = Math.max(1, stageSize.h);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(sw * dpr);
    canvas.height = Math.round(sh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rng = createRng(96 + act * 17);
    const densityScale = Math.min(1, sw / 960 + 0.35);
    const count = Math.round((act === 0 ? 150 : act === 1 ? 66 : 36) * densityScale);
    const particles = Array.from({ length: count }, () => ({
      x: rng(),
      y: rng(),
      a: rng(),
      v: rng(),
      ph: rng() * Math.PI * 2,
    }));

    let rafId = 0;
    const drawFrame = (ms: number) => {
      const t = ms / 1000;
      ctx.clearRect(0, 0, sw, sh);
      for (const p of particles) {
        let u = p.x * sw;
        let v = p.y * sh;
        let r = p.a;

        if (act === 0) {
          // Slanted fine hard Anxi snow cutting across mountain wind
          u = (((u - t * (10 + 15 * p.v) + Math.sin(t * 0.55 + p.ph) * 8) % (sw + 20)) + (sw + 20)) % (sw + 20) - 10;
          v = ((v + t * (9 + p.v * 23)) % (sh + 20)) - 10;
          ctx.fillStyle = `rgba(255, 246, 224, ${(0.22 + r * 0.5).toFixed(3)})`;
          r = 1.45 * p.a + 0.42;
        } else if (act === 1) {
          // High twilight gold dust & sky embers above peaks
          u += Math.sin(t * 0.17 + p.ph) * 6;
          v *= 0.28;
          const alpha = 0.19 + 0.14 * Math.sin(t + p.ph) + 0.38 * p.a;
          ctx.fillStyle = `rgba(255, 230, 162, ${alpha.toFixed(3)})`;
          r = 0.92 * p.a + 0.3;
        } else {
          // Lazy warm golden dust motes in Guangzhou afternoon sunbeam
          u += Math.cos(t * 0.24 + p.ph) * 10;
          v += Math.sin(t * 0.38 + p.ph) * 12;
          const alpha = 0.15 + 0.11 * Math.sin(t + p.ph) + 0.28 * p.a;
          ctx.fillStyle = `rgba(255, 228, 148, ${alpha.toFixed(3)})`;
          r = 1.22 * p.a + 0.38;
        }

        ctx.beginPath();
        ctx.arc(u, v, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (motionOn && !document.hidden && !tocOpen) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(0);
    return () => cancelAnimationFrame(rafId);
  }, [act, motionOn, stageSize, tocOpen]);

  // Keyboard navigation on cover stage
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (tocOpen) {
        if (e.key === 'Escape') setTocOpen(false);
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') cycleAct(-1);
      else if (e.key === 'ArrowRight') cycleAct(1);
      else if (e.key === 'm' || e.key === 'M') setTocOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycleAct, tocOpen]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!motionOn || tocOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerTargetRef.current = { x: nx * 24, y: ny * 15 };
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current = { x: 0, y: 0 };
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (tocOpen || !e.touches[0]) return;
    touchStartRef.current = { x: e.touches[0].pageX, y: e.touches[0].pageY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !e.changedTouches[0] || tocOpen) return;
    const dx = start.x - e.changedTouches[0].pageX;
    const dy = start.y - e.changedTouches[0].pageY;
    if (Math.abs(dx) > 56 && Math.abs(dy) < Math.abs(dx) * 0.72) {
      cycleAct(Math.sign(dx));
    }
  };

  // Compute virtual SVG coordinate space preserving live aspect ratio
  const ratio = stageSize.w / Math.max(1, stageSize.h);
  const isPortrait = ratio <= 1;
  const vh = isPortrait ? 960 : 900;
  const vw = vh * ratio;
  const base = import.meta.env.BASE_URL;

  // Precompute Act 0 organic gold-dust speckles along the frayed crimson banner edge
  const act0Scatter = useMemo(() => {
    const seed = createRng(4);
    const items: { cx: number; cy: number; rx: number; ry: number; fill: string; op: number }[] = [];
    for (let i = 0; i < 340; i++) {
      const t = seed();
      const xx = isPortrait
        ? vw * t + (seed() - 0.5) * seed() * 0.2 * vw
        : vw * (0.59 + 0.056 * Math.sin((t - 0.29) * Math.PI * 2.3) - 0.185 * t) +
          (seed() - 0.5) * seed() * 0.21 * vw;
      const yy = isPortrait
        ? vh * 0.435 + Math.sin(t * 9) * 22 + (seed() - 0.5) * seed() * 164
        : vh * t;
      items.push({
        cx: xx,
        cy: yy,
        rx: 0.35 + seed() * 1.75,
        ry: 0.4 + seed() * 1.95,
        fill: i % 4 === 0 ? '#ffeccb' : '#ffcf82',
        op: 0.16 + seed() * 0.78,
      });
    }
    return items;
  }, [vw, vh, isPortrait]);

  const lastMeta = useMemo(
    () => (lastReadChapter ? manifest.chapters.find((c) => c.id === lastReadChapter) : null),
    [lastReadChapter, manifest.chapters]
  );

  // Determine Primary CTA label & target chapter
  const ctaLabel =
    bookCompleted && act === 2
      ? '翻旧页'
      : lastMeta && lastMeta.id > 1
        ? '续读'
        : '展卷';

  const ctaHint =
    bookCompleted && act === 2
      ? '自第一章重读 · 或开启全书卷目'
      : lastMeta && lastMeta.id > 1
        ? `第${lastMeta.id}章　${lastMeta.title}`
        : '第一章　安西雪令';

  const ctaTargetChapter =
    bookCompleted && act === 2 ? 1 : lastMeta ? lastMeta.id : 1;

  // Dynamic CTA anchor position per act & orientation
  const ctaPositionStyle: React.CSSProperties = isPortrait
    ? act === 0
      ? { left: '50%', top: '82%' }
      : act === 1
        ? { left: '50%', top: '76%' }
        : { left: '50%', top: '82%' }
    : act === 0
      ? { left: '21.5%', top: '74.5%' }
      : act === 1
        ? { left: '50%', top: '78.5%' }
        : { left: '50%', top: '86%' };

  // Top-right nav contrast adapts smoothly to each act's sky luminance
  const topNavTone =
    !isPortrait && act === 0
      ? 'text-[#2c2620] [text-shadow:0_0_18px_rgba(255,249,229,0.92)]'
      : !isPortrait && act === 2
        ? 'text-[#312114] [text-shadow:0_0_18px_rgba(255,248,232,0.9)]'
        : 'text-[#fff5db] [text-shadow:0_1px_10px_rgba(10,14,16,0.72)]';

  // Filtered chapters for TOC overlay search
  const filteredChapters = useMemo(() => {
    const q = tocSearch.trim();
    if (!q) return manifest.chapters;
    return manifest.chapters.filter(
      (c) => c.title.includes(q) || c.volumeTitle.includes(q) || String(c.id) === q
    );
  }, [manifest.chapters, tocSearch]);

  // --- Geometry calculations for the 3 cinema compositions ---
  const renderAct0 = () => {
    // Generous overscan bleed prevents any edge gap during 60fps pointer parallax
    const iw = isPortrait ? Math.max(vw * 1.14, 1020) : Math.max(vw * 0.82, 1090);
    const ih = (iw * 4) / 3;
    const ix = isPortrait ? vw * 0.585 - iw * 0.581 : vw - iw + 38;
    const iy = isPortrait ? vh * 0.708 - ih * 0.78 : vh * 0.704 - ih * 0.78;
    const sx = vw / 1440;
    const sy = vh / 900;

    const flagShape = isPortrait
      ? 'M-60 -50H1090V470 Q900 306 731 387C485 503 270 357 97 497Q-33 614 -60 454Z'
      : 'M-80 -80H1020 C917 119 756 69 759 237 C762 370 887 403 736 544 C564 699 460 632 468 799 Q480 900 670 986H-80Z';

    const trails = isPortrait
      ? [
          { d: 'M-38 571 C142 247 427 535 765 401 Q935 342 1095 512', c: '#781d18', w: 21, op: 0.34 },
          { d: 'M-26 598 C78 384 222 389 386 424S682 451 806 408', c: '#bf2a1e', w: 7, op: 0.94 },
          { d: 'M236 406 Q388 420 402 430 C763 510 774 271 1076 526', c: '#be3021', w: 11, op: 0.7 },
        ]
      : [
          { d: 'M846 -18 C336 276 1060 441 594 659 C400 750 389 858 470 955', c: '#781d18', w: 21, op: 0.34 },
          { d: 'M897 -35 C716 121 715 139 804 334S779 587 580 682 C424 757 390 874 595 945', c: '#bf2a1e', w: 7, op: 0.94 },
          { d: 'M999 -35 C950 83 685 76 802 313 Q926 487 743 560 C586 639 398 635 397 800', c: '#be3021', w: 11, op: 0.72 },
          { d: 'M595 926 C266 732 658 748 810 551 C895 434 804 364 787 255', c: '#981f18', w: 3, op: 0.68 },
        ];

    const penPath = isPortrait
      ? 'M-70 234 C123 375 437 200 702 339 C952 463 915 505 1051 516'
      : 'M-112 494 C68 653 460 444 535 642 C564 744 370 891 578 674 C839 402 673 104 1163 -6';

    const titleScale = isPortrait ? Math.min(0.00126 * vw, 0.64) : Math.min(1.03, sx * 0.975);
    const titleChars: [number, number, number, number, string][] = [
      [0, 154, 184, -11, '怛'],
      [161, 238, 174, -4, '罗'],
      [278, 341, 206, -8, '斯'],
      [432, 419, 218, 6, '川'],
    ];

    return (
      <>
        <rect width={vw} height={vh} fill="#be321c" />

        {/* Layer 1: Snowy Blue-Green Tianshan Peaks & Tiny Cliffside Rider (slow background parallax) */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * -0.58), calc(var(--py, 0px) * -0.52), 0)',
          }}
        >
          <image
            href={`${base}art/cover.jpg`}
            x={ix}
            y={iy}
            width={iw}
            height={ih}
            preserveAspectRatio="xMidYMid slice"
          />
        </g>

        {/* Layer 2: Flowing Asymmetric Crimson War-Banner with Displaced Cloth Edge & Live Silk Fold Sheen */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * 0.24), calc(var(--py, 0px) * 0.18), 0)',
          }}
        >
          <g transform={`scale(${isPortrait ? vw / 1000 : sx} ${isPortrait ? vh / 960 : sy})`}>
            <g filter="url(#shiver)">
              <path d={flagShape} fill="url(#flag)" />

              {/* Billowing woven silk highlight folds clipped inside the crimson war banner */}
              <g clipPath="url(#flagClip)">
                <rect
                  x="-180"
                  y="-160"
                  width="1360"
                  height="1300"
                  fill="url(#flagFoldSheen)"
                  className="animate-flag-sheen"
                  style={{ mixBlendMode: 'soft-light' }}
                />
              </g>

              {trails.map((tr, i) => (
                <path
                  key={i}
                  d={tr.d}
                  fill="none"
                  stroke={tr.c}
                  strokeWidth={tr.w}
                  opacity={tr.op}
                />
              ))}
            </g>

            {/* Fine fluttering gold banner-thread arcs */}
            <path d={penPath} fill="none" stroke="#ffcf80" opacity={0.58} strokeWidth={1.15} />
            <path
              d={penPath}
              fill="none"
              stroke="#f6cf82"
              transform="translate(-3 -4)"
              opacity={0.38}
              strokeDasharray="190 60 70 145"
              strokeWidth={0.85}
            />
          </g>
        </g>

        {/* Layer 3: Monumental Brush Calligraphy Cascading Toward the Distant Horseman */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * 0.4), calc(var(--py, 0px) * 0.32), 0)',
          }}
        >
          <g
            transform={`translate(${isPortrait ? vw * 0.084 : vw * 0.068} ${isPortrait ? vh * 0.105 : vh * 0.145}) scale(${titleScale}) rotate(-3)`}
          >
            <g filter="url(#dry)">
              {titleChars.map(([x, y, size, rot, ch]) => (
                <g key={ch} transform={`translate(${x} ${y}) rotate(${rot})`}>
                  <text
                    x={0}
                    y={0}
                    fontSize={size}
                    fill="#ffebc6"
                    className="font-brush"
                    style={{ fontWeight: 400 }}
                  >
                    {ch}
                  </text>
                </g>
              ))}
            </g>
          </g>

          {/* Subtle Valley-Fog Streak Where the Final Stroke of 川 Meets the Canyon Mist */}
          {!isPortrait && (
            <ellipse
              cx={vw * 0.515}
              cy={vh * 0.575}
              rx={vw * 0.14}
              ry={vh * 0.085}
              fill="url(#canyonMist)"
              className="animate-mist-drift"
            />
          )}

          {/* Opening Piercing Sentence — Zero Spoilers */}
          <text
            x={isPortrait ? vw * 0.098 : vw * 0.105}
            y={isPortrait ? vh * 0.37 : vh * 0.568}
            fontSize={isPortrait ? Math.min(vw * 0.037, 20) : Math.min(23, vw * 0.0165)}
            fill={isPortrait ? '#ffe2ba' : '#ffebc6'}
            className="font-song"
            letterSpacing={isPortrait ? '0.16em' : '0.24em'}
          >
            安西的雪落得又细又硬。
          </text>
        </g>

        {/* Layer 4: Distant Mountain Bird Flock + Atmospheric Grain + Edge Embers */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * -0.85), calc(var(--py, 0px) * -0.65), 0)',
          }}
          transform={`translate(${vw * (isPortrait ? 0.66 : 0.71)} ${vh * (isPortrait ? 0.5 : 0.215)}) scale(${isPortrait ? 0.55 : 0.89})`}
        >
          {BIRD_FLOCK.map((b, i) => (
            <g
              key={i}
              transform={`translate(${b.dx} ${b.dy}) scale(${b.size}) rotate(${b.angle})`}
            >
              <path
                d="M-17 -5Q-6 -4 0 1 Q4 -8 16 -10 Q3 -5 1 4 Q-1 6 -3 3 Q-6 -1 -17 -5"
                fill="#402b24"
              />
            </g>
          ))}
        </g>

        <rect
          width={vw}
          height={vh}
          fill="#999"
          filter="url(#grain)"
          opacity={0.27}
          style={{ mixBlendMode: 'overlay' }}
        />
        <rect width={vw} height={vh} fill="url(#footerWash)" />
        {isPortrait && <rect width={vw} height={vh} fill="url(#footerWash)" opacity={0.65} />}

        {/* Scattered wind-borne gold-dust speckles along the ragged flag seam */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * 0.65), calc(var(--py, 0px) * 0.45), 0)',
          }}
        >
          {act0Scatter.map((s, idx) => (
            <ellipse
              key={idx}
              cx={s.cx}
              cy={s.cy}
              rx={s.rx}
              ry={s.ry}
              fill={s.fill}
              opacity={s.op}
            />
          ))}
        </g>
      </>
    );
  };

  const renderAct1 = () => {
    // Extra horizontal & vertical overscan so foreground mountain parallax never exposes edges
    const iw = isPortrait ? Math.max(1320, vw * 1.52) : Math.max(1680, vw * 1.08);
    const s = iw / 1344;
    const ix = isPortrait ? vw * 0.61 - 706 * s : (vw - iw) * 0.5;
    const iy = isPortrait ? vh - iw * 0.5625 + 18 : Math.min(-18, (vh - iw * 0.5625) * 0.38);

    const sunX = isPortrait ? vw * 0.817 : vw * 0.145;
    const sunY = isPortrait ? vh * 0.435 : vh * 0.344;

    const titleFonts: [number, number, number, number, string][] = isPortrait
      ? [
          [187, 159, 144, -6, '怛'],
          [128, 262, 122, 5, '罗'],
          [183, 367, 160, -4, '斯'],
          [115, 465, 148, 9, '川'],
        ]
      : [
          [276, 304, 224, -7, '怛'],
          [476, 256, 206, 2, '罗'],
          [696, 306, 226, -4, '斯'],
          [894, 268, 238, 3, '川'],
        ];

    const deskScale = Math.min(1.12, (vw / 1420) * 0.96);

    return (
      <>
        <rect width={vw} height={vh} fill="url(#winterSky)" />

        {/* Layer 0: Distant Panorama Sky + Glowing Amber Desert Sun (slowest parallax) */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * -0.26), calc(var(--py, 0px) * -0.22), 0)',
          }}
        >
          <g transform={`translate(${ix} ${iy}) scale(${s})`}>
            <image
              href={`${base}art/panorama.jpg`}
              x={0}
              y={0}
              width={1344}
              height={756}
              mask={isPortrait ? 'url(#skyMask)' : undefined}
            />
          </g>
          <rect width={vw} height={vh} fill="url(#duskWash)" />

          {/* Luminous Amber Sun + Celestial Ring */}
          <circle
            cx={sunX}
            cy={sunY}
            r={isPortrait ? 235 : 445}
            fill="url(#sunHalo)"
            className="animate-sun-pulse"
          />
          <circle
            cx={sunX}
            cy={sunY}
            r={isPortrait ? 46 : 76}
            fill="#ffb755"
            opacity={0.88}
            style={{ mixBlendMode: 'screen' }}
          />
          <g transform={`translate(${sunX} ${sunY}) rotate(25)`}>
            <circle
              r={isPortrait ? 57 : 88}
              stroke="#f9ce7a"
              strokeWidth={0.85}
              opacity={0.52}
              fill="none"
              strokeDasharray="96 17 62 89"
            />
          </g>
        </g>

        {/* Layer 1: Monumental Gold Brush Calligraphy Standing BEHIND the Mountain Ridge! */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * -0.52), calc(var(--py, 0px) * -0.36), 0)',
          }}
        >
          <g
            transform={
              isPortrait
                ? `translate(${vw * 0.5 - 173} ${vh * 0.056}) scale(0.84)`
                : `translate(${vw * 0.5 - 695 * deskScale} ${vh * 0.088}) scale(${deskScale}) rotate(-2)`
            }
          >
            <g filter="url(#dry)">
              {titleFonts.map(([x, y, size, rot, ch]) => (
                <g key={ch} transform={`translate(${x} ${y}) rotate(${rot})`}>
                  <text
                    x={0}
                    y={0}
                    fontSize={size}
                    fill="#ffe5ac"
                    className="font-brush"
                    style={{ fontWeight: 400 }}
                  >
                    {ch}
                  </text>
                </g>
              ))}
            </g>
          </g>

          {/* Drifting Alpine Mist Veiling the Lower Strokes Above the Ridge */}
          <rect
            x={-vw * 0.08}
            y={vh * 0.23}
            width={vw * 1.16}
            height={vh * 0.26}
            fill="url(#valleyFog)"
            className="animate-mist-drift"
          />
        </g>

        {/* Layer 2 (FOREGROUND DEPTH!): Clipped Mountain Peaks & Beacon Towers Passing IN FRONT of the Title */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * -1.05), calc(var(--py, 0px) * -0.7), 0)',
          }}
        >
          <g transform={`translate(${ix} ${iy}) scale(${s})`}>
            <g clipPath="url(#mountainRidgeClip)">
              <image href={`${base}art/panorama.jpg`} x={0} y={0} width={1344} height={756} />
              <rect width={1344} height={756} fill="url(#duskWash)" />
            </g>
          </g>
        </g>

        {/* Layer 3: Twilight Depth Wash + Film Grain + High Bird Flock + Engraved Epigraph */}
        <rect width={vw} height={vh} fill="url(#footerWash)" />
        <rect
          width={vw}
          height={vh}
          fill="#999"
          filter="url(#grain)"
          opacity={0.18}
          style={{ mixBlendMode: 'overlay' }}
        />

        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * -1.3), calc(var(--py, 0px) * -0.85), 0)',
          }}
          transform={`translate(${vw * (isPortrait ? 0.09 : 0.064)} ${vh * (isPortrait ? 0.405 : 0.225)}) scale(${isPortrait ? 0.51 : 0.87})`}
        >
          {BIRD_FLOCK.map((b, i) => (
            <g
              key={i}
              transform={`translate(${b.dx} ${b.dy}) scale(${b.size}) rotate(${b.angle})`}
            >
              <path
                d="M-17 -5Q-6 -4 0 1 Q4 -8 16 -10 Q3 -5 1 4 Q-1 6 -3 3 Q-6 -1 -17 -5"
                fill="#121d23"
              />
            </g>
          ))}
        </g>

        <text
          x={vw * 0.5}
          y={vh * (isPortrait ? 0.655 : 0.672)}
          fontSize={isPortrait ? 18 : 23}
          fill="#fff2d2"
          className="font-song"
          textAnchor="middle"
          letterSpacing={isPortrait ? '0.18em' : '0.38em'}
          stroke="#102022"
          strokeWidth={isPortrait ? 4 : 5}
          paintOrder="stroke"
          strokeOpacity={0.42}
        >
          背旗之日，非第五日始也。
        </text>
      </>
    );
  };

  const renderAct2 = () => {
    const ih = isPortrait ? Math.max(vh * 1.06, vw * 1.28) : Math.max(vh * 1.06, vw * 0.8);
    const iw = (ih * 4) / 3;
    const s = iw / 1152;
    const ix = Math.min(24, Math.max(vw - iw - 24, vw * 0.5 - iw * 0.526));
    const iy = (vh - ih) * 0.5;

    return (
      <>
        <rect width={vw} height={vh} fill="#2b1c0e" />

        {/* Sunlit Guangzhou Desk + Perspective Ink Calligraphy Directly On the Blank Hemp Paper */}
        <g
          style={{
            transform: 'translate3d(calc(var(--px, 0px) * -0.45), calc(var(--py, 0px) * -0.35), 0)',
          }}
        >
          <g transform={`translate(${ix} ${iy}) scale(${s})`}>
            <image href={`${base}art/epilogue.jpg`} x={0} y={0} width={1152} height={864} />

            {/* Perspective-mapped title, opening winter inscription & hand-carved cinnabar seal */}
            <g
              transform="matrix(0.96 0.215 -0.59 0.73 552 302)"
              opacity={0.96}
              style={{ mixBlendMode: 'multiply' }}
            >
              <text
                x={25}
                y={159}
                fontSize={66}
                fill="#2e2019"
                className="font-brush"
                letterSpacing="0.03em"
              >
                怛罗斯川
              </text>
              <text
                x={47}
                y={204}
                fontSize={14}
                fill="#3a281f"
                className="font-kai"
                letterSpacing="0.34em"
              >
                天宝八载冬　龟兹
              </text>
              <g transform="translate(226 179) rotate(-5)" opacity={0.92} filter="url(#dry)">
                <path fill="#9f331a" d="M2 2L32 0L34 34L0 33Z" />
                <path
                  fill="none"
                  stroke="#fff1c9"
                  strokeWidth={1}
                  d="M4 5L29 3L30 31L3 30Z"
                />
                <text x={5} y={26} fontSize={23} fill="#fff4dc" className="font-song">
                  川
                </text>
              </g>
            </g>
          </g>
        </g>

        {/* Warm Afternoon Window Sunbeam Gently Breathing Across the Desk */}
        <polygon
          points={`0,0 ${vw * 0.42},0 ${vw * 0.88},${vh} ${vw * 0.22},${vh}`}
          fill="url(#windowSunbeam)"
          className="animate-sunbeam"
          style={{ mixBlendMode: 'screen' }}
        />

        <rect width={vw} height={vh} fill="url(#deskWash)" />
        <rect
          width={vw}
          height={vh}
          fill="#999"
          filter="url(#grain)"
          opacity={0.09}
          style={{ mixBlendMode: 'overlay' }}
        />
        {isPortrait && (
          <rect
            width={vw}
            height={vh}
            fill="url(#footerWash)"
            transform={`translate(0 ${vh}) scale(1 -1)`}
          />
        )}
      </>
    );
  };

  return (
    <div className="relative h-[100svh] min-h-[480px] w-full overflow-hidden bg-[#172832] select-none">
      {/* FULL-BLEED CINEMATIC OPENING STAGE */}
      <section
        ref={stageRef}
        aria-label={`怛罗斯川 · ${ACT_META[act].name}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`relative h-full w-full overflow-hidden ${!motionOn ? 'motion-paused' : ''}`}
      >
        {/* Multi-layer Art Direction SVG Composition */}
        <div
          key={swapKey}
          className={`pointer-events-none absolute inset-0 h-full w-full ${motionOn && swapKey > 0 ? 'cover-swap' : ''}`}
          aria-hidden="true"
        >
          <svg
            className="block h-full w-full"
            viewBox={`0 0 ${vw} ${vh}`}
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              {/* Organic wind-frayed cloth displacement */}
              <filter id="shiver" x="-20%" y="-20%" width="140%" height="140%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.019 0.035"
                  numOctaves={4}
                  seed={12}
                  result="n"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="n"
                  scale={31}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>

              {/* Dry-brush Xuan paper texture for calligraphy & seal */}
              <filter id="dry" x="-18%" y="-18%" width="136%" height="136%">
                <feTurbulence
                  baseFrequency="0.14 0.36"
                  type="fractalNoise"
                  seed={8}
                  numOctaves={3}
                  result="n"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="n"
                  scale={3.4}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>

              {/* Subtle mineral film grain */}
              <filter id="grain">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.49"
                  numOctaves={3}
                  stitchTiles="stitch"
                  seed={13}
                />
                <feColorMatrix type="saturate" values="0" />
              </filter>

              {/* Crimson war banner gradient */}
              <linearGradient id="flag" x1="15%" y1="95%" x2="62%" y2="0%">
                <stop offset="0%" stopColor="#531624" />
                <stop offset="43%" stopColor="#9d201e" />
                <stop offset="100%" stopColor="#ce3b22" />
              </linearGradient>

              {/* Flowing silk-fold highlight sheen inside the crimson banner */}
              <linearGradient id="flagFoldSheen" x1="0%" y1="0%" x2="100%" y2="80%">
                <stop offset="0%" stopColor="#ffdfa8" stopOpacity={0} />
                <stop offset="28%" stopColor="#ffb988" stopOpacity={0.34} />
                <stop offset="46%" stopColor="#2c050a" stopOpacity={0.38} />
                <stop offset="68%" stopColor="#ffd7a2" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#3c0810" stopOpacity={0} />
              </linearGradient>

              {/* Clip path matching active banner shape */}
              <clipPath id="flagClip">
                <path
                  d={
                    isPortrait
                      ? 'M-60 -50H1090V470 Q900 306 731 387C485 503 270 357 97 497Q-33 614 -60 454Z'
                      : 'M-80 -80H1020 C917 119 756 69 759 237 C762 370 887 403 736 544 C564 699 460 632 468 799 Q480 900 670 986H-80Z'
                  }
                />
              </clipPath>

              {/* Canyon mist veiling calligraphy strokes in Act 0 */}
              <radialGradient id="canyonMist" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#e9e4d7" stopOpacity={0.34} />
                <stop offset="55%" stopColor="#dcd7c8" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#dcd7c8" stopOpacity={0} />
              </radialGradient>

              {/* Act 1 twilight sky, valley fog & mountain ridge clip */}
              <linearGradient id="winterSky" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0a2231" />
                <stop offset="33%" stopColor="#183641" />
                <stop offset="64%" stopColor="#355255" />
                <stop offset="100%" stopColor="#355255" />
              </linearGradient>

              <linearGradient id="duskWash" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0a1b24" stopOpacity={0.76} />
                <stop offset="26%" stopColor="#182d35" stopOpacity={0.2} />
                <stop offset="48%" stopColor="#9b5327" stopOpacity={0} />
                <stop offset="74%" stopColor="#0d2530" stopOpacity={0.24} />
                <stop offset="100%" stopColor="#020f17" stopOpacity={0.78} />
              </linearGradient>

              <linearGradient id="valleyFog" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#8ba5a6" stopOpacity={0} />
                <stop offset="52%" stopColor="#b8c9c4" stopOpacity={0.26} />
                <stop offset="100%" stopColor="#587475" stopOpacity={0} />
              </linearGradient>

              <radialGradient id="sunHalo">
                <stop offset="0%" stopColor="#ffcb77" stopOpacity={0.58} />
                <stop offset="52%" stopColor="#f6a053" stopOpacity={0.24} />
                <stop offset="100%" stopColor="#ec6932" stopOpacity={0} />
              </radialGradient>

              <linearGradient id="skyFadeGrad" x2="0%" y2="100%">
                <stop offset="0%" stopColor="white" stopOpacity={0} />
                <stop offset="26%" stopColor="white" stopOpacity={1} />
              </linearGradient>
              <mask id="skyMask">
                <rect width={1344} height={756} fill="url(#skyFadeGrad)" />
              </mask>

              <clipPath id="mountainRidgeClip">
                <path d={RIDGE_PATH} />
              </clipPath>

              {/* Grounded bottom readability wash */}
              <linearGradient id="footerWash" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0b2222" stopOpacity={0} />
                <stop offset="72%" stopColor="#0b2222" stopOpacity={0} />
                <stop offset="100%" stopColor="#09151a" stopOpacity={0.68} />
              </linearGradient>

              {/* Act 2 warm desk wash & sunlit beam */}
              <linearGradient id="deskWash" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#261905" stopOpacity={0.08} />
                <stop offset="54%" stopColor="#703d1d" stopOpacity={0.04} />
                <stop offset="74%" stopColor="#33170c" stopOpacity={0.35} />
                <stop offset="84%" stopColor="#2a160e" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#1c110b" stopOpacity={0.76} />
              </linearGradient>

              <linearGradient id="windowSunbeam" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff3d2" stopOpacity={0.5} />
                <stop offset="55%" stopColor="#ffdf9e" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#ffdf9e" stopOpacity={0} />
              </linearGradient>
            </defs>

            {act === 0 ? renderAct0() : act === 1 ? renderAct1() : renderAct2()}
          </svg>
        </div>

        {/* Live Atmospheric Particle Canvas (Hard Snow / Golden Twilight Embers / Sunbeam Dust) */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 block h-full w-full"
        />

        {/* TOP-RIGHT MINIMAL WHISPER CONTROLS */}
        <nav
          aria-label="书封控制"
          className={`absolute right-[4.4%] top-[clamp(16px,3.8svh,44px)] z-20 flex items-center gap-5 text-[clamp(13px,1.05vw,16px)] font-medium tracking-[0.18em] transition-colors duration-500 sm:gap-7 ${topNavTone}`}
        >
          <button
            type="button"
            onClick={() => setMotionOn((v) => !v)}
            aria-pressed={motionOn}
            className="flex min-h-[40px] items-center gap-1.5 transition-opacity hover:opacity-75"
            title={motionOn ? '暂停动态风雪与微视差' : '开启风雪微动'}
          >
            <svg
              viewBox="0 0 28 28"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.4}
              className="h-[1.25em] w-[1.25em]"
              aria-hidden="true"
            >
              <path
                className={motionOn ? 'opacity-100' : 'opacity-45'}
                d="M2 12C10 12 21 14 21 8C21 3 15 3 14 7M5 16C14 16 26 18 26 12M9 20Q18 18 17 23Q16 26 13 24"
              />
            </svg>
            <span>{motionOn ? '静止' : '微动'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex min-h-[40px] items-center gap-1.5 transition-opacity hover:opacity-75"
            title={soundOn ? '关闭风雪微音' : '开启风雪微音'}
          >
            {soundOn ? (
              <Volume2 className="h-[1.05em] w-[1.05em] stroke-[1.5]" />
            ) : (
              <VolumeX className="h-[1.05em] w-[1.05em] stroke-[1.5]" />
            )}
            <span className="hidden sm:inline">{soundOn ? '听风中' : '微音'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTocOpen(true)}
            className="min-h-[40px] transition-opacity hover:opacity-75"
          >
            八卷卷目
          </button>
        </nav>

        {/* HAND-BRUSHED INK-CIRCLE PRIMARY CTA ("展卷" / "续读" / "翻旧页") */}
        <button
          type="button"
          onClick={() => {
            ambientAudio.playPageTurn();
            onOpenChapter(ctaTargetChapter, !(bookCompleted && act === 2));
          }}
          style={ctaPositionStyle}
          className="group absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-[0.65em] whitespace-nowrap px-[0.7em] py-[0.5em] font-song text-[clamp(18px,1.65vw,26px)] font-medium leading-none tracking-[0.24em] text-[#fff5db] [text-shadow:0_1px_10px_rgba(10,14,14,0.72)] transition-opacity hover:opacity-90"
        >
          {/* Subtle warm radial contrast halo behind CTA on bright desk paper (Act 2) */}
          {act === 2 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-12 -inset-y-8 -z-10 bg-[radial-gradient(ellipse,rgba(26,15,9,0.58),transparent_70%)]"
            />
          )}

          {/* Hand-drawn organic double-stroke ink circle */}
          <svg
            viewBox="-2 -2 104 104"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
            className="pointer-events-none absolute -left-[0.06em] top-1/2 h-[3.85em] w-[3.85em] -translate-y-1/2 -rotate-[20deg] opacity-85 transition-transform duration-700 ease-out group-hover:rotate-[24deg]"
          >
            <path
              d="M72 13C31-12-3 25 8 63S80 108 92 64C101 38 78 1 45 7"
              strokeWidth={1.15}
            />
            <path
              d="M9 68Q-6 27 34 11M90 47Q88 3 41 5M93 61C86 83 70 97 45 95"
              strokeWidth={2}
              opacity={0.68}
            />
          </svg>

          <span>{ctaLabel}</span>

          {/* Hand-drawn sweeping brush arrow */}
          <svg
            viewBox="0 0 92 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.28}
            aria-hidden="true"
            className="h-[1.15em] w-[3.3em] transition-transform duration-300 ease-out group-hover:translate-x-1.5"
          >
            <path d="M1 14 Q36 12 87 11 Q76 8 67 2M87 11L73 18" />
          </svg>

          {/* Subtle contextual whisper below CTA */}
          <span className="pointer-events-none absolute left-1/2 top-[calc(100%+1.35em)] -translate-x-1/2 text-[12px] tracking-[0.18em] text-[#ffeccb]/90 opacity-85 transition-opacity duration-300 group-hover:opacity-100">
            {ctaHint}
          </span>
        </button>

        {/* BOTTOM-LEFT QUIET STATUS / RE-READ WHISPER (DESKTOP) */}
        <div className="absolute bottom-[max(18px,3.4svh)] left-[4.4%] z-20 hidden items-center gap-5 text-[12px] tracking-[0.2em] text-[#fff4da]/80 [text-shadow:0_1px_8px_rgba(8,12,14,0.8)] sm:flex">
          {bookCompleted && act === 2 ? (
            <span className="font-kai text-[#ffe5ac]">全书已竟 · 广州南窗旧案</span>
          ) : lastMeta && lastMeta.id > 1 ? (
            <button
              type="button"
              onClick={() => {
                ambientAudio.playPageTurn();
                onOpenChapter(1, false);
              }}
              className="editorial-link py-1 transition hover:text-white"
            >
              自第一章重读
            </button>
          ) : (
            <span className="opacity-75">天宝八载 — 大历九年</span>
          )}
          <span className="h-3 w-px bg-[#fff4da]/30" />
          <button
            type="button"
            onClick={() => onOpenQuoteCard()}
            className="editorial-link py-1 transition hover:text-white"
          >
            藏书笺
          </button>
        </div>

        {/* BOTTOM-RIGHT MINIMAL THREE-ACT COVER SWITCHER */}
        <div
          role="group"
          aria-label="切换三幕书封"
          className="absolute bottom-[max(16px,3.2svh)] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap text-[#fff4da] [text-shadow:0_1px_8px_rgba(8,12,14,0.85)] sm:left-auto sm:right-[4.4%] sm:translate-x-0"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-12 -inset-y-6 -z-10 bg-[radial-gradient(ellipse,rgba(9,14,22,0.58),transparent_70%)]"
          />
          <button
            type="button"
            onClick={() => cycleAct(-1)}
            aria-label="上一幅书封"
            className="grid h-11 w-11 place-items-center transition-opacity hover:opacity-70"
          >
            <svg viewBox="0 0 38 16" className="h-4 w-7 -scale-x-100 fill-none stroke-current stroke-[1.2]">
              <path d="M1 9Q18 7 35 8L24 1M35 8l-9 6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => cycleAct(1)}
            title={ACT_META[act].mood}
            className="min-w-[8.8em] text-center text-[14px] tracking-[0.22em] transition-opacity hover:opacity-80"
          >
            <i className="mr-2.5 font-serif text-[16px] italic tracking-normal text-[#f6cf82]">
              {ACT_META[act].num}
            </i>
            {ACT_META[act].name}
          </button>

          <button
            type="button"
            onClick={() => cycleAct(1)}
            aria-label="下一幅书封"
            className="grid h-11 w-11 place-items-center transition-opacity hover:opacity-70"
          >
            <svg viewBox="0 0 38 16" className="h-4 w-7 fill-none stroke-current stroke-[1.2]">
              <path d="M1 9Q18 7 35 8L24 1M35 8l-9 6" />
            </svg>
          </button>
        </div>
      </section>

      {/* ====================================================================
          FULL-SCREEN ATMOSPHERIC EIGHT-VOLUME INDEX OVERLAY (ZERO SPOILERS!)
         ==================================================================== */}
      <AnimatePresence>
        {tocOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#121a1b]/95 text-[#ede6d6] backdrop-blur-md"
          >
            {/* Overlay Top Bar */}
            <div className="mx-auto flex w-full max-w-[1160px] shrink-0 items-center justify-between border-b border-white/12 px-6 py-5 sm:px-10">
              <div className="flex items-baseline gap-4">
                <span className="font-brush text-2xl tracking-[0.14em] text-[#ffebc6]">
                  怛罗斯川
                </span>
                <span className="hidden text-xs tracking-[0.22em] text-[#a6b0ab] sm:inline">
                  八卷八十章 · 全帙总目
                </span>
              </div>

              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => {
                    setTocOpen(false);
                    onOpenQuoteCard();
                  }}
                  className="hidden items-center gap-1.5 text-xs tracking-[0.2em] text-[#d5cbb7] transition hover:text-[#ffebc6] sm:inline-flex"
                >
                  <Bookmark className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>印制藏书笺</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTocOpen(false)}
                  aria-label="关闭卷目"
                  className="flex items-center gap-1.5 border border-white/20 px-3.5 py-1.5 text-xs tracking-[0.2em] text-[#ede6d6] transition hover:border-[#ffebc6] hover:text-[#ffebc6]"
                >
                  <span>合目</span>
                  <X className="h-3.5 w-3.5 stroke-[1.5]" />
                </button>
              </div>
            </div>

            {/* Scrollable Eight-Volume Architectural Ledger */}
            <div className="flex-1 overflow-y-auto">
              <div className="mx-auto w-full max-w-[1160px] px-6 py-8 sm:px-10 sm:py-12">
                {/* Quick Search + Resume Row */}
                <div className="mb-10 flex flex-col justify-between gap-5 border-b border-white/12 pb-6 sm:flex-row sm:items-end">
                  <div className="flex w-full max-w-sm items-center gap-2.5 border-b border-white/25 pb-2">
                    <Search className="h-3.5 w-3.5 text-[#9ca7a2]" />
                    <input
                      type="text"
                      value={tocSearch}
                      onChange={(e) => setTocSearch(e.target.value)}
                      placeholder="检索章名、卷名或章号……"
                      className="w-full bg-transparent text-xs tracking-[0.1em] text-[#f5efe1] outline-none placeholder:text-[#84908b]"
                    />
                    {tocSearch && (
                      <button
                        type="button"
                        onClick={() => setTocSearch('')}
                        className="text-xs text-[#9ca7a2] hover:text-white"
                      >
                        清除
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs tracking-[0.18em]">
                    {lastMeta && (
                      <button
                        type="button"
                        onClick={() => {
                          ambientAudio.playPageTurn();
                          setTocOpen(false);
                          onOpenChapter(lastMeta.id, true);
                        }}
                        className="border border-[#c48448]/70 bg-[#c48448]/15 px-4 py-2 text-[#ffe5ac] transition hover:bg-[#c48448]/30"
                      >
                        续读 · 第{lastMeta.id}章《{lastMeta.title}》 →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        ambientAudio.playPageTurn();
                        setTocOpen(false);
                        onOpenChapter(1, false);
                      }}
                      className="border border-white/20 px-4 py-2 text-[#dfd7c6] transition hover:border-white/50 hover:text-white"
                    >
                      从第一章启卷
                    </button>
                  </div>
                </div>

                {/* Search Results OR Eight-Volume Accordion */}
                {tocSearch.trim() ? (
                  <div className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                    {filteredChapters.length === 0 ? (
                      <p className="py-10 text-sm text-[#8f9b96]">未找到匹配的章节。</p>
                    ) : (
                      filteredChapters.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            ambientAudio.playPageTurn();
                            setTocOpen(false);
                            onOpenChapter(ch.id, false);
                          }}
                          className="group flex items-baseline justify-between border-b border-white/10 py-3.5 text-left transition hover:border-[#ffe5ac]/60"
                        >
                          <div className="flex items-baseline gap-3.5">
                            <span className="font-mono text-[11px] text-[#8d9893]">
                              {String(ch.id).padStart(2, '0')}
                            </span>
                            <span className="font-song text-base tracking-[0.14em] text-[#f3ece0] transition group-hover:text-[#ffe5ac]">
                              {ch.title}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#8d9893]">
                            卷{toChineseVol(ch.volumeId)}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-white/10 border-b border-white/10">
                    {manifest.volumes.map((vol) => {
                      const isOpen = expandedVol === vol.id;
                      const volChs = manifest.chapters.filter((c) => c.volumeId === vol.id);
                      const isReached =
                        bookCompleted || vol.id === 1 || furthestChapter >= vol.chapterStart;
                      const showSummary = isReached || Boolean(revealedSpoilers[vol.id]);

                      return (
                        <div key={vol.id}>
                          <button
                            type="button"
                            onClick={() => setExpandedVol(isOpen ? 0 : vol.id)}
                            className="group grid w-full grid-cols-12 items-baseline gap-3 py-5 text-left transition hover:bg-white/[0.03] sm:px-3"
                          >
                            <div className="col-span-3 font-mono text-xs tracking-[0.2em] text-[#909c97] sm:col-span-2">
                              {`VOL.${String(vol.id).padStart(2, '0')}`}
                            </div>
                            <div className="col-span-7 sm:col-span-4">
                              <span className="font-song text-lg font-medium tracking-[0.16em] text-[#f5efe1] transition group-hover:text-[#ffe5ac] sm:text-xl">
                                卷{toChineseVol(vol.id)} · {vol.title}
                              </span>
                            </div>
                            <div className="hidden text-xs tracking-[0.12em] text-[#98a39e] sm:col-span-4 sm:block">
                              {vol.yearSpan} · {vol.location}
                            </div>
                            <div className="col-span-2 flex items-center justify-end gap-3 text-xs text-[#909c97]">
                              <span className="hidden md:inline">
                                第{vol.chapterStart}–{vol.chapterEnd}章
                              </span>
                              {isOpen ? (
                                <Minus className="h-4 w-4 stroke-[1.4] text-[#d69f5c]" />
                              ) : (
                                <Plus className="h-4 w-4 stroke-[1.4]" />
                              )}
                            </div>
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden"
                              >
                                <div className="grid grid-cols-1 gap-8 border-t border-white/10 bg-white/[0.025] px-4 py-7 sm:px-7 lg:grid-cols-12">
                                  {/* Left Volume Colophon (Spoiler-respectful for unreached volumes) */}
                                  <div className="flex flex-col justify-between lg:col-span-4 lg:border-r lg:border-white/10 lg:pr-7">
                                    <div>
                                      <p className="border-l border-[#c48448] pl-3.5 font-kai text-sm leading-7 text-[#f3ead8]">
                                        “{vol.epigraph}”
                                      </p>
                                      {showSummary ? (
                                        <p className="mt-4 text-xs leading-7 text-[#b2bab5]">
                                          {vol.summary}
                                        </p>
                                      ) : (
                                        <div className="mt-4">
                                          <p className="text-xs leading-6 text-[#85918c]">
                                            为免剧透，尚未读至此卷时默认收起提要。
                                          </p>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setRevealedSpoilers((prev) => ({
                                                ...prev,
                                                [vol.id]: true,
                                              }))
                                            }
                                            className="mt-2 text-[11px] tracking-[0.18em] text-[#d69f5c] underline decoration-[#d69f5c]/50 underline-offset-4 hover:text-[#ffe5ac]"
                                          >
                                            显露本卷提要
                                          </button>
                                        </div>
                                      )}
                                    </div>

                                    <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-[#8d9994]">
                                      <span>{vol.cjkCount.toLocaleString()} 净字</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          ambientAudio.playPageTurn();
                                          setTocOpen(false);
                                          onOpenChapter(vol.chapterStart, false);
                                        }}
                                        className="tracking-[0.16em] text-[#ffe5ac] hover:underline"
                                      >
                                        从此卷开读 →
                                      </button>
                                    </div>
                                  </div>

                                  {/* Right 10-Chapter Hairline Grid */}
                                  <div className="grid grid-cols-1 gap-x-9 sm:grid-cols-2 lg:col-span-8">
                                    {volChs.map((ch) => {
                                      const isCurrent = lastReadChapter === ch.id;
                                      return (
                                        <button
                                          key={ch.id}
                                          type="button"
                                          onClick={() => {
                                            ambientAudio.playPageTurn();
                                            setTocOpen(false);
                                            onOpenChapter(ch.id, false);
                                          }}
                                          className="group flex items-baseline justify-between border-b border-white/10 py-3 text-left transition hover:border-[#ffe5ac]/60"
                                        >
                                          <div className="flex items-baseline gap-3">
                                            <span className="font-mono text-[11px] text-[#84908b]">
                                              {String(ch.id).padStart(2, '0')}
                                            </span>
                                            <span
                                              className={`font-song text-sm tracking-[0.14em] transition sm:text-[15px] ${
                                                isCurrent
                                                  ? 'text-[#ffe5ac]'
                                                  : 'text-[#ece4d4] group-hover:text-[#ffe5ac]'
                                              }`}
                                            >
                                              {ch.title}
                                            </span>
                                          </div>
                                          <span className="text-[11px] text-[#7e8a85]">
                                            {isCurrent ? '上次读至' : `${ch.readMinutes} 分钟`}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quiet Archival Colophon at Bottom of Index Overlay */}
                <footer className="mt-12 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-[11px] tracking-[0.2em] text-[#838f8a] sm:flex-row sm:items-center">
                  <span>
                    《怛罗斯川》 · 八卷八十章 · {manifest.totalCjk.toLocaleString()} 净汉字 · 天宝八载至大历九年
                  </span>
                  <div className="flex flex-wrap items-center gap-4">
                    <span>方向键 ← → 可切换三幕书封</span>
                    {(lastReadChapter || bookCompleted) && (
                      <>
                        <span className="h-3 w-px bg-white/15" />
                        <button
                          type="button"
                          onClick={() => {
                            onResetProgress();
                            setAct(0);
                            setTocOpen(false);
                          }}
                          className="text-[#b8afa0] underline decoration-white/25 underline-offset-4 transition hover:text-[#ffebc6]"
                        >
                          重置阅读进度
                        </button>
                      </>
                    )}
                  </div>
                </footer>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
