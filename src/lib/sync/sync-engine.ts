import type { SupabaseClient } from '@supabase/supabase-js';
import {
  findKitByApiTeam,
  getKitBySlug,
  KITS,
  normalizeTeamName,
} from '@/config/kits.config';
import type {
  CompetitionCategory,
  HomeAway,
  SyncJobName,
  SyncJobStatus,
} from '@/types/database';
import {
  ApiFootballClient,
  type ApiFootballFixtureItem,
} from './api-football';
import { fetchGNewsArticles } from './gnews';
import {
  extractSerpApiFixtures,
  fetchSerpApiSports,
  SERPAPI_TEAM_QUERIES,
} from './serpapi-client';
import { notifyUnknownClub } from './alerts';
import { buildMatchSummaryFr } from './summary';

export type SyncMode =
  | 'auto'
  | 'fixtures'
  | 'serpapi_fixtures'
  | 'lineups'
  | 'live_players'
  | 'season_stats'
  | 'injuries'
  | 'transfers_trophies'
  | 'news'
  | 'all';

export interface SyncStepResult {
  job: SyncJobName;
  status: SyncJobStatus;
  recordsUpserted: number;
  reason?: string;
  error?: string;
}

export interface SyncRunReport {
  mode: SyncMode;
  ranAt: string;
  callsMade: number;
  quotaUsedToday: number | null;
  quotaLimitToday: number | null;
  results: SyncStepResult[];
}

const LIVE_STATUSES = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT', 'LIVE']);
const FINISHED_STATUSES = new Set(['FT', 'AET', 'PEN']);

export function classifyCompetition(
  leagueName: string,
  teamType: 'club' | 'national'
): CompetitionCategory {
  const n = leagueName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (n.includes('world cup') || n.includes('coupe du monde')) return 'world_cup';
  if (n.includes('africa cup') || n.includes('afcon') || n.includes('can ')) return 'afcon';
  if (n.includes('qualif') || n.includes('eliminatoire')) return 'qualifiers';
  if (n.includes('friendly') || n.includes('amical') || n.includes('friendlies')) return 'friendly';
  if (
    n.includes('champions league') ||
    n.includes('europa league') ||
    n.includes('conference league') ||
    n.includes('uefa')
  ) {
    return 'european_cup';
  }
  if (
    n.includes('copa') ||
    n.includes('coupe') ||
    n.includes('cup') ||
    n.includes('pokal') ||
    n.includes('supercopa') ||
    n.includes('supercup')
  ) {
    return 'domestic_cup';
  }
  if (teamType === 'club') return 'league';
  return 'other';
}

export function formatSeasonLabel(apiSeason: number): string {
  return `${apiSeason}-${apiSeason + 1}`;
}

export function isDueByInterval(
  lastAttemptAt: string | null | undefined,
  minIntervalMinutes: number,
  nowMs: number
): boolean {
  if (!lastAttemptAt) return true;
  const elapsedMs = nowMs - new Date(lastAttemptAt).getTime();
  return elapsedMs >= minIntervalMinutes * 60 * 1000;
}

/**
 * Vérifie si un match se trouve dans la fenêtre haute fréquence [H-45 min ; H+3 h]
 * ou s'il est actuellement en direct / en attente de note (+10 min, +2 h, +24 h).
 */
export function isWithinMatchWindow(
  kickoffAt: string,
  matchStatus: string,
  nowMs: number
): { inLineupWindow: boolean; inLiveWindow: boolean; inPostMatchRecheck: boolean } {
  const kickoffMs = new Date(kickoffAt).getTime();
  const diffMin = (nowMs - kickoffMs) / 60000;

  const inLineupWindow =
    !FINISHED_STATUSES.has(matchStatus) && diffMin >= -45 && diffMin <= 15;

  const inLiveWindow =
    LIVE_STATUSES.has(matchStatus) ||
    (diffMin >= -2 && diffMin <= 180) ||
    (FINISHED_STATUSES.has(matchStatus) && diffMin <= 190);

  // Recontrôles différés à ~2 h et ~24 h après le match (pour consolidation des notes)
  const inPostMatchRecheck =
    FINISHED_STATUSES.has(matchStatus) &&
    ((diffMin >= 215 && diffMin <= 245) || (diffMin >= 1530 && diffMin <= 1590));

  return { inLineupWindow, inLiveWindow, inPostMatchRecheck };
}

