/**
 * Moteur pur de calcul des périodes et agrégations à partir de `player_match_stats`.
 * Fuseau de référence : `Africa/Abidjan` (UTC+0, sans heure d'été).
 *
 * Règle absolue : si une métrique est NULL sur toutes les lignes d'une période,
 * le total retourné est `null` (affiché « En attente »), jamais `0` inventé.
 */
import type {
  CompetitionCategory,
  PlayerMatchStatsRow,
} from '@/types/database';

export const ABIDJAN_TZ = 'Africa/Abidjan';

export type PeriodView = 'matchs' | 'recent' | 'semaine' | 'mois' | 'annee';
export type YearMode = 'civil' | 'season';

export interface PeriodAggregates {
  matches: number;
  starts: number | null;
  startsKnownCount: number;
  minutes: number | null;
  goals: number | null;
  assists: number | null;
  shotsOnTarget: number | null;
  keyPasses: number | null;
  dribblesSuccess: number | null;
  duelsWon: number | null;
  yellowCards: number | null;
  redCards: number | null;
  averageRating: number | null;
  ratedMatches: number;
  bestMatch: PlayerMatchStatsRow | null;
  ratingSeries: Array<{
    id: string;
    date: string;
    opponent: string;
    rating: number;
    scoreDisplay: string | null;
  }>;
}

export interface CompetitionBreakdown {
  category: CompetitionCategory;
  matches: number;
  goals: number | null;
  assists: number | null;
  minutes: number | null;
  averageRating: number | null;
}

function sumNullable(values: Array<number | null | undefined>): number | null {
  let hasValue = false;
  let total = 0;
  for (const v of values) {
    if (typeof v === 'number' && !Number.isNaN(v)) {
      hasValue = true;
      total += v;
    }
  }
  return hasValue ? total : null;
}

/** Retourne la date locale YYYY-MM-DD dans le fuseau Africa/Abidjan. */
export function getAbidjanDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ABIDJAN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** Calcule la semaine (lundi → dimanche) dans le fuseau Africa/Abidjan. */
export function getWeekBoundsAbidjan(anchorDateStr: string): {
  monday: string;
  sunday: string;
  label: string;
} {
  const safeAnchor = /^\d{4}-\d{2}-\d{2}$/.test(anchorDateStr)
    ? anchorDateStr
    : getAbidjanDateString();
  const d = new Date(`${safeAnchor}T12:00:00Z`);
  // JS getUTCDay(): 0 = dimanche, 1 = lundi ... 6 = samedi
  const day = d.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const mondayDate = new Date(d);
  mondayDate.setUTCDate(d.getUTCDate() + diffToMonday);

  const sundayDate = new Date(mondayDate);
  sundayDate.setUTCDate(mondayDate.getUTCDate() + 6);

  const monday = mondayDate.toISOString().slice(0, 10);
  const sunday = sundayDate.toISOString().slice(0, 10);

  const fmt = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: ABIDJAN_TZ,
  });
  const fmtShort = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    timeZone: ABIDJAN_TZ,
  });

  const label =
    monday.slice(0, 7) === sunday.slice(0, 7)
      ? `Du ${mondayDate.getUTCDate()} au ${fmt.format(sundayDate)}`
      : `Du ${fmtShort.format(mondayDate)} au ${fmt.format(sundayDate)}`;

  return { monday, sunday, label };
}

