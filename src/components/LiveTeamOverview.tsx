'use client';

import { useMemo } from 'react';
import type {
  CareerMilestoneRow,
  FixtureRow,
  PlayerMatchStatsRow,
  SeasonControlStatsRow,
} from '@/types/database';
import { useRealtimeMatchState } from '@/hooks/useRealtimeMatchState';
import { TeamOverviewView } from './TeamOverviewView';

const LIVE_STATUSES = new Set([
  '1H',
  'HT',
  '2H',
  'ET',
  'BT',
  'P',
  'SUSP',
  'INT',
  'LIVE',
]);

interface LiveTeamOverviewProps {
  teamSlug: string;
  controlStat: SeasonControlStatsRow | null;
  initialMatches: PlayerMatchStatsRow[];
  initialFixtures: FixtureRow[];
  initialLastSyncAt: string | null;
  milestones?: CareerMilestoneRow[];
  isCurrentClub?: boolean;
}

/**
 * Enveloppe temps réel pour /selection et /club/[slug] :
 * met à jour automatiquement les matchs, notes et bandeau direct via Supabase Realtime.
 */
export function LiveTeamOverview({
  teamSlug,
  controlStat,
  initialMatches,
  initialFixtures,
  initialLastSyncAt,
  milestones = [],
  isCurrentClub = false,
}: LiveTeamOverviewProps) {
  const { matches, fixtures } = useRealtimeMatchState({
    initialMatches,
    initialFixtures,
    initialLastSyncAt,
  });

  const teamMatches = useMemo(
    () => matches.filter((m) => m.team_slug === teamSlug),
    [matches, teamSlug]
  );

  const liveFixture = useMemo(
    () =>
      fixtures.find(
        (f) => f.team_slug === teamSlug && LIVE_STATUSES.has(f.match_status)
      ) ?? null,
    [fixtures, teamSlug]
  );

  const upcomingFixtures = useMemo(() => {
    const nowMs = Date.now();
    return fixtures
      .filter((f) => {
        const kickoffMs = new Date(f.kickoff_at).getTime();
        return (
          f.team_slug === teamSlug &&
          f.match_status === 'NS' &&
          Number.isFinite(kickoffMs) &&
          kickoffMs >= nowMs
        );
      })
      .sort((a, b) => new Date(a.kickoff_at).getTime() - new Date(b.kickoff_at).getTime())
      .slice(0, 4);
  }, [fixtures, teamSlug]);

  const nextFixture = upcomingFixtures[0] ?? null;

  return (
    <TeamOverviewView
      teamSlug={teamSlug}
      controlStat={controlStat}
      teamMatches={teamMatches}
      liveFixture={liveFixture}
      nextFixture={nextFixture}
      upcomingFixtures={upcomingFixtures}
      milestones={milestones}
      isCurrentClub={isCurrentClub}
    />
  );
}
