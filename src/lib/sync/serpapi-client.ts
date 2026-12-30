/**
 * Client serveur SerpApi (Google Sports Results API) — gratuit jusqu'à 250 req/mois.
 * Sert uniquement à récupérer les prochains matchs, horaires et scores tels
 * qu'affichés dans les encarts Google Sports (Real Madrid & Côte d'Ivoire).
 *
 * SÉCURITÉ :
 * - `SERPAPI_API_KEY` ne quitte jamais le serveur.
 * - La clé n'apparaît dans aucun message d'erreur ni journal.
 * - Aucune donnée n'est inventée : les entrées incomplètes sont ignorées.
 */
import { normalizeTeamName, type KitConfig } from '@/config/kits.config';
import type { HomeAway } from '@/types/database';

export interface SerpApiTeamEntry {
  name?: string;
  score?: string | number | null;
  home?: boolean;
  thumbnail?: string;
}

export interface SerpApiGameItem {
  id?: string;
  date?: string;
  time?: string;
  timezone?: string;
  stage?: string;
  tournament?: string;
  league?: string;
  venue?: string;
  location?: string;
  status?: string;
  status_original?: string;
  teams?: SerpApiTeamEntry[];
  kgmid?: string;
}

export interface SerpApiSportsResponse {
  error?: string;
  search_metadata?: {
    id?: string;
    status?: string;
  };
  sports_results?: {
    title?: string;
    league?: string;
    game_spotlight?: SerpApiGameItem & {
      score?: {
        teams?: SerpApiTeamEntry[];
      } | string;
    };
    games?: SerpApiGameItem[];
  };
}

export interface NormalizedSerpApiFixture {
  teamSlug: string;
  teamName: string;
  teamType: 'club' | 'national';
  opponentName: string;
  homeAway: HomeAway | null;
  venueName: string | null;
  competitionName: string;
  kickoffAt: string;
  matchDateUtc: string;
  timeConfirmed: boolean;
  matchStatus: string;
  teamScore: number | null;
  opponentScore: number | null;
  scoreDisplay: string | null;
  seasonLabel: string;
  fixtureKey: string;
  rawGame: Record<string, unknown>;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const TZ_OFFSETS_MINUTES: Record<string, number> = {
  UTC: 0,
  GMT: 0,
  Z: 0,
  WET: 0,
  BST: 60,
  WEST: 60,
  WAT: 60,
  CET: 60,
  CEST: 120,
  EET: 120,
  EEST: 180,
  EST: -300,
  EDT: -240,
  ET: -300,
  CST: -360,
  CDT: -300,
  CT: -360,
  MST: -420,
  MDT: -360,
  PST: -480,
  PDT: -420,
  PT: -480,
};

export const SERPAPI_TEAM_QUERIES: Record<string, string> = {
  'real-madrid': 'Real Madrid matches',
  'cote-divoire': 'Ivory Coast national football team matches',
};

function slugifyFragment(value: string): string {
  return normalizeTeamName(value).replace(/\s+/g, '-').slice(0, 40) || 'unknown';
}

function getLondonOffsetMinutes(utcDateGuess: Date): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London',
      timeZoneName: 'shortOffset',
    }).formatToParts(utcDateGuess);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
    const match = tzPart.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    if (!match) return 0;
    const sign = match[1] === '-' ? -1 : 1;
    const hours = Number(match[2]);
    const mins = Number(match[3] ?? '0');
    return sign * (hours * 60 + mins);
  } catch {
    return 0;
  }
}

function inferClosestYear(monthIdx: number, day: number, now: Date): number {
  const nowYear = now.getUTCFullYear();
  const nowMs = now.getTime();
  const candidates = [nowYear - 1, nowYear, nowYear + 1].map((y) => ({
    year: y,
    diff: Date.UTC(y, monthIdx, day, 12, 0, 0) - nowMs,
  }));
  candidates.sort((a, b) => Math.abs(a.diff) - Math.abs(b.diff));
  return candidates[0].year;
}