function parseNumericAccuracy(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  const cleaned = String(val).replace('%', '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseRating(val: string | null | undefined): number | null {
  if (!val) return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 10) return null;
  return Math.round(num * 10) / 10;
}

function resolveFixtureTeamPerspective(
  fx: ApiFootballFixtureItem,
  trackedTeamIds: Set<number>
): {
  trackedTeam: { id: number; name: string };
  opponent: { id: number; name: string };
  homeAway: HomeAway;
  teamScore: number | null;
  opponentScore: number | null;
} | null {
  const isHome = trackedTeamIds.has(fx.teams.home.id);
  const isAway = trackedTeamIds.has(fx.teams.away.id);
  if (!isHome && !isAway) return null;

  if (isHome) {
    return {
      trackedTeam: fx.teams.home,
      opponent: fx.teams.away,
      homeAway: 'home',
      teamScore: fx.goals.home,
      opponentScore: fx.goals.away,
    };
  }
  return {
    trackedTeam: fx.teams.away,
    opponent: fx.teams.home,
    homeAway: 'away',
    teamScore: fx.goals.away,
    opponentScore: fx.goals.home,
  };
}

async function recordSyncStatus(
  supabase: SupabaseClient,
  job: SyncJobName,
  status: SyncJobStatus,
  options: {
    recordsUpserted?: number;
    error?: string | null;
    client?: ApiFootballClient | null;
    details?: Record<string, unknown>;
  } = {}
) {
  const nowIso = new Date().toISOString();
  const limit = options.client?.lastQuota.requestsLimit ?? null;
  const remaining = options.client?.lastQuota.requestsRemaining ?? null;
  const used =
    limit !== null && remaining !== null ? Math.max(0, limit - remaining) : null;

  const updatePayload: Record<string, unknown> = {
    job_name: job,
    status,
    records_upserted: options.recordsUpserted ?? 0,
    last_error: options.error ?? null,
    details: options.details ?? null,
  };

  if (status !== 'skipped') {
    updatePayload.last_attempt_at = nowIso;
  }
  if (status === 'ok') {
    updatePayload.last_success_at = nowIso;
  }
  if (used !== null) updatePayload.requests_used_today = used;
  if (limit !== null) updatePayload.requests_limit_today = limit;

  await supabase.from('sync_status').upsert(updatePayload, { onConflict: 'job_name' });
}

