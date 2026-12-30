import Link from 'next/link';
import { ArrowRight, Calendar, Radio } from 'lucide-react';
import { getKitBySlug } from '@/config/kits.config';
import type {
  CareerMilestoneRow,
  FixtureRow,
  PlayerMatchStatsRow,
  SeasonControlStatsRow,
} from '@/types/database';
import { LazyJourneyGlobe, LazyKitHeroScene } from './three/LazyScenes';
import { computeAggregates, groupByCompetition } from '@/lib/stats/periods';
import {
  COMPETITION_LABELS,
  formatDateFr,
  formatFixtureKickoffFr,
  formatFixtureMatchup,
  formatNumberOrPending,
  formatRatingFr,
} from '@/lib/stats/rating';
import { TeamSwitcher } from './TeamSwitcher';
import { RatingBadge } from './RatingBadge';
import { MatchTable } from './MatchTable';

interface TeamOverviewViewProps {
  teamSlug: string;
  controlStat: SeasonControlStatsRow | null;
  teamMatches: PlayerMatchStatsRow[];
  liveFixture: FixtureRow | null;
  nextFixture: FixtureRow | null;
  upcomingFixtures?: FixtureRow[];
  milestones?: CareerMilestoneRow[];
  isCurrentClub?: boolean;
}

