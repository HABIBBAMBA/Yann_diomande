'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { useKitTheme } from '@/components/KitThemeProvider';

interface DribbleMove {
  index: string;
  at: number;
  title: string;
  subtitle: string;
}

const DRIBBLE_MOVES: DribbleMove[] = [
  {
    index: '01',
    at: 0.0,
    title: 'Contrôle orienté',
    subtitle: 'Premier toucher vers l’avant, regard déjà levé.',
  },
  {
    index: '02',
    at: 0.24,
    title: 'Feinte de corps',
    subtitle: 'Changement d’appui sec pour déséquilibrer le vis-à-vis.',
  },
  {
    index: '03',
    at: 0.48,
    title: 'Crochet extérieur',
    subtitle: 'Le ballon coupe la ligne, l’espace s’ouvre.',
  },
  {
    index: '04',
    at: 0.72,
    title: 'Accélération',
    subtitle: 'Pleine vitesse dans le couloir, balle collée au pied.',
  },
  {
    index: '05',
    at: 0.9,
    title: 'Finition',
    subtitle: 'En équilibre dans la surface, prêt à frapper.',
  },
];

function RealisticBallSvg() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="ballShade" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E6E8EE" />
          <stop offset="88%" stopColor="#9DA3AE" />
          <stop offset="100%" stopColor="#5D6470" />
        </radialGradient>
        <clipPath id="ballClip">
          <circle cx="50" cy="50" r="46" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#ballShade)" />
      <g clipPath="url(#ballClip)" fill="#181C24">
        {/* Pentagone central */}
        <polygon points="50,33 65,44 59,62 41,62 35,44" />
        {/* Panneaux périphériques */}
        <polygon points="50,0 64,14 50,23 36,14" />
        <polygon points="94,28 84,42 73,37 78,20" />
        <polygon points="6,28 22,20 27,37 16,42" />
        <polygon points="84,78 68,72 67,58 84,56 96,64" />
        <polygon points="16,78 4,64 16,56 33,58 32,72" />
        <polygon points="50,96 36,84 44,75 56,75 64,84" />
        {/* Coutures fines */}
        <g stroke="#2C323E" strokeWidth="1.6" fill="none" opacity="0.72">
          <line x1="50" y1="33" x2="50" y2="23" />
          <line x1="65" y1="44" x2="73" y2="37" />
          <line x1="35" y1="44" x2="27" y2="37" />
          <line x1="59" y1="62" x2="67" y2="58" />
          <line x1="41" y1="62" x2="33" y2="58" />
          <line x1="59" y1="62" x2="56" y2="75" />
          <line x1="41" y1="62" x2="44" y2="75" />
        </g>
      </g>
      {/* Reflet spéculaire stadium */}
      <ellipse
        cx="36"
        cy="28"
        rx="14"
        ry="7"
        transform="rotate(-24 36 28)"
        fill="#FFFFFF"
        opacity="0.48"
      />
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/**
 * Scène signature de l'accueil pilotée par le scroll (60/120 fps, composite-only) :
 * - À chaque pixel de défilement, Yann Diomandé (vraie photo HD au maillot actif)
 *   slalome sur la pelouse tandis que le ballon tourne et croise devant ses appuis.
 * - Zéro re-render React par frame de scroll : tout passe par `requestAnimationFrame` + refs.
 * - Respecte strictement `prefers-reduced-motion`.
 */
