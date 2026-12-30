import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Endpoint public de santé minimal : n'expose aucun nom de tâche interne,
 * aucune configuration ni détail technique de base de données.
 */
export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('player_profile')
      .select('id', { head: true, count: 'exact' })
      .limit(1);

    if (error) {
      return NextResponse.json({ status: 'degraded' }, { status: 503 });
    }

    return NextResponse.json({ status: 'ok' });
  } catch {
    return NextResponse.json({ status: 'unavailable' }, { status: 503 });
  }
}
