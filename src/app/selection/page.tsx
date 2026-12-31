import type { Metadata } from 'next';
import {
  getControlStatForTeam,
  getLastSyncTimestamp,
  loadSiteData,
} from '@/lib/stats/queries';
import { KitThemeSync } from '@/components/KitThemeProvider';
import { LiveTeamOverview } from '@/components/LiveTeamOverview';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Côte d’Ivoire',
  description: 'Statistiques, matchs et parcours de Yann Diomandé avec la sélection ivoirienne.',
};

export default async function SelectionPage() {
  const { controlStats, matches, fixtures, syncStatus } = await loadSiteData();
  const controlStat = getControlStatForTeam(controlStats, 'cote-divoire');
  const lastSyncAt = getLastSyncTimestamp(syncStatus);

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] theme-transition"
      style={{
        color: 'var(--text-primary)',
        paddingBlock: 'clamp(28px, 4vw, 56px)',
      }}
    >
      <KitThemeSync slug="cote-divoire" />
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <LiveTeamOverview
          teamSlug="cote-divoire"
          controlStat={controlStat}
          initialMatches={matches}
          initialFixtures={fixtures}
          initialLastSyncAt={lastSyncAt}
        />
      </div>
    </div>
  );
}
