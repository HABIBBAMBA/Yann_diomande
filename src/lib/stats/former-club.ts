import type { PlayerMatchStatsRow, SeasonControlStatsRow } from '@/types/database';

export interface FormerClubSixStats {
  clubMatches: number | null;
  matches: number | null;
  starts: number | null;
  minutesPlayed: number | null;
  assists: number | null;
  goals: number | null;
}

function readNum(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

/**
 * Extrait uniquement les 6 métriques de bilan global pour un ancien club.
 * Lit d'abord les colonnes dédiées / raw_payload de season_control_stats,
 * puis complète si besoin depuis player_match_stats (ex: 10/10 matchs API Leganés).
 */
export function extractFormerClubSixStats(
  control: SeasonControlStatsRow | null,
  teamMatches: PlayerMatchStatsRow[] = []
): FormerClubSixStats {
  const payload = (control?.raw_payload ?? null) as Record<string, unknown> | null;

  const hasVerifiedFullSet =
    teamMatches.length > 0 &&
    teamMatches.every((m) => m.is_verified_detail && m.minutes_played !== null);

  const computedMatches = hasVerifiedFullSet ? teamMatches.length : null;
  const computedStarts =
    hasVerifiedFullSet && teamMatches.every((m) => m.is_starter !== null)
      ? teamMatches.filter((m) => m.is_starter === true).length
      : null;
  const computedMinutes = hasVerifiedFullSet
    ? teamMatches.reduce((acc, m) => acc + (m.minutes_played ?? 0), 0)
    : null;
  const computedGoals = hasVerifiedFullSet
    ? teamMatches.reduce((acc, m) => acc + (m.goals ?? 0), 0)
    : null;
  const computedAssists = hasVerifiedFullSet
    ? teamMatches.reduce((acc, m) => acc + (m.assists ?? 0), 0)
    : null;

  return {
    clubMatches: readNum(control?.club_matches) ?? readNum(payload?.club_matches),
    matches: readNum(control?.matches) ?? computedMatches,
    starts: readNum(control?.starts) ?? readNum(payload?.starts) ?? computedStarts,
    minutesPlayed: readNum(control?.minutes_played) ?? computedMinutes,
    assists: readNum(control?.assists) ?? computedAssists,
    goals: readNum(control?.goals) ?? computedGoals,
  };
}
