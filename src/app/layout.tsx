import type { Metadata } from 'next';
import { Cormorant_Garamond, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AmbientGlow } from '@/components/AmbientGlow';
import { ClubBackgroundLayer } from '@/components/ClubBackgroundLayer';
import { GrainOverlay } from '@/components/GrainOverlay';
import { KitThemeProvider } from '@/components/KitThemeProvider';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { getLastSyncTimestamp, loadSiteData } from '@/lib/stats/queries';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Yann Diomandé — Parcours, statistiques et trophées',
    template: '%s | Yann Diomandé',
  },
  description:
    'Site de fan non officiel dédié à Yann Diomandé (Real Madrid et Côte d’Ivoire) : statistiques en direct, maillots animés, notes d’après-match, parcours et trophées.',
  openGraph: {
    title: 'Yann Diomandé — Parcours, statistiques et trophées',
    description:
      'Site de fan non officiel dédié à Yann Diomandé : thèmes dynamiques par maillot, notes en temps réel, performances et palmarès.',
    type: 'website',
    locale: 'fr_FR',
  },
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const bundle = await loadSiteData();
  const lastSync = getLastSyncTimestamp(bundle.syncStatus);
  const currentClubSlug = bundle.profile?.current_club_slug ?? 'real-madrid';

  return (
    <html
      lang="fr"
      data-kit={currentClubSlug}
      className={`${inter.variable} ${cormorant.variable} ${jetbrainsMono.variable}`}
    >
      <body className="flex min-h-dvh flex-col font-[family-name:var(--font-inter)] antialiased">
        <KitThemeProvider initialSlug={currentClubSlug}>
          <ClubBackgroundLayer />
          <AmbientGlow />
          <GrainOverlay />
          <a href="#main-content" className="skip-link">
            Aller au contenu principal
          </a>
          <div className="relative z-10 flex min-h-dvh flex-col">
            <SiteHeader currentClubSlug={currentClubSlug} lastSyncAt={lastSync} />
            <main id="main-content" tabIndex={-1} className="w-full flex-1 outline-none">
              {children}
            </main>
            <SiteFooter lastSyncAt={lastSync} dbError={bundle.dbError} />
          </div>
        </KitThemeProvider>
      </body>
    </html>
  );
}
