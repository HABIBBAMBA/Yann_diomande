import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getKitBySlug } from '@/config/kits.config';
import {
  getControlStatForTeam,
  getLastSyncTimestamp,
  loadSiteData,
} from '@/lib/stats/queries';
import { KitThemeSync } from '@/components/KitThemeProvider';
import { LiveTeamOverview } from '@/components/LiveTeamOverview';
import { FormerClubSummaryView } from '@/components/FormerClubSummaryView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const kit = getKitBySlug(slug);
  return {
    title: kit.teamName,
    description: `Statistiques de Yann Diomandé sous le maillot de ${kit.teamName}.`,
  };
}

export default async function ClubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (slug === 'cote-divoire') {
    redirect('/selection');
  }

  const { profile, controlStats, matches, fixtures, milestones, syncStatus } =
    await loadSiteData();
  const currentClubSlug = profile?.current_club_slug ?? 'real-madrid';
  const isCurrentClub = currentClubSlug === slug;
  const controlStat = getControlStatForTeam(controlStats, slug);
  const lastSyncAt = getLastSyncTimestamp(syncStatus);
  const teamMatches = matches.filter((m) => m.team_slug === slug);

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] theme-transition"
      style={{
        color: 'var(--text-primary)',
        paddingBlock: 'clamp(28px, 4vw, 56px)',
      }}
    >
      <KitThemeSync slug={slug} />
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        {isCurrentClub ? (
          <LiveTeamOverview
            teamSlug={slug}
            controlStat={controlStat}
            initialMatches={matches}
            initialFixtures={fixtures}
            initialLastSyncAt={lastSyncAt}
            milestones={milestones}
            isCurrentClub
          />
        ) : (
          <FormerClubSummaryView
            teamSlug={slug}
            controlStat={controlStat}
            teamMatches={teamMatches}
            currentClubSlug={currentClubSlug}
          />
        )}
      </div>
    </div>
  );
}
