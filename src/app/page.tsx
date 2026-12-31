import Link from 'next/link';
import { ArrowRight, Heart, Newspaper, Trophy } from 'lucide-react';
import { getKitBySlug, KITS } from '@/config/kits.config';
import {
  getControlStatForTeam,
  getLastSyncTimestamp,
  loadSiteData,
} from '@/lib/stats/queries';
import { extractFormerClubSixStats } from '@/lib/stats/former-club';
import { formatNumberOrPending } from '@/lib/stats/rating';
import { LivePostMatchHero } from '@/components/LivePostMatchHero';
import { DribbleVideoShowcase } from '@/components/DribbleVideoShowcase';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';
import { Button } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { profile, controlStats, matches, fixtures, syncStatus, dbError } =
    await loadSiteData();

  const currentClubSlug = profile?.current_club_slug ?? 'real-madrid';
  const currentClubKit = getKitBySlug(currentClubSlug);
  const lastSyncAt = getLastSyncTimestamp(syncStatus);

  const activeTeamSlugs = [currentClubSlug, 'cote-divoire'];
  const formerClubSlugs = ['rb-leipzig', 'leganes'].filter((s) => s !== currentClubSlug);

  return (
    <div className="w-full">
      {dbError && (
        <div
          role="alert"
          className="border-b px-4 py-3 text-center text-sm"
          style={{
            backgroundColor: 'var(--rating-orange-bg)',
            borderColor: 'var(--rating-orange-border)',
            color: 'var(--text-primary)',
          }}
        >
          Données temporairement indisponibles : dernières valeurs conservées.
        </div>
      )}

      {/* 1. Héro éditorial + 2. Actualité terrain unifiée (Dernier match + Prochains matchs) */}
      <LivePostMatchHero
        currentClubSlug={currentClubSlug}
        controlStats={controlStats}
        initialMatches={matches}
        initialFixtures={fixtures}
        initialLastSyncAt={lastSyncAt}
      />

      {/* 3. Compilations vidéo des dribbles de Yann Diomandé */}
      <DribbleVideoShowcase />

      {/* 4. Son club actuel & sa sélection (2 cartes bicolores uniques) */}
      <section
        className="border-b theme-transition"
        style={{
          backgroundColor: 'var(--theme-bg)',
          borderColor: 'var(--theme-border)',
          paddingBlock: 'clamp(52px, 8vw, 112px)',
        }}
      >
        <div className="mx-auto max-w-[1320px] space-y-16 px-4 sm:px-6 lg:px-8">
          <div className="space-y-8">
            <SectionHeader
              eyebrow="Aujourd’hui"
              title="Son club et"
              highlight="son pays"
              subtitle="Touche une équipe pour ouvrir sa fiche complète."
              action={
                <Button href={`/performances?team=${currentClubSlug}`} variant="gold" size="sm">
                  <span>Voir toutes les stats</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              }
            />

            <div className="grid gap-6 md:grid-cols-2">
              {activeTeamSlugs.map((slug, idx) => {
                const kit = KITS.find((k) => k.slug === slug)!;
                const ctrl = getControlStatForTeam(controlStats, slug);
                const href = slug === 'cote-divoire' ? '/selection' : `/club/${slug}`;
                const isLightCard = slug === 'real-madrid';
                const cardBg = isLightCard ? '#F4F1EA' : '#082E22';
                const cardFg = isLightCard ? '#0B0D11' : '#F4F1EA';
                const cardMuted = isLightCard ? '#595348' : '#A9BFB4';
                const cardBorder = isLightCard ? '#DCD4C4' : '#165842';
                const accentVal = isLightCard ? '#8F6512' : '#F77F00';

                return (
                  <Reveal key={slug} delayMs={idx * 90}>
                    <Link
                      href={href}
                      className="press-scale group grid h-full overflow-hidden rounded-[var(--radius-lg)] border transition-transform duration-200 hover:-translate-y-1 sm:grid-cols-5"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: cardBorder,
                        color: cardFg,
                      }}
                    >
                      <div
                        className="relative flex h-64 items-end justify-center overflow-hidden pt-4 sm:col-span-2 sm:h-auto"
                        style={{
                          backgroundColor: isLightCard ? '#E7E1D3' : '#F77F00',
                        }}
                      >
                        {kit.logoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={kit.logoUrl}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute left-1/2 top-1/2 h-[68%] w-auto -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.14]"
                          />
                        )}
                        {kit.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={kit.imageUrl}
                            alt={`Yann Diomandé — ${kit.teamName}`}
                            className="relative z-10 h-full w-auto max-w-full object-contain object-bottom transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                          />
                        )}
                      </div>

                      <div className="flex flex-col justify-between p-6 sm:col-span-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span
                              className="font-[family-name:var(--font-mono)] text-[0.65rem] font-bold uppercase tracking-[0.14em]"
                              style={{ color: accentVal }}
                            >
                              {kit.type === 'national' ? 'Sélection nationale' : 'Club actuel'}
                            </span>
                            <span
                              className="font-[family-name:var(--font-mono)] text-xs font-bold tabular-nums"
                              style={{ color: cardMuted }}
                            >
                              {kit.shirtNumber !== null ? `N°${kit.shirtNumber}` : 'API'}
                            </span>
                          </div>
                          <h3 className="font-display mt-2 text-3xl font-bold tracking-tight">
                            {kit.teamName}
                          </h3>
                          <p className="mt-1 text-xs" style={{ color: cardMuted }}>
                            {ctrl?.period_label ?? kit.periodLabel}
                          </p>
                        </div>

                        <dl
                          className="mt-6 grid grid-cols-3 gap-3 border-t pt-5 tabular-nums"
                          style={{
                            borderColor: isLightCard
                              ? 'rgba(11, 13, 17, 0.14)'
                              : 'rgba(244, 241, 234, 0.16)',
                          }}
                        >
                          <div>
                            <dt
                              className="font-[family-name:var(--font-mono)] text-[0.62rem] uppercase tracking-wider"
                              style={{ color: cardMuted }}
                            >
                              Matchs
                            </dt>
                            <dd className="mt-1 font-[family-name:var(--font-mono)] text-2xl font-bold">
                              {formatNumberOrPending(ctrl?.matches)}
                            </dd>
                          </div>
                          <div>
                            <dt
                              className="font-[family-name:var(--font-mono)] text-[0.62rem] uppercase tracking-wider"
                              style={{ color: cardMuted }}
                            >
                              Buts
                            </dt>
                            <dd
                              className="mt-1 font-[family-name:var(--font-mono)] text-2xl font-bold"
                              style={{ color: accentVal }}
                            >
                              {formatNumberOrPending(ctrl?.goals)}
                            </dd>
                          </div>
                          <div>
                            <dt
                              className="font-[family-name:var(--font-mono)] text-[0.62rem] uppercase tracking-wider"
                              style={{ color: cardMuted }}
                            >
                              Passes
                            </dt>
                            <dd
                              className="mt-1 font-[family-name:var(--font-mono)] text-2xl font-bold"
                              style={{ color: ctrl?.assists === null ? cardMuted : cardFg }}
                            >
                              {ctrl?.assists ?? '—'}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>

          {/* 5. Anciens clubs — bilans clôturés & isolés */}
          <div className="space-y-8">
            <SectionHeader
              eyebrow={`Avant ${currentClubKit.teamName}`}
              title="Anciens clubs"
              subtitle="Ce qu’il a fait dans ses équipes précédentes."
            />

            <div className="grid gap-6 md:grid-cols-2">
              {formerClubSlugs.map((slug, idx) => {
                const kit = KITS.find((k) => k.slug === slug)!;
                const ctrl = getControlStatForTeam(controlStats, slug);
                const six = extractFormerClubSixStats(
                  ctrl,
                  matches.filter((m) => m.team_slug === slug)
                );

                const isLeipzig = slug === 'rb-leipzig';
                const cardBg = isLeipzig ? '#082E22' : '#F4F1EA';
                const cardFg = isLeipzig ? '#F4F1EA' : '#0B0D11';
                const cardMuted = isLeipzig ? '#A9BFB4' : '#595348';
                const cardBorder = isLeipzig ? '#165842' : '#DCD4C4';
                const cardDivider = isLeipzig ? '#165842' : '#DCD4C4';
                const accentVal = isLeipzig ? '#F77F00' : '#8F6512';

                return (
                  <Reveal key={slug} delayMs={idx * 90}>
                    <Link
                      href={`/club/${slug}`}
                      className="press-scale group flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-lg)] border p-6 transition-transform duration-200 hover:-translate-y-1"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: cardBorder,
                        borderTopWidth: '4px',
                        borderTopColor: isLeipzig ? '#F77F00' : '#082E22',
                        color: cardFg,
                      }}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <span className="font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]" style={{ color: accentVal }}>
                            Ancien club · {ctrl?.period_label ?? kit.periodLabel}
                          </span>
                          <h3 className="font-display text-3xl font-bold tracking-tight" style={{ color: cardFg }}>
                            {kit.teamName}
                          </h3>
                        </div>
                        {kit.logoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={kit.logoUrl} alt="" aria-hidden="true" className="h-12 w-12 shrink-0 object-contain opacity-85" />
                        )}
                      </div>

                      <dl className="mt-6 grid grid-cols-3 gap-x-4 gap-y-5 border-t pt-5 tabular-nums" style={{ borderColor: cardDivider }}>
                        {[
                          { label: 'Matchs club', val: six.clubMatches },
                          { label: 'Matchs joués', val: six.matches },
                          { label: 'Titularisations', val: six.starts },
                          { label: 'Minutes', val: six.minutesPlayed, suffix: "'" },
                          { label: 'Passes déc.', val: six.assists },
                          { label: 'Buts', val: six.goals, accent: true },
                        ].map((m) => (
                          <div key={m.label}>
                            <dt className="font-[family-name:var(--font-mono)] text-[0.6rem] uppercase tracking-wider" style={{ color: cardMuted }}>
                              {m.label}
                            </dt>
                            <dd
                              className="mt-1 font-[family-name:var(--font-mono)] text-xl font-bold"
                              style={{
                                color:
                                  m.val === null
                                    ? cardMuted
                                    : m.accent
                                      ? accentVal
                                      : cardFg,
                              }}
                            >
                              {m.val === null
                                ? '—'
                                : `${m.val.toLocaleString('fr-FR')}${m.suffix ?? ''}`}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs" style={{ borderColor: cardDivider, color: cardMuted }}>
                        <span>Source : {ctrl?.source_name ?? 'En attente'}</span>
                        <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-wider" style={{ color: accentVal }}>
                          Voir la fiche <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Découvrir aussi (3 sections absentes du reste de l'accueil : zéro doublon) */}
      <section
        aria-label="Découvrir aussi"
        className="theme-transition"
        style={{
          backgroundColor: 'var(--theme-bg-alt)',
          paddingBlock: 'clamp(44px, 6vw, 76px)',
        }}
      >
        <div className="mx-auto max-w-[1320px] space-y-6 px-4 sm:px-6 lg:px-8">
          <h2
            className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Découvrir aussi
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                href: '/trophees',
                title: 'Trophées',
                sub: 'Coupes et récompenses individuelles',
                icon: Trophy,
                bg: '#F4F1EA',
                fg: '#0B0D11',
                muted: '#595348',
                border: '#DCD4C4',
                iconBg: '#E6B84C',
                iconFg: '#082E22',
              },
              {
                href: '/histoire',
                title: 'Histoire',
                sub: 'D’Abidjan à Madrid · hommage à Roxane',
                icon: Heart,
                bg: '#082E22',
                fg: '#F4F1EA',
                muted: '#A9BFB4',
                border: '#165842',
                iconBg: '#F77F00',
                iconFg: '#082E22',
              },
              {
                href: '/actualites',
                title: 'Actualités',
                sub: 'Les derniers articles publiés',
                icon: Newspaper,
                bg: '#E7E1D3',
                fg: '#0B0D11',
                muted: '#595348',
                border: '#C9BFA9',
                iconBg: '#082E22',
                iconFg: '#F4F1EA',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="press-scale group flex items-center justify-between gap-4 rounded-[var(--radius-xl)] border p-6 transition-transform duration-200 hover:-translate-y-1"
                  style={{
                    backgroundColor: item.bg,
                    borderColor: item.border,
                    color: item.fg,
                  }}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: item.iconBg, color: item.iconFg }}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-2xl font-bold leading-tight tracking-tight">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs font-medium" style={{ color: item.muted }}>
                        {item.sub}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
