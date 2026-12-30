'use client';

import dynamic from 'next/dynamic';

export { LuxuryHeroScene as LazyLuxuryHeroScene } from './LuxuryHeroScene';
export { AtelierBlueprint3D as LazyAtelierBlueprint3D } from './AtelierBlueprint3D';
export { VestiaireExperience as LazyVestiaireExperience } from './VestiaireExperience';

function SceneLoadingBox({ heightClass = 'h-[420px]' }: { heightClass?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Chargement de la scène interactive"
      className={`flex w-full items-center justify-center rounded-[var(--radius-lg)] text-xs font-[family-name:var(--font-mono)] uppercase tracking-[0.14em] ${heightClass}`}
      style={{
        backgroundColor: 'color-mix(in srgb, var(--theme-surface) 80%, transparent)',
        color: 'var(--text-muted)',
      }}
    >
      Initialisation du globe 3D…
    </div>
  );
}

export const LazyKitHeroScene = dynamic(
  () => import('./KitHeroScene').then((m) => m.KitHeroScene),
  { ssr: false, loading: () => <SceneLoadingBox heightClass="h-[430px] sm:h-[500px]" /> }
);

export const LazyJourneyGlobe = dynamic(
  () => import('./JourneyGlobe').then((m) => m.JourneyGlobe),
  { ssr: false, loading: () => <SceneLoadingBox heightClass="h-[340px] lg:h-[380px]" /> }
);
