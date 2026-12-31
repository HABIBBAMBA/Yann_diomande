'use client';

import { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Send,
  Shield,
  Star,
  Target,
  Trophy,
  UserCheck,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { getKitBySlug, KITS } from '@/config/kits.config';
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
  { id: 'matchs', label: 'Tout' },
  { id: 'recent', label: '5 derniers' },
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
  { id: 'annee', label: 'Année' },
];

const COMPETITION_OPTIONS: Array<{ value: CompetitionCategory | 'all'; label: string }> = [
  { value: 'all', label: 'Toutes compétitions' },
  { value: 'league', label: COMPETITION_LABELS.league },
  { value: 'domestic_cup', label: COMPETITION_LABELS.domestic_cup },
  { value: 'european_cup', label: COMPETITION_LABELS.european_cup },
  { value: 'world_cup', label: COMPETITION_LABELS.world_cup },
  { value: 'afcon', label: COMPETITION_LABELS.afcon },
  { value: 'qualifiers', label: COMPETITION_LABELS.qualifiers },
  { value: 'friendly', label: COMPETITION_LABELS.friendly },
];

const ORDERED_TEAM_SLUGS = ['real-madrid', 'cote-divoire', 'rb-leipzig', 'leganes'] as const;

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

  // Repère les équipes ayant déjà des notes publiées pour proposer un raccourci utile
  const ratedTeamFallback = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of liveMatches) {
      if (typeof m.rating === 'number') {
        counts.set(m.team_slug, (counts.get(m.team_slug) ?? 0) + 1);
      }
    }
    const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0];
    if (!top) return null;
    const kit = getKitBySlug(top[0]);
    return { slug: top[0], name: kit.teamName, count: top[1] };
  }, [liveMatches]);

  // Résumé global par équipe (strictement calculé depuis Supabase controlStats)
  const teamSummaries = useMemo(() => {
    return ORDERED_TEAM_SLUGS.map((slug) => {
      const kit = KITS.find((k) => k.slug === slug)!;
      const list = controlStats.filter((c) => c.team_slug === slug);
      const ctrl = list.find((c) => c.source_name === 'API-Football') ?? list[0] ?? null;
      return { slug, kit, ctrl };
    });
  }, [controlStats]);

  // Totaux de l'en-tête principal (carrière globale si "all", sinon équipe choisie)
  const heroStats = useMemo(() => {
    if (teamSlug === 'all') {
      const matchesSum = teamSummaries.reduce(
        (acc, t) => (typeof t.ctrl?.matches === 'number' ? acc + t.ctrl.matches : acc),
        0
      );
      const goalsSum = teamSummaries.reduce(
        (acc, t) => (typeof t.ctrl?.goals === 'number' ? acc + t.ctrl.goals : acc),
        0
      );
      const assistsSum = teamSummaries.reduce(
        (acc, t) => (typeof t.ctrl?.assists === 'number' ? acc + t.ctrl.assists : acc),
        0
      );
      const hasAny = teamSummaries.some((t) => typeof t.ctrl?.matches === 'number');
      return {
        label: 'Toutes ses équipes',
        sublabel: 'Clubs + Sélection · depuis 2025',
        matches: hasAny ? matchesSum : null,
        goals: hasAny ? goalsSum : null,
        assists: hasAny ? assistsSum : null,
        avgRating: agg.averageRating,
        ratingCount: agg.ratedMatches,
        source: 'Foot Mercato · FotMob · API-Football',
        isLight: false,
        bg: '#082E22',
        panelBg: '#F77F00',
        fg: '#F4F1EA',
        muted: '#A9BFB4',
        border: '#165842',
        accent: '#F77F00',
        logoUrl: null as string | null,
        imageUrl: '/images/kits/real-madrid.png' as string | null,
      };
    }

    const found = teamSummaries.find((t) => t.slug === teamSlug);
    const kit = found?.kit ?? getKitBySlug(teamSlug);
    const ctrl = found?.ctrl ?? null;
    const isLight = kit.pageTheme.mode === 'light';
    return {
      label: kit.teamName,
      sublabel: ctrl?.period_label ?? kit.periodLabel,
      matches: ctrl?.matches ?? null,
      goals: ctrl?.goals ?? null,
      assists: ctrl?.assists ?? null,
      avgRating: ctrl?.average_rating ?? agg.averageRating,
      ratingCount: agg.ratedMatches,
      source: ctrl?.source_name ?? 'Données en attente',
      isLight,
      bg: isLight ? '#F4F1EA' : '#082E22',
      panelBg: isLight ? '#E7E1D3' : '#F77F00',
      fg: isLight ? '#0B0D11' : '#F4F1EA',
      muted: isLight ? '#595348' : '#A9BFB4',
      border: isLight ? '#DCD4C4' : '#165842',
      accent: isLight ? '#8F6512' : '#F77F00',
      logoUrl: kit.logoUrl,
      imageUrl: kit.imageUrl,
    };
  }, [teamSlug, teamSummaries, agg.averageRating, agg.ratedMatches]);

  // Indicateurs détaillés issus uniquement des lignes de matchs filtrées
  const detailedKpis = [
    { label: 'Titulaire', icon: UserCheck, value: formatKpiDash(agg.starts), pending: agg.starts === null },
    { label: 'Minutes', icon: Clock, value: formatKpiDash(agg.minutes, "'"), pending: agg.minutes === null },
    {
      label: 'Buts',
      icon: CircleDot,
      value: formatKpiDash(agg.goals),
      sub: view === 'mois' ? formatDelta(agg.goals, prevAgg.goals) : null,
      pending: agg.goals === null,
    },
    {
      label: 'Passes',
      icon: Send,
      value: formatKpiDash(agg.assists),
      sub: view === 'mois' ? formatDelta(agg.assists, prevAgg.assists) : null,
      pending: agg.assists === null,
    },
    { label: 'Tirs cadrés', icon: Target, value: formatKpiDash(agg.shotsOnTarget), pending: agg.shotsOnTarget === null },
    { label: 'Passes clés', icon: Send, value: formatKpiDash(agg.keyPasses), pending: agg.keyPasses === null },
    { label: 'Dribbles', icon: Zap, value: formatKpiDash(agg.dribblesSuccess), pending: agg.dribblesSuccess === null },
    { label: 'Duels gagnés', icon: Shield, value: formatKpiDash(agg.duelsWon), pending: agg.duelsWon === null },
  ].filter((k) => !k.pending);

  const StatusIcon = connectionState === 'offline' ? WifiOff : Wifi;

  return (
    <div className="space-y-6">
      {/* 1. CARTE BILAN HERO BICOLORE + COMPARATIF DES 4 ÉQUIPES */}
      <section
        aria-label="Résumé statistique"
        className="overflow-hidden rounded-[var(--radius-xl)] border"
        style={{
          backgroundColor: heroStats.bg,
          borderColor: heroStats.border,
          color: heroStats.fg,
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="grid sm:grid-cols-12">
          {/* Panneau visuel gauche (logo / silhouette) */}
          <div
            className="relative flex h-44 items-end justify-center overflow-hidden pt-4 sm:col-span-4 sm:h-auto sm:min-h-[240px] lg:col-span-3"
            style={{ backgroundColor: heroStats.panelBg }}
          >
            {heroStats.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={heroStats.logoUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[72%] w-auto -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.16]"
              />
            )}
            {heroStats.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={heroStats.imageUrl}
                alt={`Yann Diomandé — ${heroStats.label}`}
                className="relative z-10 h-full max-h-[230px] w-auto select-none object-contain object-bottom"
              />
            )}
          </div>

          {/* Panneau chiffres clés droit */}
          <div className="flex flex-col justify-between gap-6 p-5 sm:col-span-8 sm:p-7 lg:col-span-9">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p
                  className="font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: heroStats.accent }}
                >
                  {heroStats.sublabel}
                </p>
                <h2 className="font-display mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {heroStats.label}
                </h2>
              </div>

              <span
                className="inline-flex items-center gap-1.5 text-[0.68rem] font-medium"
                style={{ color: heroStats.muted }}
              >
                <StatusIcon
                  className="h-3.5 w-3.5"
                  style={{
                    color:
                      connectionState === 'connected'
                        ? heroStats.isLight
                          ? '#085D3A'
                          : '#3FE095'
                        : heroStats.accent,
                  }}
                />
                <span>
                  {lastSyncAt ? `Mis à jour · ${formatDateTimeFr(lastSyncAt)}` : 'À jour'}
                </span>
              </span>
            </div>

            {/* 4 grands compteurs avec icônes immédiates */}
            <dl
              className="grid grid-cols-2 gap-4 border-t pt-5 tabular-nums sm:grid-cols-4"
              style={{ borderColor: heroStats.isLight ? 'rgba(11,13,17,0.12)' : 'rgba(244,241,234,0.14)' }}
            >
              {[
                { label: 'Matchs', value: formatKpiDash(heroStats.matches), icon: Calendar, highlight: false },
                { label: 'Buts', value: formatKpiDash(heroStats.goals), icon: CircleDot, highlight: true },
                { label: 'Passes', value: formatKpiDash(heroStats.assists), icon: Send, highlight: false },
                {
                  label: 'Note moy.',
                  value:
                    typeof heroStats.avgRating === 'number'
                      ? `${formatRatingFr(heroStats.avgRating)}/10`
                      : '—',
                  icon: Star,
                  highlight: typeof heroStats.avgRating === 'number',
                },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label}>
                    <dt
                      className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.64rem] font-semibold uppercase tracking-[0.12em]"
                      style={{ color: heroStats.muted }}
                    >
                      <Icon className="h-3.5 w-3.5" style={{ color: heroStats.accent }} />
                      <span>{s.label}</span>
                    </dt>
                    <dd
                      className="font-display mt-1 text-3xl font-extrabold leading-none sm:text-4xl"
                      style={{ color: s.highlight ? heroStats.accent : heroStats.fg }}
                    >
                      {s.value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>

        {/* Barre comparative des 4 équipes + bouton "Toutes" */}
        {!lockTeam && (
          <div
            role="tablist"
            aria-label="Choisir une équipe"
            className="flex flex-nowrap gap-2 overflow-x-auto overscroll-x-contain border-t p-3 [scrollbar-width:none] sm:grid sm:grid-cols-5 sm:overflow-visible [&::-webkit-scrollbar]:hidden"
            style={{
              backgroundColor: heroStats.isLight ? '#E7E1D3' : '#051F17',
              borderColor: heroStats.border,
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={teamSlug === 'all'}
              onClick={() => handleSelectTeam('all')}
              className="press-scale flex min-h-14 shrink-0 flex-col justify-center rounded-xl border px-3.5 py-2 text-left transition-colors"
              style={{
                backgroundColor:
                  teamSlug === 'all' ? '#F77F00' : heroStats.isLight ? '#F4F1EA' : '#082E22',
                borderColor:
                  teamSlug === 'all' ? '#F77F00' : heroStats.border,
                color:
                  teamSlug === 'all' ? '#082E22' : heroStats.fg,
              }}
            >
              <span className="text-xs font-bold leading-tight">Toutes</span>
              <span
                className="mt-0.5 font-[family-name:var(--font-mono)] text-[0.65rem] tabular-nums opacity-80"
              >
                Vue globale
              </span>
            </button>

            {teamSummaries.map(({ slug, kit, ctrl }) => {
              const active = teamSlug === slug;
              return (
                <button
                  key={slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectTeam(slug)}
                  className="press-scale flex min-h-14 shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors"
                  style={{
                    backgroundColor: active
                      ? slug === 'cote-divoire'
                        ? '#F77F00'
                        : '#082E22'
                      : heroStats.isLight
                        ? '#F4F1EA'
                        : '#082E22',
                    borderColor: active
                      ? slug === 'cote-divoire'
                        ? '#F77F00'
                        : '#E6B84C'
                      : heroStats.border,
                    color: active
                      ? slug === 'cote-divoire'
                        ? '#082E22'
                        : '#F4F1EA'
                      : heroStats.fg,
                  }}
                >
                  {kit.logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={kit.logoUrl}
                      alt=""
                      aria-hidden="true"
                      className="h-6 w-6 shrink-0 object-contain"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold leading-tight">
                      {kit.teamName}
                    </p>
                    <p className="mt-0.5 whitespace-nowrap font-[family-name:var(--font-mono)] text-[0.62rem] tabular-nums opacity-80">
                      {ctrl?.matches ?? '—'} M · {ctrl?.goals ?? '—'} B · {ctrl?.assists ?? '—'} P
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. BARRE DE FILTRES COMPACTE (1 seule ligne propre) */}
      <div className="surface-panel flex flex-col gap-3 rounded-[var(--radius-lg)] p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Choisir une période d’analyse"
            className="flex flex-wrap items-center gap-1.5"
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
                  className="press-scale min-h-10 rounded-full border px-3.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'var(--theme-chip-active-bg)'
                      : 'var(--theme-surface-card)',
                    borderColor: active
                      ? 'var(--theme-chip-active-bg)'
                      : 'var(--theme-border)',
                    color: active
                      ? 'var(--theme-chip-active-fg)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <label htmlFor="competition-filter" className="sr-only">
              Compétition
            </label>
            <select
              id="competition-filter"
              value={competition}
              onChange={(e) =>
                setCompetition(e.target.value as CompetitionCategory | 'all')
              }
              className="min-h-10 w-full rounded-full border px-4 text-xs font-semibold sm:w-auto"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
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
        </div>

        {/* Sélecteur contextuel compact quand Semaine / Mois / Année est actif */}
        {view === 'semaine' && (
          <div
            className="flex flex-wrap items-center gap-2 border-t pt-3"
            style={{ borderColor: 'var(--theme-border)' }}
          >
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => shiftDateDays(d, -7))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors hover:bg-[var(--theme-chip-bg)]"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-primary)',
              }}
              aria-label="Semaine précédente"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span
              className="rounded-full border px-4 py-2 text-xs font-medium tabular-nums"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-primary)',
              }}
            >
              {weekBounds.monday} → {weekBounds.sunday}
            </span>
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => shiftDateDays(d, 7))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors hover:bg-[var(--theme-chip-bg)]"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-primary)',
              }}
              aria-label="Semaine suivante"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekAnchor(todayAbidjan)}
              className="min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors hover:bg-[var(--theme-chip-bg)]"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-secondary)',
              }}
            >
              Cette semaine
            </button>
          </div>
        )}

        {view === 'mois' && (
          <div
            className="flex flex-wrap items-center gap-3 border-t pt-3"
            style={{ borderColor: 'var(--theme-border)' }}
          >
            <label
              htmlFor="month-picker"
              className="text-xs font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              Mois :
            </label>
            <input
              id="month-picker"
              type="month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              className="min-h-10 rounded-full border px-4 text-xs font-semibold tabular-nums"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        )}

        {view === 'annee' && (
          <div
            className="flex flex-wrap items-center gap-3 border-t pt-3"
            style={{ borderColor: 'var(--theme-border)' }}
          >
            <div
              className="inline-flex rounded-full border p-0.5"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <button
                type="button"
                onClick={() => setYearMode('civil')}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor:
                    yearMode === 'civil' ? 'var(--theme-chip-active-bg)' : 'transparent',
                  color:
                    yearMode === 'civil' ? 'var(--theme-chip-active-fg)' : 'var(--text-secondary)',
                }}
              >
                Année civile
              </button>
              <button
                type="button"
                onClick={() => setYearMode('season')}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor:
                    yearMode === 'season' ? 'var(--theme-chip-active-bg)' : 'transparent',
                  color:
                    yearMode === 'season' ? 'var(--theme-chip-active-fg)' : 'var(--text-secondary)',
                }}
              >
                Saison sportive
              </button>
            </div>

            {yearMode === 'civil' ? (
              <select
                aria-label="Choisir l’année"
                value={civilYear}
                onChange={(e) => setCivilYear(e.target.value)}
                className="min-h-10 rounded-full border px-4 text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: 'var(--theme-surface-card)',
                  borderColor: 'var(--theme-border)',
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
                aria-label="Choisir la saison"
                value={seasonLabel}
                onChange={(e) => setSeasonLabel(e.target.value)}
                className="min-h-10 rounded-full border px-4 text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: 'var(--theme-surface-card)',
                  borderColor: 'var(--theme-border)',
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
        )}
      </div>

      {/* 3. COURBE DES NOTES INTERACTIVE + MEILLEUR MATCH */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RatingChart
            points={agg.ratingSeries}
            accentColor="#F77F00"
            emptyActionLabel={
              ratedTeamFallback && teamSlug !== ratedTeamFallback.slug
                ? `Voir les ${ratedTeamFallback.count} matchs notés (${ratedTeamFallback.name})`
                : undefined
            }
            onEmptyAction={
              ratedTeamFallback && teamSlug !== ratedTeamFallback.slug
                ? () => {
                    handleSelectTeam(ratedTeamFallback.slug);
                    setView('matchs');
                    setCompetition('all');
                  }
                : undefined
            }
          />
        </div>

        {/* Carte Meilleur match (émeraude profond + orange vif) */}
        <div
          className="flex flex-col justify-between rounded-[var(--radius-xl)] border p-5 sm:p-6"
          style={{
            backgroundColor: '#082E22',
            borderColor: '#165842',
            color: '#F4F1EA',
          }}
        >
          <div>
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: '#F77F00', color: '#082E22' }}
              >
                <Trophy className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <h3 className="font-display text-lg font-bold">Meilleur match</h3>
            </div>

            {agg.bestMatch ? (
              <div className="mt-5 space-y-3">
                <p
                  className="font-[family-name:var(--font-mono)] text-[0.68rem] uppercase tracking-[0.1em] tabular-nums"
                  style={{ color: '#A9BFB4' }}
                >
                  {formatDateFr(agg.bestMatch.match_date)} ·{' '}
                  {COMPETITION_LABELS[agg.bestMatch.competition_category]}
                </p>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display text-2xl font-bold leading-tight">
                    {agg.bestMatch.home_away === 'away'
                      ? `${agg.bestMatch.opponent_name} - ${agg.bestMatch.team_name}`
                      : `${agg.bestMatch.team_name} - ${agg.bestMatch.opponent_name}`}
                  </p>
                  {agg.bestMatch.score_display && (
                    <span
                      className="shrink-0 rounded-lg px-2.5 py-1 font-[family-name:var(--font-mono)] text-sm font-bold tabular-nums"
                      style={{
                        backgroundColor: '#051F17',
                        color: '#F4F1EA',
                        border: '1px solid #165842',
                      }}
                    >
                      {agg.bestMatch.score_display}
                    </span>
                  )}
                </div>
                {agg.bestMatch.summary_fr && (
                  <p
                    className="line-clamp-2 text-xs leading-relaxed"
                    style={{ color: '#D8E2DC' }}
                  >
                    {agg.bestMatch.summary_fr}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-5 text-sm" style={{ color: '#A9BFB4' }}>
                Aucun match sur cette période.
              </p>
            )}
          </div>

          {agg.bestMatch && (agg.bestMatch.goals !== null || typeof agg.bestMatch.rating === 'number') && (
            <div
              className="mt-5 flex items-center justify-between border-t pt-4"
              style={{ borderColor: '#165842' }}
            >
              <div className="flex items-center gap-3 font-[family-name:var(--font-mono)] text-xs font-bold tabular-nums">
                {typeof agg.bestMatch.goals === 'number' && agg.bestMatch.goals > 0 && (
                  <span style={{ color: '#F77F00' }}>
                    {agg.bestMatch.goals} {agg.bestMatch.goals > 1 ? 'buts' : 'but'}
                  </span>
                )}
                {typeof agg.bestMatch.assists === 'number' && agg.bestMatch.assists > 0 && (
                  <span style={{ color: '#E6B84C' }}>
                    {agg.bestMatch.assists} {agg.bestMatch.assists > 1 ? 'passes' : 'passe'}
                  </span>
                )}
              </div>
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

      {/* 4. INDICATEURS DÉTAILLÉS (avec icônes — uniquement si des stats avancées existent) */}
      {detailedKpis.length > 0 && (
        <section aria-label="Détail des matchs filtrés" className="space-y-3">
          <p
            className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--text-muted)' }}
          >
            Détail sur {agg.matches} match{agg.matches > 1 ? 's' : ''} enregistré{agg.matches > 1 ? 's' : ''}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {detailedKpis.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="surface-card flex flex-col justify-between rounded-[var(--radius-lg)] p-4"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: 'var(--theme-chip-bg)',
                        color: 'var(--theme-accent)',
                      }}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <p
                      className="text-xs font-semibold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.label}
                    </p>
                  </div>
                  <p
                    className="font-display mt-3 text-3xl font-extrabold tabular-nums"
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
              );
            })}
          </div>
        </section>
      )}

      {/* 5. TABLEAU DES MATCHS */}
      <MatchTable
        matches={filtered.matches}
        emptyMessage="Aucun match sur cette période"
        nextFixture={activeNextFixture}
      />
    </div>
  );
}
