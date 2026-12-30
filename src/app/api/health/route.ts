import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Endpoint public de santé : retourne uniquement l'état public `sync_status`
 * (horodatages de mise à jour), jamais de clé API ni de secret.
 */
export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('sync_status')
      .select('job_name, status, last_success_at, updated_at')
      .order('job_name');

    if (error) {
      return NextResponse.json(
        { status: 'degraded', message: 'Base indisponible.' },
        { status: 503 }
      );
    }

    return NextResponse.json({ status: 'ok', jobs: data ?? [] });
  } catch {
    return NextResponse.json(
      { status: 'unconfigured', message: 'Variables Supabase non configurées.' },
      { status: 503 }
    );
  }
}
