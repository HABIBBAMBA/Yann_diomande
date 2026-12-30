/**
 * Détermine de façon déterministe le mode d'affichage de l'accueil :
 * - 'live'            : un match est en cours -> bandeau « En direct » remplace la note
 * - 'post_match'      : une note est publiée -> mode « après-match » (0 -> note en 3D)
 * - 'awaiting_rating' : aucun match noté disponible -> état « En attente »
 */
import type { FixtureRow, PlayerMatchStatsRow } from '@/types/database';
import { getRatingTone, type RatingTone } from '@/lib/stats/rating';

export type HomeDisplayMode = 'live' | 'post_match' | 'awaiting_rating';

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

export function isFixtureLive(fixture: FixtureRow | null | undefined): boolean {
  if (!fixture) return false;
  return LIVE_STATUSES.has(fixture.match_status);
}

export function resolveHomeDisplayMode(
  fixtures: FixtureRow[],
  matches: PlayerMatchStatsRow[]
): {
  mode: HomeDisplayMode;
  liveFixture: FixtureRow | null;
  latestMatch: PlayerMatchStatsRow | null;
  latestRatedMatch: PlayerMatchStatsRow | null;
} {
  const liveFixture = fixtures.find((f) => LIVE_STATUSES.has(f.match_status)) ?? null;

  const sortedMatches = matches
    .slice()
    .sort((a, b) => {
      const d = b.match_date.localeCompare(a.match_date);
      if (d !== 0) return d;
      return (b.kickoff_at ?? '').localeCompare(a.kickoff_at ?? '');
    });

  const latestMatch = sortedMatches[0] ?? null;
  const latestRatedMatch =
    sortedMatches.find((m) => typeof m.rating === 'number') ?? null;

  if (liveFixture) {
    return { mode: 'live', liveFixture, latestMatch, latestRatedMatch };
  }

  if (latestMatch && typeof latestMatch.rating === 'number') {
    return { mode: 'post_match', liveFixture: null, latestMatch, latestRatedMatch };
  }

  // Si le dernier match n'a pas encore de note mais qu'un match précédent en avait une,
  // la règle du prompt dit : « La note reste affichée jusqu'au match suivant. »
  // Donc on garde latestRatedMatch visible si présent, sinon awaiting_rating.
  if (latestRatedMatch) {
    return {
      mode: 'post_match',
      liveFixture: null,
      latestMatch,
      latestRatedMatch,
    };
  }

  return {
    mode: 'awaiting_rating',
    liveFixture: null,
    latestMatch,
    latestRatedMatch: null,
  };
}

/** Couleur hex directe pour Three.js / WebGL (miroir exact du barème CSS). */
export function getRatingHexColor(rating: number | null | undefined): string {
  const tone: RatingTone = getRatingTone(rating);
  switch (tone) {
    case 'red':
      return '#ef4444'; // sous 6
    case 'orange':
      return '#f97316'; // 6 à 6,9
    case 'green':
      return '#22c55e'; // 7 à 7,9
    case 'gold':
      return '#febe10'; // >= 8
    default:
      return '#94a3b8';
  }
}

export function formatFixtureHeadline(
  item: {
    team_name: string;
    opponent_name: string;
    home_away: string | null;
  }
): string {
  return item.home_away === 'away'
    ? `${item.opponent_name} - ${item.team_name}`
    : `${item.team_name} - ${item.opponent_name}`;
}
