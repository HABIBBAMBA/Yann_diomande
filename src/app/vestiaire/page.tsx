import type { Metadata } from 'next';
import { loadSiteData } from '@/lib/stats/queries';
import { LazyVestiaireExperience } from '@/components/three/LazyScenes';
import { SectionHeader } from '@/components/ui/SectionHeader';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Vestiaire',
  description: 'Choisissez un maillot de Yann Diomandé pour changer instantanément le thème de la page et les statistiques affichées.',
};

export default async function VestiairePage({
  searchParams,
}: {
  searchParams: Promise<{ kit?: string }>;
}) {
  const sp = await searchParams;
  const { profile, controlStats, matches } = await loadSiteData();
  const initialSlug = sp.kit ?? profile?.current_club_slug ?? 'real-madrid';

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] theme-transition"
      style={{
        color: 'var(--text-primary)',
        paddingBlock: 'clamp(56px, 8vw, 110px)',
      }}
    >
      <div className="mx-auto max-w-[1320px] space-y-12 px-4 sm:px-6 lg:px-8">
        <SectionHeader
          as="h1"
          eyebrow="01 — VESTIAIRE INTERACTIF"
          title="Le vestiaire de"
          highlight="Yann Diomandé"
          subtitle="Explorez les maillots et le parcours de Yann Diomandé."
        />

        <LazyVestiaireExperience
          initialSlug={initialSlug}
          controlStats={controlStats}
          matches={matches}
        />
      </div>
    </div>
  );
}