export function shiftDateDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getPreviousMonth(monthStr: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthStr)) return monthStr;
  const year = Number(monthStr.slice(0, 4));
  const month = Number(monthStr.slice(5, 7));
  const d = new Date(Date.UTC(year, month - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabelFr(monthStr: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthStr)) return monthStr;
  const d = new Date(`${monthStr}-15T12:00:00Z`);
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
    timeZone: ABIDJAN_TZ,
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function sortMatchesDesc(matches: PlayerMatchStatsRow[]): PlayerMatchStatsRow[] {
  return matches.slice().sort((a, b) => {
    const cmp = b.match_date.localeCompare(a.match_date);
    if (cmp !== 0) return cmp;
    return (b.kickoff_at ?? '').localeCompare(a.kickoff_at ?? '');
  });
}

export function filterMatchesByPeriod(
  allMatches: PlayerMatchStatsRow[],
  options: {
    view: PeriodView;
    teamSlug?: string | null;
    competition?: CompetitionCategory | 'all';
    weekAnchor?: string;
    month?: string;
    yearMode?: YearMode;
    yearValue?: string;
  }
): {
  matches: PlayerMatchStatsRow[];
  comparisonMatches: PlayerMatchStatsRow[];
  periodLabel: string;
  comparisonLabel?: string;
  weekBounds?: { monday: string; sunday: string };
} {
  const teamFiltered = allMatches.filter((m) => {
    if (options.teamSlug && options.teamSlug !== 'all' && m.team_slug !== options.teamSlug) {
      return false;
    }
    if (
      options.competition &&
      options.competition !== 'all' &&
      m.competition_category !== options.competition
    ) {
      return false;
    }
    return true;
  });

  const sorted = sortMatchesDesc(teamFiltered);

  if (options.view === 'matchs') {
    return {
      matches: sorted,
      comparisonMatches: [],
      periodLabel: 'Tous les matchs disputés',
    };
  }

  if (options.view === 'recent') {
    return {
      matches: sorted.slice(0, 5),
      comparisonMatches: [],
      periodLabel: '5 derniers matchs joués',
    };
  }

  if (options.view === 'semaine') {
    const anchor = options.weekAnchor ?? getAbidjanDateString();
    const bounds = getWeekBoundsAbidjan(anchor);
    const inWeek = sorted.filter(
      (m) => m.match_date >= bounds.monday && m.match_date <= bounds.sunday
    );
    return {
      matches: inWeek,
      comparisonMatches: [],
      periodLabel: `Semaine (${bounds.label}) · Africa/Abidjan`,
      weekBounds: { monday: bounds.monday, sunday: bounds.sunday },
    };
  }

  if (options.view === 'mois') {
    const currentMonth =
      options.month && /^\d{4}-\d{2}$/.test(options.month)
        ? options.month
        : getAbidjanDateString().slice(0, 7);
    const prevMonth = getPreviousMonth(currentMonth);
    return {
      matches: sorted.filter((m) => m.match_date.slice(0, 7) === currentMonth),
      comparisonMatches: sorted.filter((m) => m.match_date.slice(0, 7) === prevMonth),
      periodLabel: formatMonthLabelFr(currentMonth),
      comparisonLabel: formatMonthLabelFr(prevMonth),
    };
  }

  // Année civile ou saison sportive
  const yearMode: YearMode = options.yearMode ?? 'civil';
  if (yearMode === 'season') {
    const season = options.yearValue ?? '2026-2027';
    return {
      matches: sorted.filter((m) => m.season_label === season),
      comparisonMatches: [],
      periodLabel: `Saison ${season}`,
    };
  }

  const yearNum = Number(options.yearValue ?? getAbidjanDateString().slice(0, 4));
  return {
    matches: sorted.filter((m) => m.calendar_year === yearNum),
    comparisonMatches: [],
    periodLabel: `Année civile ${yearNum}`,
  };
}

export function computeAggregates(matches: PlayerMatchStatsRow[]): PeriodAggregates {
  const starterKnown = matches.filter((m) => typeof m.is_starter === 'boolean');
  const starts =
    starterKnown.length > 0
      ? starterKnown.filter((m) => m.is_starter === true).length
      : null;

  const rated = matches.filter((m) => typeof m.rating === 'number');
  const averageRating =
    rated.length > 0
      ? Math.round(
          (rated.reduce((sum, m) => sum + (m.rating ?? 0), 0) / rated.length) * 10
        ) / 10
      : null;

  // Meilleur match : priorité à la meilleure note ; sinon meilleur total buts + passes
  let bestMatch: PlayerMatchStatsRow | null = null;
  if (rated.length > 0) {
    bestMatch = rated.reduce((best, cur) =>
      (cur.rating ?? 0) > (best.rating ?? 0) ? cur : best
    );
  } else if (matches.length > 0) {
    const withContrib = matches.filter(
      (m) => typeof m.goals === 'number' || typeof m.assists === 'number'
    );
    if (withContrib.length > 0) {
      bestMatch = withContrib.reduce((best, cur) => {
        const scoreCur = (cur.goals ?? 0) + (cur.assists ?? 0);
        const scoreBest = (best.goals ?? 0) + (best.assists ?? 0);
        return scoreCur > scoreBest ? cur : best;
      });
    }
  }

  // Courbe chronologique (ancien -> récent)
  const ratingSeries = rated
    .slice()
    .sort((a, b) => a.match_date.localeCompare(b.match_date))
    .map((m) => ({
      id: m.id,
      date: m.match_date,
      opponent: m.opponent_name,
      rating: m.rating as number,
      scoreDisplay: m.score_display,
    }));

  return {
    matches: matches.length,
    starts,
    startsKnownCount: starterKnown.length,
    minutes: sumNullable(matches.map((m) => m.minutes_played)),
    goals: sumNullable(matches.map((m) => m.goals)),
    assists: sumNullable(matches.map((m) => m.assists)),
    shotsOnTarget: sumNullable(matches.map((m) => m.shots_on_target)),
    keyPasses: sumNullable(matches.map((m) => m.key_passes)),
    dribblesSuccess: sumNullable(matches.map((m) => m.dribbles_success)),
    duelsWon: sumNullable(matches.map((m) => m.duels_won)),
    yellowCards: sumNullable(matches.map((m) => m.yellow_cards)),
    redCards: sumNullable(matches.map((m) => m.red_cards)),
    averageRating,
    ratedMatches: rated.length,
    bestMatch,
    ratingSeries,
  };
}

export function groupByCompetition(
  matches: PlayerMatchStatsRow[]
): CompetitionBreakdown[] {
  const map = new Map<CompetitionCategory, PlayerMatchStatsRow[]>();
  for (const m of matches) {
    const list = map.get(m.competition_category) ?? [];
    list.push(m);
    map.set(m.competition_category, list);
  }
  return Array.from(map.entries())
    .map(([category, list]) => {
      const agg = computeAggregates(list);
      return {
        category,
        matches: agg.matches,
        goals: agg.goals,
        assists: agg.assists,
        minutes: agg.minutes,
        averageRating: agg.averageRating,
      };
    })
    .sort((a, b) => b.matches - a.matches);
}
