'use client';

import { KITS } from '@/config/kits.config';
import { useKitTheme } from './KitThemeProvider';

/**
 * Arrière-plan net et sobre par équipe (voile uniforme, zéro flou radial boueux).
 */
export function ClubBackgroundLayer() {
  const { activeSlug } = useKitTheme();
  const kitsWithBg = KITS.filter((k) => Boolean(k.backgroundUrl));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ backgroundColor: 'var(--theme-bg)' }}
    >
      {kitsWithBg.map((kit) => {
        const isActive = kit.slug === activeSlug;
        const targetOpacity = isActive ? (kit.slug === 'real-madrid' ? 0.16 : 0.22) : 0;

        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={kit.slug}
            src={kit.backgroundUrl}
            alt=""
            loading={isActive ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={isActive ? 'high' : 'low'}
            className="absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-500 ease-out"
            style={{
              objectPosition: kit.slug === 'leganes' ? '50% 22%' : '50% 16%',
              opacity: targetOpacity,
            }}
            draggable={false}
          />
        );
      })}

      {/* Voile uni léger pour un contraste net sans fondus artificiels */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--theme-bg) 68%, transparent)',
        }}
      />
    </div>
  );
}
