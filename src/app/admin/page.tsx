import type { Metadata } from 'next';
import { checkAdminSession } from '@/lib/admin/auth';
import { loadSiteData } from '@/lib/stats/queries';
import { KITS } from '@/config/kits.config';
import { AdminConsole } from '@/components/AdminConsole';
import { SectionHeader } from '@/components/ui/SectionHeader';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Administration',
  description: 'Console protégée de gestion des distinctions, partenariats et synchronisation API.',
};

export default async function AdminPage() {
  const [session, bundle] = await Promise.all([
    checkAdminSession(),
    loadSiteData(),
  ]);

  const configuredTeams = KITS.filter((k) => typeof k.apiTeamId === 'number').length;

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] theme-transition"
      style={{
        color: 'var(--text-primary)',
        paddingBlock: 'clamp(48px, 6vw, 88px)',
      }}
    >
      <div className="mx-auto max-w-[1320px] space-y-8 px-4 sm:px-6 lg:px-8">
        <SectionHeader
          as="h1"
          eyebrow="ADMINISTRATION PROTÉGÉE"
          title="Gestion & synchronisation"
          highlight="automatique"
          subtitle="Toutes les écritures passent par votre session Supabase Auth et sont protégées par Row Level Security (public.is_admin())."
        />

        <AdminConsole
          isAuthenticated={session.isAuthenticated}
          isAdmin={session.isAdmin}
          userEmail={session.userEmail}
          initialHonors={bundle.honors}
          initialPartnerships={bundle.partnerships}
          initialControlStats={bundle.controlStats}
          initialMatches={bundle.matches}
          initialSyncJobs={bundle.syncStatus}
          syncReadiness={{
            apiFootballKey: Boolean(process.env.API_FOOTBALL_KEY?.trim()),
            playerIdConfigured: Boolean(
              bundle.profile?.api_player_id ||
                process.env.API_FOOTBALL_PLAYER_ID?.trim()
            ),
            gnewsKey: Boolean(process.env.GNEWS_API_KEY?.trim()),
            serpapiKey: Boolean(process.env.SERPAPI_API_KEY?.trim()),
            cronSecret: Boolean(process.env.CRON_SECRET?.trim()),
            configuredTeams,
            totalTeams: KITS.length,
          }}
        />
      </div>
    </div>
  );
}
