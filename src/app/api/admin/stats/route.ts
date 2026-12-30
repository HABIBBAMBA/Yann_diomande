import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAdminSession } from '@/lib/admin/auth';
import { buildMatchSummaryFr } from '@/lib/sync/summary';
import { getKitBySlug } from '@/config/kits.config';
import type { CompetitionCategory } from '@/types/database';

export const dynamic = 'force-dynamic';

const controlStatPatchSchema = z.object({
  id: z.string().uuid(),
  club_matches: z.number().int().min(0).max(2000).nullable().optional(),
  matches: z.number().int().min(0).max(2000).nullable(),
  starts: z.number().int().min(0).max(2000).nullable().optional(),
  goals: z.number().int().min(0).max(2000).nullable(),
  assists: z.number().int().min(0).max(2000).nullable(),
  minutes_played: z.number().int().min(0).max(200000).nullable().optional(),
  average_rating: z.number().min(0).max(10).nullable().optional(),
  source_name: z.string().trim().min(2).max(120),
  as_of_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

const matchCreateSchema = z.object({
  team_slug: z.string().trim().min(2).max(80).default('real-madrid'),
  match_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  opponent_name: z.string().trim().min(2).max(120),
  home_away: z.enum(['home', 'away', 'neutral']).default('home'),
  competition_name: z.string().trim().min(2).max(120).default('La Liga'),
  competition_category: z
    .enum([
      'league',
      'domestic_cup',
      'european_cup',
      'world_cup',
      'afcon',
      'qualifiers',
      'friendly',
      'other',
    ])
    .default('league'),
  score_display: z.string().trim().max(20).nullable().optional(),
  minutes_played: z.number().int().min(0).max(150).nullable().optional(),
  goals: z.number().int().min(0).max(20).nullable().optional(),
  assists: z.number().int().min(0).max(20).nullable().optional(),
  shots_on_target: z.number().int().min(0).max(40).nullable().optional(),
  key_passes: z.number().int().min(0).max(40).nullable().optional(),
  dribbles_success: z.number().int().min(0).max(40).nullable().optional(),
  duels_won: z.number().int().min(0).max(50).nullable().optional(),
  rating: z.number().min(0).max(10).nullable().optional(),
  rating_source: z.string().trim().max(120).nullable().optional(),
  highlight_note: z.string().trim().max(200).nullable().optional(),
  stats_source: z.string().trim().min(2).max(120).default('Saisie vérifiée'),
});

function toSlug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function getSeasonLabel(dateStr: string): string {
  const year = Number(dateStr.slice(0, 4));
  const month = Number(dateStr.slice(5, 7));
  return month >= 7 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

/**
 * PATCH /api/admin/stats : met à jour les totaux de contrôle (ex: Real Madrid).
 */
export async function PATCH(req: NextRequest) {
  const session = await checkAdminSession();
  if (!session.isAuthenticated) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: 'Accès administrateur refusé.' }, { status: 403 });
  }

  try {
    const parsed = controlStatPatchSchema.parse(await req.json());
    const { data: existing } = await session.supabase
      .from('season_control_stats')
      .select('raw_payload')
      .eq('id', parsed.id)
      .maybeSingle();

    const prevPayload =
      existing?.raw_payload && typeof existing.raw_payload === 'object'
        ? (existing.raw_payload as Record<string, unknown>)
        : {};

    const mergedPayload: Record<string, unknown> = {
      ...prevPayload,
      ...(parsed.club_matches !== undefined ? { club_matches: parsed.club_matches } : {}),
      ...(parsed.starts !== undefined ? { starts: parsed.starts } : {}),
    };

    const { data, error } = await session.supabase
      .from('season_control_stats')
      .update({
        matches: parsed.matches,
        goals: parsed.goals,
        assists: parsed.assists,
        minutes_played: parsed.minutes_played ?? null,
        average_rating: parsed.average_rating ?? null,
        source_name: parsed.source_name,
        as_of_date: parsed.as_of_date ?? new Date().toISOString().slice(0, 10),
        raw_payload: mergedPayload,
      })
      .eq('id', parsed.id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ controlStat: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Données invalides.' },
      { status: 400 }
    );
  }
}

/**
 * POST /api/admin/stats : ajoute ou met à jour un match vérifié (ex: Real Madrid).
 * Déclenche automatiquement la mise à jour temps réel via Supabase Realtime.
 */
export async function POST(req: NextRequest) {
  const session = await checkAdminSession();
  if (!session.isAuthenticated) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: 'Accès administrateur refusé.' }, { status: 403 });
  }

  try {
    const parsed = matchCreateSchema.parse(await req.json());
    const kit = getKitBySlug(parsed.team_slug);
    const matchKey = `manual-${kit.slug}-${toSlug(parsed.opponent_name)}-${parsed.match_date}`;
    const calendarYear = Number(parsed.match_date.slice(0, 4));
    const seasonLabel = getSeasonLabel(parsed.match_date);
    const roundedRating =
      typeof parsed.rating === 'number'
        ? Math.round(parsed.rating * 10) / 10
        : null;
    const ratingSource =
      roundedRating !== null ? parsed.rating_source || parsed.stats_source : null;

    const summaryFr = buildMatchSummaryFr({
      opponentName: parsed.opponent_name,
      teamName: kit.teamName,
      scoreDisplay: parsed.score_display ?? null,
      minutesPlayed: parsed.minutes_played ?? null,
      goals: parsed.goals ?? null,
      assists: parsed.assists ?? null,
      shotsOnTarget: parsed.shots_on_target ?? null,
      keyPasses: parsed.key_passes ?? null,
      dribblesSuccess: parsed.dribbles_success ?? null,
      duelsWon: parsed.duels_won ?? null,
      yellowCards: null,
      redCards: null,
      rating: roundedRating,
      ratingSource,
    });

    const { data, error } = await session.supabase
      .from('player_match_stats')
      .upsert(
        {
          match_key: matchKey,
          team_slug: kit.slug,
          team_name: kit.teamName,
          team_type: kit.type,
          season_label: seasonLabel,
          calendar_year: calendarYear,
          competition_name: parsed.competition_name,
          competition_category: parsed.competition_category as CompetitionCategory,
          match_date: parsed.match_date,
          kickoff_at: `${parsed.match_date}T20:00:00Z`,
          opponent_name: parsed.opponent_name,
          home_away: parsed.home_away,
          score_display: parsed.score_display || null,
          match_status: 'FT',
          shirt_number: kit.shirtNumber,
          minutes_played: parsed.minutes_played ?? null,
          goals: parsed.goals ?? null,
          assists: parsed.assists ?? null,
          shots_on_target: parsed.shots_on_target ?? null,
          key_passes: parsed.key_passes ?? null,
          dribbles_success: parsed.dribbles_success ?? null,
          duels_won: parsed.duels_won ?? null,
          rating: roundedRating,
          rating_source: ratingSource,
          highlight_note: parsed.highlight_note || null,
          summary_fr: summaryFr,
          stats_source: parsed.stats_source,
          is_verified_detail: true,
        },
        { onConflict: 'match_key' }
      )
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ match: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Données invalides.' },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/admin/stats?id=<uuid> : supprime une ligne de match.
 */
export async function DELETE(req: NextRequest) {
  const session = await checkAdminSession();
  if (!session.isAuthenticated) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: 'Accès administrateur refusé.' }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
  }

  const { error } = await session.supabase
    .from('player_match_stats')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
