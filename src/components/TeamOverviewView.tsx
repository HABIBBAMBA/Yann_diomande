import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  CircleDot,
  Clock,
  MapPin,
  Radio,
  Send,
  Shirt,
  Star,
  Trophy,
} from 'lucide-react';
import { getKitBySlug } from '@/config/kits.config';
import type {
  CareerMilestoneRow,
  FixtureRow,
  PlayerMatchStatsRow,
  SeasonControlStatsRow,
} from '@/types/database';
import { LazyKitHeroScene } from './three/LazyScenes';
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
  void milestones;
  const kit = getKitBySlug(teamSlug);
  const agg = computeAggregates(teamMatches);
  const byComp = groupByCompetition(teamMatches);
  const latestMatch = teamMatches[0] ?? null;
  const highlights = teamMatches.filter((m) => m.highlight_note);

  const displayedMatches = controlStat?.matches ?? (teamMatches.length > 0 ? agg.matches : null);
  const displayedGoals = controlStat?.goals ?? agg.goals;
  const displayedAssists = controlStat?.assists ?? agg.assists;
  const displayedRating = controlStat?.average_rating ?? latestMatch?.rating ?? agg.averageRating;
  const isLight = kit.pageTheme.mode === 'light';

  const heroBg = isLight ? '#F4F1EA' : '#082E22';
  const heroPanelBg = isLight ? '#E7E1D3' : '#F77F00';
  const heroFg = isLight ? '#0B0D11' : '#F4F1EA';
  const heroMuted = isLight ? '#595348' : '#A9BFB4';
  const heroBorder = isLight ? '#DCD4C4' : '#165842';
  const heroAccent = isLight ? '#8F6512' : '#F77F00';
  const heroDivider = isLight ? 'rgba(11, 13, 17, 0.12)' : 'rgba(244, 241, 234, 0.14)';

  // Carte "Prochain match" inversée pour créer une vraie hiérarchie visuelle
  const nextCardBg = isLight ? '#082E22' : '#F4F1EA';
  const nextCardFg = isLight ? '#F4F1EA' : '#0B0D11';
  const nextCardMuted = isLight ? '#A9BFB4' : '#595348';
  const nextCardBorder = isLight ? '#165842' : '#DCD4C4';
  const nextCardAccent = isLight ? '#F77F00' : '#8F6512';
  const nextCardDivider = isLight ? '#165842' : '#DCD4C4';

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
      {/* 1. Barre de bascule rapide Real Madrid / Côte d'Ivoire */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TeamSwitcher activeSlug={teamSlug} activeOnly />
        <Link
          href={`/vestiaire?kit=${teamSlug}`}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors hover:opacity-85"
          style={{
            backgroundColor: 'var(--theme-surface-card)',
            borderColor: 'var(--theme-border)',
            color: 'var(--text-primary)',
          }}
        >
          <Shirt className="h-4 w-4" style={{ color: 'var(--theme-accent)' }} />
          <span>Essayer le maillot</span>
        </Link>
      </div>

      {/* 2. HÉRO SPLIT BICOLORE (tout visible dès l'arrivée, sans scroller) */}
      <section
        className="overflow-hidden rounded-[var(--radius-xl)] border"
        style={{
          backgroundColor: heroBg,
          borderColor: heroBorder,
          color: heroFg,
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="grid items-stretch lg:grid-cols-12">
          {/* Colonne gauche : identité, grands compteurs, actions */}
          <div className="flex flex-col justify-between gap-7 p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                {kit.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={kit.logoUrl}
                    alt=""
                    aria-hidden="true"
                    className="h-9 w-9 shrink-0 object-contain"
                  />
                )}
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span style={{ color: heroAccent }}>
                    {kit.type === 'national'
                      ? 'Sélection nationale'
                      : isCurrentClub
                        ? 'Club actuel'
                        : 'Ancien club'}
                  </span>
                  <span aria-hidden="true" style={{ color: heroMuted }}>
                    ·
                  </span>
                  <span
                    className="font-[family-name:var(--font-mono)] tabular-nums"
                    style={{ color: heroFg }}
                  >
                    {kit.shirtNumber !== null ? `N° ${kit.shirtNumber}` : 'N° API'}
                  </span>
                </div>

                {liveFixture && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold"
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

              <div>
                <h1
                  className="font-display font-extrabold leading-[0.96] tracking-[-0.035em]"
                  style={{
                    fontSize: 'clamp(2.5rem, 5.8vw, 4.6rem)',
                    color: heroFg,
                  }}
                >
                  {kit.teamName}
                </h1>
                <p className="mt-2 text-xs sm:text-sm" style={{ color: heroMuted }}>
                  {controlStat?.period_label ?? kit.periodLabel}
                  {totalsSource !== 'En attente' && (
                    <>
                      {' '}
                      · <span style={{ color: heroFg, fontWeight: 500 }}>{totalsSource}</span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* 4 grands compteurs visuels avec icônes */}
            <dl
              className="grid grid-cols-2 gap-x-5 gap-y-5 border-y py-6 tabular-nums sm:grid-cols-4"
              style={{ borderColor: heroDivider }}
            >
              {[
                {
                  label: 'Matchs',
                  icon: Calendar,
                  value: displayedMatches !== null ? formatNumberOrPending(displayedMatches) : '—',
                  highlight: false,
                },
                {
                  label: 'Buts',
                  icon: CircleDot,
                  value: displayedGoals !== null ? formatNumberOrPending(displayedGoals) : '—',
                  highlight: true,
                },
                {
                  label: 'Passes',
                  icon: Send,
                  value: displayedAssists !== null ? formatNumberOrPending(displayedAssists) : '—',
                  highlight: false,
                },
                {
                  label: 'Note moy.',
                  icon: Star,
                  value:
                    typeof displayedRating === 'number'
                      ? `${formatRatingFr(displayedRating)}/10`
                      : '—',
                  highlight: typeof displayedRating === 'number',
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label}>
                    <dt
                      className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.12em]"
                      style={{ color: heroMuted }}
                    >
                      <Icon className="h-3.5 w-3.5" style={{ color: heroAccent }} />
                      <span>{stat.label}</span>
                    </dt>
                    <dd
                      className="font-display mt-1.5 text-3xl font-extrabold leading-none sm:text-4xl"
                      style={{ color: stat.highlight ? heroAccent : heroFg }}
                    >
                      {stat.value}
                    </dd>
                  </div>
                );
              })}
            </dl>

            {/* Boutons d'action clairs */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/performances?team=${teamSlug}`}
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.12em] transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: isLight ? '#082E22' : '#F77F00',
                  color: isLight ? '#F4F1EA' : '#082E22',
                }}
              >
                <span>Voir stats & notes</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
              <Link
                href={`/vestiaire?kit=${teamSlug}`}
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.1em] transition-opacity hover:opacity-80"
                style={{
                  borderColor: heroBorder,
                  color: heroFg,
                  backgroundColor: isLight ? '#E7E1D3' : '#051F17',
                }}
              >
                <Shirt className="h-3.5 w-3.5" />
                <span>Vestiaire</span>
              </Link>
            </div>
          </div>

          {/* Colonne droite : silhouette HD animée sur panneau de couleur signature */}
          <div
            className="relative flex items-end justify-center overflow-hidden px-4 pt-6 sm:px-6 lg:col-span-5"
            style={{ backgroundColor: heroPanelBg }}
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
            <div className="relative z-10 w-full max-w-[340px] lg:max-w-[380px]">
              <LazyKitHeroScene
                kit={kit}
                showFlag={kit.slug === 'cote-divoire'}
                heightClass="h-[340px] sm:h-[400px] lg:h-[460px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Dernier match & Prochain match (contraste fort entre les deux cartes) */}
      <section className="grid gap-4 md:grid-cols-2">
        {/* Dernier match */}
        <div className="surface-card flex h-full flex-col justify-between gap-4 rounded-[var(--radius-xl)] p-5 sm:p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p
                className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]"
                style={{ color: 'var(--text-muted)' }}
              >
                <Clock className="h-3.5 w-3.5" style={{ color: 'var(--theme-accent)' }} />
                <span>Dernier match</span>
              </p>
              {latestMatch && (
                <span
                  className="text-xs font-medium tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {formatDateFr(latestMatch.match_date)}
                </span>
              )}
            </div>

            {latestMatch ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p
                    className="font-display min-w-0 truncate text-2xl font-bold tracking-tight"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatFixtureMatchup(latestMatch)}
                  </p>
                  <div className="flex shrink-0 items-center gap-2">
                    {latestMatch.score_display && (
                      <span
                        className="rounded-lg px-2.5 py-1 font-[family-name:var(--font-mono)] text-sm font-bold tabular-nums"
                        style={{
                          backgroundColor: 'var(--theme-chip-bg)',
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
                <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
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
              className="border-t pt-3.5 text-xs leading-relaxed"
              style={{ borderColor: 'var(--theme-border)', color: 'var(--text-muted)' }}
            >
              {latestMatch.summary_fr}
            </p>
          )}
        </div>

        {/* Prochain match (carte à fort contraste) */}
        <div
          className="flex h-full flex-col justify-between gap-4 rounded-[var(--radius-xl)] border p-5 sm:p-6"
          style={{
            backgroundColor: nextCardBg,
            borderColor: nextCardBorder,
            color: nextCardFg,
          }}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p
                className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]"
                style={{ color: nextCardAccent }}
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Prochain match</span>
              </p>
              <span className="text-[0.68rem] font-medium" style={{ color: nextCardMuted }}>
                Heure d’Abidjan
              </span>
            </div>

            {nextFixture ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display min-w-0 truncate text-2xl font-bold tracking-tight">
                    {formatFixtureMatchup(nextFixture)}
                  </p>
                  <span
                    className="shrink-0 rounded-lg border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.66rem] font-semibold"
                    style={{
                      borderColor: nextCardBorder,
                      color: nextCardAccent,
                    }}
                  >
                    {nextFixture.competition_name}
                  </span>
                </div>
                <p
                  className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium tabular-nums"
                  style={{ color: nextCardMuted }}
                >
                  <span>{formatFixtureKickoffFr(nextFixture.kickoff_at, nextFixture.raw_payload)}</span>
                  {nextFixture.venue_name && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {nextFixture.venue_name}
                    </span>
                  )}
                </p>
              </>
            ) : (
              <p className="text-sm" style={{ color: nextCardMuted }}>
                Prochain rendez-vous à confirmer
              </p>
            )}
          </div>

          {upcomingFixtures.length > 1 && (
            <ul
              className="space-y-2 border-t pt-3.5"
              style={{ borderColor: nextCardDivider }}
            >
              {upcomingFixtures.slice(1, 4).map((fx) => (
                <li
                  key={fx.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 text-xs tabular-nums"
                >
                  <span className="font-semibold">{formatFixtureMatchup(fx)}</span>
                  <span style={{ color: nextCardMuted }}>
                    {formatFixtureKickoffFr(fx.kickoff_at, fx.raw_payload)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 4. Par compétition & Moments clés côte à côte */}
      <section
        className={highlights.length > 0 ? 'grid gap-6 lg:grid-cols-2' : 'space-y-3'}
      >
        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Par compétition
          </h2>
          {byComp.length > 0 ? (
            <div className="surface-card overflow-x-auto overscroll-x-contain rounded-[var(--radius-xl)]">
              <table className="w-full border-collapse text-sm tabular-nums">
                <thead>
                  <tr
                    className="border-b font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-wider"
                    style={{
                      backgroundColor: 'var(--surface-base)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <th className="px-4 py-3 text-start">Compétition</th>
                    <th className="px-3 py-3 text-end">Matchs</th>
                    <th className="px-3 py-3 text-end">Buts</th>
                    <th className="px-3 py-3 text-end">Passes</th>
                    <th className="px-4 py-3 text-end">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {byComp.map((c) => (
                    <tr key={c.category}>
                      <td className="px-4 py-3.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {COMPETITION_LABELS[c.category]}
                      </td>
                      <td className="px-3 py-3.5 text-end" style={{ color: 'var(--text-secondary)' }}>
                        {c.matches}
                      </td>
                      <td className="px-3 py-3.5 text-end font-semibold" style={{ color: 'var(--theme-accent)' }}>
                        {formatNumberOrPending(c.goals)}
                      </td>
                      <td className="px-3 py-3.5 text-end" style={{ color: 'var(--text-secondary)' }}>
                        {formatNumberOrPending(c.assists)}
                      </td>
                      <td className="px-4 py-3.5 text-end">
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
            <p className="surface-panel rounded-[var(--radius-xl)] p-5 text-sm" style={{ color: 'var(--text-muted)' }}>
              En attente
            </p>
          )}
        </div>

        {highlights.length > 0 && (
          <div className="space-y-3">
            <h2
              className="font-display inline-flex items-center gap-2 text-xl font-bold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              <Trophy className="h-4 w-4" style={{ color: 'var(--theme-accent)' }} />
              <span>Moments marquants</span>
            </h2>
            <ul className="surface-card divide-y divide-[var(--theme-border)] overflow-hidden rounded-[var(--radius-xl)]">
              {highlights.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {(m.highlight_note ?? '').replace(/\s*de référence\s*\([^)]*\)/i, '')}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {formatDateFr(m.match_date)}
                    </p>
                  </div>
                  {m.score_display && (
                    <span
                      className="shrink-0 rounded-md px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-xs font-bold tabular-nums"
                      style={{
                        backgroundColor: 'var(--theme-chip-bg)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {m.score_display}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 5. Matchs récents */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Matchs récents
          </h2>
          <Link
            href={`/performances?team=${teamSlug}`}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold whitespace-nowrap transition-opacity hover:opacity-80"
            style={{ color: 'var(--theme-accent)' }}
          >
            <span>Tout voir</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <MatchTable
          matches={teamMatches}
          emptyMessage="Aucun match enregistré"
          nextFixture={nextFixture}
        />
      </section>
    </div>
  );
}