export async function runConditionalSync(
  supabase: SupabaseClient,
  mode: SyncMode = 'auto',
  now: Date = new Date()
): Promise<SyncRunReport> {
  const nowMs = now.getTime();
  const results: SyncStepResult[] = [];
  const clientRef: { current: ApiFootballClient | null } = { current: null };
  let extraCallsMade = 0;

  const getApiClient = () => {
    if (!clientRef.current) {
      clientRef.current = new ApiFootballClient();
    }
    return clientRef.current;
  };

  // Lire les derniers horodatages de sync_status et le profil joueur
  const [{ data: statusRows }, { data: profile }] = await Promise.all([
    supabase.from('sync_status').select('*'),
    supabase.from('player_profile').select('*').eq('id', 'yan-diomande').maybeSingle(),
  ]);

  const statusMap = new Map<string, { last_attempt_at: string | null }>();
  for (const row of statusRows ?? []) {
    statusMap.set(row.job_name, { last_attempt_at: row.last_attempt_at });
  }

  const playerId =
    (profile?.api_player_id as number | null | undefined) ??
    (process.env.API_FOOTBALL_PLAYER_ID
      ? Number(process.env.API_FOOTBALL_PLAYER_ID)
      : null);

  // Construire l'ensemble des équipes suivies :
  // - en mode 'auto', on ne suit QUE le club actuel (ex: Real Madrid) et la sélection
  //   pour éviter de consommer du quota API sur les clubs passés (Leganés, RB Leipzig).
  // - en mode 'all', on inclut toutes les équipes configurées.
  const currentClubSlug = (profile?.current_club_slug as string | null | undefined) ?? 'real-madrid';
  const trackedTeamIds = new Set<number>();
  for (const kit of KITS) {
    if (typeof kit.apiTeamId !== 'number') continue;
    if (mode === 'auto' && kit.slug !== currentClubSlug && kit.type !== 'national') {
      continue;
    }
    trackedTeamIds.add(kit.apiTeamId);
  }
  if (mode === 'all') {
    const { data: knownFixtureTeams } = await supabase
      .from('fixtures')
      .select('api_team_id')
      .not('api_team_id', 'is', null);
    for (const row of knownFixtureTeams ?? []) {
      if (typeof row.api_team_id === 'number') trackedTeamIds.add(row.api_team_id);
    }
  }

  // -------------------------------------------------------------------------
  // 1. /fixtures (toutes les heures)
  // -------------------------------------------------------------------------
  const shouldFixtures =
    mode === 'all' ||
    mode === 'fixtures' ||
    (mode === 'auto' &&
      isDueByInterval(statusMap.get('fixtures')?.last_attempt_at, 60, nowMs));

  if (shouldFixtures) {
    try {
      if (trackedTeamIds.size === 0) {
        results.push({
          job: 'fixtures',
          status: 'skipped',
          recordsUpserted: 0,
          reason:
            'Aucun apiTeamId configuré (exécuter npm run sync:discover d’abord).',
        });
      } else {
        const client = getApiClient();
        const currentSeason = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
        let upserted = 0;

        for (const teamId of trackedTeamIds) {
          const env = await client.getFixtures({ team: teamId, season: currentSeason });
          for (const fx of env.response) {
            const p = resolveFixtureTeamPerspective(fx, trackedTeamIds);
            if (!p) continue;
            const { kit, isUnknown } = findKitByApiTeam(
              p.trackedTeam.id,
              p.trackedTeam.name
            );
            if (isUnknown) {
              await notifyUnknownClub(supabase, {
                apiTeamId: p.trackedTeam.id,
                teamName: p.trackedTeam.name,
                context: 'fixtures',
                fixtureId: fx.fixture.id,
              });
            }

            const scoreDisplay =
              fx.goals.home !== null && fx.goals.away !== null
                ? `${fx.goals.home}-${fx.goals.away}`
                : null;

            const { error } = await supabase.from('fixtures').upsert(
              {
                fixture_key: `api-${fx.fixture.id}`,
                api_fixture_id: fx.fixture.id,
                team_slug: kit.slug,
                api_team_id: p.trackedTeam.id,
                team_name: p.trackedTeam.name,
                team_type: kit.type,
                opponent_name: p.opponent.name,
                api_opponent_id: p.opponent.id,
                home_away: p.homeAway,
                venue_name: fx.fixture.venue?.name ?? null,
                competition_name: fx.league.name,
                competition_category: classifyCompetition(fx.league.name, kit.type),
                api_league_id: fx.league.id,
                season_label: formatSeasonLabel(fx.league.season),
                kickoff_at: fx.fixture.date,
                match_status: fx.fixture.status.short,
                elapsed_minute: fx.fixture.status.elapsed,
                team_score: p.teamScore,
                opponent_score: p.opponentScore,
                score_display: scoreDisplay,
                is_unknown_team: isUnknown,
                data_source: 'API-Football',
                raw_payload: fx as unknown as Record<string, unknown>,
              },
              { onConflict: 'fixture_key' }
            );
            if (!error) upserted += 1;
          }
        }

        await recordSyncStatus(supabase, 'fixtures', 'ok', {
          recordsUpserted: upserted,
          client,
        });
        results.push({ job: 'fixtures', status: 'ok', recordsUpserted: upserted });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await recordSyncStatus(supabase, 'fixtures', 'error', { error: message, client: clientRef.current });
      results.push({ job: 'fixtures', status: 'error', recordsUpserted: 0, error: message });
    }
  }

  // Charger les matchs dans la fenêtre [-2 jours ; +1 jour] pour les appels conditionnels
  const windowStartIso = new Date(nowMs - 30 * 60 * 60 * 1000).toISOString();
  const windowEndIso = new Date(nowMs + 2 * 60 * 60 * 1000).toISOString();
  const { data: candidateFixtures } = await supabase
    .from('fixtures')
    .select('*')
    .gte('kickoff_at', windowStartIso)
    .lte('kickoff_at', windowEndIso)
    .not('api_fixture_id', 'is', null);

  // -------------------------------------------------------------------------
  // 2. /fixtures/lineups (toutes les 5 min uniquement dans [H-45 min ; H+15 min])
  // -------------------------------------------------------------------------
  const shouldLineups = mode === 'all' || mode === 'lineups' || mode === 'auto';
  if (shouldLineups) {
    const targets = (candidateFixtures ?? []).filter((f) => {
      const w = isWithinMatchWindow(f.kickoff_at, f.match_status, nowMs);
      if (mode === 'lineups' || mode === 'all') return true;
      return w.inLineupWindow && isDueByInterval(f.last_lineup_sync_at, 5, nowMs);
    });

    if (targets.length === 0) {
      results.push({
        job: 'lineups',
        status: 'skipped',
        recordsUpserted: 0,
        reason: 'Aucun match dans la fenêtre [H-45 min ; H+15 min].',
      });
    } else {
      try {
        const client = getApiClient();
        let upserted = 0;

        for (const fx of targets) {
          const env = await client.getFixtureLineups(fx.api_fixture_id);
          const teamLineup = env.response.find((l) => l.team.id === fx.api_team_id);
          let inSquad = false;
          let isStarter: boolean | null = null;
          let shirtNumber: number | null = null;

          if (teamLineup && playerId) {
            const startMatch = teamLineup.startXI.find((p) => p.player.id === playerId);
            const subMatch = teamLineup.substitutes.find((p) => p.player.id === playerId);
            if (startMatch) {
              inSquad = true;
              isStarter = true;
              shirtNumber = startMatch.player.number;
            } else if (subMatch) {
              inSquad = true;
              isStarter = false;
              shirtNumber = subMatch.player.number;
            }
          }

          await supabase
            .from('fixtures')
            .update({
              lineup_confirmed: env.response.length > 0,
              player_in_squad: playerId ? inSquad : null,
              player_is_starter: isStarter,
              player_shirt_number: shirtNumber,
              last_lineup_sync_at: now.toISOString(),
            })
            .eq('id', fx.id);
          upserted += 1;
        }

        await recordSyncStatus(supabase, 'lineups', 'ok', { recordsUpserted: upserted, client });
        results.push({ job: 'lineups', status: 'ok', recordsUpserted: upserted });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await recordSyncStatus(supabase, 'lineups', 'error', { error: message, client: clientRef.current });
        results.push({ job: 'lineups', status: 'error', recordsUpserted: 0, error: message });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3. /fixtures/players (chaque minute pendant le match et jusqu'à +10 min après FT,
  //    puis recontrôle à +2 h et +24 h)
  // -------------------------------------------------------------------------
  const shouldLivePlayers = mode === 'all' || mode === 'live_players' || mode === 'auto';
  if (shouldLivePlayers) {
    const targets = (candidateFixtures ?? []).filter((f) => {
      if (mode === 'live_players' || mode === 'all') return true;
      const w = isWithinMatchWindow(f.kickoff_at, f.match_status, nowMs);
      return w.inLiveWindow || w.inPostMatchRecheck;
    });

    if (targets.length === 0) {
      results.push({
        job: 'live_players',
        status: 'skipped',
        recordsUpserted: 0,
        reason: 'Aucun match en direct ni en fenêtre post-match (+10 min / +2 h / +24 h).',
      });
    } else if (!playerId) {
      results.push({
        job: 'live_players',
        status: 'skipped',
        recordsUpserted: 0,
        reason: 'api_player_id manquant (exécuter npm run sync:discover).',
      });
    } else {
      try {
        const client = getApiClient();
        let upserted = 0;

        for (const fx of targets) {
          const env = await client.getFixturePlayers(
            fx.api_fixture_id,
            fx.api_team_id ?? undefined
          );

          for (const teamBlock of env.response) {
            const found = teamBlock.players.find((p) => p.player.id === playerId);
            if (!found || !found.statistics?.[0]) continue;
            const stat = found.statistics[0];
            const minutes = stat.games.minutes;
            // On n'écrit dans player_match_stats que si le joueur a effectivement joué
            if (minutes === null || minutes <= 0) continue;

            const rating = parseRating(stat.games.rating);
            const ratingSource = rating !== null ? 'API-Football' : null;
            const matchDate = new Date(fx.kickoff_at).toISOString().slice(0, 10);
            const calendarYear = Number(matchDate.slice(0, 4));
            const seasonLabel = fx.season_label ?? formatSeasonLabel(calendarYear);

            const summaryFr = buildMatchSummaryFr({
              opponentName: fx.opponent_name,
              teamName: fx.team_name,
              scoreDisplay: fx.score_display,
              minutesPlayed: minutes,
              goals: stat.goals.total,
              assists: stat.goals.assists,
              shotsOnTarget: stat.shots.on,
              keyPasses: stat.passes.key,
              dribblesSuccess: stat.dribbles.success,
              duelsWon: stat.duels.won,
              yellowCards: stat.cards.yellow,
              redCards: stat.cards.red,
              rating,
              ratingSource,
            });

            const { error } = await supabase.from('player_match_stats').upsert(
              {
                match_key: `api-${fx.api_fixture_id}`,
                api_fixture_id: fx.api_fixture_id,
                fixture_id: fx.id,
                team_slug: fx.team_slug,
                api_team_id: teamBlock.team.id,
                team_name: teamBlock.team.name,
                team_type: fx.team_type,
                season_label: seasonLabel,
                calendar_year: calendarYear,
                competition_name: fx.competition_name,
                competition_category: fx.competition_category,
                api_league_id: fx.api_league_id,
                match_date: matchDate,
                kickoff_at: fx.kickoff_at,
                opponent_name: fx.opponent_name,
                home_away: fx.home_away,
                team_score: fx.team_score,
                opponent_score: fx.opponent_score,
                score_display: fx.score_display,
                match_status: fx.match_status,
                is_starter: stat.games.substitute === null ? null : !stat.games.substitute,
                shirt_number: stat.games.number ?? fx.player_shirt_number,
                position: stat.games.position,
                minutes_played: minutes,
                is_captain: stat.games.captain,
                goals: stat.goals.total,
                assists: stat.goals.assists,
                shots_total: stat.shots.total,
                shots_on_target: stat.shots.on,
                passes_total: stat.passes.total,
                key_passes: stat.passes.key,
                passes_accuracy: parseNumericAccuracy(stat.passes.accuracy),
                dribbles_attempts: stat.dribbles.attempts,
                dribbles_success: stat.dribbles.success,
                duels_total: stat.duels.total,
                duels_won: stat.duels.won,
                tackles_total: stat.tackles.total,
                fouls_drawn: stat.fouls.drawn,
                fouls_committed: stat.fouls.committed,
                yellow_cards: stat.cards.yellow,
                red_cards: stat.cards.red,
                offsides: stat.offsides,
                rating,
                rating_source: ratingSource,
                summary_fr: summaryFr,
                stats_source: 'API-Football',
                is_verified_detail: true,
                is_unknown_team: fx.is_unknown_team,
                raw_payload: found as unknown as Record<string, unknown>,
              },
              { onConflict: 'match_key' }
            );
            if (!error) upserted += 1;
          }

          await supabase
            .from('fixtures')
            .update({ last_live_sync_at: now.toISOString() })
            .eq('id', fx.id);
        }

        await recordSyncStatus(supabase, 'live_players', 'ok', {
          recordsUpserted: upserted,
          client,
        });
        results.push({ job: 'live_players', status: 'ok', recordsUpserted: upserted });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await recordSyncStatus(supabase, 'live_players', 'error', { error: message, client: clientRef.current });
        results.push({ job: 'live_players', status: 'error', recordsUpserted: 0, error: message });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 4. /players (1 fois par jour — stats de saison de contrôle)
  // -------------------------------------------------------------------------
  const shouldSeasonStats =
    mode === 'all' ||
    mode === 'season_stats' ||
    (mode === 'auto' &&
      isDueByInterval(statusMap.get('season_stats')?.last_attempt_at, 24 * 60, nowMs));

  if (shouldSeasonStats) {
    if (!playerId) {
      results.push({
        job: 'season_stats',
        status: 'skipped',
        recordsUpserted: 0,
        reason: 'api_player_id manquant.',
      });
    } else {
      try {
        const client = getApiClient();
        const currentSeason = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
        const env = await client.getPlayerSeasonStats(playerId, currentSeason);
        let upserted = 0;

        for (const item of env.response) {
          // Agréger par équipe sur la saison courante
          const byTeam = new Map<
            number,
            { name: string; matches: number; goals: number; assists: number; minutes: number }
          >();
          for (const st of item.statistics) {
            const prev = byTeam.get(st.team.id) ?? {
              name: st.team.name,
              matches: 0,
              goals: 0,
              assists: 0,
              minutes: 0,
            };
            prev.matches += st.games.appearences ?? 0;
            prev.goals += st.goals.total ?? 0;
            prev.assists += st.goals.assists ?? 0;
            prev.minutes += st.games.minutes ?? 0;
            byTeam.set(st.team.id, prev);
          }

          for (const [apiTeamId, agg] of byTeam.entries()) {
            const { kit, isUnknown } = findKitByApiTeam(apiTeamId, agg.name);
            if (isUnknown) {
              await notifyUnknownClub(supabase, {
                apiTeamId,
                teamName: agg.name,
                context: 'season_stats',
              });
            }
            const { error } = await supabase.from('season_control_stats').upsert(
              {
                control_key: `api-${kit.slug}-${currentSeason}`,
                team_slug: kit.slug,
                team_name: agg.name,
                team_type: kit.type,
                period_label: formatSeasonLabel(currentSeason),
                season_label: formatSeasonLabel(currentSeason),
                matches: agg.matches,
                goals: agg.goals,
                assists: agg.assists,
                minutes_played: agg.minutes,
                source_name: 'API-Football',
                as_of_date: now.toISOString().slice(0, 10),
              },
              { onConflict: 'control_key' }
            );
            if (!error) upserted += 1;
          }
        }

        await recordSyncStatus(supabase, 'season_stats', 'ok', { recordsUpserted: upserted, client });
        results.push({ job: 'season_stats', status: 'ok', recordsUpserted: upserted });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await recordSyncStatus(supabase, 'season_stats', 'error', { error: message, client: clientRef.current });
        results.push({ job: 'season_stats', status: 'error', recordsUpserted: 0, error: message });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5. /injuries (toutes les 4 h)
  // -------------------------------------------------------------------------
  const shouldInjuries =
    mode === 'all' ||
    mode === 'injuries' ||
    (mode === 'auto' &&
      isDueByInterval(statusMap.get('injuries')?.last_attempt_at, 4 * 60, nowMs));

  if (shouldInjuries) {
    if (!playerId) {
      results.push({ job: 'injuries', status: 'skipped', recordsUpserted: 0, reason: 'api_player_id manquant.' });
    } else {
      try {
        const client = getApiClient();
        const currentSeason =
          now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
        const env = await client.getInjuries(playerId, currentSeason);
        const latest = env.response
          .slice()
          .sort((a, b) => b.fixture.date.localeCompare(a.fixture.date))[0];

        await supabase
          .from('player_profile')
          .update({
            injury_status: latest?.player.type ?? null,
            injury_reason: latest?.player.reason ?? null,
            injury_updated_at: now.toISOString(),
          })
          .eq('id', 'yan-diomande');

        await recordSyncStatus(supabase, 'injuries', 'ok', {
          recordsUpserted: latest ? 1 : 0,
          client,
        });
        results.push({ job: 'injuries', status: 'ok', recordsUpserted: latest ? 1 : 0 });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await recordSyncStatus(supabase, 'injuries', 'error', { error: message, client: clientRef.current });
        results.push({ job: 'injuries', status: 'error', recordsUpserted: 0, error: message });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 6. /transfers & /trophies (1 fois par semaine)
  // -------------------------------------------------------------------------
  const shouldTransfersTrophies =
    mode === 'all' ||
    mode === 'transfers_trophies' ||
    (mode === 'auto' &&
      isDueByInterval(statusMap.get('transfers_trophies')?.last_attempt_at, 7 * 24 * 60, nowMs));

  if (shouldTransfersTrophies) {
    if (!playerId) {
      results.push({
        job: 'transfers_trophies',
        status: 'skipped',
        recordsUpserted: 0,
        reason: 'api_player_id manquant.',
      });
    } else {
      try {
        const client = getApiClient();
        let upserted = 0;

        // Transferts : met à jour automatiquement le club actuel
        const trEnv = await client.getTransfers(playerId);
        const allTransfers = trEnv.response.flatMap((r) => r.transfers);
        const latestTransfer = allTransfers
          .slice()
          .sort((a, b) => b.date.localeCompare(a.date))[0];

        if (latestTransfer) {
          const { kit, isUnknown } = findKitByApiTeam(
            latestTransfer.teams.in.id,
            latestTransfer.teams.in.name
          );
          if (isUnknown) {
            await notifyUnknownClub(supabase, {
              apiTeamId: latestTransfer.teams.in.id,
              teamName: latestTransfer.teams.in.name,
              context: 'transfers',
            });
          }
          await supabase
            .from('player_profile')
            .update({
              current_club_slug: kit.slug,
              current_club_name: latestTransfer.teams.in.name,
              current_club_since: latestTransfer.date,
              last_transfer_check_at: now.toISOString(),
            })
            .eq('id', 'yan-diomande');
          upserted += 1;
        }

        // Trophées officiels
        const cupEnv = await client.getTrophies(playerId);
        for (const t of cupEnv.response) {
          if (t.place.toLowerCase() !== 'winner') continue;
          const honorKey = `api-${t.league}-${t.season}`
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
          const { error } = await supabase.from('honors_trophies').upsert(
            {
              honor_key: honorKey,
              title: `${t.league} (${t.country})`,
              category: 'collective',
              scope: t.country.toLowerCase().includes('world') || t.country.toLowerCase().includes('africa')
                ? 'national'
                : 'club',
              season_or_date: t.season,
              source_name: 'API-Football',
            },
            { onConflict: 'honor_key' }
          );
          if (!error) upserted += 1;
        }

        await recordSyncStatus(supabase, 'transfers_trophies', 'ok', {
          recordsUpserted: upserted,
          client,
        });
        results.push({ job: 'transfers_trophies', status: 'ok', recordsUpserted: upserted });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await recordSyncStatus(supabase, 'transfers_trophies', 'error', { error: message, client: clientRef.current });
        results.push({
          job: 'transfers_trophies',
          status: 'error',
          recordsUpserted: 0,
          error: message,
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 7. GNews /api/v4/search (toutes les 3 h)
  // -------------------------------------------------------------------------
  const shouldNews =
    mode === 'all' ||
    mode === 'news' ||
    (mode === 'auto' &&
      isDueByInterval(statusMap.get('news')?.last_attempt_at, 3 * 60, nowMs));

  if (shouldNews) {
    if (!process.env.GNEWS_API_KEY) {
      results.push({
        job: 'news',
        status: 'skipped',
        recordsUpserted: 0,
        reason: 'GNEWS_API_KEY manquante.',
      });
    } else {
      try {
        const articles = await fetchGNewsArticles({
          query: '"Yan Diomande" OR "Yan Diomandé"',
          lang: 'fr',
          max: 10,
          freeTierSafeDelay: true,
        });

        let upserted = 0;
        for (const a of articles) {
          const titleLower = a.title.toLowerCase();
          const scope =
            titleLower.includes('ivoire') || titleLower.includes('éléphant') || titleLower.includes('can')
              ? 'national'
              : titleLower.includes('madrid') || titleLower.includes('leipzig') || titleLower.includes('legan')
                ? 'club'
                : 'all';

          const { error } = await supabase.from('news_articles').upsert(
            {
              article_url: a.url,
              title: a.title,
              source_name: a.source.name,
              source_url: a.source.url ?? null,
              published_at: a.publishedAt,
              language: 'fr',
              scope,
              image_url: a.image ?? null,
              provider: 'GNews',
            },
            { onConflict: 'article_url' }
          );
          if (!error) upserted += 1;
        }

        await recordSyncStatus(supabase, 'news', 'ok', { recordsUpserted: upserted });
        results.push({ job: 'news', status: 'ok', recordsUpserted: upserted });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await recordSyncStatus(supabase, 'news', 'error', { error: message });
        results.push({ job: 'news', status: 'error', recordsUpserted: 0, error: message });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 8. SerpApi (Google Sports Results) — calendrier à venir & scores
  //    Quota gratuit : 250 req/mois => intervalle auto de 12 h (2 équipes × 2/j ≈ 120/mois)
  // -------------------------------------------------------------------------
  const shouldSerpApi =
    mode === 'serpapi_fixtures' ||
    mode === 'all' ||
    (mode === 'auto' &&
      isDueByInterval(statusMap.get('serpapi_fixtures')?.last_attempt_at, 12 * 60, nowMs));

  if (shouldSerpApi) {
    const serpApiKey = process.env.SERPAPI_API_KEY?.trim() ?? '';
    if (!serpApiKey) {
      results.push({
        job: 'serpapi_fixtures',
        status: 'skipped',
        recordsUpserted: 0,
        reason: 'SERPAPI_API_KEY manquante.',
      });
    } else {
      try {
        const targetSlugs = Array.from(new Set([currentClubSlug, 'cote-divoire']));
        let upserted = 0;
        let skippedExistingApi = 0;
        let queriesRan = 0;
        const warnings: string[] = [];

        for (const slug of targetSlugs) {
          const kit = getKitBySlug(slug);
          const query =
            SERPAPI_TEAM_QUERIES[slug] ?? `${kit.teamName} matches`;

          const payload = await fetchSerpApiSports(query, serpApiKey);
          queriesRan += 1;
          extraCallsMade += 1;

          const parsedFixtures = extractSerpApiFixtures(payload, kit, now);
          if (parsedFixtures.length === 0) {
            warnings.push(`${kit.teamName}: aucun match détecté dans l'encart Google`);
            continue;
          }

          const { data: existingRows } = await supabase
            .from('fixtures')
            .select('id, fixture_key, api_fixture_id, opponent_name, kickoff_at, match_status, team_score, opponent_score, data_source')
            .eq('team_slug', kit.slug);

          for (const fx of parsedFixtures) {
            const fxKickoffMs = new Date(fx.kickoffAt).getTime();
            const normOpp = normalizeTeamName(fx.opponentName);
            const isDeportivoAlias = (n: string) =>
              n.includes('deportivo') || n.includes('la corogne') || n.includes('coruna');

            const matching = (existingRows ?? []).find((row) => {
              const rowOpp = normalizeTeamName(String(row.opponent_name ?? ''));
              const oppMatch =
                rowOpp === normOpp ||
                rowOpp.includes(normOpp) ||
                normOpp.includes(rowOpp) ||
                (isDeportivoAlias(rowOpp) && isDeportivoAlias(normOpp));
              if (!oppMatch) return false;
              const diffMs = Math.abs(new Date(String(row.kickoff_at)).getTime() - fxKickoffMs);
              return diffMs <= 48 * 60 * 60 * 1000;
            });

            // Ne jamais écraser une fiche officielle API-Football
            if (matching && matching.api_fixture_id !== null) {
              skippedExistingApi += 1;
              continue;
            }

            const finalKey = matching ? String(matching.fixture_key) : fx.fixtureKey;
            const updatePayload = {
              fixture_key: finalKey,
              team_slug: fx.teamSlug,
              api_team_id: kit.apiTeamId,
              team_name: fx.teamName,
              team_type: fx.teamType,
              opponent_name: fx.opponentName,
              home_away: fx.homeAway,
              venue_name: fx.venueName,
              competition_name: fx.competitionName,
              competition_category: classifyCompetition(fx.competitionName, fx.teamType),
              season_label: fx.seasonLabel,
              kickoff_at: fx.kickoffAt,
              match_status: fx.matchStatus,
              team_score: fx.teamScore,
              opponent_score: fx.opponentScore,
              score_display: fx.scoreDisplay,
              is_unknown_team: false,
              data_source: 'Google Sports (SerpApi)',
              raw_payload: fx.rawGame,
            };

            const { error } = await supabase
              .from('fixtures')
              .upsert(updatePayload, { onConflict: 'fixture_key' });
            if (!error) upserted += 1;
          }
        }

        await recordSyncStatus(supabase, 'serpapi_fixtures', 'ok', {
          recordsUpserted: upserted,
          details: { queriesRan, skippedExistingApi, warnings },
        });
        results.push({
          job: 'serpapi_fixtures',
          status: 'ok',
          recordsUpserted: upserted,
          reason: warnings.length > 0 ? warnings.join(' | ') : undefined,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await recordSyncStatus(supabase, 'serpapi_fixtures', 'error', { error: message });
        results.push({
          job: 'serpapi_fixtures',
          status: 'error',
          recordsUpserted: 0,
          error: message,
        });
      }
    }
  }

  // Mettre à jour le statut global
  const hasError = results.some((r) => r.status === 'error');
  const hasOk = results.some((r) => r.status === 'ok');
  const globalStatus: SyncJobStatus = hasError
    ? hasOk
      ? 'degraded'
      : 'error'
    : hasOk
      ? 'ok'
      : 'skipped';

  await recordSyncStatus(supabase, 'global', globalStatus, {
    recordsUpserted: results.reduce((sum, r) => sum + r.recordsUpserted, 0),
    error: hasError
      ? results
          .filter((r) => r.error)
          .map((r) => `${r.job}: ${r.error}`)
          .join(' | ')
      : null,
    client: clientRef.current,
    details: { mode, results },
  });

  const finalClient = clientRef.current;
  const limit = finalClient?.lastQuota.requestsLimit ?? null;
  const remaining = finalClient?.lastQuota.requestsRemaining ?? null;

  return {
    mode,
    ranAt: now.toISOString(),
    callsMade: (finalClient?.callsMade ?? 0) + extraCallsMade,
    quotaUsedToday:
      limit !== null && remaining !== null ? Math.max(0, limit - remaining) : null,
    quotaLimitToday: limit,
    results,
  };
}
