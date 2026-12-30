'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { getKitBySlug, KITS } from '@/config/kits.config';
import type { PlayerMatchStatsRow, SeasonControlStatsRow } from '@/types/database';
import { computeAggregates } from '@/lib/stats/periods';
import { formatDateFr, formatRatingFr } from '@/lib/stats/rating';
import { useKitTheme } from '@/components/KitThemeProvider';
import { AnimatedKitShowcase } from '@/components/AnimatedKitShowcase';
import { AnimatedCounter } from './AnimatedCounter';
import { RatingBadge } from '@/components/ui/RatingBadge';
import { Button } from '@/components/ui/Button';

interface VestiaireExperienceProps {
  initialSlug?: string;
  controlStats: SeasonControlStatsRow[];
  matches: PlayerMatchStatsRow[];
}

/**
 * Le Vestiaire interactif :
 * - Cartes-objets .card-shine-host, cadre doré lumineux et badge « PORTÉ ACTUELLEMENT »
 * - Grille 2×2 avec filets séparateurs pour les compteurs animés
 * - Changement de thème instantané + vague lumineuse (KitThemeProvider) + URL replaceState
 */
export function VestiaireExperience({
  initialSlug = 'real-madrid',
  controlStats,
  matches,
}: VestiaireExperienceProps) {
  const { setActiveSlug } = useKitTheme();
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const kit = getKitBySlug(selectedSlug);

  useEffect(() => {
    setActiveSlug(selectedSlug);
  }, [selectedSlug, setActiveSlug]);

  const handleSelectKit = (slug: string) => {
    setSelectedSlug(slug);
    setActiveSlug(slug);
    const nextUrl = slug === 'cote-divoire' ? '/selection' : `/club/${slug}`;
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', nextUrl);
    }
  };

  const control = useMemo(() => {
    const list = controlStats.filter((c) => c.team_slug === selectedSlug);
    return list.find((c) => c.source_name === 'API-Football') ?? list[0] ?? null;
  }, [controlStats, selectedSlug]);

  const teamMatches = useMemo(
    () => matches.filter((m) => m.team_slug === selectedSlug),
    [matches, selectedSlug]
  );

  const agg = useMemo(() => computeAggregates(teamMatches), [teamMatches]);
  const highlights = useMemo(
    () => teamMatches.filter((m) => m.highlight_note),
    [teamMatches]
  );

  const orderedKits = [
    KITS.find((k) => k.slug === 'real-madrid')!,
    KITS.find((k) => k.slug === 'cote-divoire')!,
    KITS.find((k) => k.slug === 'rb-leipzig')!,
    KITS.find((k) => k.slug === 'leganes')!,
  ].filter(Boolean);

  return (
    <div className="space-y-8">
      {/* 4 cartes-objets maillots avec reflet lumineux balayant */}
      <div
        role="tablist"
        aria-label="Maillots du vestiaire"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {orderedKits.map((item) => {
          const active = item.slug === selectedSlug;
          return (
            <button
              key={item.slug}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectKit(item.slug)}
              className="card-shine-host group surface-card flex flex-col items-center gap-3 rounded-[var(--radius-xl)] p-4 text-center transition-[transform,border-color,background-color] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 active:scale-[0.98]"
              style={{
                backgroundColor: active
                  ? item.pageTheme.surfaceRaised
                  : 'var(--theme-surface-card)',
                borderColor: active
                  ? 'var(--theme-gold)'
                  : 'var(--theme-border)',
                boxShadow: active
                  ? 'var(--glow-gold), var(--shadow-card)'
                  : 'var(--shadow-card)',
              }}
            >
              <div className="relative flex h-28 w-full flex-col items-center justify-end sm:h-40">
                {active && (
                  <span
                    className="absolute left-1/2 top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 font-[family-name:var(--font-mono)] text-[0.55rem] font-semibold uppercase tracking-[0.12em] sm:px-2.5 sm:text-[0.58rem]"
                    style={{
                      backgroundColor: 'rgba(10, 12, 18, 0.86)',
                      borderColor: 'var(--theme-gold)',
                      color: 'var(--theme-gold)',
                    }}
                  >
                    <span className="sm:hidden">Porté</span>
                    <span className="hidden sm:inline">Porté actuellement</span>
                  </span>
                )}
                {item.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={`Yann Diomandé — ${item.teamName}`}
                    className="h-full w-auto max-w-full object-contain object-bottom transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                )}
              </div>
              <div className="space-y-0.5">
                <p
                  className="font-display text-lg font-medium leading-tight"
                  style={{ color: active ? 'var(--theme-gold)' : 'var(--text-primary)' }}
                >
                  {item.teamName}
                </p>
                <p
                  className="font-[family-name:var(--font-mono)] text-[0.65rem] uppercase tracking-[0.14em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {item.shirtNumber !== null ? `N°${item.shirtNumber}` : 'N° via API'}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Grille principale : image HD plein cadre + stats animées en 2x2 à filets */}
      <div className="grid items-start gap-10 lg:grid-cols-12">
        <div className="mx-auto w-full max-w-[480px] lg:col-span-6 lg:max-w-[520px]">
          <AnimatedKitShowcase
            kit={kit}
            onSelectKit={handleSelectKit}
            showControls
            showSwatches={false}
            heightClass="aspect-[3/4]"
          />
        </div>

        <div className="flex flex-col justify-between gap-4 lg:col-span-6">
          <div className="surface-card relative space-y-6 overflow-hidden rounded-[var(--radius-xl)] p-6 sm:p-8">
            {kit.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`vestiaire-logo-${kit.slug}`}
                src={kit.logoUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 top-6 h-44 w-44 select-none object-contain opacity-[0.10]"
              />
            )}

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p
                  className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[var(--tracking-mono)]"
                  style={{ color: 'var(--theme-gold)' }}
                >
                  {kit.type === 'national' ? 'Sélection nationale' : 'Club'} ·{' '}
                  {kit.shirtNumber !== null ? `N°${kit.shirtNumber}` : 'N° via API'}
                </p>
                <h2 className="font-display mt-1 text-4xl font-medium tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  {kit.teamName}
                </h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Période : {control?.period_label ?? kit.periodLabel} · Source :{' '}
                  {control?.source_name ?? 'En attente'}
                </p>
              </div>
            </div>

            <div className="rule-gold" aria-hidden="true" />

            {/* Grille 2×2 avec filets séparateurs */}
            <div
              className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-[var(--radius-md)] border"
              style={{
                borderColor: 'rgba(255, 255, 255, 0.08)',
              }}
            >
              <div className="p-3.5 sm:p-5" style={{ borderColor: 'rgba(255, 255, 255, 0.08)' }}>
                <p className="font-[family-name:var(--font-mono)] text-[0.6rem] uppercase tracking-[0.12em] sm:text-[0.65rem] sm:tracking-[0.16em]" style={{ color: 'var(--text-faint)' }}>
                  Matchs
                </p>
                <p className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                  <AnimatedCounter
                    value={control?.matches ?? (teamMatches.length > 0 ? agg.matches : null)}
                  />
                </p>
              </div>
              <div className="p-3.5 sm:p-5" style={{ borderColor: 'rgba(255, 255, 255, 0.08)' }}>
                <p className="font-[family-name:var(--font-mono)] text-[0.6rem] uppercase tracking-[0.12em] sm:text-[0.65rem] sm:tracking-[0.16em]" style={{ color: 'var(--text-faint)' }}>
                  Buts
                </p>
                <p className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums sm:text-3xl" style={{ color: 'var(--theme-gold)' }}>
                  <AnimatedCounter value={control?.goals ?? agg.goals} />
                </p>
              </div>
              <div className="p-3.5 sm:p-5" style={{ borderColor: 'rgba(255, 255, 255, 0.08)' }}>
                <p className="font-[family-name:var(--font-mono)] text-[0.6rem] uppercase tracking-[0.12em] sm:text-[0.65rem] sm:tracking-[0.16em]" style={{ color: 'var(--text-faint)' }}>
                  Passes déc.
                </p>
                <p className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                  <AnimatedCounter value={control?.assists ?? agg.assists} />
                </p>
              </div>
              <div className="p-3.5 sm:p-5" style={{ borderColor: 'rgba(255, 255, 255, 0.08)' }}>
                <p className="font-[family-name:var(--font-mono)] text-[0.6rem] uppercase tracking-[0.12em] sm:text-[0.65rem] sm:tracking-[0.16em]" style={{ color: 'var(--text-faint)' }}>
                  Note moy.
                </p>
                <p className="mt-2 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums sm:text-2xl" style={{ color: 'var(--text-primary)' }}>
                  {agg.averageRating !== null ? formatRatingFr(agg.averageRating) : 'En attente'}
                </p>
              </div>
            </div>

            {highlights.length > 0 && (
              <div
                className="space-y-3 border-t pt-5"
                style={{ borderColor: 'var(--theme-border)' }}
              >
                <p
                  className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[var(--tracking-mono)]"
                  style={{ color: 'var(--text-faint)' }}
                >
                  Moments clés
                </p>
                <ul className="space-y-3">
                  {highlights.slice(0, 3).map((m) => (
                    <li
                      key={m.id}
                      className="flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {m.highlight_note}
                        </p>
                        <p className="mt-0.5 font-[family-name:var(--font-mono)] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {formatDateFr(m.match_date)} · {m.score_display ?? 'En attente'}
                        </p>
                      </div>
                      <RatingBadge rating={m.rating} size="sm" />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button
              href={selectedSlug === 'cote-divoire' ? '/selection' : `/club/${selectedSlug}`}
              variant="gold"
              size="lg"
              className="w-full"
            >
              <span>Ouvrir la fiche complète {kit.teamName}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
