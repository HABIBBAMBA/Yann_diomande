/**
 * Supabase Edge Function : `sync`
 * Appelée par pg_cron (voir supabase/cron.sql).
 *
 * Déploie une logique conditionnelle identique à `src/lib/sync/sync-engine.ts` :
 * vérifie d'abord en base si un match est prévu dans la fenêtre [H-45 min ; H+3 h]
 * avant tout appel API-Football haute fréquence.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const API_BASE = 'https://v3.football.api-sports.io';
const LIVE_STATUSES = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT', 'LIVE']);
const FINISHED_STATUSES = new Set(['FT', 'AET', 'PEN']);

interface SyncResult {
  job: string;
  status: 'ok' | 'skipped' | 'error';
  recordsUpserted: number;
  reason?: string;
  error?: string;
}

function isDue(lastAttemptAt: string | null | undefined, minMinutes: number, nowMs: number): boolean {
  if (!lastAttemptAt) return true;
  return nowMs - new Date(lastAttemptAt).getTime() >= minMinutes * 60 * 1000;
}

async function apiGet(path: string, params: Record<string, string | number>, apiKey: string) {
  const url = new URL(`${API_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), {
    headers: { 'x-apisports-key': apiKey },
  });
  if (!res.ok) throw new Error(`API-Football ${path} HTTP ${res.status}`);
  const json = await res.json();
  const errs = Array.isArray(json.errors) ? json.errors : Object.values(json.errors ?? {});
  if (errs.length > 0) throw new Error(errs.join(' | '));
  return {
    data: json,
    remaining: Number(res.headers.get('x-ratelimit-requests-remaining') ?? NaN),
    limit: Number(res.headers.get('x-ratelimit-requests-limit') ?? NaN),
  };
}

async function sendUnknownClubAlert(
  teamName: string,
  apiTeamId: number | null,
  context: string
): Promise<string | null> {
  const text = `⚠️ Club inconnu détecté pour Yan Diomandé : ${teamName} (ID API: ${apiTeamId ?? 'inconnu'}, contexte: ${context}). Ajoutez-le dans src/config/kits.config.ts.`;

  const resendKey = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('ALERT_EMAIL_FROM');
  const to = Deno.env.get('ALERT_EMAIL_TO');
  if (resendKey && from && to) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject: `[Yan Diomandé 3D] Club inconnu : ${teamName}`, text }),
    });
    if (r.ok) return 'resend';
  }

  const discord = Deno.env.get('DISCORD_WEBHOOK_URL');
  if (discord) {
    const r = await fetch(discord, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text }),
    });
    if (r.ok) return 'discord';
  }

  const tgToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
  const tgChat = Deno.env.get('TELEGRAM_CHAT_ID');
  if (tgToken && tgChat) {
    const r = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: tgChat, text }),
    });
    if (r.ok) return 'telegram';
  }
  return null;
}

Deno.serve(async (req: Request) => {
  const cronSecret = Deno.env.get('CRON_SECRET');
  const authHeader = req.headers.get('authorization');
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response(JSON.stringify({ error: 'Non autorisé.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const apiKey = Deno.env.get('API_FOOTBALL_KEY');
  const gnewsKey = Deno.env.get('GNEWS_API_KEY');
  const supabase = createClient(supabaseUrl, serviceKey);

  const now = new Date();
  const nowMs = now.getTime();
  const results: SyncResult[] = [];

  const [{ data: statusRows }, { data: profile }] = await Promise.all([
    supabase.from('sync_status').select('*'),
    supabase.from('player_profile').select('*').eq('id', 'yan-diomande').maybeSingle(),
  ]);

  const lastAttempt = new Map<string, string | null>();
  for (const row of statusRows ?? []) lastAttempt.set(row.job_name, row.last_attempt_at);

  const playerId = (profile?.api_player_id as number | null) ??
    (Deno.env.get('API_FOOTBALL_PLAYER_ID') ? Number(Deno.env.get('API_FOOTBALL_PLAYER_ID')) : null);

  // Vérification de la fenêtre haute fréquence [H-45 min ; H+3 h] en base avant tout appel
  const windowStart = new Date(nowMs - 30 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(nowMs + 2 * 60 * 60 * 1000).toISOString();
  const { data: candidates } = await supabase
    .from('fixtures')
    .select('*')
    .gte('kickoff_at', windowStart)
    .lte('kickoff_at', windowEnd)
    .not('api_fixture_id', 'is', null);

  let latestRemaining: number | null = null;
  let latestLimit: number | null = null;

  const trackQuota = (rem: number, lim: number) => {
    if (!Number.isNaN(rem)) latestRemaining = rem;
    if (!Number.isNaN(lim)) latestLimit = lim;
  };

  // 1. Live / post-match /fixtures/players
  const liveTargets = (candidates ?? []).filter((f) => {
    const diffMin = (nowMs - new Date(f.kickoff_at).getTime()) / 60000;
    const inLive =
      LIVE_STATUSES.has(f.match_status) ||
      (diffMin >= -2 && diffMin <= 180) ||
      (FINISHED_STATUSES.has(f.match_status) && diffMin <= 190);
    const inRecheck =
      FINISHED_STATUSES.has(f.match_status) &&
      ((diffMin >= 215 && diffMin <= 245) || (diffMin >= 1530 && diffMin <= 1590));
    return inLive || inRecheck;
  });

  if (liveTargets.length === 0 || !apiKey || !playerId) {
    results.push({
      job: 'live_players',
      status: 'skipped',
      recordsUpserted: 0,
      reason: 'Aucun match dans la fenêtre active ou clé/ID manquant.',
    });
  } else {
    try {
      let upserted = 0;
      for (const fx of liveTargets) {
        const res = await apiGet(
          '/fixtures/players',
          { fixture: fx.api_fixture_id, team: fx.api_team_id },
          apiKey
        );
        trackQuota(res.remaining, res.limit);

        for (const teamBlock of res.data.response ?? []) {
          const found = (teamBlock.players ?? []).find((p: { player: { id: number } }) => p.player.id === playerId);
          const stat = found?.statistics?.[0];
          if (!stat || !stat.games?.minutes || stat.games.minutes <= 0) continue;

          const rating = stat.games.rating ? Number(stat.games.rating) : null;
          const matchDate = new Date(fx.kickoff_at).toISOString().slice(0, 10);

          const { error } = await supabase.from('player_match_stats').upsert(
            {
              match_key: `api-${fx.api_fixture_id}`,
              api_fixture_id: fx.api_fixture_id,
              fixture_id: fx.id,
              team_slug: fx.team_slug,
              api_team_id: teamBlock.team.id,
              team_name: teamBlock.team.name,
              team_type: fx.team_type,
              season_label: fx.season_label ?? `${matchDate.slice(0, 4)}-${Number(matchDate.slice(0, 4)) + 1}`,
              calendar_year: Number(matchDate.slice(0, 4)),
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
              minutes_played: stat.games.minutes,
              goals: stat.goals?.total ?? null,
              assists: stat.goals?.assists ?? null,
              shots_total: stat.shots?.total ?? null,
              shots_on_target: stat.shots?.on ?? null,
              passes_total: stat.passes?.total ?? null,
              key_passes: stat.passes?.key ?? null,
              dribbles_attempts: stat.dribbles?.attempts ?? null,
              dribbles_success: stat.dribbles?.success ?? null,
              duels_total: stat.duels?.total ?? null,
              duels_won: stat.duels?.won ?? null,
              yellow_cards: stat.cards?.yellow ?? null,
              red_cards: stat.cards?.red ?? null,
              rating: rating !== null && Number.isFinite(rating) ? Math.round(rating * 10) / 10 : null,
              rating_source: rating !== null ? 'API-Football' : null,
              stats_source: 'API-Football',
              is_verified_detail: true,
              raw_payload: found,
            },
            { onConflict: 'match_key' }
          );
          if (!error) upserted += 1;
        }
      }
      await supabase.from('sync_status').upsert({
        job_name: 'live_players',
        status: 'ok',
        last_attempt_at: now.toISOString(),
        last_success_at: now.toISOString(),
        records_upserted: upserted,
        requests_used_today: latestLimit && latestRemaining !== null ? latestLimit - latestRemaining : null,
        requests_limit_today: latestLimit,
      });
      results.push({ job: 'live_players', status: 'ok', recordsUpserted: upserted });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await supabase.from('sync_status').upsert({
        job_name: 'live_players',
        status: 'error',
        last_attempt_at: now.toISOString(),
        last_error: msg,
      });
      results.push({ job: 'live_players', status: 'error', recordsUpserted: 0, error: msg });
    }
  }

  // 2. GNews toutes les 3 h
  if (gnewsKey && isDue(lastAttempt.get('news'), 180, nowMs)) {
    try {
      const url = new URL('https://gnews.io/api/v4/search');
      url.searchParams.set('q', '"Yan Diomande" OR "Yan Diomandé"');
      url.searchParams.set('lang', 'fr');
      url.searchParams.set('max', '10');
      url.searchParams.set('to', new Date(nowMs - 12.5 * 3600 * 1000).toISOString());
      url.searchParams.set('apikey', gnewsKey);

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`GNews HTTP ${res.status}`);
      const json = await res.json();
      let upserted = 0;
      for (const a of json.articles ?? []) {
        const { error } = await supabase.from('news_articles').upsert(
          {
            article_url: a.url,
            title: a.title,
            source_name: a.source.name,
            source_url: a.source.url ?? null,
            published_at: a.publishedAt,
            language: 'fr',
            scope: 'all',
            image_url: a.image ?? null,
            provider: 'GNews',
          },
          { onConflict: 'article_url' }
        );
        if (!error) upserted += 1;
      }
      await supabase.from('sync_status').upsert({
        job_name: 'news',
        status: 'ok',
        last_attempt_at: now.toISOString(),
        last_success_at: now.toISOString(),
        records_upserted: upserted,
      });
      results.push({ job: 'news', status: 'ok', recordsUpserted: upserted });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await supabase.from('sync_status').upsert({
        job_name: 'news',
        status: 'error',
        last_attempt_at: now.toISOString(),
        last_error: msg,
      });
      results.push({ job: 'news', status: 'error', recordsUpserted: 0, error: msg });
    }
  }

  // Note : pour la synchro complète (fixtures, lineups, injuries, transfers, trophies),
  // utilisez la route serveur POST /api/cron/sync ou `npm run sync:run`.
  // Exemple d'appel d'alerte conservé pour référence :
  void sendUnknownClubAlert;

  return new Response(
    JSON.stringify({ ranAt: now.toISOString(), results }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
});
