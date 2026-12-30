import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAdminSession } from '@/lib/admin/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { runConditionalSync, type SyncMode } from '@/lib/sync/sync-engine';
import { KITS } from '@/config/kits.config';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const syncBodySchema = z.object({
  mode: z
    .enum([
      'auto',
      'fixtures',
      'serpapi_fixtures',
      'lineups',
      'live_players',
      'season_stats',
      'injuries',
      'transfers_trophies',
      'news',
      'all',
    ])
    .default('auto'),
});

/**
 * GET /api/admin/sync : diagnostic d'état (uniquement des booléens, jamais de clé !).
 */
export async function GET() {
  const session = await checkAdminSession();
  if (!session.isAuthenticated) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  }

  const supabase = createSupabaseAdminClient();
  const [{ data: statusRows }, { data: profile }] = await Promise.all([
    supabase.from('sync_status').select('*').order('job_name'),
    supabase
      .from('player_profile')
      .select('api_player_id, current_club_slug')
      .eq('id', 'yan-diomande')
      .maybeSingle(),
  ]);

  const configuredTeams = KITS.filter((k) => typeof k.apiTeamId === 'number').length;

  return NextResponse.json({
    readiness: {
      apiFootballKey: Boolean(process.env.API_FOOTBALL_KEY?.trim()),
      playerIdConfigured: Boolean(
        profile?.api_player_id || process.env.API_FOOTBALL_PLAYER_ID?.trim()
      ),
      gnewsKey: Boolean(process.env.GNEWS_API_KEY?.trim()),
      serpapiKey: Boolean(process.env.SERPAPI_API_KEY?.trim()),
      cronSecret: Boolean(process.env.CRON_SECRET?.trim()),
      configuredTeams,
      totalTeams: KITS.length,
    },
    jobs: statusRows ?? [],
  });
}

/**
 * POST /api/admin/sync : déclenche manuellement une synchronisation côté serveur.
 */
export async function POST(request: NextRequest) {
  const session = await checkAdminSession();
  if (!session.isAuthenticated) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  }

  let mode: SyncMode = 'auto';
  try {
    const json = await request.json();
    const parsed = syncBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Mode de synchronisation invalide.' }, { status: 400 });
    }
    mode = parsed.data.mode;
  } catch {
    // Corps vide accepté => 'auto'
  }

  try {
    const supabase = createSupabaseAdminClient();
    const report = await runConditionalSync(supabase, mode);
    const { data: statusRows } = await supabase
      .from('sync_status')
      .select('*')
      .order('job_name');
    return NextResponse.json({ report, jobs: statusRows ?? [] }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
