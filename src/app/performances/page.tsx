import type { Metadata } from 'next';
import { findNextFixture, getLastSyncTimestamp, loadSiteData } from '@/lib/stats/queries';
import type { PeriodView } from '@/lib/stats/periods';
import { PerformancesExplorer } from '@/components/PerformancesExplorer';
import { SectionHeader } from '@/components/ui/SectionHeader';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Performances',
  description: 'Bilans statistiques de Yann Diomandé match par match, récents, semaine, mois et année (fuseau Africa/Abidjan).',
};

const VALID_VIEWS = new Set<PeriodView>([
  'matchs',
  'recent',
  'semaine',
  'mois',
  'annee',
]);

export default async function PerformancesPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string; view?: string }>;
}) {
  const sp = await searchParams;
  const { profile, controlStats, matches, fixtures, syncStatus } = await loadSiteData();

  const currentClubSlug = profile?.current_club_slug ?? 'real-madrid';
  const initialTeam = sp.team ?? 'all';
  const initialView: PeriodView =
    sp.view && VALID_VIEWS.has(sp.view as PeriodView)
      ? (sp.view as PeriodView)
      : 'matchs';

  const nextFixture = findNextFixture(
    fixtures,
    initialTeam === 'all' ? currentClubSlug : initialTeam
  );
  const lastSyncAt = getLastSyncTimestamp(syncStatus);

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] theme-transition"
      style={{
        color: 'var(--text-primary)',
        paddingBlock: 'clamp(40px, 6vw, 84px)',
      }}
    >
      <div className="mx-auto max-w-[1320px] space-y-8 px-4 sm:px-6 lg:px-8">
        <SectionHeader
          as="h1"
          eyebrow="Heure d’Abidjan"
          title="Stats &"
          highlight="notes"
          subtitle="Touche une équipe pour filtrer ses matchs, ses buts et sa courbe de notes."
        />

        <PerformancesExplorer
          allMatches={matches}
          controlStats={controlStats}
          initialFixtures={fixtures}
          initialLastSyncAt={lastSyncAt}
          nextFixture={nextFixture}
          initialTeamSlug={initialTeam}
          initialView={initialView}
        />
      </div>
    </div>
  );
}
