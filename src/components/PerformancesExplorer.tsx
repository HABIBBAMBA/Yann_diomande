'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Trophy,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  CompetitionCategory,
  FixtureRow,
  PlayerMatchStatsRow,
  SeasonControlStatsRow,
} from '@/types/database';
import { useRealtimeMatchState } from '@/hooks/useRealtimeMatchState';
import { useKitTheme } from '@/components/KitThemeProvider';
import {
  computeAggregates,
  filterMatchesByPeriod,
  getAbidjanDateString,
  getWeekBoundsAbidjan,
  shiftDateDays,
  type PeriodView,
  type YearMode,
} from '@/lib/stats/periods';
import {
  COMPETITION_LABELS,
  formatDateFr,
  formatDateTimeFr,
  formatRatingFr,
} from '@/lib/stats/rating';
import { TeamSwitcher } from './TeamSwitcher';
import { RatingBadge } from './RatingBadge';
import { RatingChart } from './RatingChart';
import { MatchTable } from './MatchTable';

interface PerformancesExplorerProps {
  allMatches: PlayerMatchStatsRow[];
  controlStats?: SeasonControlStatsRow[];
  initialFixtures?: FixtureRow[];
  initialLastSyncAt?: string | null;
  nextFixture: FixtureRow | null;
  initialTeamSlug?: string;
  initialView?: PeriodView;
  lockTeam?: boolean;
}

const VIEW_TABS: Array<{ id: PeriodView; label: string }> = [
  { id: 'matchs', label: 'Match par match' },
  { id: 'recent', label: 'Récent (5)' },
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
  { id: 'annee', label: 'Année' },
];

const COMPETITION_OPTIONS: Array<{ value: CompetitionCategory | 'all'; label: string }> = [
  { value: 'all', label: 'Toutes les compétitions' },
  { value: 'league', label: COMPETITION_LABELS.league },
  { value: 'domestic_cup', label: COMPETITION_LABELS.domestic_cup },
  { value: 'european_cup', label: COMPETITION_LABELS.european_cup },
  { value: 'world_cup', label: COMPETITION_LABELS.world_cup },
  { value: 'afcon', label: COMPETITION_LABELS.afcon },
  { value: 'qualifiers', label: COMPETITION_LABELS.qualifiers },
  { value: 'friendly', label: COMPETITION_LABELS.friendly },
];

function formatDelta(current: number | null, previous: number | null): string | null {
  if (current === null || previous === null) return null;
  const diff = current - previous;
  if (diff === 0) return '= vs mois préc.';
  return `${diff > 0 ? '+' : ''}${diff} vs mois préc.`;
}

function formatKpiDash(value: number | null | undefined, suffix = ''): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  return `${value.toLocaleString('fr-FR')}${suffix}`;
}

