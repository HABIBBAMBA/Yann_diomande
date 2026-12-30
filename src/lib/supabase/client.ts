import { createBrowserClient } from '@supabase/ssr';

/**
 * Client navigateur (clé publique ANON uniquement).
 * Aucune clé API sportive ni service_role n'est jamais présente côté client.
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !anonKey) {
    throw new Error(
      'Variables NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY manquantes.'
    );
  }

  return createBrowserClient(url, anonKey);
}
