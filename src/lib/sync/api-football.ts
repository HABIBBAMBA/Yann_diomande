/**
 * Client serveur API-Football v3 (https://v3.football.api-sports.io/)
 * Paramètres vérifiés sur la documentation officielle API-Sports :
 * - Authentification : en-tête `x-apisports-key`
 * - /players/profiles?search=Diomande (>= 4 caractères)
 * - /teams?search=<nom> (>= 3 caractères)
 * - /fixtures?team=<id>&season=<YYYY>&timezone=Africa/Abidjan (ou from/to, next, last, id, ids, status)
 * - /fixtures/lineups?fixture=<id>
 * - /fixtures/players?fixture=<id>&team=<id>
 * - /players?id=<id>&season=<YYYY>
 * - /injuries?player=<id>
 * - /transfers?player=<id>
 * - /trophies?player=<id>
 *
 * NE JAMAIS importer côté navigateur.
 */

export const API_FOOTBALL_BASE_URL = 'https://v3.football.api-sports.io';

export interface ApiFootballEnvelope<T> {
  get: string;
  parameters: Record<string, string>;
  errors: Record<string, string> | string[];
  results: number;
  paging: { current: number; total: number };
  response: T;
}

export interface ApiFootballQuota {
  requestsRemaining: number | null;
  requestsLimit: number | null;
}

export interface ApiFootballPlayerProfileItem {
  player: {
    id: number;
    name: string;
    firstname?: string;
    lastname?: string;
    age?: number;
    birth?: { date?: string; place?: string; country?: string };
    nationality?: string;
    height?: string;
    weight?: string;
    number?: number | null;
    position?: string;
    photo?: string;
  };
}

export interface ApiFootballTeamItem {
  team: {
    id: number;
    name: string;
    code?: string | null;
    country?: string;
    national?: boolean;
    logo?: string;
  };
}

export interface ApiFootballFixtureItem {
  fixture: {
    id: number;
    date: string;
    timestamp: number;
    venue?: { id?: number | null; name?: string | null; city?: string | null };
    status: { long: string; short: string; elapsed: number | null };
  };
  league: {
    id: number;
    name: string;
    country?: string;
    season: number;
    round?: string;
  };
  teams: {
    home: { id: number; name: string; winner?: boolean | null };
    away: { id: number; name: string; winner?: boolean | null };
  };
  goals: { home: number | null; away: number | null };
  score?: {
    fulltime?: { home: number | null; away: number | null };
  };
}

export interface ApiFootballLineupItem {
  team: { id: number; name: string };
  formation?: string;
  startXI: Array<{
    player: { id: number; name: string; number: number | null; pos?: string };
  }>;
  substitutes: Array<{
    player: { id: number; name: string; number: number | null; pos?: string };
  }>;
}

export interface ApiFootballFixturePlayersItem {
  team: { id: number; name: string };
  players: Array<{
    player: { id: number; name: string };
    statistics: Array<{
      games: {
        minutes: number | null;
        number: number | null;
        position: string | null;
        rating: string | null;
        captain: boolean | null;
        substitute: boolean | null;
      };
      offsides: number | null;
      shots: { total: number | null; on: number | null };
      goals: { total: number | null; conceded: number | null; assists: number | null };
      passes: { total: number | null; key: number | null; accuracy: string | number | null };
      tackles: { total: number | null; blocks: number | null; interceptions: number | null };
      duels: { total: number | null; won: number | null };
      dribbles: { attempts: number | null; success: number | null; past: number | null };
      fouls: { drawn: number | null; committed: number | null };
      cards: { yellow: number | null; red: number | null };
    }>;
  }>;
}

export interface ApiFootballPlayerSeasonItem {
  player: { id: number; name: string; injured?: boolean };
  statistics: Array<{
    team: { id: number; name: string };
    league: { id: number; name: string; season: number };
    games: {
      appearences: number | null;
      lineups: number | null;
      minutes: number | null;
      number: number | null;
      position: string | null;
      rating: string | null;
    };
    goals: { total: number | null; assists: number | null };
  }>;
}