function parseDateParts(
  dateRaw: string | undefined,
  now: Date
): { year: number; month: number; day: number } | null {
  if (!dateRaw) return null;
  const cleaned = dateRaw.trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();

  if (lower.startsWith('today')) {
    return {
      year: now.getUTCFullYear(),
      month: now.getUTCMonth(),
      day: now.getUTCDate(),
    };
  }
  if (lower.startsWith('tomorrow')) {
    const d = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth(),
      day: d.getUTCDate(),
    };
  }
  if (lower.startsWith('yesterday')) {
    const d = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth(),
      day: d.getUTCDate(),
    };
  }

  // Format ISO YYYY-MM-DD
  const isoMatch = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return {
      year: Number(isoMatch[1]),
      month: Number(isoMatch[2]) - 1,
      day: Number(isoMatch[3]),
    };
  }

  // Format "Sun, Jan 3, 2027" ou "Jan 3"
  const mdyMatch = cleaned.match(/(?:[A-Za-z]+,\s*)?([A-Za-z]+)\s+(\d{1,2})(?:,\s*(\d{4}))?/);
  if (mdyMatch) {
    const month = MONTH_INDEX[mdyMatch[1].toLowerCase()];
    const day = Number(mdyMatch[2]);
    if (month !== undefined && day >= 1 && day <= 31) {
      const year = mdyMatch[3] ? Number(mdyMatch[3]) : inferClosestYear(month, day, now);
      return { year, month, day };
    }
  }

  // Format "3 Jan 2027" ou "Sun, 3 Jan"
  const dmyMatch = cleaned.match(/(?:[A-Za-z]+,\s*)?(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = MONTH_INDEX[dmyMatch[2].toLowerCase()];
    if (month !== undefined && day >= 1 && day <= 31) {
      const year = dmyMatch[3] ? Number(dmyMatch[3]) : inferClosestYear(month, day, now);
      return { year, month, day };
    }
  }

  return null;
}

function parseTimeParts(
  timeRaw: string | undefined,
  fallbackTz: string | undefined
): { hour: number; minute: number; tzOffsetMinutes: number | null } | null {
  if (!timeRaw) return null;
  const cleaned = timeRaw.trim();
  if (!cleaned || /\btbd\b|\btbc\b|final|ft|live|ht|postponed|cancel/i.test(cleaned)) {
    return null;
  }

  const timeMatch = cleaned.match(
    /(\d{1,2}):(\d{2})(?:\s*(AM|PM))?(?:\s+([A-Z]{1,4}))?/i
  );
  if (!timeMatch) return null;

  let hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const meridiem = timeMatch[3]?.toUpperCase();
  const tzToken = (timeMatch[4] ?? fallbackTz)?.trim().toUpperCase();

  if (minute < 0 || minute > 59) return null;
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23) return null;

  const tzOffsetMinutes =
    tzToken && tzToken in TZ_OFFSETS_MINUTES ? TZ_OFFSETS_MINUTES[tzToken] : null;

  return { hour, minute, tzOffsetMinutes };
}

/**
 * Convertit date + heure Google Sports en timestamp ISO UTC.
 * Si l'heure est absente ou TBD, fixe midi UTC et retourne `timeConfirmed: false`
 * pour ne jamais afficher un horaire inventé.
 */
