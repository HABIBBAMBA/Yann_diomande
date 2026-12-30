import crypto from 'node:crypto';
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

function isValidBearerToken(authHeader: string | null, secret: string | undefined): boolean {
  if (!authHeader || !secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`, 'utf8');
  const received = Buffer.from(authHeader, 'utf8');
  if (expected.length !== received.length) return false;
  return crypto.timingSafeEqual(expected, received);
}

async function handleCron(request: NextRequest, mode: SyncMode) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');

  if (!isValidBearerToken(authHeader, cronSecret)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const report = await runConditionalSync(supabase, mode);
    return NextResponse.json(report, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Erreur interne.' }, { status: 500 });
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
