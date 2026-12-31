import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  MapPin,
  Shirt,
  Trophy,
} from 'lucide-react';
import { getKitBySlug, KITS } from '@/config/kits.config';
import {
  findUpcomingFixtures,
  getControlStatForTeam,
  getLastSyncTimestamp,
  loadSiteData,
} from '@/lib/stats/queries';
import { extractFormerClubSixStats } from '@/lib/stats/former-club';
import {
  formatFixtureKickoffFr,
  formatFixtureMatchup,
  formatNumberOrPending,
} from '@/lib/stats/rating';
import { LivePostMatchHero } from '@/components/LivePostMatchHero';
import { DribbleVideoShowcase } from '@/components/DribbleVideoShowcase';
import { SplitCurtain } from '@/components/SplitCurtain';
import { LazyAtelierBlueprint3D } from '@/components/three/LazyScenes';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';
import { Button } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { profile, controlStats, matches, fixtures, milestones, syncStatus, dbError } =
    await loadSiteData();

  const currentClubSlug = profile?.current_club_slug ?? 'real-madrid';
  const currentClubKit = getKitBySlug(currentClubSlug);

  const lastSyncAt = getLastSyncTimestamp(syncStatus);
  const clubUpcoming = findUpcomingFixtures(fixtures, currentClubSlug, 3);
  const civUpcoming = findUpcomingFixtures(fixtures, 'cote-divoire', 3);

  const clubControl = getControlStatForTeam(controlStats, currentClubSlug);
  const civControl = getControlStatForTeam(controlStats, 'cote-divoire');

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

      {/* 1. Héro éditorial net + Bandeau après-match Realtime */}
      <LivePostMatchHero
        currentClubSlug={currentClubSlug}
        controlStats={controlStats}
        initialMatches={matches}
        initialFixtures={fixtures}
        initialLastSyncAt={lastSyncAt}
      />

      {/* 1bis. Portail visuel en 6 cartes claires (icône/logo + 2 mots) */}
      <section
        aria-label="Accès rapide"
        className="border-b"
        style={{
          backgroundColor: 'var(--theme-bg)',
          borderColor: 'var(--theme-border)',
          paddingBlock: 'clamp(28px, 4vw, 48px)',
        }}
      >
        <div className="mx-auto max-w-[1320px] space-y-5 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              className="font-display text-xl font-bold tracking-tight sm:text-2xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Où veux-tu aller ?
            </h2>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Touche une carte pour ouvrir la section
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3.5">
            {[
              {
                href: '/performances',
                title: 'Stats',
                sub: 'Buts & notes',
                bg: '#F4F1EA',
                fg: '#0B0D11',
                muted: '#595348',
                border: '#DCD4C4',
                iconBg: '#082E22',
                iconFg: '#F4F1EA',
                icon: BarChart3,
              },
              {
                href: '/selection',
                title: 'Éléphants',
                sub: 'Pays · N° 10',
                bg: '#F77F00',
                fg: '#082E22',
                muted: 'rgba(8, 46, 34, 0.78)',
                border: '#D96F00',
                iconBg: '#082E22',
                iconFg: '#F4F1EA',
                logoUrl: '/images/logos/cote-divoire.png',
              },
              {
                href: `/club/${currentClubSlug}`,
                title: currentClubKit.shortName === 'RMA' ? 'Real Madrid' : currentClubKit.teamName,
                sub: `Club · N° ${currentClubKit.shirtNumber ?? '—'}`,
                bg: '#E7E1D3',
                fg: '#0B0D11',
                muted: '#595348',
                border: '#C9BFA9',
                iconBg: '#F4F1EA',
                iconFg: '#0B0D11',
                logoUrl: currentClubKit.logoUrl ?? undefined,
              },
              {
                href: '/vestiaire',
                title: 'Maillots',
                sub: 'Changer le look',
                bg: '#082E22',
                fg: '#F4F1EA',
                muted: '#A9BFB4',
                border: '#165842',
                iconBg: '#F77F00',
                iconFg: '#082E22',
                icon: Shirt,
              },
              {
                href: '/trophees',
                title: 'Trophées',
                sub: 'Coupes & prix',
                bg: '#F4F1EA',
                fg: '#0B0D11',
                muted: '#595348',
                border: '#DCD4C4',
                iconBg: '#E6B84C',
                iconFg: '#082E22',
                icon: Trophy,
              },
              {
                href: '/histoire',
                title: 'Histoire',
                sub: 'Son parcours',
                bg: '#082E22',
                fg: '#F4F1EA',
                muted: '#A9BFB4',
                border: '#165842',
                iconBg: '#E7E1D3',
                iconFg: '#082E22',
                icon: MapPin,
              },
            ].map((door) => {
              const Icon = door.icon;
              return (
                <Link
                  key={door.href}
                  href={door.href}
                  className="press-scale group flex min-h-[132px] flex-col justify-between rounded-[var(--radius-lg)] border p-4 transition-transform duration-200 hover:-translate-y-1 sm:min-h-[148px]"
                  style={{
                    backgroundColor: door.bg,
                    borderColor: door.border,
                    color: door.fg,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: door.iconBg,
                        color: door.iconFg,
                      }}
                    >
                      {door.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={door.logoUrl}
                          alt=""
                          aria-hidden="true"
                          className="h-7 w-7 object-contain"
                        />
                      ) : Icon ? (
                        <Icon className="h-5 w-5" strokeWidth={2} />
                      ) : null}
                    </span>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 opacity-70 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                  <div className="space-y-0.5 pt-3">
                    <p className="font-display text-lg font-bold leading-tight tracking-tight sm:text-xl">
                      {door.title}
                    </p>
                    <p className="text-[0.72rem] font-medium" style={{ color: door.muted }}>
                      {door.sub}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 1ter. Compilations vidéo des dribbles de Yann Diomandé */}
      <DribbleVideoShowcase />

      {/* 2. Rideau comparatif interactif « Glisser » */}
      <SplitCurtain
        civMatches={civControl?.matches ?? null}
        civGoals={civControl?.goals ?? null}
        clubName={currentClubKit.teamName}
        clubSlug={currentClubSlug}
        clubNumber={currentClubKit.shirtNumber}
        clubMatches={clubControl?.matches ?? null}
        clubGoals={clubControl?.goals ?? null}
      />

      {/* 3. Parcours interactif chapitre par chapitre */}
      <LazyAtelierBlueprint3D milestones={milestones} />

      {/* 4. Équipes ACTUELLES (strictement isolées des anciens clubs) */}
      <section
        className="border-b theme-transition"
        style={{
          backgroundColor: 'var(--theme-bg)',
          borderColor: 'var(--theme-border)',
          paddingBlock: 'clamp(52px, 9vw, 140px)',
        }}
      >
        <div className="mx-auto max-w-[1320px] space-y-20 px-4 sm:px-6 lg:px-8">
          {/* A. Club actuel & Sélection */}
          <div className="space-y-10">
            <SectionHeader
              eyebrow="Aujourd’hui"
              title="Son club et"
              highlight="son pays"
              subtitle="Touche une équipe pour voir tous ses matchs et ses notes."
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
                const cardFg = isLightCard ? '#0B0D11' : '#F7F5F0';
                const cardMuted = isLightCard ? 'rgba(11, 13, 17, 0.62)' : 'rgba(247, 245, 240, 0.68)';
                const cardBorder = isLightCard ? '#E0DACB' : '#0E4E39';
                const accentVal = isLightCard ? '#A67818' : '#FF9626';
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
                              : 'rgba(247, 245, 240, 0.16)',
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

          {/* B. Anciens clubs — bilans clôturés & isolés (6 métriques) */}
          <div className="space-y-10">
            <SectionHeader
              eyebrow="Avant le Real Madrid"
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

      {/* 5. Prochains rendez-vous (Club actuel & Sélection) */}
      <section
        className="py-12 theme-transition"
        style={{ backgroundColor: 'var(--theme-bg-alt)' }}
      >
        <div className="mx-auto max-w-[1320px] space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p
              className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[var(--tracking-mono)]"
              style={{ color: 'var(--theme-accent)' }}
            >
              <Calendar className="h-3.5 w-3.5" />
              Prochains matchs
            </p>
            <Button href={`/performances?team=${currentClubSlug}&view=semaine`} variant="gold" size="sm">
              <span>Voir la semaine</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                slug: currentClubSlug,
                label: currentClubKit.teamName,
                bg: '#F4F1EA',
                fg: '#0B0D11',
                muted: '#595348',
                border: '#DCD4C4',
                accent: '#8F6512',
                href: `/club/${currentClubSlug}`,
                items: clubUpcoming,
              },
              {
                slug: 'cote-divoire',
                label: "Côte d'Ivoire",
                bg: '#082E22',
                fg: '#F4F1EA',
                muted: '#A9BFB4',
                border: '#165842',
                accent: '#F77F00',
                href: '/selection',
                items: civUpcoming,
              },
            ].map((group) => (
              <div
                key={group.slug}
                className="rounded-[var(--radius-xl)] border p-5 sm:p-6"
                style={{
                  backgroundColor: group.bg,
                  borderColor: group.border,
                  color: group.fg,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: group.accent }}
                  >
                    {group.label}
                  </span>
                  <Link
                    href={group.href}
                    className="font-[family-name:var(--font-mono)] text-[0.65rem] uppercase tracking-wider hover:opacity-80"
                    style={{ color: group.muted }}
                  >
                    Voir la fiche →
                  </Link>
                </div>

                {group.items.length > 0 ? (
                  <ul
                    className="mt-4 divide-y"
                    style={{ borderColor: group.border }}
                  >
                    {group.items.map((fx, i) => (
                      <li
                        key={fx.id}
                        className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0"
                        style={{
                          borderTopColor: i > 0 ? group.border : undefined,
                        }}
                      >
                        <p
                          className={
                            i === 0
                              ? 'font-display text-2xl font-bold tabular-nums'
                              : 'text-sm font-semibold tabular-nums'
                          }
                          style={{ color: group.fg }}
                        >
                          {formatFixtureMatchup(fx)}
                        </p>
                        <p
                          className="font-[family-name:var(--font-mono)] text-xs tabular-nums"
                          style={{ color: group.muted }}
                        >
                          {formatFixtureKickoffFr(fx.kickoff_at, fx.raw_payload)} · {fx.competition_name}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm" style={{ color: group.muted }}>
                    Prochain rendez-vous à confirmer
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
