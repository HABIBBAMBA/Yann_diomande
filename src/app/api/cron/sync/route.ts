import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { runConditionalSync, type SyncMode } from '@/lib/sync/sync-engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const VALID_MODES = new Set<SyncMode>([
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
]);

async function handleCron(request: NextRequest, mode: SyncMode) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const report = await runConditionalSync(supabase, mode);
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur serveur';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * Compatible Vercel Cron / cron-job.org (GET avec Bearer CRON_SECRET).
 */
export async function GET(request: NextRequest) {
  const rawMode = request.nextUrl.searchParams.get('mode');
  const mode: SyncMode =
    rawMode && VALID_MODES.has(rawMode as SyncMode) ? (rawMode as SyncMode) : 'auto';
  return handleCron(request, mode);
}

/**
 * Route serveur protégée par CRON_SECRET (utilisée par Supabase pg_cron).
 * Aucune clé API n'est jamais renvoyée au client.
 */
export async function POST(request: NextRequest) {
  let mode: SyncMode = 'auto';
  try {
    const body = (await request.json()) as { mode?: string };
    if (body?.mode && VALID_MODES.has(body.mode as SyncMode)) {
      mode = body.mode as SyncMode;
    }
  } catch {
    // Corps vide accepté => mode 'auto'
  }
  return handleCron(request, mode);
}
