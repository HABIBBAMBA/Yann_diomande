'use client';

import { KITS } from '@/config/kits.config';
import { useKitTheme } from './KitThemeProvider';

/**
 * Calque d'arrière-plan plein écran dynamique :
 * - Affiche la photo de Yann Diomandé correspondant au club/maillot actif
 * - Crossfade fluide (700 ms) sans saut ni flash blanc
 * - Voile éditorial teinté aux couleurs du thème pour garantir une lisibilité parfaite
 */
export function ClubBackgroundLayer() {
  const { activeSlug } = useKitTheme();
  const kitsWithBg = KITS.filter((k) => Boolean(k.backgroundUrl));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {kitsWithBg.map((kit) => {
        const isActive = kit.slug === activeSlug;
        // La photo studio du Real Madrid ayant un fond clair, on ajuste légèrement
        // son opacité pour garder la même profondeur cinématique que les autres.
        const targetOpacity = isActive
          ? kit.slug === 'real-madrid'
            ? 0.28
            : 0.36
          : 0;

        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={kit.slug}
            src={kit.backgroundUrl}
            alt=""
            loading={isActive ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={isActive ? 'high' : 'low'}
            className="absolute inset-0 h-full w-full select-none object-cover duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              objectPosition: kit.slug === 'leganes' ? '50% 22%' : '50% 16%',
              opacity: targetOpacity,
              transform: isActive ? 'scale(1.02)' : 'scale(1.06)',
              transitionProperty: 'opacity, transform',
              filter:
                kit.slug === 'real-madrid'
                  ? 'contrast(1.06) brightness(0.76) saturate(0.95)'
                  : 'contrast(1.04) brightness(0.82)',
            }}
            draggable={false}
          />
        );
      })}

      {/* Voile directionnel aux couleurs du club actif pour un contraste texte irréprochable */}
      <div
        className="absolute inset-0 transition-[background] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          background:
            'linear-gradient(100deg, color-mix(in srgb, var(--theme-bg) 88%, transparent) 0%, color-mix(in srgb, var(--theme-bg) 62%, transparent) 48%, color-mix(in srgb, var(--theme-bg) 78%, transparent) 100%)',
        }}
      />

      {/* Dégradé vertical haut/bas pour fondre proprement la navbar et le footer */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, color-mix(in srgb, var(--theme-bg-alt) 58%, transparent) 0%, transparent 22%, transparent 74%, color-mix(in srgb, var(--theme-bg-alt) 86%, transparent) 100%)',
        }}
      />
    </div>
  );
}
