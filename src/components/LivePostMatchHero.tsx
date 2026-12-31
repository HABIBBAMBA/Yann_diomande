'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  CircleDot,
  Clock,
  Radio,
  Send,
  Shield,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { getKitBySlug } from '@/config/kits.config';
import type {
  FixtureRow,
  PlayerMatchStatsRow,
  SeasonControlStatsRow,
} from '@/types/database';
import { useRealtimeMatchState } from '@/hooks/useRealtimeMatchState';
import {
  formatFixtureHeadline,
  resolveHomeDisplayMode,
} from '@/lib/realtime/matchMode';
import {
  COMPETITION_LABELS,
  formatDateFr,
  formatDateTimeFr,
  formatFixtureKickoffFr,
  formatFixtureMatchup,
  formatNumberOrPending,
} from '@/lib/stats/rating';
import { buildMatchSummaryFr } from '@/lib/sync/summary';
import { RatingBadge } from './ui/RatingBadge';
import { LazyLuxuryHeroScene } from './three/LazyScenes';

interface LivePostMatchHeroProps {
  currentClubSlug: string;
  controlStats: SeasonControlStatsRow[];
  initialMatches: PlayerMatchStatsRow[];
  initialFixtures: FixtureRow[];
  initialLastSyncAt: string | null;
}

/**
 * Orchestre le héro + le bloc unifié « Actualité terrain » (dernier match + prochains matchs)
 * avec mise à jour temps réel via Supabase Realtime.
 */
