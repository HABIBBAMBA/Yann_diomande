'use client';

import { useMemo } from 'react';
import {
  CircleDot,
  Clock,
  Radio,
  Send,
  Shield,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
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
 * Orchestre le héro éditorial luxe + Supabase Realtime :
 * - Pendant un match : bandeau « En direct » remplace la note.
 * - Dès qu'une note est publiée : mode « après-match » avec montée 0 -> note (Theatre.js).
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

  // Isole strictement le héro d'accueil des anciens clubs (Leganés, RB Leipzig) :
  // seules les rencontres du club actuel et de la sélection sont affichées ici.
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

      {/* Héro éditorial luxe */}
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

      {/* Bandeau éditorial d'après-match (SEO, accessibilité, Realtime) */}
      <section
        aria-live="polite"
        className="border-b theme-transition"
        style={{
          backgroundColor: 'var(--theme-bg-alt)',
          borderColor: 'var(--theme-border)',
          paddingBlock: 'clamp(48px, 6vw, 84px)',
        }}
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b pb-5"
            style={{ borderColor: 'var(--theme-border)' }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[var(--tracking-mono)]"
                style={{ color: 'var(--theme-gold)' }}
              >
                {resolved.mode === 'live'
                  ? 'Mode direct'
                  : resolved.mode === 'post_match'
                    ? 'Dernière performance'
                    : 'Dernière rencontre'}
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--theme-chip-bg)',
                  borderColor: 'var(--theme-border)',
                  color:
                    connectionState === 'connected'
                      ? 'var(--rating-green)'
                      : connectionState === 'offline'
                        ? 'var(--rating-orange)'
                        : 'var(--text-muted)',
                }}
              >
                <StatusIcon className="h-3 w-3" />
                {connectionState === 'connected'
                  ? 'À jour'
                  : connectionState === 'connecting'
                    ? 'Connexion…'
                    : 'Hors ligne'}
              </span>
            </div>

            <span
              className="font-[family-name:var(--font-mono)] text-[0.7rem] tabular-nums"
              style={{ color: 'var(--text-faint)' }}
            >
              Mis à jour :{' '}
              {lastSyncAt ? formatDateTimeFr(lastSyncAt) : 'En attente'}
            </span>
          </div>

          {featuredMatch ? (
            <div className="mt-8 grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-8">
                <div>
                  <p
                    className="font-[family-name:var(--font-mono)] text-[0.7rem] uppercase tracking-[0.14em] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {formatDateFr(featuredMatch.match_date)} ·{' '}
                    {COMPETITION_LABELS[featuredMatch.competition_category]}
                  </p>
                  <h2
                    className="font-display mt-2 font-medium tracking-[var(--tracking-display)]"
                    style={{ fontSize: 'var(--text-h2)', color: 'var(--text-primary)' }}
                  >
                    {formatFixtureHeadline(featuredMatch)}{' '}
                    <span
                      className="font-[family-name:var(--font-mono)] text-xl font-normal tabular-nums sm:text-2xl"
                      style={{ color: 'var(--theme-gold)' }}
                    >
                      ({featuredMatch.score_display ?? 'En attente'})
                    </span>
                  </h2>
                </div>

                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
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
                    {
                      label: 'Dribbles',
                      icon: Zap,
                      value: formatNumberOrPending(featuredMatch.dribbles_success),
                    },
                    {
                      label: 'Duels',
                      icon: Shield,
                      value: formatNumberOrPending(featuredMatch.duels_won),
                    },
                  ].map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`surface-card rounded-[var(--radius-md)] px-4 py-3.5 ${
                          idx === 4 ? 'col-span-2 sm:col-span-1' : ''
                        }`}
                      >
                        <dt
                          className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.62rem] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Icon className="h-3.5 w-3.5" style={{ color: 'var(--theme-accent)' }} />
                          <span>{item.label}</span>
                        </dt>
                        <dd
                          className="mt-1.5 font-[family-name:var(--font-mono)] text-lg font-bold tabular-nums"
                          style={{
                            color:
                              item.value === 'En attente' || item.value === '—'
                                ? 'var(--text-muted)'
                                : 'var(--text-primary)',
                          }}
                        >
                          {item.value === 'En attente' ? '—' : item.value}
                        </dd>
                      </div>
                    );
                  })}
                </dl>

                {summarySentence && (
                  <p
                    className="max-w-2xl text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {summarySentence}
                  </p>
                )}
              </div>

              <div className="flex lg:col-span-4 lg:justify-end">
                <RatingBadge
                  rating={featuredMatch.rating}
                  source={featuredMatch.rating_source ?? 'API-Football'}
                  size="xl"
                />
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm" style={{ color: 'var(--text-muted)' }}>
              Aucune rencontre récente disponible.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
