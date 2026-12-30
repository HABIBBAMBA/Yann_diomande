'use client';

import type { KitConfig } from '@/config/kits.config';
import { KitThemeSync } from '@/components/KitThemeProvider';
import { AnimatedKitShowcase } from '@/components/AnimatedKitShowcase';

interface KitHeroSceneProps {
  kit: KitConfig;
  defaultOrbitEnabled?: boolean;
  showFlag?: boolean;
  onSelectKit?: (slug: string) => void;
  showSwatches?: boolean;
  heightClass?: string;
}

/**
 * Vitrine de maillot animée pour /selection, /club/[slug] et /vestiaire :
 * affiche le visuel HD fourni avec tilt 3D, respiration et crossfade,
 * et synchronise automatiquement la couleur de toute la page sur ce maillot.
 */
export function KitHeroScene({
  kit,
  onSelectKit,
  showSwatches = false,
  heightClass = 'h-[460px] sm:h-[560px]',
}: KitHeroSceneProps) {
  return (
    <>
      <KitThemeSync slug={kit.slug} />
      <AnimatedKitShowcase
        kit={kit}
        onSelectKit={onSelectKit}
        showControls
        showSwatches={showSwatches}
        heightClass={heightClass}
      />
    </>
  );
}