export interface ApiFootballInjuryItem {
  player: { id: number; name: string; type?: string; reason?: string };
  team: { id: number; name: string };
  fixture: { id: number; date: string };
  league: { id: number; name: string; season: number };
}

export interface ApiFootballTransferItem {
  player: { id: number; name: string };
  update: string;
  transfers: Array<{
    date: string;
    type: string;
    teams: {
      in: { id: number; name: string };
      out: { id: number; name: string };
    };
  }>;
}

export interface ApiFootballTrophyItem {
  league: string;
  country: string;
  season: string;
  place: string;
}

export class ApiFootballClient {
  private readonly apiKey: string;
  public lastQuota: ApiFootballQuota = {
    requestsRemaining: null,
    requestsLimit: null,
  };
  public callsMade = 0;

  constructor(apiKey?: string) {
    const key = apiKey ?? process.env.API_FOOTBALL_KEY;
    if (!key) {
      throw new Error('Variable API_FOOTBALL_KEY manquante côté serveur.');
    }
    this.apiKey = key;
  }

  private async request<T>(
    path: string,
    params: Record<string, string | number | undefined>
  ): Promise<ApiFootballEnvelope<T>> {
    const url = new URL(`${API_FOOTBALL_BASE_URL}${path}`);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && String(v).length > 0) {
        url.searchParams.set(k, String(v));
      }
    }

    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'x-apisports-key': this.apiKey,
      },
      cache: 'no-store',
    });

    this.callsMade += 1;

    const rem = res.headers.get('x-ratelimit-requests-remaining');
    const lim = res.headers.get('x-ratelimit-requests-limit');
    if (rem !== null && !Number.isNaN(Number(rem))) {
      this.lastQuota.requestsRemaining = Number(rem);
    }
    if (lim !== null && !Number.isNaN(Number(lim))) {
      this.lastQuota.requestsLimit = Number(lim);
    }

    if (!res.ok) {
      throw new Error(`API-Football ${path} a répondu HTTP ${res.status}`);
    }

    const json = (await res.json()) as ApiFootballEnvelope<T>;
    const errors = Array.isArray(json.errors)
      ? json.errors
      : Object.values(json.errors ?? {});

    if (errors.length > 0) {
      throw new Error(`API-Football ${path} erreur : ${errors.join(' | ')}`);
    }

    return json;
  }

  searchPlayerProfiles(lastName: string) {
    return this.request<ApiFootballPlayerProfileItem[]>('/players/profiles', {
      search: lastName,
    });
  }

  searchTeams(query: string) {
    return this.request<ApiFootballTeamItem[]>('/teams', { search: query });
  }

  getFixtures(params: {
    id?: number;
    ids?: string;
    team?: number;
    season?: number;
    from?: string;
    to?: string;
    next?: number;
    last?: number;
    status?: string;
    timezone?: string;
  }) {
    return this.request<ApiFootballFixtureItem[]>('/fixtures', {
      ...params,
      timezone: params.timezone ?? 'Africa/Abidjan',
    });
  }

  getFixtureLineups(fixtureId: number) {
    return this.request<ApiFootballLineupItem[]>('/fixtures/lineups', {
      fixture: fixtureId,
    });
  }

  getFixturePlayers(fixtureId: number, teamId?: number) {
    return this.request<ApiFootballFixturePlayersItem[]>('/fixtures/players', {
      fixture: fixtureId,
      team: teamId,
    });
  }

  getPlayerSeasonStats(playerId: number, season: number, teamId?: number) {
    return this.request<ApiFootballPlayerSeasonItem[]>('/players', {
      id: playerId,
      season,
      team: teamId,
    });
  }

  getInjuries(playerId: number, season?: number) {
    return this.request<ApiFootballInjuryItem[]>('/injuries', {
      player: playerId,
      season,
    });
  }

  getTransfers(playerId: number) {
    return this.request<ApiFootballTransferItem[]>('/transfers', {
      player: playerId,
    });
  }

  getTrophies(playerId: number) {
    return this.request<ApiFootballTrophyItem[]>('/trophies', {
      player: playerId,
    });
  }
}
