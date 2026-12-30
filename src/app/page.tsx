import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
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
import { ScrollDribblePitch } from '@/components/ScrollDribblePitch';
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

      {/* 1. Héro éditorial luxe + Bandeau après-match Realtime */}
      <LivePostMatchHero
        currentClubSlug={currentClubSlug}
        controlStats={controlStats}
        initialMatches={matches}
        initialFixtures={fixtures}
        initialLastSyncAt={lastSyncAt}
      />

      {/* 1bis. Séquence de dribbles de Yann Diomandé pilotée par le scroll */}
      <ScrollDribblePitch />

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
          backgroundColor: 'color-mix(in srgb, var(--theme-bg-alt) 68%, transparent)',
          borderColor: 'var(--theme-border)',
          paddingBlock: 'clamp(52px, 9vw, 140px)',
        }}
      >
        <div className="mx-auto max-w-[1320px] space-y-20 px-4 sm:px-6 lg:px-8">
          {/* A. Club actuel & Sélection */}
          <div className="space-y-10">
            <SectionHeader
              eyebrow="03 — EN ACTIVITÉ"
              title="Club actuel"
              highlight="& sélection"
              subtitle="Real Madrid & Côte d’Ivoire."
              action={
                <Button href={`/performances?team=${currentClubSlug}`} variant="gold" size="sm">
                  <span>Performances {currentClubKit.teamName}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              }
            />

            <div className="grid gap-6 md:grid-cols-2">
              {activeTeamSlugs.map((slug, idx) => {
                const kit = KITS.find((k) => k.slug === slug)!;
                const ctrl = getControlStatForTeam(controlStats, slug);
                const href = slug === 'cote-divoire' ? '/selection' : `/club/${slug}`;
                return (
                  <Reveal key={slug} delayMs={idx * 90}>
                    <Link
                      href={href}
                      className="card-shine-host surface-card group grid h-full overflow-hidden rounded-[var(--radius-xl)] transition-transform duration-300 hover:-translate-y-1 sm:grid-cols-5"
                    >
                      <div
                        className="relative flex h-64 items-end justify-center overflow-hidden pt-4 sm:col-span-2 sm:h-auto"
                        style={{ backgroundColor: kit.pageTheme.bg }}
                      >
                        {kit.logoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={kit.logoUrl}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute left-1/2 top-1/2 h-[72%] w-auto -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.14]"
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
                        <div className="absolute inset-x-0 bottom-0 z-20 h-0.5" style={{ backgroundColor: kit.pageTheme.accent }} />
                      </div>

                      <div className="flex flex-col justify-between p-6 sm:col-span-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.14em]" style={{ color: kit.pageTheme.accent }}>
                              {kit.type === 'national' ? 'Sélection nationale' : 'Club actuel'}
                            </span>
                            <span className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: 'var(--text-faint)' }}>
                              {kit.shirtNumber !== null ? `N°${kit.shirtNumber}` : 'API'}
                            </span>
                          </div>
                          <h3 className="font-display mt-2 text-3xl font-medium" style={{ color: 'var(--text-primary)' }}>
                            {kit.teamName}
                          </h3>
                          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                            {ctrl?.period_label ?? kit.periodLabel}
                          </p>
                        </div>

                        <dl className="mt-6 grid grid-cols-3 gap-3 border-t pt-5 tabular-nums" style={{ borderColor: 'rgba(255, 255, 255, 0.08)' }}>
                          <div>
                            <dt className="font-[family-name:var(--font-mono)] text-[0.62rem] uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>Matchs</dt>
                            <dd className="mt-1 font-[family-name:var(--font-mono)] text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                              {formatNumberOrPending(ctrl?.matches)}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-[family-name:var(--font-mono)] text-[0.62rem] uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>Buts</dt>
                            <dd className="mt-1 font-[family-name:var(--font-mono)] text-2xl font-bold" style={{ color: kit.pageTheme.accent }}>
                              {formatNumberOrPending(ctrl?.goals)}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-[family-name:var(--font-mono)] text-[0.62rem] uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>Passes</dt>
                            <dd className="mt-1 font-[family-name:var(--font-mono)] text-2xl font-bold" style={{ color: ctrl?.assists === null ? 'var(--text-faint)' : 'var(--text-primary)' }}>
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
              eyebrow="04 — ARCHIVES"
              title="Anciens clubs"
              subtitle="Bilan complet de ses passages précédents."
            />

            <div className="grid gap-6 md:grid-cols-2">
              {formerClubSlugs.map((slug, idx) => {
                const kit = KITS.find((k) => k.slug === slug)!;
                const ctrl = getControlStatForTeam(controlStats, slug);
                const six = extractFormerClubSixStats(
                  ctrl,
                  matches.filter((m) => m.team_slug === slug)
                );

                return (
                  <Reveal key={slug} delayMs={idx * 90}>
                    <Link
                      href={`/club/${slug}`}
                      className="card-shine-host surface-card group flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] p-6 transition-transform duration-300 hover:-translate-y-1"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <span className="font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.14em]" style={{ color: kit.pageTheme.accent }}>
                            Ancien club · {ctrl?.period_label ?? kit.periodLabel}
                          </span>
                          <h3 className="font-display text-3xl font-medium" style={{ color: 'var(--text-primary)' }}>
                            {kit.teamName}
                          </h3>
                        </div>
                        {kit.logoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={kit.logoUrl} alt="" aria-hidden="true" className="h-12 w-12 shrink-0 object-contain opacity-80" />
                        )}
                      </div>

                      <dl className="mt-6 grid grid-cols-3 gap-x-4 gap-y-5 border-t pt-5 tabular-nums" style={{ borderColor: 'rgba(255, 255, 255, 0.08)' }}>
                        {[
                          { label: 'Matchs club', val: six.clubMatches },
                          { label: 'Matchs joués', val: six.matches },
                          { label: 'Titularisations', val: six.starts },
                          { label: 'Minutes', val: six.minutesPlayed, suffix: "'" },
                          { label: 'Passes déc.', val: six.assists },
                          { label: 'Buts', val: six.goals, accent: true },
                        ].map((m) => (
                          <div key={m.label}>
                            <dt className="font-[family-name:var(--font-mono)] text-[0.6rem] uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>
                              {m.label}
                            </dt>
                            <dd
                              className="mt-1 font-[family-name:var(--font-mono)] text-xl font-bold"
                              style={{
                                color:
                                  m.val === null
                                    ? 'var(--text-faint)'
                                    : m.accent
                                      ? kit.pageTheme.accent
                                      : 'var(--text-primary)',
                              }}
                            >
                              {m.val === null
                                ? '—'
                                : `${m.val.toLocaleString('fr-FR')}${m.suffix ?? ''}`}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs" style={{ borderColor: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-muted)' }}>
                        <span>Source : {ctrl?.source_name ?? 'En attente'}</span>
                        <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-[0.68rem] uppercase tracking-wider" style={{ color: 'var(--theme-gold)' }}>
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
        style={{ backgroundColor: 'color-mix(in srgb, var(--theme-bg) 52%, transparent)' }}
      >
        <div className="mx-auto max-w-[1320px] space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p
              className="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[var(--tracking-mono)]"
              style={{ color: 'var(--theme-gold)' }}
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
                accent: currentClubKit.pageTheme.accent,
                href: `/club/${currentClubSlug}`,
                items: clubUpcoming,
              },
              {
                slug: 'cote-divoire',
                label: "Côte d'Ivoire",
                accent: '#FF8A1F',
                href: '/selection',
                items: civUpcoming,
              },
            ].map((group) => (
              <div key={group.slug} className="surface-card rounded-[var(--radius-xl)] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.14em]"
                    style={{ color: group.accent }}
                  >
                    {group.label}
                  </span>
                  <Link
                    href={group.href}
                    className="font-[family-name:var(--font-mono)] text-[0.65rem] uppercase tracking-wider hover:opacity-80"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Voir la fiche →
                  </Link>
                </div>

                {group.items.length > 0 ? (
                  <ul className="mt-4 divide-y divide-white/[0.06]">
                    {group.items.map((fx, i) => (
                      <li key={fx.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                        <p
                          className={
                            i === 0
                              ? 'font-display text-2xl font-medium tabular-nums'
                              : 'text-sm font-medium tabular-nums'
                          }
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {formatFixtureMatchup(fx)}
                        </p>
                        <p
                          className="font-[family-name:var(--font-mono)] text-xs tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {formatFixtureKickoffFr(fx.kickoff_at, fx.raw_payload)} · {fx.competition_name}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm" style={{ color: 'var(--text-muted)' }}>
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