export function parseSerpApiDateAndTime(
  dateRaw: string | undefined,
  timeRaw: string | undefined,
  fallbackTz: string | undefined,
  now: Date = new Date()
): { kickoffAt: string; matchDateUtc: string; timeConfirmed: boolean } | null {
  const dateParts = parseDateParts(dateRaw, now);
  if (!dateParts) return null;

  const timeParts = parseTimeParts(timeRaw, fallbackTz);
  if (!timeParts) {
    const dt = new Date(Date.UTC(dateParts.year, dateParts.month, dateParts.day, 12, 0, 0));
    if (Number.isNaN(dt.getTime())) return null;
    return {
      kickoffAt: dt.toISOString(),
      matchDateUtc: dt.toISOString().slice(0, 10),
      timeConfirmed: false,
    };
  }

  const guessUtc = new Date(
    Date.UTC(dateParts.year, dateParts.month, dateParts.day, timeParts.hour, timeParts.minute, 0)
  );
  // Sans fuseau explicite (requête gl=gb), on applique le fuseau Europe/London (GMT hiver / BST été).
  const offsetMin = timeParts.tzOffsetMinutes ?? getLondonOffsetMinutes(guessUtc);
  const utcMs = guessUtc.getTime() - offsetMin * 60 * 1000;
  const finalDt = new Date(utcMs);
  if (Number.isNaN(finalDt.getTime())) return null;

  return {
    kickoffAt: finalDt.toISOString(),
    matchDateUtc: finalDt.toISOString().slice(0, 10),
    timeConfirmed: true,
  };
}

function parseScore(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  if (!str) return null;
  const num = Number(str);
  if (!Number.isInteger(num) || num < 0 || num > 30) return null;
  return num;
}

