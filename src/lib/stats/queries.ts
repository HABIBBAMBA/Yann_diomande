/**
 * Couche de lecture serveur Supabase (aucune statistique en dur).
 * En cas d'indisponibilité de Supabase ou de données manquantes, retourne null / []
 * afin que l'interface affiche « En attente » et la date de sync_status.
 */
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  CareerMilestoneRow,
  FixtureRow,
  HonorTrophyRow,
  NewsArticleRow,
  PartnershipRow,
  PlayerMatchStatsRow,
  PlayerProfileRow,
  SeasonControlStatsRow,
  SyncStatusRow,
} from '@/types/database';

export interface SiteDataBundle {
  profile: PlayerProfileRow | null;
  controlStats: SeasonControlStatsRow[];
  matches: PlayerMatchStatsRow[];
  fixtures: FixtureRow[];
  milestones: CareerMilestoneRow[];
  honors: HonorTrophyRow[];
  partnerships: PartnershipRow[];
  news: NewsArticleRow[];
  syncStatus: SyncStatusRow[];
  dbError: string | null;
}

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

export function findUpcomingFixtures(
  fixtures: FixtureRow[],
  teamSlug?: string,
  limit = 3,
  teamType?: 'club' | 'national'
): FixtureRow[] {
  const nowMs = Date.now();
  return fixtures
    .filter((f) => {
      if (teamSlug && f.team_slug !== teamSlug) return false;
      if (teamType && f.team_type !== teamType) return false;
      const kickoffMs = new Date(f.kickoff_at).getTime();
      return f.match_status === 'NS' && Number.isFinite(kickoffMs) && kickoffMs >= nowMs;
    })
    .sort((a, b) => new Date(a.kickoff_at).getTime() - new Date(b.kickoff_at).getTime())
    .slice(0, limit);
}

export function findNextFixture(
  fixtures: FixtureRow[],
  teamSlug?: string,
  teamType?: 'club' | 'national'
): FixtureRow | null {
  return findUpcomingFixtures(fixtures, teamSlug, 1, teamType)[0] ?? null;
}

export function findLiveFixture(
  fixtures: FixtureRow[],
  teamSlug?: string
): FixtureRow | null {
  return (
    fixtures.find(
      (f) =>
        (!teamSlug || f.team_slug === teamSlug) &&
        LIVE_STATUSES.has(f.match_status)
    ) ?? null
  );
}

export function getLastSyncTimestamp(syncStatus: SyncStatusRow[]): string | null {
  const globalRow = syncStatus.find((s) => s.job_name === 'global');
  if (globalRow?.last_success_at) return globalRow.last_success_at;

  const successes = syncStatus
    .map((s) => s.last_success_at)
    .filter((v): v is string => Boolean(v))
    .sort((a, b) => b.localeCompare(a));

  return successes[0] ?? null;
}

export async function loadSiteData(): Promise<SiteDataBundle> {
  try {
    const supabase = await createSupabaseServerClient();

    const [
      profileRes,
      controlRes,
      matchesRes,
      fixturesRes,
      milestonesRes,
      honorsRes,
      partnershipsRes,
      newsRes,
      syncRes,
    ] = await Promise.all([
      supabase
        .from('player_profile')
        .select('*')
        .eq('id', 'yan-diomande')
        .maybeSingle(),
      supabase
        .from('season_control_stats')
        .select('*')
        .eq('is_active', true)
        .order('as_of_date', { ascending: false }),
      supabase
        .from('player_match_stats')
        .select('*')
        .order('match_date', { ascending: false }),
      supabase
        .from('fixtures')
        .select('*')
        .order('kickoff_at', { ascending: true }),
      supabase
        .from('career_milestones')
        .select('*')
        .order('display_order', { ascending: true }),
      supabase
        .from('honors_trophies')
        .select('*')
        .order('display_order', { ascending: true }),
      supabase
        .from('partnerships')
        .select('*')
        .order('display_order', { ascending: true }),
      supabase
        .from('news_articles')
        .select('*')
        .order('published_at', { ascending: false })
        .limit(30),
      supabase.from('sync_status').select('*').order('job_name'),
    ]);

    const firstError =
      profileRes.error ??
      controlRes.error ??
      matchesRes.error ??
      fixturesRes.error ??
      milestonesRes.error ??
      honorsRes.error ??
      partnershipsRes.error ??
      newsRes.error ??
      syncRes.error;

    return {
      profile: (profileRes.data as PlayerProfileRow | null) ?? null,
      controlStats: (controlRes.data as SeasonControlStatsRow[] | null) ?? [],
      matches: (matchesRes.data as PlayerMatchStatsRow[] | null) ?? [],
      fixtures: (fixturesRes.data as FixtureRow[] | null) ?? [],
      milestones: (milestonesRes.data as CareerMilestoneRow[] | null) ?? [],
      honors: (honorsRes.data as HonorTrophyRow[] | null) ?? [],
      partnerships: (partnershipsRes.data as PartnershipRow[] | null) ?? [],
      news: (newsRes.data as NewsArticleRow[] | null) ?? [],
      syncStatus: (syncRes.data as SyncStatusRow[] | null) ?? [],
      dbError: firstError ? firstError.message : null,
    };
  } catch (err) {
    return {
      profile: null,
      controlStats: [],
      matches: [],
      fixtures: [],
      milestones: [],
      honors: [],
      partnerships: [],
      news: [],
      syncStatus: [],
      dbError: err instanceof Error ? err.message : 'Base Supabase indisponible',
    };
  }
}

export function getControlStatForTeam(
  controlStats: SeasonControlStatsRow[],
  teamSlug: string
): SeasonControlStatsRow | null {
  const matches = controlStats.filter((c) => c.team_slug === teamSlug);
  if (matches.length === 0) return null;
  // Priorité aux données API-Football si présentes, sinon référence Foot Mercato / FotMob
  const apiRow = matches.find((c) => c.source_name === 'API-Football');
  return apiRow ?? matches[0];
}
