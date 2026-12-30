import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface AdminCheckResult {
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  userEmail: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

/**
 * Vérifie côté serveur :
 * 1. la session Supabase Auth via `auth.getUser()` (jamais `getSession()` non vérifié) ;
 * 2. la présence de l'email dans `public.admin_allowlist` via la RPC `public.is_admin()`.
 */
export async function checkAdminSession(): Promise<AdminCheckResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabase,
      userEmail: null,
      isAuthenticated: false,
      isAdmin: false,
    };
  }

  const { data: isAdminFlag, error } = await supabase.rpc('is_admin');

  return {
    supabase,
    userEmail: user.email ?? null,
    isAuthenticated: true,
    isAdmin: !error && isAdminFlag === true,
  };
}