export function LivePostMatchHero({
  currentClubSlug,
  controlStats,
  initialMatches,
  initialFixtures,
  initialLastSyncAt,
}: LivePostMatchHeroProps) {
  const { matches, fixtures, lastSyncAt, connectionState, ratingVersion } =
    useRealtimeMatchState({
      initialMatches,
      initialFixtures,
      initialLastSyncAt,
    });

  const currentClubKit = getKitBySlug(currentClubSlug);

  // Isole strictement l'accueil des anciens clubs (Leganés, RB Leipzig)
  const activeMatches = useMemo(
    () =>
      matches.filter(
        (m) => m.team_slug === currentClubSlug || m.team_type === 'national'
      ),
    [matches, currentClubSlug]
  );

  const activeFixtures = useMemo(
    () =>
      fixtures.filter(
        (f) => f.team_slug === currentClubSlug || f.team_type === 'national'
      ),
    [fixtures, currentClubSlug]
  );

  const resolved = useMemo(
    () => resolveHomeDisplayMode(activeFixtures, activeMatches),
    [activeFixtures, activeMatches]
  );

  const featuredMatch =
    resolved.mode === 'post_match'
      ? resolved.latestRatedMatch ?? resolved.latestMatch
      : resolved.latestMatch;

  const upcomingGroups = useMemo(() => {
    const nowMs = Date.now();
    const pick = (slug: string, max: number) =>
      fixtures
        .filter((f) => {
          const kickoffMs = new Date(f.kickoff_at).getTime();
          return (
            f.team_slug === slug &&
            f.match_status === 'NS' &&
            Number.isFinite(kickoffMs) &&
            kickoffMs >= nowMs
          );
        })
        .sort((a, b) => new Date(a.kickoff_at).getTime() - new Date(b.kickoff_at).getTime())
        .slice(0, max);

    return [
      {
        slug: currentClubSlug,
        label: currentClubKit.teamName,
        accent: '#E6B84C',
        href: `/club/${currentClubSlug}`,
        items: pick(currentClubSlug, 2),
      },
      {
        slug: 'cote-divoire',
        label: 'Côte d’Ivoire',
        accent: '#F77F00',
        href: '/selection',
        items: pick('cote-divoire', 2),
      },
    ];
  }, [fixtures, currentClubSlug, currentClubKit.teamName]);

  const summarySentence = useMemo(() => {
    if (!featuredMatch) return null;
    if (featuredMatch.summary_fr) return featuredMatch.summary_fr;
    return buildMatchSummaryFr({
      opponentName: featuredMatch.opponent_name,
      teamName: featuredMatch.team_name,
      scoreDisplay: featuredMatch.score_display,
      minutesPlayed: featuredMatch.minutes_played,
      goals: featuredMatch.goals,
      assists: featuredMatch.assists,
      shotsOnTarget: featuredMatch.shots_on_target,
      keyPasses: featuredMatch.key_passes,
      dribblesSuccess: featuredMatch.dribbles_success,
      duelsWon: featuredMatch.duels_won,
      yellowCards: featuredMatch.yellow_cards,
      redCards: featuredMatch.red_cards,
      rating: featuredMatch.rating,
      ratingSource: featuredMatch.rating_source,
    });
  }, [featuredMatch]);

  const StatusIcon = connectionState === 'offline' ? WifiOff : Wifi;

  const statItems = featuredMatch
    ? [
        {
          label: 'Minutes',
          icon: Clock,
          value:
            typeof featuredMatch.minutes_played === 'number'
              ? `${featuredMatch.minutes_played}'`
              : '—',
        },
        { label: 'Buts', icon: CircleDot, value: formatNumberOrPending(featuredMatch.goals) },
        { label: 'Passes', icon: Send, value: formatNumberOrPending(featuredMatch.assists) },
        { label: 'Dribbles', icon: Zap, value: formatNumberOrPending(featuredMatch.dribbles_success) },
        { label: 'Duels', icon: Shield, value: formatNumberOrPending(featuredMatch.duels_won) },
      ]
    : [];

  return (
    <div>
      {/* Bandeau « En direct » si un match est en cours */}
      {resolved.mode === 'live' && resolved.liveFixture && (
        <div
          role="status"
          aria-live="polite"
          className="border-b px-4 py-3 text-center text-sm"
          style={{
            backgroundColor: 'var(--rating-red-bg)',
            borderColor: 'var(--rating-red-border)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <Radio className="h-4 w-4" style={{ color: 'var(--rating-red)' }} />
            <span>
              En direct
              {typeof resolved.liveFixture.elapsed_minute === 'number'
                ? ` · ${resolved.liveFixture.elapsed_minute}'`
                : ''}{' '}
              — {formatFixtureHeadline(resolved.liveFixture)}{' '}
              <strong className="font-[family-name:var(--font-mono)]">
                {resolved.liveFixture.score_display ?? '0-0'}
              </strong>
            </span>
          </span>
        </div>
      )}

      {/* 1. Héro éditorial net */}
      <LazyLuxuryHeroScene
        currentClubSlug={currentClubSlug}
        controlStats={controlStats}
        latestRating={
          resolved.mode === 'post_match'
            ? resolved.latestRatedMatch?.rating ?? null
            : null
        }
        latestRatingSource={
          resolved.latestRatedMatch?.rating_source ?? 'API-Football'
        }
        ratingVersion={ratingVersion}
        isLive={resolved.mode === 'live'}
        liveLabel={
          resolved.liveFixture
            ? `EN DIRECT · ${formatFixtureHeadline(resolved.liveFixture)}`
            : undefined
        }
      />

      {/* 2. Actualité terrain unifiée : Dernier match + Prochains matchs côte à côte */}
      <section
        aria-live="polite"
        aria-label="Actualité terrain"
        className="border-b theme-transition"
        style={{
          backgroundColor: 'var(--theme-bg-alt)',
          borderColor: 'var(--theme-border)',
          paddingBlock: 'clamp(44px, 6vw, 76px)',
        }}
      >
        <div className="mx-auto max-w-[1320px] space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2
                className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Actualité terrain
              </h2>
              <span
                className="inline-flex items-center gap-1.5 text-xs font-medium"
                style={{
                  color:
                    connectionState === 'connected'
                      ? 'var(--rating-green)'
                      : connectionState === 'offline'
                        ? 'var(--rating-orange)'
                        : 'var(--text-muted)',
                }}
              >
                <StatusIcon className="h-3.5 w-3.5" />
                <span>
                  {lastSyncAt ? `À jour · ${formatDateTimeFr(lastSyncAt)}` : 'À jour'}
                </span>
              </span>
            </div>

            <Link
              href="/performances"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] hover:opacity-80"
              style={{ color: 'var(--theme-accent)' }}
            >
              <span>Stats & notes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Carte gauche : Dernier match */}
            <div className="surface-card flex flex-col justify-between gap-6 rounded-[var(--radius-xl)] p-6 sm:p-7 lg:col-span-7">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: 'var(--theme-accent)' }}
                  >
                    {resolved.mode === 'live'
                      ? 'Match en direct'
                      : resolved.mode === 'post_match'
                        ? 'Dernière performance'
                        : 'Dernier match'}
                  </span>
                  {featuredMatch && (
                    <span
                      className="text-xs font-medium tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {formatDateFr(featuredMatch.match_date)} ·{' '}
                      {COMPETITION_LABELS[featuredMatch.competition_category]}
                    </span>
                  )}
                </div>

                {featuredMatch ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <h3
                        className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {formatFixtureHeadline(featuredMatch)}{' '}
                        {featuredMatch.score_display && (
                          <span
                            className="font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums"
                            style={{ color: 'var(--theme-accent)' }}
                          >
                            {featuredMatch.score_display}
                          </span>
                        )}
                      </h3>

                      {typeof featuredMatch.rating === 'number' && (
                        <RatingBadge
                          rating={featuredMatch.rating}
                          source={featuredMatch.rating_source ?? 'API-Football'}
                          size="md"
                        />
                      )}
                    </div>

                    <dl className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                      {statItems.map((item) => {
                        const Icon = item.icon;
                        const isDash = item.value === 'En attente' || item.value === '—';
                        return (
                          <div
                            key={item.label}
                            className="rounded-xl border px-3 py-2.5"
                            style={{
                              backgroundColor: 'var(--theme-bg)',
                              borderColor: 'var(--theme-border)',
                            }}
                          >
                            <dt
                              className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-[0.6rem] font-semibold uppercase tracking-wider"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Icon className="h-3 w-3" style={{ color: 'var(--theme-accent)' }} />
                              <span>{item.label}</span>
                            </dt>
                            <dd
                              className="mt-1 font-[family-name:var(--font-mono)] text-lg font-bold tabular-nums"
                              style={{ color: isDash ? 'var(--text-muted)' : 'var(--text-primary)' }}
                            >
                              {isDash ? '—' : item.value}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </>
                ) : (
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    Aucune rencontre récente disponible.
                  </p>
                )}
              </div>

              {summarySentence && (
                <p
                  className="border-t pt-4 text-xs leading-relaxed sm:text-sm"
                  style={{ borderColor: 'var(--theme-border)', color: 'var(--text-secondary)' }}
                >
                  {summarySentence}
                </p>
              )}
            </div>

            {/* Carte droite : Prochains matchs (contraste émeraude profond) */}
            <div
              className="flex flex-col justify-between gap-5 rounded-[var(--radius-xl)] border p-6 sm:p-7 lg:col-span-5"
              style={{
                backgroundColor: '#082E22',
                borderColor: '#165842',
                color: '#F4F1EA',
              }}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: '#F77F00' }}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Prochains matchs</span>
                  </span>
                  <span className="text-[0.68rem]" style={{ color: '#A9BFB4' }}>
                    Heure d’Abidjan
                  </span>
                </div>

                <div className="space-y-4 divide-y divide-[#165842]">
                  {upcomingGroups.map((group, gIdx) => (
                    <div key={group.slug} className={gIdx > 0 ? 'pt-4' : ''}>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span
                          className="font-[family-name:var(--font-mono)] text-[0.65rem] font-bold uppercase tracking-[0.14em]"
                          style={{ color: group.accent }}
                        >
                          {group.label}
                        </span>
                        <Link
                          href={group.href}
                          className="text-[0.68rem] font-medium hover:opacity-80"
                          style={{ color: '#A9BFB4' }}
                        >
                          Voir →
                        </Link>
                      </div>

                      {group.items.length > 0 ? (
                        <ul className="space-y-2">
                          {group.items.map((fx, i) => (
                            <li key={fx.id} className="space-y-0.5">
                              <p
                                className={
                                  i === 0
                                    ? 'font-display text-lg font-bold leading-tight tabular-nums'
                                    : 'text-xs font-semibold tabular-nums text-[#D8E2DC]'
                                }
                              >
                                {formatFixtureMatchup(fx)}
                              </p>
                              <p
                                className="font-[family-name:var(--font-mono)] text-[0.66rem] tabular-nums"
                                style={{ color: '#A9BFB4' }}
                              >
                                {formatFixtureKickoffFr(fx.kickoff_at, fx.raw_payload)} ·{' '}
                                {fx.competition_name}
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs" style={{ color: '#A9BFB4' }}>
                          Rendez-vous à confirmer
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href={`/performances?team=${currentClubSlug}&view=semaine`}
                className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] transition-opacity hover:opacity-90"
                style={{ backgroundColor: '#F77F00', color: '#082E22' }}
              >
                <span>Voir le calendrier</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
