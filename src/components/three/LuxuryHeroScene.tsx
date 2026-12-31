'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CircleDot,
  Radio,
  Send,
  Shirt,
} from 'lucide-react';
import { getKitBySlug, KITS } from '@/config/kits.config';
import type { SeasonControlStatsRow } from '@/types/database';
import { formatNumberOrPending, formatRatingFr, getRatingStyles } from '@/lib/stats/rating';
import { getRatingHexColor } from '@/lib/realtime/matchMode';
import {
  getCachedSheet,
  getYanTheatreProject,
  POST_MATCH_RATING_SCHEMA,
} from '@/lib/theatre/project';
import { useKitTheme } from '@/components/KitThemeProvider';
import { AnimatedKitShowcase } from '@/components/AnimatedKitShowcase';
import { Button } from '@/components/ui/Button';

interface LuxuryHeroSceneProps {
  currentClubSlug: string;
  controlStats: SeasonControlStatsRow[];
  latestRating: number | null;
  latestRatingSource?: string | null;
  ratingVersion?: number;
  isLive?: boolean;
  liveLabel?: string;
}

/**
 * Héro éditorial luxe :
 * - Titre monumental « Yann Diomandé » (Cormorant Garamond 700 italic + dégradé or)
 * - Bandeau de chiffres clés en JetBrains Mono séparés par filets 1px
 * - Carte flottante de note temps réel avec halo pulsatif si >= 8,0
 * - Cercle lumineux 420 px derrière la silhouette détourée + socle 3D
 * - Animation Theatre.js Core `0 -> note` conservée
 */
