import type { Metadata } from 'next';
import { checkAdminSession } from '@/lib/admin/auth';
import { loadSiteData } from '@/lib/stats/queries';
import { KITS } from '@/config/kits.config';
import { AdminConsole } from '@/components/AdminConsole';
import { SectionHeader } from '@/components/ui/SectionHeader';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Espace privé',
  description: 'Accès restreint à la gestion du site.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function AdminPage() {
  const session = await checkAdminSession();
  const isAuthorized = session.isAuthenticated && session.isAdmin;

  // Sécurité : ne charger et n'envoyer AUCUNE donnée interne ni statut de
  // configuration tant que l'administrateur n'est pas authentifié côté serveur.
  const bundle = isAuthorized ? await loadSiteData() : null;
  const configuredTeams = isAuthorized
    ? KITS.filter((k) => typeof k.apiTeamId === 'number').length
    : 0;

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] theme-transition"
      style={{
        color: 'var(--text-primary)',
        paddingBlock: isAuthorized ? 'clamp(48px, 6vw, 88px)' : 'clamp(64px, 10vw, 120px)',
      }}
    >
      <div className="mx-auto max-w-[1320px] space-y-8 px-4 sm:px-6 lg:px-8">
        {isAuthorized && (
          <SectionHeader
            as="h1"
            eyebrow="ESPACE PRIVÉ"
            title="Gestion du"
            highlight="site"
            subtitle="Mise à jour des statistiques, du palmarès, des partenaires et des synchronisations."
          />
        )}

        <AdminConsole
          isAuthenticated={session.isAuthenticated}
          isAdmin={session.isAdmin}
          userEmail={isAuthorized ? session.userEmail : null}
          initialHonors={bundle?.honors ?? []}
          initialPartnerships={bundle?.partnerships ?? []}
          initialControlStats={bundle?.controlStats ?? []}
          initialMatches={bundle?.matches ?? []}
          initialSyncJobs={bundle?.syncStatus ?? []}
          syncReadiness={
            isAuthorized
              ? {
                  apiFootballKey: Boolean(process.env.API_FOOTBALL_KEY?.trim()),
                  playerIdConfigured: Boolean(
                    bundle?.profile?.api_player_id ||
                      process.env.API_FOOTBALL_PLAYER_ID?.trim()
                  ),
                  gnewsKey: Boolean(process.env.GNEWS_API_KEY?.trim()),
                  serpapiKey: Boolean(process.env.SERPAPI_API_KEY?.trim()),
                  cronSecret: Boolean(process.env.CRON_SECRET?.trim()),
                  configuredTeams,
                  totalTeams: KITS.length,
                }
              : undefined
          }
        />
      </div>
    </div>
  );
}
