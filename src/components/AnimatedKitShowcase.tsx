'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Move3d, ZoomIn, ZoomOut } from 'lucide-react';
import type { KitConfig } from '@/config/kits.config';
import { KITS } from '@/config/kits.config';
import { FluidSpring } from '@/lib/motion/spring';

interface AnimatedKitShowcaseProps {
  kit: KitConfig;
  onSelectKit?: (slug: string) => void;
  showControls?: boolean;
  showSwatches?: boolean;
  heightClass?: string;
}

/**
 * Vitrine plein-pied haute fluidité (60/120 fps) :
 * - Parallaxe 3D pilotée directement via ref + requestAnimationFrame (0 re-render React par frame)
 * - Transitions explicites (pas de `transition-all`)
 * - Cibles tactiles >= 44x44 px (a11y)
 */
export function AnimatedKitShowcase({
  kit,
  onSelectKit,
  showControls = true,
  showSwatches = false,
  heightClass = 'h-[500px] sm:h-[620px]',
}: AnimatedKitShowcaseProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltLayerRef = useRef<HTMLDivElement>(null);
  const springsRef = useRef<{
    rx: FluidSpring;
    ry: FluidSpring;
    tx: FluidSpring;
    ty: FluidSpring;
  } | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [entering, setEntering] = useState(false);
  const prevSlugRef = useRef(kit.slug);

  const orderedKits = [
    KITS.find((k) => k.slug === 'real-madrid')!,
    KITS.find((k) => k.slug === 'cote-divoire')!,
    KITS.find((k) => k.slug === 'rb-leipzig')!,
    KITS.find((k) => k.slug === 'leganes')!,
  ].filter(Boolean);

  useEffect(() => {
    if (prevSlugRef.current === kit.slug) return;
    prevSlugRef.current = kit.slug;
    setZoomed(false);
    setEntering(true);
    const id = window.setTimeout(() => setEntering(false), 540);
    return () => window.clearTimeout(id);
  }, [kit.slug]);

  useEffect(() => {
    const paint = () => {
      const el = tiltLayerRef.current;
      const sp = springsRef.current;
      if (!el || !sp) return;
      el.style.transform = `translate3d(${sp.tx.value.toFixed(2)}px, ${sp.ty.value.toFixed(2)}px, 0) rotateX(${sp.rx.value.toFixed(2)}deg) rotateY(${sp.ry.value.toFixed(2)}deg)`;
    };
    const rx = new FluidSpring(0, paint);
    const ry = new FluidSpring(0, paint);
    const tx = new FluidSpring(0, paint);
    const ty = new FluidSpring(0, paint);
    springsRef.current = { rx, ry, tx, ty };
    return () => {
      rx.stop();
      ry.stop();
      tx.stop();
      ty.stop();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = stageRef.current;
    const sp = springsRef.current;
    if (!el || !sp) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    // Ressorts X et Y indépendants (amortissement critique, interruptible)
    sp.rx.animateTo(-ny * 7, { dampingRatio: 1.0, response: 0.24, epsilon: 0.02 });
    sp.ry.animateTo(nx * 12, { dampingRatio: 1.0, response: 0.24, epsilon: 0.02 });
    sp.tx.animateTo(nx * 14, { dampingRatio: 1.0, response: 0.28, epsilon: 0.05 });
    sp.ty.animateTo(ny * 6, { dampingRatio: 1.0, response: 0.28, epsilon: 0.05 });
  };

  const handlePointerLeave = () => {
    const sp = springsRef.current;
    if (!sp) return;
    sp.rx.animateTo(0, { dampingRatio: 0.92, response: 0.42, epsilon: 0.02 });
    sp.ry.animateTo(0, { dampingRatio: 0.92, response: 0.42, epsilon: 0.02 });
    sp.tx.animateTo(0, { dampingRatio: 0.95, response: 0.42, epsilon: 0.05 });
    sp.ty.animateTo(0, { dampingRatio: 0.95, response: 0.42, epsilon: 0.05 });
  };

  const cycleKit = (dir: -1 | 1) => {
    if (!onSelectKit) return;
    const idx = orderedKits.findIndex((k) => k.slug === kit.slug);
    const next = orderedKits[(idx + dir + orderedKits.length) % orderedKits.length];
    if (next) onSelectKit(next.slug);
  };

  return (
    <div className="space-y-4">
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative mx-auto flex w-full flex-col items-center justify-end overflow-visible rounded-[var(--radius-xl)] ${heightClass}`}
        style={{ perspective: '1200px' }}
      >
        {/* Socle lumineux 3D sous les crampons */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-1/2 h-10 w-[72%] max-w-[340px] -translate-x-1/2 rounded-[100%] border-2 transition-[border-color] duration-700"
          style={{
            backgroundColor: 'rgba(6, 7, 11, 0.42)',
            borderColor: kit.pageTheme.accent,
            boxShadow: `0 0 32px -4px ${kit.pageTheme.accent}, inset 0 0 18px -6px ${kit.pageTheme.accent}`,
            transform: 'translateX(-50%) rotateX(68deg)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1/2 h-12 w-[82%] max-w-[390px] -translate-x-1/2 rounded-[100%] border opacity-45 transition-[border-color] duration-700"
          style={{
            borderColor: kit.pageTheme.gold,
            transform: 'translateX(-50%) rotateX(68deg)',
          }}
        />

        {/* Silhouette détourée pleine hauteur avec tilt 3D ref-driven */}
        <div
          ref={tiltLayerRef}
          className="relative z-10 flex h-full w-full items-end justify-center pb-5"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {kit.imageUrl ? (
            <div
              key={kit.slug}
              className={`flex h-full w-full items-end justify-center ${
                entering ? 'kit-image-enter' : 'kit-image-idle'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={kit.imageUrl}
                alt={`Yann Diomandé — ${kit.teamName}`}
                className="block h-full w-auto max-w-full select-none object-contain object-bottom transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  transform: zoomed ? 'scale(1.32) translateY(8%)' : 'scale(1)',
                  filter: 'drop-shadow(0 28px 38px rgba(0, 0, 0, 0.62))',
                }}
                decoding="async"
                fetchPriority="high"
                draggable={false}
              />
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-3xl" style={{ color: 'var(--text-primary)' }}>
                {kit.teamName}
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                Visuel en attente
              </p>
            </div>
          )}
        </div>

        {/* Badge mouvement discret */}
        <span
          className="pointer-events-none absolute start-2 top-2 z-20 hidden items-center gap-1.5 rounded-full border px-3 py-1 font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.14em] backdrop-blur-md transition-colors duration-500 sm:inline-flex"
          style={{
            backgroundColor: 'rgba(10, 12, 18, 0.62)',
            borderColor: 'var(--theme-border-strong)',
            color: 'var(--theme-gold)',
          }}
        >
          <Move3d className="h-3.5 w-3.5" strokeWidth={1.75} />
          Incliner
        </span>

        {/* Bouton Zoom (>= 44px tactile + alignement optique) */}
        {showControls && (
          <div className="pointer-events-auto absolute end-2 top-2 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-pressed={zoomed}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border pe-4 ps-3.5 text-xs font-medium backdrop-blur-md transition-[border-color,transform] duration-200 hover:border-[var(--theme-gold)] active:scale-[0.97]"
              style={{
                backgroundColor: 'rgba(10, 12, 18, 0.72)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-primary)',
              }}
            >
              {zoomed ? (
                <ZoomOut className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <ZoomIn className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>{zoomed ? 'Vue complète' : 'Zoom'}</span>
            </button>
          </div>
        )}

        {/* Flèches Précédent / Suivant (>= 44x44 px) */}
        {onSelectKit && (
          <>
            <button
              type="button"
              aria-label="Maillot précédent"
              onClick={() => cycleKit(-1)}
              className="absolute start-0 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color] duration-200 hover:scale-105 hover:border-[var(--theme-gold)] active:scale-95"
              style={{
                backgroundColor: 'rgba(10, 12, 18, 0.72)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-primary)',
              }}
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              aria-label="Maillot suivant"
              onClick={() => cycleKit(1)}
              className="absolute end-0 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color] duration-200 hover:scale-105 hover:border-[var(--theme-gold)] active:scale-95"
              style={{
                backgroundColor: 'rgba(10, 12, 18, 0.72)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-primary)',
              }}
            >
              <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </>
        )}
      </div>

      {/* Miniatures des 4 maillots (2x2 confortable sur petit écran, 4 colonnes dès sm) */}
      {showSwatches && onSelectKit && (
        <div
          role="radiogroup"
          aria-label="Choisir le maillot"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          {orderedKits.map((item) => {
            const active = item.slug === kit.slug;
            return (
              <button
                key={item.slug}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelectKit(item.slug)}
                className="card-shine-host group relative flex min-h-11 flex-col items-center gap-1.5 overflow-hidden rounded-[16px] border p-2 transition-[transform,border-color,background-color] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97]"
                style={{
                  backgroundColor: active
                    ? item.pageTheme.surfaceRaised
                    : 'rgba(255, 255, 255, 0.04)',
                  borderColor: active
                    ? 'var(--theme-gold)'
                    : 'rgba(255, 255, 255, 0.12)',
                  boxShadow: active ? 'var(--glow-gold), var(--shadow-card)' : 'none',
                  transform: active ? 'translateY(-3px)' : 'translateY(0)',
                }}
              >
                <div className="relative flex h-16 w-full items-end justify-center rounded-[8px] sm:h-20">
                  {item.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={`Yann Diomandé — ${item.teamName}`}
                      className="h-full w-auto max-w-full object-contain object-bottom transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                </div>
                <span
                  className="font-[family-name:var(--font-mono)] text-[0.62rem] font-medium uppercase tracking-wider"
                  style={{
                    color: active ? 'var(--theme-gold)' : 'var(--text-secondary)',
                  }}
                >
                  {item.shortName}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