export function ScrollDribblePitch() {
  const { activeKit } = useKitTheme();
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const turfRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const playerShadowRef = useRef<HTMLDivElement>(null);
  const ballWrapRef = useRef<HTMLDivElement>(null);
  const ballSpinRef = useRef<HTMLDivElement>(null);
  const ballShadowRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const gateRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeStep, setActiveStep] = useState(0);
  const activeStepRef = useRef(0);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      if (progressBarRef.current) progressBarRef.current.style.transform = 'scaleX(0.5)';
      return;
    }

    let target = 0;
    let smooth = 0;
    let rafId: number | null = null;

    const measureTarget = () => {
      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(track.offsetHeight - window.innerHeight, 1);
      const raw = -rect.top / maxScroll;
      target = Math.max(0, Math.min(1, raw));
    };

    const renderFrame = (p: number, vel: number) => {
      const stageW = stage.clientWidth || 1000;
      const isCompact = stageW < 640;

      // Amplitude de traversée adaptée au mobile comme au bureau
      const travelX = (p - 0.5) * (isCompact ? stageW * 0.44 : Math.min(stageW * 0.56, 660));
      const phase = p * Math.PI * 4.5;
      const ballPhase = phase + 0.72;

      const bodyBobY = -Math.abs(Math.sin(phase)) * (isCompact ? 9 : 14);
      const leanDeg =
        Math.cos(phase) * (isCompact ? 3.8 : 5.2) +
        Math.max(-6, Math.min(6, vel * 95));
      const strideScaleY = 1 - Math.abs(Math.cos(phase)) * 0.025;

      // Mouvement du ballon en crochet gauche/droite devant les appuis
      const ballSwingX = Math.sin(ballPhase) * (isCompact ? 46 : 74);
      const ballHopY = -Math.abs(Math.sin(ballPhase * 1.15)) * (isCompact ? 10 : 16);
      const ballSpinDeg = p * 1440 + Math.sin(ballPhase) * 90;
      const speedStrength = Math.min(1, Math.abs(vel) * 28 + p * 0.18);

      if (turfRef.current) {
        turfRef.current.style.transform = `translate3d(${(-p * (isCompact ? 150 : 280)).toFixed(1)}px, 0, 0)`;
      }

      if (playerRef.current) {
        playerRef.current.style.transform = `translate3d(${travelX.toFixed(1)}px, ${bodyBobY.toFixed(1)}px, 0) rotate(${leanDeg.toFixed(2)}deg) scaleY(${strideScaleY.toFixed(3)})`;
      }

      if (playerShadowRef.current) {
        const shScale = 1 - Math.abs(Math.sin(phase)) * 0.18;
        playerShadowRef.current.style.transform = `translate3d(${travelX.toFixed(1)}px, 0, 0) scaleX(${shScale.toFixed(3)})`;
      }

      if (ballWrapRef.current) {
        ballWrapRef.current.style.transform = `translate3d(${(travelX + ballSwingX).toFixed(1)}px, ${ballHopY.toFixed(1)}px, 0)`;
      }

      if (ballSpinRef.current) {
        ballSpinRef.current.style.transform = `rotate(${ballSpinDeg.toFixed(1)}deg)`;
      }

      if (ballShadowRef.current) {
        const bSh = 1 - Math.abs(Math.sin(ballPhase * 1.15)) * 0.35;
        ballShadowRef.current.style.transform = `translate3d(${(travelX + ballSwingX).toFixed(1)}px, 0, 0) scaleX(${bSh.toFixed(3)})`;
        ballShadowRef.current.style.opacity = `${(0.75 - Math.abs(ballHopY) * 0.02).toFixed(2)}`;
      }

      if (trailRef.current) {
        trailRef.current.style.transform = `translate3d(${(travelX + ballSwingX - (isCompact ? 62 : 110)).toFixed(1)}px, 0, 0) scaleX(${(0.3 + speedStrength * 0.95).toFixed(3)})`;
        trailRef.current.style.opacity = `${(0.18 + speedStrength * 0.65).toFixed(2)}`;
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, p).toFixed(4)})`;
      }

      // Allume les 5 portes dorées à mesure que Yann les dribble
      let nextStep = 0;
      DRIBBLE_MOVES.forEach((m, i) => {
        const passed = p >= m.at - 0.02;
        if (passed) nextStep = i;
        const gateEl = gateRefs.current[i];
        if (gateEl) {
          gateEl.style.opacity = passed ? '1' : '0.26';
          gateEl.style.transform = passed ? 'translate3d(0, 0, 0) scale(1.08)' : 'translate3d(0, 4px, 0) scale(0.92)';
        }
      });

      if (nextStep !== activeStepRef.current) {
        activeStepRef.current = nextStep;
        setActiveStep(nextStep);
      }
    };

    const tick = () => {
      const diff = target - smooth;
      smooth += diff * 0.16;
      if (Math.abs(diff) < 0.0006) {
        smooth = target;
        renderFrame(smooth, 0);
        rafId = null;
        return;
      }
      renderFrame(smooth, diff);
      rafId = requestAnimationFrame(tick);
    };

    const schedule = () => {
      measureTarget();
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    measureTarget();
    smooth = target;
    renderFrame(smooth, 0);

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  const currentMove = DRIBBLE_MOVES[activeStep] ?? DRIBBLE_MOVES[0];
  const accentColor = activeKit.pageTheme.accent || '#E0B865';

  return (
    <section
      ref={trackRef}
      aria-label="Séquence de dribbles de Yann Diomandé au défilement"
      className="relative h-[220vh] w-full overflow-x-clip border-b theme-transition"
      style={{ borderColor: 'var(--theme-border)' }}
    >
      <div
        ref={stageRef}
        className="sticky top-16 flex h-[calc(100dvh-4rem)] min-h-[540px] w-full flex-col justify-between overflow-hidden px-4 py-8 sm:px-8 sm:py-10"
        style={{
          background: `radial-gradient(ellipse 80% 58% at 50% 72%, color-mix(in srgb, ${accentColor} 18%, transparent) 0%, transparent 72%), linear-gradient(180deg, rgba(6, 7, 11, 0.92) 0%, rgba(10, 12, 16, 0.88) 55%, rgba(8, 20, 14, 0.94) 100%)`,
        }}
      >
        {/* Bandeau éditorial haut */}
        <div className="relative z-20 mx-auto flex w-full max-w-[1320px] items-start justify-between gap-4">
          <div className="space-y-2">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.18em]"
              style={{ color: accentColor }}
            >
              En action · Faites défiler
            </p>
            <h2
              className="font-display text-3xl font-medium leading-tight sm:text-5xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {currentMove.index} —{' '}
              <span className="italic" style={{ color: accentColor }}>
                {currentMove.title}
              </span>
            </h2>
            <p
              className="max-w-md text-xs leading-relaxed sm:text-sm"
              style={{ color: 'var(--text-secondary)' }}
            >
              {currentMove.subtitle}
            </p>
          </div>

          <div
            className="hidden items-center gap-2 rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-mono)] text-[0.66rem] uppercase tracking-[0.14em] sm:inline-flex"
            style={{
              borderColor: 'rgba(255, 255, 255, 0.14)',
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              color: 'var(--text-muted)',
            }}
          >
            <ArrowDown className="h-3.5 w-3.5" style={{ color: accentColor }} />
            <span>Scrollez pour dribbler</span>
          </div>
        </div>

        {/* Pelouse & lignes en parallaxe */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(8, 22, 15, 0) 0%, rgba(11, 36, 23, 0.55) 40%, rgba(7, 24, 15, 0.92) 100%)',
          }}
        >
          {/* Bandes de gazon + ligne médiane mobiles */}
          <div
            ref={turfRef}
            className="absolute inset-y-0 -left-40 flex w-[180%]"
            style={{ willChange: 'transform' }}
          >
            {Array.from({ length: 14 }).map((_, i) => (
              <div
                key={i}
                className="h-full flex-1 border-r"
                style={{
                  backgroundColor:
                    i % 2 === 0 ? 'rgba(255, 255, 255, 0.028)' : 'transparent',
                  borderColor: 'rgba(255, 255, 255, 0.045)',
                }}
              />
            ))}
          </div>

          {/* Ligne de touche et arc de surface */}
          <div
            className="absolute inset-x-0 bottom-16 h-px"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
          />
          <div
            className="absolute bottom-[-80px] left-1/2 h-[220px] w-[420px] -translate-x-1/2 rounded-full border"
            style={{ borderColor: 'rgba(255, 255, 255, 0.12)' }}
          />
        </div>

        {/* Mot monumental en filigrane */}
        <div
          aria-hidden="true"
          className="font-display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center text-[clamp(4.5rem,17vw,14rem)] font-semibold italic leading-none tracking-tight opacity-[0.045]"
          style={{ color: accentColor }}
        >
          Dribble
        </div>

        {/* Scène centrale : Yann Diomandé + ballon + ombre + traînée cinétique */}
        <div className="relative z-10 flex flex-1 items-end justify-center pb-10 sm:pb-12">
          {/* Ombre au sol du joueur */}
          <div
            ref={playerShadowRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 h-5 w-44 rounded-full sm:bottom-12 sm:w-56"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0,0,0,0.72) 0%, transparent 72%)',
              willChange: 'transform',
            }}
          />

          {/* Silhouette HD de Yann Diomandé au maillot actif */}
          <div
            ref={playerRef}
            className="relative z-10 flex h-[clamp(260px,50dvh,430px)] origin-bottom items-end justify-center"
            style={{ willChange: 'transform' }}
          >
            {activeKit.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeKit.imageUrl}
                alt={`Yann Diomandé en plein dribble — ${activeKit.teamName}`}
                className="h-full w-auto max-w-none select-none object-contain object-bottom drop-shadow-[0_24px_38px_rgba(0,0,0,0.62)]"
                draggable={false}
              />
            )}
          </div>

          {/* Traînée lumineuse derrière le ballon */}
          <div
            ref={trailRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[62px] z-10 h-2.5 w-24 origin-right rounded-full sm:bottom-[72px] sm:w-40"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${accentColor} 100%)`,
              opacity: 0.25,
              willChange: 'transform, opacity',
            }}
          />

          {/* Ombre du ballon */}
          <div
            ref={ballShadowRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-9 z-10 h-3 w-12 rounded-full sm:bottom-11 sm:w-14"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0,0,0,0.75) 0%, transparent 72%)',
              willChange: 'transform, opacity',
            }}
          />

          {/* Ballon de football réaliste qui tourne et croise devant ses appuis */}
          <div
            ref={ballWrapRef}
            className="pointer-events-none absolute bottom-11 z-20 h-12 w-12 sm:bottom-12 sm:h-16 sm:w-16"
            style={{ willChange: 'transform' }}
          >
            <div
              ref={ballSpinRef}
              className="h-full w-full"
              style={{ willChange: 'transform' }}
            >
              <RealisticBallSvg />
            </div>
          </div>
        </div>

        {/* 5 portes slalom & barre de progression */}
        <div className="relative z-20 mx-auto w-full max-w-[1320px] space-y-3">
          <div className="flex items-center justify-between gap-2">
            {DRIBBLE_MOVES.map((m, i) => (
              <div
                key={m.index}
                ref={(el) => {
                  gateRefs.current[i] = el;
                }}
                className="flex flex-col items-center gap-1 transition-none"
                style={{ opacity: i === 0 ? 1 : 0.26, willChange: 'transform, opacity' }}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: accentColor,
                    boxShadow: `0 0 12px ${accentColor}`,
                  }}
                />
                <span
                  className="hidden font-[family-name:var(--font-mono)] text-[0.6rem] uppercase tracking-[0.12em] sm:block"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {m.title}
                </span>
              </div>
            ))}
          </div>

          <div
            className="h-0.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.12)' }}
          >
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left"
              style={{
                transform: 'scaleX(0.02)',
                backgroundColor: accentColor,
                willChange: 'transform',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