export function TeamOverviewView({
  teamSlug,
  controlStat,
  teamMatches,
  liveFixture,
  nextFixture,
  upcomingFixtures = [],
  milestones = [],
  isCurrentClub = false,
}: TeamOverviewViewProps) {
  const kit = getKitBySlug(teamSlug);
  const agg = computeAggregates(teamMatches);
  const byComp = groupByCompetition(teamMatches);
  const latestMatch = teamMatches[0] ?? null;
  const highlights = teamMatches.filter((m) => m.highlight_note);

  const displayedMatches = controlStat?.matches ?? (teamMatches.length > 0 ? agg.matches : null);
  const displayedGoals = controlStat?.goals ?? agg.goals;
  const displayedAssists = controlStat?.assists ?? agg.assists;
  const displayedRating = latestMatch?.rating ?? agg.averageRating;
  const totalsSource = controlStat
    ? controlStat.source_name
    : teamMatches.length > 0
      ? 'Matchs enregistrés'
      : 'En attente';

  return (
    <div
      className="space-y-8"
      style={
        {
          '--kit-primary': kit.palette.primary,
          '--kit-secondary': kit.palette.secondary,
          '--kit-accent': kit.palette.accent,
        } as React.CSSProperties
      }
    >
      {/* Sélecteur d'équipe (navigation instantanée sans rechargement complet) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p
            className="text-xs font-medium uppercase tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Changer d’équipe
          </p>
          <Link
            href={`/vestiaire?kit=${teamSlug}`}
            className="text-xs font-medium hover:opacity-80"
            style={{ color: kit.palette.secondary }}
          >
            Ouvrir le vestiaire →
          </Link>
        </div>
        <TeamSwitcher activeSlug={teamSlug} activeOnly />
      </div>

      {/* Visuel HD plein cadre de l'équipe (synchronise la couleur de toute la page) */}
      <div className="mx-auto w-full max-w-[480px]">
        <LazyKitHeroScene
          kit={kit}
          showFlag={kit.slug === 'cote-divoire'}
          heightClass="aspect-[3/4]"
        />
      </div>

      {/* En-tête de l'équipe */}
      <section
        className="surface-card relative overflow-hidden rounded-2xl border-b"
        style={{ borderBottomColor: `color-mix(in srgb, ${kit.pageTheme.accent} 45%, transparent)` }}
      >
        <div className="relative z-10 flex items-center justify-between gap-6 p-6 sm:p-8">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  borderColor: `color-mix(in srgb, ${kit.pageTheme.accent} 45%, transparent)`,
                  color: kit.pageTheme.accent,
                }}
              >
                {kit.shirtNumber !== null ? `N° ${kit.shirtNumber}` : 'API'}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  color: 'var(--text-secondary)',
                }}
              >
                {kit.type === 'national' ? 'Sélection nationale' : isCurrentClub ? 'Club actuel' : 'Ancien club'}
              </span>
              {liveFixture && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--rating-red-bg)',
                    borderColor: 'var(--rating-red-border)',
                    color: 'var(--rating-red)',
                  }}
                >
                  <Radio className="h-3.5 w-3.5" />
                  En direct
                </span>
              )}
            </div>

            <h1
              className="font-display text-4xl font-semibold tracking-tight sm:text-5xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {kit.teamName}
            </h1>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
              {controlStat?.period_label ?? kit.periodLabel}
              {totalsSource !== 'En attente' && (
                <>
                  {' '}
                  · <span style={{ color: 'var(--text-secondary)' }}>{totalsSource}</span>
                </>
              )}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            {typeof displayedRating === 'number' ? (
              <RatingBadge
                rating={displayedRating}
                source={latestMatch?.rating_source ?? 'API-Football'}
                size="xl"
              />
            ) : (
              kit.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={kit.logoUrl}
                  alt=""
                  aria-hidden="true"
                  className="h-16 w-16 select-none object-contain drop-shadow-md sm:h-24 sm:w-24"
                />
              )
            )}
          </div>
        </div>
      </section>

      {/* Totaux clés */}
      <section aria-labelledby="team-totals-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="team-totals-heading"
            className="text-lg font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Statistiques globales
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="surface-card flex h-full flex-col justify-between rounded-xl p-4 sm:p-5">
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Matchs
            </p>
            <p
              className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums sm:text-3xl"
              style={{ color: displayedMatches === null ? 'var(--text-faint)' : 'var(--text-primary)' }}
            >
              {displayedMatches !== null ? formatNumberOrPending(displayedMatches) : '—'}
            </p>
          </div>
          <div className="surface-card flex h-full flex-col justify-between rounded-xl p-4 sm:p-5">
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Buts
            </p>
            <p
              className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums sm:text-3xl"
              style={{ color: displayedGoals === null ? 'var(--text-faint)' : 'var(--text-primary)' }}
            >
              {displayedGoals !== null ? formatNumberOrPending(displayedGoals) : '—'}
            </p>
          </div>
          <div className="surface-card flex h-full flex-col justify-between rounded-xl p-4 sm:p-5">
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Passes décisives
            </p>
            <p
              className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums sm:text-3xl"
              style={{
                color:
                  displayedAssists === null
                    ? 'var(--text-faint)'
                    : 'var(--text-primary)',
              }}
            >
              {displayedAssists !== null ? formatNumberOrPending(displayedAssists) : '—'}
            </p>
          </div>
          <div className="surface-card flex h-full flex-col justify-between rounded-xl p-4 sm:p-5">
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Note moyenne
            </p>
            <p
              className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums sm:text-3xl"
              style={{
                color:
                  agg.averageRating === null
                    ? 'var(--text-faint)'
                    : 'var(--text-primary)',
              }}
            >
              {agg.averageRating !== null
                ? `${formatRatingFr(agg.averageRating)}/10`
                : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Dernier match & Prochain match */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="surface-card flex h-full flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6">
          <div className="space-y-3">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.14em]"
              style={{ color: 'var(--text-faint)' }}
            >
              Dernier match
            </p>
            {latestMatch ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p
                    className="min-w-0 truncate text-lg font-semibold sm:text-xl"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatFixtureMatchup(latestMatch)}
                  </p>
                  <div className="flex shrink-0 items-center gap-2">
                    {latestMatch.score_display && (
                      <span
                        className="rounded-lg px-2.5 py-1 font-[family-name:var(--font-mono)] text-sm font-bold tabular-nums"
                        style={{
                          backgroundColor: 'rgba(255, 255, 255, 0.09)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {latestMatch.score_display}
                      </span>
                    )}
                    {typeof latestMatch.rating === 'number' && (
                      <RatingBadge
                        rating={latestMatch.rating}
                        source={latestMatch.rating_source}
                        size="sm"
                      />
                    )}
                  </div>
                </div>
                <p className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {formatDateFr(latestMatch.match_date)} ·{' '}
                  {COMPETITION_LABELS[latestMatch.competition_category]}
                </p>
              </>
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Aucun match enregistré
              </p>
            )}
          </div>

          {latestMatch?.summary_fr && (
            <p
              className="border-t pt-3 text-xs leading-relaxed"
              style={{ borderColor: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-muted)' }}
            >
              {latestMatch.summary_fr}
            </p>
          )}
        </div>

        <div className="surface-card flex h-full flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p
                className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.14em]"
                style={{ color: kit.pageTheme.accent }}
              >
                <Calendar className="h-3.5 w-3.5" />
                Prochain match
              </p>
              <span className="text-[0.65rem]" style={{ color: 'var(--text-faint)' }}>
                Africa/Abidjan
              </span>
            </div>

            {nextFixture ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p
                    className="min-w-0 truncate text-lg font-semibold sm:text-xl"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatFixtureMatchup(nextFixture)}
                  </p>
                  <span
                    className="shrink-0 rounded-lg border px-2 py-0.5 font-[family-name:var(--font-mono)] text-[0.68rem] font-medium"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.04)',
                      borderColor: 'rgba(255, 255, 255, 0.1)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {nextFixture.competition_name}
                  </span>
                </div>
                <p className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {formatFixtureKickoffFr(nextFixture.kickoff_at, nextFixture.raw_payload)}
                  {nextFixture.venue_name ? ` · ${nextFixture.venue_name}` : ''}
                </p>
              </>
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Prochain rendez-vous à confirmer
              </p>
            )}
          </div>

          {upcomingFixtures.length > 1 && (
            <ul
              className="space-y-2 border-t pt-3"
              style={{ borderColor: 'rgba(255, 255, 255, 0.06)' }}
            >
              {upcomingFixtures.slice(1, 4).map((fx) => (
                <li
                  key={fx.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 text-xs tabular-nums"
                >
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {formatFixtureMatchup(fx)}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {formatFixtureKickoffFr(fx.kickoff_at, fx.raw_payload)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Stats par compétition */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          Par compétition
        </h2>
        {byComp.length > 0 ? (
          <div
            className="overflow-x-auto overscroll-x-contain rounded-xl border"
            style={{
              backgroundColor: 'var(--surface-raised)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <table className="w-full border-collapse text-sm tabular-nums">
              <thead>
                <tr
                  className="border-b text-xs uppercase tracking-wide"
                  style={{
                    backgroundColor: 'var(--surface-base)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="px-4 py-3 text-start">Compétition</th>
                  <th className="px-4 py-3 text-end">Matchs</th>
                  <th className="px-4 py-3 text-end">Buts</th>
                  <th className="px-4 py-3 text-end">Passes</th>
                  <th className="px-4 py-3 text-end">Note moy.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {byComp.map((c) => (
                  <tr key={c.category}>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                      {COMPETITION_LABELS[c.category]}
                    </td>
                    <td className="px-4 py-3 text-end" style={{ color: 'var(--text-secondary)' }}>
                      {c.matches}
                    </td>
                    <td className="px-4 py-3 text-end" style={{ color: 'var(--text-secondary)' }}>
                      {formatNumberOrPending(c.goals)}
                    </td>
                    <td className="px-4 py-3 text-end" style={{ color: 'var(--text-secondary)' }}>
                      {formatNumberOrPending(c.assists)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      {typeof c.averageRating === 'number' ? (
                        <RatingBadge rating={c.averageRating} size="sm" />
                      ) : (
                        <span className="text-xs" style={{ color: 'var(--text-faint)' }}>
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="surface-panel rounded-xl p-5 text-sm" style={{ color: 'var(--text-muted)' }}>
            En attente
          </p>
        )}
      </section>

      {/* Globe 3D du parcours (affiché dans la partie Club) */}
      {kit.type === 'club' && milestones.length > 0 && (
        <LazyJourneyGlobe
          milestones={milestones}
          accentColor="#E0B865"
        />
      )}

      {/* Moments clés (liste épurée, sans doublon de résumé) */}
      {highlights.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            Moments clés
          </h2>
          <ul className="surface-card divide-y divide-white/[0.06] overflow-hidden rounded-xl">
            {highlights.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {(m.highlight_note ?? '').replace(/\s*de référence\s*\([^)]*\)/i, '')}
                  </p>
                  <p className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {formatDateFr(m.match_date)}
                  </p>
                </div>
                {m.score_display && (
                  <span
                    className="shrink-0 rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.08)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {m.score_display}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Matchs récents */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            Matchs récents
          </h2>
          <Link
            href={`/performances?team=${teamSlug}`}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-80"
            style={{ color: kit.palette.secondary }}
          >
            <span>Tout voir</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <MatchTable
          matches={teamMatches}
          emptyMessage="Aucun match"
          nextFixture={nextFixture}
        />
      </section>
    </div>
  );
}