export function parseSerpApiStatus(
  statusRaw: string | undefined,
  hasScores: boolean,
  kickoffMs: number,
  nowMs: number
): string {
  const s = (statusRaw ?? '').trim().toLowerCase();
  if (s.includes('postpon')) return 'PST';
  if (s.includes('cancel')) return 'CANC';
  if (s.includes('halftime') || s === 'ht' || s.includes('half-time')) return 'HT';
  if (s.includes('live') || /^\d{1,3}'/.test(s)) return 'LIVE';
  if (
    s.includes('final') ||
    s === 'ft' ||
    s.includes('full-time') ||
    s.includes('full time') ||
    s.includes('ended') ||
    s.includes('after extra') ||
    s.includes('penalt')
  ) {
    return 'FT';
  }
  if (hasScores && kickoffMs <= nowMs) return 'FT';
  return 'NS';
}

function matchesKit(teamName: string, kit: KitConfig): boolean {
  const norm = normalizeTeamName(teamName);
  if (!norm) return false;
  const candidates = [kit.teamName, ...kit.aliases].map((c) => normalizeTeamName(c));
  return candidates.some((c) => c === norm || norm.includes(c) || c.includes(norm));
}

function computeSeasonLabel(dateUtc: string): string {
  const year = Number(dateUtc.slice(0, 4));
  const month = Number(dateUtc.slice(5, 7));
  const startYear = month >= 7 ? year : year - 1;
  return `${startYear}-${startYear + 1}`;
}

/**
 * Transforme la réponse brute SerpApi (`sports_results`) en matchs normalisés.
 * Lit `game_spotlight` ET `games`, déduplique et ignore toute entrée incomplète.
 */
export function extractSerpApiFixtures(
  payload: SerpApiSportsResponse,
  kit: KitConfig,
  now: Date = new Date()
): NormalizedSerpApiFixture[] {
  const sports = payload.sports_results;
  if (!sports) return [];

  const rawItems: SerpApiGameItem[] = [];
  if (sports.game_spotlight && typeof sports.game_spotlight === 'object') {
    const spot = sports.game_spotlight;
    const spotTeams =
      Array.isArray(spot.teams) && spot.teams.length >= 2
        ? spot.teams
        : spot.score && typeof spot.score === 'object' && Array.isArray(spot.score.teams)
          ? spot.score.teams
          : undefined;
    if (spotTeams && spotTeams.length >= 2) {
      rawItems.push({ ...spot, teams: spotTeams });
    }
  }
  if (Array.isArray(sports.games)) {
    rawItems.push(...sports.games);
  }

  const nowMs = now.getTime();
  const seenKeys = new Set<string>();
  const normalized: NormalizedSerpApiFixture[] = [];

  for (const game of rawItems) {
    if (!Array.isArray(game.teams) || game.teams.length < 2) continue;
    const [t0, t1] = game.teams;
    const name0 = t0?.name?.trim();
    const name1 = t1?.name?.trim();
    if (!name0 || !name1) continue;

    const isT0 = matchesKit(name0, kit);
    const isT1 = matchesKit(name1, kit);
    if (!isT0 && !isT1) continue;

    const dt = parseSerpApiDateAndTime(game.date, game.time, game.timezone, now);
    if (!dt) continue;

    const tracked = isT0 ? t0 : t1;
    const opponent = isT0 ? t1 : t0;
    const opponentName = opponent.name!.trim();

    let homeAway: HomeAway | null = null;
    if (typeof tracked.home === 'boolean') {
      homeAway = tracked.home ? 'home' : 'away';
    } else if (typeof opponent.home === 'boolean') {
      homeAway = opponent.home ? 'away' : 'home';
    } else {
      // Sur les encarts football Google Sports (engine=google),
      // teams[0] est l'équipe à domicile et teams[1] l'équipe à l'extérieur.
      homeAway = isT0 ? 'home' : 'away';
    }

    const teamScore = parseScore(tracked.score);
    const opponentScore = parseScore(opponent.score);
    const hasScores = teamScore !== null && opponentScore !== null;

    const scoreDisplay = hasScores
      ? homeAway === 'away'
        ? `${opponentScore}-${teamScore}`
        : `${teamScore}-${opponentScore}`
      : null;

    const kickoffMs = new Date(dt.kickoffAt).getTime();
    const matchStatus = parseSerpApiStatus(
      game.status ?? game.status_original,
      hasScores,
      kickoffMs,
      nowMs
    );

    const competitionName =
      game.tournament?.trim() ||
      game.league?.trim() ||
      sports.league?.trim() ||
      game.stage?.trim() ||
      'Compétition officielle';

    const fixtureKey = `serpapi-${kit.slug}-${dt.matchDateUtc}-${slugifyFragment(opponentName)}`;
    if (seenKeys.has(fixtureKey)) continue;
    seenKeys.add(fixtureKey);

    normalized.push({
      teamSlug: kit.slug,
      teamName: kit.teamName,
      teamType: kit.type,
      opponentName,
      homeAway,
      venueName: game.venue?.trim() || game.location?.trim() || null,
      competitionName,
      kickoffAt: dt.kickoffAt,
      matchDateUtc: dt.matchDateUtc,
      timeConfirmed: dt.timeConfirmed,
      matchStatus,
      teamScore,
      opponentScore,
      scoreDisplay,
      seasonLabel: computeSeasonLabel(dt.matchDateUtc),
      fixtureKey,
      rawGame: {
        ...game,
        time_confirmed: dt.timeConfirmed,
        source_provider: 'SerpApi (Google Sports)',
      },
    });
  }

  return normalized;
}

/**
 * Exécute une recherche SerpApi Google Sports (`engine=google`, `hl=en`, `gl=gb`).
 */
export async function fetchSerpApiSports(
  query: string,
  apiKey: string = process.env.SERPAPI_API_KEY?.trim() ?? ''
): Promise<SerpApiSportsResponse> {
  if (!apiKey) {
    throw new Error('SERPAPI_API_KEY manquante.');
  }

  const url = new URL('https://serpapi.com/search.json');
  url.searchParams.set('engine', 'google');
  url.searchParams.set('google_domain', 'google.co.uk');
  url.searchParams.set('location', 'London, England, United Kingdom');
  url.searchParams.set('q', query);
  url.searchParams.set('hl', 'en');
  url.searchParams.set('gl', 'gb');
  url.searchParams.set('api_key', apiKey);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });

    const data = (await res.json()) as SerpApiSportsResponse;
    if (!res.ok) {
      const safeErr = (data?.error ?? `HTTP ${res.status}`).replaceAll(apiKey, '[MASQUÉ]');
      throw new Error(`SerpApi HTTP ${res.status} : ${safeErr}`);
    }
    if (data?.error) {
      throw new Error(`SerpApi : ${data.error.replaceAll(apiKey, '[MASQUÉ]')}`);
    }
    return data;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(message.replaceAll(apiKey, '[MASQUÉ]'));
  } finally {
    clearTimeout(timeout);
  }
}