export function PerformancesExplorer({
  allMatches,
  controlStats = [],
  initialFixtures = [],
  initialLastSyncAt = null,
  nextFixture,
  initialTeamSlug = 'all',
  initialView = 'matchs',
  lockTeam = false,
}: PerformancesExplorerProps) {
  const { matches: liveMatches, fixtures: liveFixtures, lastSyncAt, connectionState } =
    useRealtimeMatchState({
      initialMatches: allMatches,
      initialFixtures,
      initialLastSyncAt,
    });

  const todayAbidjan = useMemo(() => getAbidjanDateString(), []);

  const [view, setView] = useState<PeriodView>(initialView);
  const { setActiveSlug } = useKitTheme();
  const [teamSlug, setTeamSlug] = useState<string>(initialTeamSlug);

  const handleSelectTeam = (slug: string) => {
    setTeamSlug(slug);
    if (slug !== 'all') setActiveSlug(slug);
  };
  const [competition, setCompetition] = useState<CompetitionCategory | 'all'>('all');
  const [weekAnchor, setWeekAnchor] = useState<string>(todayAbidjan);
  const [month, setMonth] = useState<string>(todayAbidjan.slice(0, 7));
  const [yearMode, setYearMode] = useState<YearMode>('civil');
  const [civilYear, setCivilYear] = useState<string>(todayAbidjan.slice(0, 4));
  const [seasonLabel, setSeasonLabel] = useState<string>('2026-2027');

  const activeNextFixture = useMemo(() => {
    const nowMs = Date.now();
    const upcoming = liveFixtures
      .filter((f) => {
        if (teamSlug !== 'all' && f.team_slug !== teamSlug) return false;
        const kickoffMs = new Date(f.kickoff_at).getTime();
        return f.match_status === 'NS' && Number.isFinite(kickoffMs) && kickoffMs >= nowMs;
      })
      .sort((a, b) => new Date(a.kickoff_at).getTime() - new Date(b.kickoff_at).getTime());
    if (upcoming.length > 0) return upcoming[0];
    if (nextFixture && (teamSlug === 'all' || nextFixture.team_slug === teamSlug)) {
      return nextFixture;
    }
    return null;
  }, [liveFixtures, teamSlug, nextFixture]);

  const availableYears = useMemo(() => {
    const set = new Set<string>([todayAbidjan.slice(0, 4), '2026', '2025']);
    for (const m of liveMatches) set.add(String(m.calendar_year));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [liveMatches, todayAbidjan]);

  const availableSeasons = useMemo(() => {
    const set = new Set<string>(['2026-2027', '2025-2026', '2024-2025']);
    for (const m of liveMatches) set.add(m.season_label);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [liveMatches]);

  const filtered = useMemo(
    () =>
      filterMatchesByPeriod(liveMatches, {
        view,
        teamSlug,
        competition,
        weekAnchor,
        month,
        yearMode,
        yearValue: yearMode === 'civil' ? civilYear : seasonLabel,
      }),
    [liveMatches, view, teamSlug, competition, weekAnchor, month, yearMode, civilYear, seasonLabel]
  );

  const agg = useMemo(() => computeAggregates(filtered.matches), [filtered.matches]);
  const prevAgg = useMemo(
    () => computeAggregates(filtered.comparisonMatches),
    [filtered.comparisonMatches]
  );

  const weekBounds = useMemo(() => getWeekBoundsAbidjan(weekAnchor), [weekAnchor]);

  const kpis: Array<{
    label: string;
    value: string;
    sub?: string | null;
    pending?: boolean;
  }> = [
    {
      label: 'Matchs',
      value: String(agg.matches),
      sub:
        view === 'mois'
          ? `${prevAgg.matches} sur ${filtered.comparisonLabel}`
          : null,
    },
    {
      label: 'Titularisations',
      value: formatKpiDash(agg.starts),
      pending: agg.starts === null,
    },
    {
      label: 'Minutes',
      value: formatKpiDash(agg.minutes, "'"),
      pending: agg.minutes === null,
    },
    {
      label: 'Buts',
      value: formatKpiDash(agg.goals),
      sub: view === 'mois' ? formatDelta(agg.goals, prevAgg.goals) : null,
      pending: agg.goals === null,
    },
    {
      label: 'Passes décisives',
      value: formatKpiDash(agg.assists),
      sub: view === 'mois' ? formatDelta(agg.assists, prevAgg.assists) : null,
      pending: agg.assists === null,
    },
    {
      label: 'Tirs cadrés',
      value: formatKpiDash(agg.shotsOnTarget),
      pending: agg.shotsOnTarget === null,
    },
    {
      label: 'Passes clés',
      value: formatKpiDash(agg.keyPasses),
      pending: agg.keyPasses === null,
    },
    {
      label: 'Dribbles réussis',
      value: formatKpiDash(agg.dribblesSuccess),
      pending: agg.dribblesSuccess === null,
    },
    {
      label: 'Duels gagnés',
      value: formatKpiDash(agg.duelsWon),
      pending: agg.duelsWon === null,
    },
    {
      label: 'Cartons (J / R)',
      value:
        agg.yellowCards !== null || agg.redCards !== null
          ? `${agg.yellowCards ?? 0} / ${agg.redCards ?? 0}`
          : '—',
      pending: agg.yellowCards === null && agg.redCards === null,
    },
    {
      label: 'Note moyenne',
      value:
        agg.averageRating !== null
          ? `${formatRatingFr(agg.averageRating)}/10`
          : '—',
      sub:
        agg.ratedMatches > 0
          ? `sur ${agg.ratedMatches} match(s) noté(s)`
          : null,
      pending: agg.averageRating === null,
    },
  ];

  const availableKpis = kpis.filter((k) => !k.pending);
  const pendingKpis = kpis.filter((k) => k.pending);
  const selectedControl =
    teamSlug !== 'all'
      ? controlStats.find((c) => c.team_slug === teamSlug && c.source_name === 'API-Football') ??
        controlStats.find((c) => c.team_slug === teamSlug) ??
        null
      : null;
  const StatusIcon = connectionState === 'offline' ? WifiOff : Wifi;

  return (
    <div className="space-y-6">
      {/* Bandeau d'état temps réel & synchro API */}
      <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-wider"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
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
          <span style={{ color: 'var(--text-secondary)' }}>
            {lastSyncAt
              ? `Mis à jour : ${formatDateTimeFr(lastSyncAt)}`
              : 'Données vérifiées'}
          </span>
        </div>
      </div>
      {/* Onglets de période (pills glass) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Choisir une période d’analyse"
          className="inline-flex flex-wrap gap-2"
        >
          {VIEW_TABS.map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(tab.id)}
                className="min-h-11 rounded-full border px-3 py-1.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.1em] backdrop-blur-md transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.98] sm:px-4 sm:text-[0.7rem] sm:tracking-[0.12em]"
                style={{
                  backgroundColor: active
                    ? 'rgba(224, 184, 101, 0.18)'
                    : 'rgba(255, 255, 255, 0.04)',
                  borderColor: active
                    ? 'var(--theme-gold)'
                    : 'var(--theme-border)',
                  color: active
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <p
          className="font-[family-name:var(--font-mono)] text-xs tabular-nums"
          style={{ color: 'var(--text-faint)' }}
        >
          {filtered.periodLabel}
        </p>
      </div>

      {/* Filtres contextuels */}
      <div
        className="surface-panel flex flex-col gap-4 rounded-xl p-4"
      >
        {!lockTeam && (
          <div className="space-y-2">
            <span
              className="block text-xs font-medium uppercase tracking-wide"
              style={{ color: 'var(--text-muted)' }}
            >
              Équipe
            </span>
            <TeamSwitcher
              activeSlug={teamSlug}
              onSelect={handleSelectTeam}
              includeAllOption
            />
          </div>
        )}

        <div className="flex flex-wrap items-end gap-4">
          <div className="flex w-full flex-col gap-1.5 sm:w-auto">
            <label
              htmlFor="competition-filter"
              className="text-xs font-medium uppercase tracking-wide"
              style={{ color: 'var(--text-muted)' }}
            >
              Compétition
            </label>
            <select
              id="competition-filter"
              value={competition}
              onChange={(e) =>
                setCompetition(e.target.value as CompetitionCategory | 'all')
              }
              className="min-h-11 w-full rounded-xl border px-3.5 text-sm sm:w-auto"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderColor: 'rgba(255, 255, 255, 0.1)',
                color: 'var(--text-primary)',
              }}
            >
              {COMPETITION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {view === 'semaine' && (
            <div className="flex flex-col gap-1.5">
              <span
                className="text-xs font-medium uppercase tracking-wide"
                style={{ color: 'var(--text-muted)' }}
              >
                Semaine (lundi au dimanche · Africa/Abidjan)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeekAnchor((d) => shiftDateDays(d, -7))}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-md border transition-colors hover:bg-[var(--surface-overlay)]"
                  style={{
                    backgroundColor: 'var(--surface-raised)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                  aria-label="Semaine précédente"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span
                  className="min-w-0 flex-1 rounded-md border px-3 py-2.5 text-center text-xs tabular-nums sm:min-w-48 sm:flex-none sm:text-sm"
                  style={{
                    backgroundColor: 'var(--surface-raised)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {weekBounds.monday} → {weekBounds.sunday}
                </span>
                <button
                  type="button"
                  onClick={() => setWeekAnchor((d) => shiftDateDays(d, 7))}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-md border transition-colors hover:bg-[var(--surface-overlay)]"
                  style={{
                    backgroundColor: 'var(--surface-raised)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                  aria-label="Semaine suivante"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setWeekAnchor(todayAbidjan)}
                  className="min-h-11 w-full rounded-md border px-3 text-xs font-medium transition-colors hover:bg-[var(--surface-overlay)] sm:w-auto"
                  style={{
                    backgroundColor: 'var(--surface-raised)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Cette semaine
                </button>
              </div>
            </div>
          )}

          {view === 'mois' && (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="month-picker"
                className="text-xs font-medium uppercase tracking-wide"
                style={{ color: 'var(--text-muted)' }}
              >
                Mois (comparé au mois précédent)
              </label>
              <input
                id="month-picker"
                type="month"
                value={month}
                onChange={(e) => e.target.value && setMonth(e.target.value)}
                className="min-h-10 rounded-md border px-3 text-sm tabular-nums"
                style={{
                  backgroundColor: 'var(--surface-raised)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          )}

          {view === 'annee' && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1.5">
                <span
                  className="text-xs font-medium uppercase tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Mode
                </span>
                <div
                  className="inline-flex rounded-md border p-0.5"
                  style={{
                    backgroundColor: 'var(--surface-raised)',
                    borderColor: 'var(--border-default)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setYearMode('civil')}
                    className="rounded px-3 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor:
                        yearMode === 'civil'
                          ? 'var(--surface-overlay)'
                          : 'transparent',
                      color:
                        yearMode === 'civil'
                          ? 'var(--text-primary)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    Année civile
                  </button>
                  <button
                    type="button"
                    onClick={() => setYearMode('season')}
                    className="rounded px-3 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor:
                        yearMode === 'season'
                          ? 'var(--surface-overlay)'
                          : 'transparent',
                      color:
                        yearMode === 'season'
                          ? 'var(--text-primary)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    Saison sportive
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="year-select"
                  className="text-xs font-medium uppercase tracking-wide"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {yearMode === 'civil' ? 'Année' : 'Saison'}
                </label>
                {yearMode === 'civil' ? (
                  <select
                    id="year-select"
                    value={civilYear}
                    onChange={(e) => setCivilYear(e.target.value)}
                    className="min-h-10 rounded-md border px-3 text-sm tabular-nums"
                    style={{
                      backgroundColor: 'var(--surface-raised)',
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {availableYears.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    id="year-select"
                    value={seasonLabel}
                    onChange={(e) => setSeasonLabel(e.target.value)}
                    className="min-h-10 rounded-md border px-3 text-sm tabular-nums"
                    style={{
                      backgroundColor: 'var(--surface-raised)',
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {availableSeasons.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bilan global vérifié de l'équipe sélectionnée */}
      {selectedControl && (
        <div className="surface-card rounded-[var(--radius-xl)] px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.14em]"
              style={{ color: 'var(--theme-gold)' }}
            >
              Bilan global · {selectedControl.team_name} ({selectedControl.period_label})
            </p>
            <span className="text-[0.7rem]" style={{ color: 'var(--text-faint)' }}>
              {selectedControl.source_name}
            </span>
          </div>
          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3 tabular-nums">
            {selectedControl.matches !== null && (
              <div>
                <dt className="text-[0.7rem] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Matchs
                </dt>
                <dd className="font-[family-name:var(--font-mono)] text-2xl font-bold sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                  {selectedControl.matches.toLocaleString('fr-FR')}
                </dd>
              </div>
            )}
            {selectedControl.goals !== null && (
              <div>
                <dt className="text-[0.7rem] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Buts
                </dt>
                <dd className="font-[family-name:var(--font-mono)] text-2xl font-bold sm:text-3xl" style={{ color: 'var(--theme-gold)' }}>
                  {selectedControl.goals.toLocaleString('fr-FR')}
                </dd>
              </div>
            )}
            {selectedControl.assists !== null && (
              <div>
                <dt className="text-[0.7rem] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Passes déc.
                </dt>
                <dd className="font-[family-name:var(--font-mono)] text-2xl font-bold sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                  {selectedControl.assists.toLocaleString('fr-FR')}
                </dd>
              </div>
            )}
            {selectedControl.minutes_played !== null && (
              <div>
                <dt className="text-[0.7rem] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Minutes
                </dt>
                <dd className="font-[family-name:var(--font-mono)] text-2xl font-bold sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                  {selectedControl.minutes_played.toLocaleString('fr-FR')}&apos;
                </dd>
              </div>
            )}
            {selectedControl.average_rating !== null && (
              <div>
                <dt className="text-[0.7rem] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Note moy.
                </dt>
                <dd className="font-[family-name:var(--font-mono)] text-2xl font-bold sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                  {formatRatingFr(selectedControl.average_rating)}/10
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Grille KPI épurée (affiche uniquement les indicateurs disponibles) */}
      <div className="space-y-3">
        <div
          className={
            availableKpis.length <= 2
              ? 'grid grid-cols-2 gap-3'
              : availableKpis.length === 3
                ? 'grid grid-cols-2 gap-3 sm:grid-cols-3'
                : 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'
          }
        >
          {availableKpis.map((item) => (
            <div
              key={item.label}
              className="surface-card rounded-[var(--radius-md)] p-4"
            >
              <p
                className="font-[family-name:var(--font-mono)] text-[0.65rem] font-medium uppercase tracking-[0.12em]"
                style={{ color: 'var(--text-muted)' }}
              >
                {item.label}
              </p>
              <p
                className="mt-1.5 font-[family-name:var(--font-mono)] text-2xl font-semibold tabular-nums sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {item.value}
              </p>
              {item.sub && (
                <p
                  className="mt-1 text-xs tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {item.sub}
                </p>
              )}
            </div>
          ))}
        </div>

        {pendingKpis.length > 0 && (
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Statistiques avancées non publiées pour ces matchs :{' '}
            {pendingKpis.map((k) => k.label.toLowerCase()).join(', ')}.
          </p>
        )}
      </div>

      {/* Courbe des notes + Meilleur match de la période */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RatingChart
            points={agg.ratingSeries}
            accentColor="var(--theme-gold)"
          />
        </div>

        <div className="surface-card flex flex-col justify-between rounded-xl p-5">
          <div>
            <div className="flex items-center gap-2">
              <Trophy
                className="h-4 w-4"
                strokeWidth={1.75}
                style={{ color: 'var(--theme-gold)' }}
              />
              <h3
                className="text-sm font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Meilleur match de la période
              </h3>
            </div>

            {agg.bestMatch ? (
              <div className="mt-4 space-y-2.5">
                <p
                  className="text-xs tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {formatDateFr(agg.bestMatch.match_date)} ·{' '}
                  {COMPETITION_LABELS[agg.bestMatch.competition_category]}
                </p>
                <div className="flex items-center justify-between gap-3">
                  <p
                    className="text-lg font-semibold leading-snug"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {agg.bestMatch.home_away === 'away'
                      ? `${agg.bestMatch.opponent_name} - ${agg.bestMatch.team_name}`
                      : `${agg.bestMatch.team_name} - ${agg.bestMatch.opponent_name}`}
                  </p>
                  {agg.bestMatch.score_display && (
                    <span
                      className="shrink-0 rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.08)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {agg.bestMatch.score_display}
                    </span>
                  )}
                </div>
                {agg.bestMatch.summary_fr && (
                  <p
                    className="line-clamp-2 text-xs leading-relaxed"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {agg.bestMatch.summary_fr}
                  </p>
                )}
              </div>
            ) : (
              <p
                className="mt-4 text-sm"
                style={{ color: 'var(--text-muted)' }}
              >
                Aucun match détaillé sur cette période.
              </p>
            )}
          </div>

          {agg.bestMatch && (agg.bestMatch.goals !== null || typeof agg.bestMatch.rating === 'number') && (
            <div className="mt-4 flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <span
                className="font-[family-name:var(--font-mono)] text-xs font-medium tabular-nums"
                style={{ color: 'var(--theme-gold)' }}
              >
                {agg.bestMatch.goals !== null
                  ? `${agg.bestMatch.goals} ${agg.bestMatch.goals > 1 ? 'buts' : 'but'}`
                  : ''}
              </span>
              {typeof agg.bestMatch.rating === 'number' && (
                <RatingBadge
                  rating={agg.bestMatch.rating}
                  source={agg.bestMatch.rating_source}
                  size="sm"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tableau des matchs */}
      <MatchTable
        matches={filtered.matches}
        emptyMessage="Aucun match"
        nextFixture={activeNextFixture}
      />
    </div>
  );
}
