'use client';

import { KITS } from '@/config/kits.config';
import { useKitTheme } from './KitThemeProvider';

/**
 * Arrière-plan discret et net par équipe, calibré selon la polarité (ivoire clair ou émeraude sombre).
 */
export function ClubBackgroundLayer() {
  const { activeSlug, activeKit } = useKitTheme();
  const kitsWithBg = KITS.filter((k) => Boolean(k.backgroundUrl));
  const isLight = activeKit.pageTheme.mode === 'light';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ backgroundColor: 'var(--theme-bg)' }}
    >
      {kitsWithBg.map((kit) => {
        const isActive = kit.slug === activeSlug;
        const targetOpacity = isActive ? (isLight ? 0.05 : 0.12) : 0;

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

      {/* Voile uniforme pour préserver la netteté papier ivoire ou émeraude profond */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: isLight
            ? 'color-mix(in srgb, var(--theme-bg) 88%, transparent)'
            : 'color-mix(in srgb, var(--theme-bg) 82%, transparent)',
        }}
      />
    </div>
  );
}