export function LuxuryHeroScene({
  currentClubSlug,
  controlStats,
  latestRating,
  latestRatingSource,
  ratingVersion = 0,
  isLive = false,
  liveLabel,
}: LuxuryHeroSceneProps) {
  const { activeSlug, setActiveSlug } = useKitTheme();
  const [selectedSlug, setSelectedSlug] = useState(currentClubSlug);
  const [animatedRating, setAnimatedRating] = useState(0);

  useEffect(() => {
    setActiveSlug(selectedSlug);
  }, [selectedSlug, setActiveSlug]);

  const handleSelectKit = (slug: string) => {
    setSelectedSlug(slug);
    setActiveSlug(slug);
  };

  const kit = getKitBySlug(selectedSlug);
  const ratingStyles = getRatingStyles(latestRating);
  const isGoldRating = !isLive && ratingStyles.tone === 'gold';
  const ratingHex = isLive ? 'var(--rating-red)' : getRatingHexColor(latestRating);

  // Animation Theatre.js de montée de note 0 -> note
  useEffect(() => {
    if (typeof latestRating !== 'number' || isLive) return;
    const project = getYanTheatreProject();
    const sheet = getCachedSheet('PostMatchRating');
    const obj = sheet.object('Counter', POST_MATCH_RATING_SCHEMA, {
      reconfigure: true,
    });
    const unsub = obj.onValuesChange((v) => {
      setAnimatedRating(Math.round(latestRating * v.factor * 10) / 10);
    });
    let cancelled = false;
    project.ready.then(() => {
      if (cancelled) return;
      sheet.sequence.position = 0;
      sheet.sequence.play({ iterationCount: 1, range: [0, 1.8] });
    });
    return () => {
      cancelled = true;
      unsub();
      sheet.sequence.pause();
    };
  }, [latestRating, ratingVersion, isLive]);

  const activeControl = useMemo(() => {
    const list = controlStats.filter((c) => c.team_slug === selectedSlug);
    return list.find((c) => c.source_name === 'API-Football') ?? list[0] ?? null;
  }, [controlStats, selectedSlug]);

  const orderedKits = [
    KITS.find((k) => k.slug === 'real-madrid')!,
    KITS.find((k) => k.slug === 'cote-divoire')!,
    KITS.find((k) => k.slug === 'rb-leipzig')!,
    KITS.find((k) => k.slug === 'leganes')!,
  ].filter(Boolean);

  const keyStats = [
    { label: 'Matchs', value: formatNumberOrPending(activeControl?.matches), icon: Calendar },
    { label: 'Buts', value: formatNumberOrPending(activeControl?.goals), icon: CircleDot },
    { label: 'Passes', value: formatNumberOrPending(activeControl?.assists), icon: Send },
    {
      label: 'Maillot',
      value: kit.shirtNumber !== null ? `#${kit.shirtNumber}` : '—',
      icon: Shirt,
    },
  ];

  return (
    <section
      className="relative overflow-hidden border-b theme-transition"
      style={{
        borderColor: 'var(--theme-border)',
        color: 'var(--text-primary)',
      }}
      data-active-kit={activeSlug}
    >
      {/* Mot d'arrière-plan net et graphique */}
      <div
        aria-hidden="true"
        className="font-display outline-watermark absolute -end-4 top-8 text-[clamp(4.5rem,15vw,13rem)] font-extrabold uppercase tracking-tighter"
      >
        {kit.pageTheme.watermark}
      </div>

      {/* Logo de l'équipe active discret et net */}
      {kit.logoUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-0 flex w-1/2 items-center justify-start overflow-hidden pl-4"
          style={{ opacity: 0.08 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={`logo-${kit.slug}`}
            src={kit.logoUrl}
            alt=""
            className="h-[72%] w-auto max-w-full select-none object-contain transition-opacity duration-500"
          />
        </div>
      )}

      <div className="relative z-10 mx-auto grid max-w-[1320px] items-center gap-10 px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-24 lg:pt-16">
        {/* Colonne éditoriale gauche */}
        <div className="relative z-20 space-y-7 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logos/real-madrid.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
              <span>Real Madrid</span>
            </span>
            <span aria-hidden="true" style={{ color: 'var(--theme-border-strong)' }}>·</span>
            <span className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logos/cote-divoire.png" alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
              <span>Côte d’Ivoire</span>
            </span>
            {isLive && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-wide"
                style={{
                  backgroundColor: 'var(--rating-red-bg)',
                  borderColor: 'var(--rating-red-border)',
                  color: 'var(--rating-red)',
                }}
              >
                <Radio className="h-3 w-3" />
                {liveLabel ?? 'En direct'}
              </span>
            )}
          </div>

          <h1
            className="font-display font-extrabold leading-[0.94] tracking-[-0.04em]"
            style={{ fontSize: 'var(--text-display)', color: 'var(--text-primary)' }}
          >
            Yann
            <br />
            <span style={{ color: kit.pageTheme.accent }}>Diomandé</span>
          </h1>

          {/* Bandeau de chiffres clés avec icônes immédiates */}
          <dl
            className="grid max-w-lg grid-cols-2 gap-y-4 border-y py-5 sm:grid-cols-4 sm:gap-y-0 sm:divide-x"
            style={{
              borderColor: 'var(--theme-border)',
            }}
          >
            {keyStats.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="pr-4 sm:px-4 sm:first:pl-0"
                  style={{ borderColor: 'var(--theme-border)' }}
                >
                  <dt
                    className="mb-1.5 inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Icon className="h-3.5 w-3.5" style={{ color: 'var(--theme-accent)' }} />
                    <span>{item.label}</span>
                  </dt>
                  <dd
                    className="font-[family-name:var(--font-mono)] font-bold leading-none tabular-nums"
                    style={{
                      fontSize:
                        item.value === 'En attente'
                          ? '0.85rem'
                          : 'clamp(1.65rem, 2.8vw, 2.35rem)',
                      color:
                        item.value === 'En attente'
                          ? 'var(--text-muted)'
                          : 'var(--text-primary)',
                    }}
                  >
                    {item.value}
                  </dd>
                </div>
              );
            })}
          </dl>

          {/* Pastilles de maillots / thèmes dynamiques */}
          <div className="space-y-2.5">
            <p
              className="text-xs font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Touche un maillot pour changer les couleurs et les chiffres :
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {orderedKits.map((item) => {
                const active = item.slug === selectedSlug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => handleSelectKit(item.slug)}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5"
                    style={{
                      backgroundColor: active
                        ? item.pageTheme.chipActiveBg
                        : 'var(--theme-surface-card)',
                      borderColor: active
                        ? item.pageTheme.chipActiveBg
                        : 'var(--theme-border)',
                      color: active ? item.pageTheme.chipActiveFg : 'var(--text-secondary)',
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border"
                      style={{
                        backgroundColor: item.pageTheme.panelAlt,
                        borderColor: active ? item.pageTheme.chipActiveFg : 'var(--theme-border)',
                      }}
                    />
                    {item.teamName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CTA principaux */}
          <div className="flex flex-col items-stretch gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
            <Button
              href={selectedSlug === 'cote-divoire' ? '/selection' : `/club/${selectedSlug}`}
              variant="gold"
              size="lg"
              className="w-full sm:w-auto"
            >
              <span>Voir {kit.teamName}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Button>
            <Button href="/performances" variant="ghost" size="lg" className="w-full sm:w-auto">
              Voir ses matchs & notes
            </Button>
          </div>
        </div>

        {/* Colonne droite : silhouette HD + disque coloré éditorial + carte de note */}
        <div
          className="relative z-20 mx-auto w-full max-w-[340px] rounded-[var(--radius-xl)] border px-3 pt-4 sm:max-w-[450px] sm:px-5 lg:col-span-6 lg:max-w-[520px]"
          style={{
            backgroundColor: kit.pageTheme.panelAlt,
            borderColor: 'var(--theme-border)',
          }}
        >
          {/* Anneau géométrique net (sans flou) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[12%] h-[min(300px,74vw)] w-[min(300px,74vw)] -translate-x-1/2 rounded-full sm:h-[380px] sm:w-[380px] lg:h-[400px] lg:w-[400px]"
            style={{
              border: `1.5px solid color-mix(in srgb, ${kit.pageTheme.mode === 'light' ? '#A67818' : '#F4F1EA'} 28%, transparent)`,
            }}
          />

          {/* Carte de note nette */}
          <div
            className={`z-30 mb-3 inline-flex items-baseline gap-2.5 rounded-[var(--radius-md)] border px-4 py-3 lg:absolute lg:-right-3 lg:top-6 lg:mb-0 ${isGoldRating ? 'pulse-gold' : ''}`}
            style={{
              backgroundColor: isLive
                ? 'var(--rating-red-bg)'
                : typeof latestRating === 'number'
                  ? ratingStyles.bg
                  : 'var(--theme-surface-card)',
              borderColor: isLive
                ? 'var(--rating-red-border)'
                : typeof latestRating === 'number'
                  ? ratingStyles.border
                  : 'var(--theme-border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span
              className="font-[family-name:var(--font-mono)] text-3xl font-bold leading-none tabular-nums sm:text-4xl"
              style={{
                color: isLive
                  ? 'var(--rating-red)'
                  : typeof latestRating === 'number'
                    ? ratingHex
                    : 'var(--text-primary)',
              }}
            >
              {isLive
                ? 'LIVE'
                : typeof latestRating === 'number'
                  ? formatRatingFr(animatedRating)
                  : '—'}
            </span>
            <span
              className="font-[family-name:var(--font-mono)] text-[0.65rem] uppercase tracking-[0.14em]"
              style={{ color: 'var(--text-muted)' }}
            >
              {isLive
                ? 'en direct'
                : typeof latestRating === 'number'
                  ? `/10 · ${latestRatingSource ?? 'API'}`
                  : 'Note en attente'}
            </span>
          </div>

          <AnimatedKitShowcase
            kit={kit}
            onSelectKit={handleSelectKit}
            showControls
            showSwatches
            heightClass="aspect-[3/4]"
          />
        </div>
      </div>

      {/* Indicateur de scroll centré en bas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 lg:flex"
      >
        <div
          className="relative h-14 w-px overflow-hidden"
          style={{ backgroundColor: 'var(--theme-border)' }}
        >
          <span
            className="scroll-dot absolute left-1/2 top-0 h-2.5 w-1 -translate-x-1/2 rounded-full"
            style={{ backgroundColor: 'var(--theme-accent)' }}
          />
        </div>
      </div>
    </section>
  );
}
