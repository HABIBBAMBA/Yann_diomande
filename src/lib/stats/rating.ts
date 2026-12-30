/**
 * Utilitaires d'affichage pour la note sur 10 et les libellés de compétition.
 * Barème couleur imposé :
 * - rouge sous 6
 * - orange de 6 à 6,9
 * - vert de 7 à 7,9
 * - doré à partir de 8
 */
import type { CompetitionCategory } from '@/types/database';

export type RatingTone = 'red' | 'orange' | 'green' | 'gold' | 'pending';

export function getRatingTone(rating: number | null | undefined): RatingTone {
  if (typeof rating !== 'number' || Number.isNaN(rating)) return 'pending';
  if (rating < 6) return 'red';
  if (rating < 7) return 'orange';
  if (rating < 8) return 'green';
  return 'gold';
}

export function getRatingStyles(rating: number | null | undefined): {
  tone: RatingTone;
  color: string;
  bg: string;
  border: string;
  label: string;
} {
  const tone = getRatingTone(rating);
  switch (tone) {
    case 'red':
      return {
        tone,
        color: 'var(--rating-red)',
        bg: 'var(--rating-red-bg)',
        border: 'var(--rating-red-border)',
        label: 'Difficile',
      };
    case 'orange':
      return {
        tone,
        color: 'var(--rating-orange)',
        bg: 'var(--rating-orange-bg)',
        border: 'var(--rating-orange-border)',
        label: 'Correcte',
      };
    case 'green':
      return {
        tone,
        color: 'var(--rating-green)',
        bg: 'var(--rating-green-bg)',
        border: 'var(--rating-green-border)',
        label: 'Solide',
      };
    case 'gold':
      return {
        tone,
        color: 'var(--rating-gold)',
        bg: 'var(--rating-gold-bg)',
        border: 'var(--rating-gold-border)',
        label: 'Exceptionnelle',
      };
    default:
      return {
        tone: 'pending',
        color: 'var(--text-muted)',
        bg: 'var(--surface-base)',
        border: 'var(--border-subtle)',
        label: 'En attente',
      };
  }
}

export function formatRatingFr(rating: number | null | undefined): string {
  if (typeof rating !== 'number' || Number.isNaN(rating)) return 'En attente';
  return rating.toFixed(1).replace('.', ',');
}

export function formatNumberOrPending(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'En attente';
  return value.toLocaleString('fr-FR');
}

export const COMPETITION_LABELS: Record<CompetitionCategory, string> = {
  league: 'Championnat',
  domestic_cup: 'Coupe nationale',
  european_cup: 'Coupe d’Europe',
  world_cup: 'Coupe du monde',
  afcon: 'CAN',
  qualifiers: 'Éliminatoires',
  friendly: 'Matchs amicaux',
  other: 'Autre compétition',
};

export function formatDateFr(isoDateOrTimestamp: string | null | undefined): string {
  if (!isoDateOrTimestamp) return 'En attente';
  const date = isoDateOrTimestamp.length === 10
    ? new Date(`${isoDateOrTimestamp}T12:00:00Z`)
    : new Date(isoDateOrTimestamp);
  if (Number.isNaN(date.getTime())) return 'En attente';
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Abidjan',
  }).format(date);
}

export function formatDateTimeFr(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) return 'En attente';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return 'En attente';
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Abidjan',
  }).format(date);
}

/**
 * Formate la date/heure d'un match à venir sans inventer d'horaire lorsque
 * la source indique une heure non confirmée (`raw_payload.time_confirmed === false`).
 */
export function formatFixtureKickoffFr(
  isoTimestamp: string | null | undefined,
  rawPayload?: Record<string, unknown> | null
): string {
  if (!isoTimestamp) return 'À confirmer';
  if (rawPayload && rawPayload.time_confirmed === false) {
    return `${formatDateFr(isoTimestamp)} · Heure à confirmer`;
  }
  return formatDateTimeFr(isoTimestamp);
}

export function formatFixtureMatchup(fixture: {
  home_away: 'home' | 'away' | 'neutral' | null;
  team_name: string;
  opponent_name: string;
}): string {
  if (fixture.home_away === 'away') {
    return `${fixture.opponent_name} - ${fixture.team_name}`;
  }
  if (fixture.home_away === 'home') {
    return `${fixture.team_name} - ${fixture.opponent_name}`;
  }
  return `${fixture.team_name} vs ${fixture.opponent_name}`;
}
