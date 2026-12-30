'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, Compass, Sparkles } from 'lucide-react';
import { getKitBySlug } from '@/config/kits.config';
import type { CareerMilestoneRow } from '@/types/database';
import { formatDateFr } from '@/lib/stats/rating';
import { LazyJourneyGlobe } from './three/LazyScenes';
import { Reveal } from '@/components/ui/Reveal';

interface ActTeamStats {
  matches: number | null;
  goals: number | null;
}

interface HistoryTimelineProps {
  milestones: CareerMilestoneRow[];
  birthDate: string;
  birthPlace: string;
  currentAge: number | null;
  firstCapAge: number | null;
  realTransferAge: number | null;
  actStats: Record<string, ActTeamStats>;
}

type ScopeFilter = 'all' | 'origin' | 'national' | 'club';

const FILTERS: Array<{ id: ScopeFilter; label: string }> = [
  { id: 'all', label: 'Tout' },
  { id: 'origin', label: 'Origines' },
  { id: 'national', label: 'Sélection' },
  { id: 'club', label: 'Clubs' },
];

interface ChapterAct {
  id: string;
  numeral: string;
  eyebrow: string;
  title: string;
  period: string;
  slug: string;
  filterScope: ScopeFilter;
  accent: string;
  accentSoft: string;
  imageUrl: string | null;
  backgroundUrl: string | null;
  logoUrl: string | null;
  caption: string;
}

const MAJOR_KEYS = new Set([
  'abidjan-origin',
  'dme-academy-2022-2024',
  'debut-leganes-2025-03-29',
  'sign-leipzig-2025-07-16',
  'first-cap-civ-2025-10-10',
  'hat-trick-frankfurt-2025-12-06',
  'world-cup-ecuador-2026-06',
  'sign-real-madrid-2026-08-06',
  'first-goal-real-madrid-2026-10-10',
]);

function extractYear(dateLabel: string): string {
  const match = dateLabel.match(/\b(20\d{2})\b/);
  return match ? match[1] : dateLabel.slice(0, 4);
}

function resolveMilestoneVisual(m: CareerMilestoneRow): {
  accent: string;
  soft: string;
  logoUrl: string | null;
  badge: string;
} {
  if (m.scope === 'origin') {
    return {
      accent: '#F5EFE2',
      soft: 'rgba(245, 239, 226, 0.14)',
      logoUrl: null,
      badge: 'Origines',
    };
  }
  if (m.scope === 'national') {
    const civ = getKitBySlug('cote-divoire');
    return {
      accent: '#FF8A1F',
      soft: 'rgba(255, 138, 31, 0.18)',
      logoUrl: civ.logoUrl,
      badge: 'Côte d’Ivoire',
    };
  }
  const lower = `${m.team_slug ?? ''} ${m.title} ${m.location_name ?? ''}`.toLowerCase();
  if (lower.includes('legan')) {
    const leg = getKitBySlug('leganes');
    return {
      accent: '#5CB0FF',
      soft: 'rgba(92, 176, 255, 0.16)',
      logoUrl: leg.logoUrl,
      badge: 'Leganés',
    };
  }
  if (lower.includes('leipzig') || lower.includes('francfort')) {
    const rbl = getKitBySlug('rb-leipzig');
    return {
      accent: '#FF3D63',
      soft: 'rgba(255, 61, 99, 0.16)',
      logoUrl: rbl.logoUrl,
      badge: 'RB Leipzig',
    };
  }
  const rma = getKitBySlug('real-madrid');
  return {
    accent: '#E0B865',
    soft: 'rgba(224, 184, 101, 0.16)',
    logoUrl: rma.logoUrl,
    badge: 'Real Madrid',
  };
}

/**
 * Expérience éditoriale & émotionnelle de la page Histoire :
 * - Ouverture cinématographique plein cadre (portraits + chiffres d'âge réels)
 * - Galerie des 4 chapitres cliquables (couleurs & vraies photos d'époque)
 * - Globe 3D interactif du trajet intercontinental
 * - Frise chronologique alternée 60/120 fps (fil doré composite-only via scaleY)
 * - Épilogue tourné vers l'avenir
 */
export function HistoryTimeline({
  milestones,
  birthDate,
  birthPlace,
  currentAge,
  firstCapAge,
  realTransferAge,
  actStats,
}: HistoryTimelineProps) {
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [selectedActId, setSelectedActId] = useState<string | null>(null);
  const timelineSectionRef = useRef<HTMLElement>(null);
  const globeSectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);

  const civKit = getKitBySlug('cote-divoire');
  const legKit = getKitBySlug('leganes');
  const rblKit = getKitBySlug('rb-leipzig');
  const rmaKit = getKitBySlug('real-madrid');

  const acts = useMemo<ChapterAct[]>(
    () => [
      {
        id: 'civ',
        numeral: 'I',
        eyebrow: 'Racines & fierté',
        title: 'Côte d’Ivoire',
        period: 'Depuis 2006 · Cap 2025',
        slug: 'cote-divoire',
        filterScope: 'national',
        accent: '#FF8A1F',
        accentSoft: 'rgba(255, 138, 31, 0.22)',
        imageUrl: civKit.imageUrl,
        backgroundUrl: civKit.backgroundUrl ?? null,
        logoUrl: civKit.logoUrl,
        caption: 'D’Abidjan aux Éléphants',
      },
      {
        id: 'leg',
        numeral: 'II',
        eyebrow: 'L’éclosion',
        title: 'CD Leganés',
        period: '2025',
        slug: 'leganes',
        filterScope: 'club',
        accent: '#5CB0FF',
        accentSoft: 'rgba(92, 176, 255, 0.22)',
        imageUrl: legKit.imageUrl,
        backgroundUrl: legKit.backgroundUrl ?? null,
        logoUrl: legKit.logoUrl,
        caption: 'Débuts pros au Bernabéu',
      },
      {
        id: 'rbl',
        numeral: 'III',
        eyebrow: 'L’explosion',
        title: 'RB Leipzig',
        period: '2025 – 2026',
        slug: 'rb-leipzig',
        filterScope: 'club',
        accent: '#FF3D63',
        accentSoft: 'rgba(255, 61, 99, 0.22)',
        imageUrl: rblKit.imageUrl,
        backgroundUrl: rblKit.backgroundUrl ?? null,
        logoUrl: rblKit.logoUrl,
        caption: 'Révélation de Bundesliga',
      },
      {
        id: 'rma',
        numeral: 'IV',
        eyebrow: 'Le sommet',
        title: 'Real Madrid',
        period: 'Depuis août 2026',
        slug: 'real-madrid',
        filterScope: 'club',
        accent: '#E0B865',
        accentSoft: 'rgba(224, 184, 101, 0.24)',
        imageUrl: rmaKit.imageUrl,
        backgroundUrl: rmaKit.backgroundUrl ?? null,
        logoUrl: rmaKit.logoUrl,
        caption: 'Contrat jusqu’en 2033',
      },
    ],
    [civKit, legKit, rblKit, rmaKit]
  );

  const filtered = useMemo(() => {
    if (scope === 'all') return milestones;
    return milestones.filter((m) => m.scope === scope);
  }, [milestones, scope]);

  const activeActAccent = useMemo(() => {
    if (!selectedActId) return 'var(--theme-gold)';
    return acts.find((a) => a.id === selectedActId)?.accent ?? 'var(--theme-gold)';
  }, [acts, selectedActId]);

  useEffect(() => {
    const el = listRef.current;
    const line = progressLineRef.current;
    if (!el || !line) return;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      line.style.transform = 'scaleY(1)';
      return;
    }

    let rafId: number | null = null;
    const update = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const ratio = (vh * 0.72 - rect.top) / Math.max(rect.height, 1);
      const clamped = Math.max(0.06, Math.min(1, ratio));
      line.style.transform = `scaleY(${clamped.toFixed(4)})`;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [filtered.length]);

  const handleSelectAct = (act: ChapterAct) => {
    setSelectedActId(act.id);
    setScope(act.filterScope);
    timelineSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const ageFacts = [
    { value: '15 ans', label: 'Quitte Abidjan pour la Floride' },
    {
      value: firstCapAge !== null ? `${firstCapAge} ans` : '2025',
      label: '1re cape & 1er but en sélection',
    },
    {
      value: realTransferAge !== null ? `${realTransferAge} ans` : '2026',
      label: 'Arrive au Real Madrid',
    },
    { value: '5 escales', label: '3 continents traversés' },
  ];

  return (
    <div className="w-full">
      {/* 1. OUVERTURE CINÉMATOGRAPHIQUE */}
      <section
        className="relative overflow-hidden border-b"
        style={{
          borderColor: 'rgba(255, 255, 255, 0.08)',
          minHeight: 'min(84dvh, 760px)',
        }}
      >
        {/* Fond photographique très subtil teinté or & nuit */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {rmaKit.backgroundUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={rmaKit.backgroundUrl}
              alt=""
              className="h-full w-full object-cover object-center opacity-[0.22]"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(6,7,11,0.72) 0%, rgba(10,11,16,0.58) 45%, rgba(10,11,16,0.96) 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 60% 55% at 78% 46%, rgba(224,184,101,0.16), transparent 72%)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto grid max-w-[1320px] items-center gap-10 px-4 pb-16 pt-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-20 lg:pt-24">
          {/* Colonne narration */}
          <div className="space-y-6 lg:col-span-7">
            <Reveal>
              <p
                className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-[family-name:var(--font-mono)] text-[0.66rem] font-medium uppercase tracking-[0.16em]"
                style={{
                  borderColor: 'rgba(224, 184, 101, 0.35)',
                  backgroundColor: 'rgba(224, 184, 101, 0.08)',
                  color: 'var(--theme-gold)',
                }}
              >
                <span>{birthPlace}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDateFr(birthDate)}</span>
              </p>
            </Reveal>

            <Reveal delayMs={60}>
              <h1
                className="font-display font-medium leading-[1.01] tracking-[-0.025em]"
                style={{
                  fontSize: 'clamp(2.65rem, 6.2vw, 5.2rem)',
                  color: 'var(--text-primary)',
                }}
              >
                De la terre d’Abidjan{' '}
                <span className="text-grad-gold italic">
                  aux nuits du Bernabéu.
                </span>
              </h1>
            </Reveal>

            <Reveal delayMs={120}>
              <p
                className="max-w-xl text-base leading-relaxed sm:text-lg"
                style={{ color: 'var(--text-secondary)' }}
              >
                Parti à 15 ans loin de chez lui pour poursuivre son rêve en Floride,
                révélé en Espagne puis en Allemagne, international ivoirien avant
                20 ans : voici l’ascension d’un ailier qui n’a jamais cessé d’avancer.
              </p>
            </Reveal>

            <Reveal delayMs={180}>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection(timelineSectionRef)}
                  className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--theme-gold)',
                    color: '#0A0B10',
                  }}
                >
                  <span>Lire le récit</span>
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection(globeSectionRef)}
                  className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-xs font-medium uppercase tracking-[0.12em] backdrop-blur-md transition-[background-color,border-color] hover:bg-white/[0.08]"
                  style={{
                    borderColor: 'rgba(255, 255, 255, 0.16)',
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Compass className="h-3.5 w-3.5" style={{ color: 'var(--theme-gold)' }} />
                  <span>Explorer le trajet</span>
                </button>
              </div>
            </Reveal>
          </div>

          {/* Double silhouette émotionnelle : les origines & l'accomplissement */}
          <div className="relative mx-auto flex h-[320px] w-full max-w-[460px] items-end justify-center sm:h-[420px] lg:col-span-5 lg:h-[470px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 bottom-6 top-10 rounded-full border"
              style={{ borderColor: 'rgba(224, 184, 101, 0.22)' }}
            />
            {civKit.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={civKit.imageUrl}
                alt="Yann Diomandé sous le maillot de la Côte d’Ivoire"
                className="pointer-events-none absolute bottom-0 left-0 h-[82%] w-auto select-none object-contain object-bottom opacity-80 sm:left-2"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 72%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 72%, transparent 100%)',
                }}
              />
            )}
            {rmaKit.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={rmaKit.imageUrl}
                alt="Yann Diomandé sous le maillot du Real Madrid"
                className="relative z-10 h-[96%] w-auto translate-x-6 select-none object-contain object-bottom drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)] sm:translate-x-10"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 78%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 78%, transparent 100%)',
                }}
              />
            )}
          </div>
        </div>

        {/* Bandeau de 4 repères émotionnels */}
        <div
          className="relative z-10 border-t"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.08)',
            backgroundColor: 'rgba(6, 7, 11, 0.56)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
          }}
        >
          <dl className="mx-auto grid max-w-[1320px] grid-cols-2 divide-x divide-y divide-white/[0.06] sm:grid-cols-4 sm:divide-y-0">
            {ageFacts.map((fact) => (
              <div key={fact.label} className="px-4 py-5 sm:px-6">
                <dt className="font-display text-2xl font-semibold tabular-nums sm:text-3xl" style={{ color: 'var(--theme-gold)' }}>
                  {fact.value}
                </dt>
                <dd className="mt-1 text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {fact.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] space-y-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {/* 2. LES 4 CHAPITRES VISUELS */}
        <section aria-labelledby="acts-heading" className="space-y-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <p
                className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.16em]"
                style={{ color: 'var(--theme-gold)' }}
              >
                Les chapitres d’une ascension
              </p>
              <h2
                id="acts-heading"
                className="font-display text-3xl font-medium sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Quatre maillots, <span className="text-grad-gold italic">une même flamme</span>
              </h2>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
              Touchez un chapitre pour filtrer le récit.
            </p>
          </div>

          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
            {acts.map((act) => {
              const stats = actStats[act.slug];
              const isSelected = selectedActId === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleSelectAct(act)}
                  className="press-scale group relative flex h-[320px] w-[78vw] max-w-[300px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border p-5 text-left transition-[transform,border-color,opacity] duration-300 hover:-translate-y-1 sm:w-auto sm:max-w-none"
                  style={{
                    borderColor: isSelected ? act.accent : 'rgba(255, 255, 255, 0.1)',
                    backgroundColor: '#0E1017',
                    boxShadow: isSelected
                      ? `0 18px 44px -18px ${act.accentSoft}`
                      : 'none',
                  }}
                >
                  {/* Fond photo d'époque */}
                  {act.backgroundUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={act.backgroundUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(180deg, rgba(10,11,16,0.52) 0%, rgba(10,11,16,0.34) 40%, rgba(10,11,16,0.94) 94%)`,
                    }}
                  />

                  {/* Silhouette joueur */}
                  {act.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={act.imageUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 right-1 h-[78%] w-auto select-none object-contain object-bottom opacity-90 transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  )}

                  {/* En-tête de l'acte */}
                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <span
                      className="font-display text-3xl font-light italic leading-none"
                      style={{ color: act.accent }}
                    >
                      {act.numeral}
                    </span>
                    {act.logoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={act.logoUrl}
                        alt=""
                        aria-hidden="true"
                        className="h-7 w-7 object-contain opacity-90"
                      />
                    )}
                  </div>

                  {/* Pied de l'acte */}
                  <div className="relative z-10 space-y-1">
                    <p
                      className="font-[family-name:var(--font-mono)] text-[0.6rem] font-medium uppercase tracking-[0.14em]"
                      style={{ color: act.accent }}
                    >
                      {act.eyebrow}
                    </p>
                    <h3
                      className="font-display text-2xl font-semibold leading-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {act.title}
                    </h3>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {act.period}
                    </p>
                    {stats && (stats.matches !== null || stats.goals !== null) && (
                      <p
                        className="pt-1 font-[family-name:var(--font-mono)] text-[0.68rem] tabular-nums"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {stats.matches !== null ? `${stats.matches} matchs` : ''}
                        {stats.matches !== null && stats.goals !== null ? ' · ' : ''}
                        {stats.goals !== null ? `${stats.goals} buts` : ''}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. GLOBE 3D DU TRAJET */}
        <section ref={globeSectionRef} className="scroll-mt-24 space-y-5">
          <div className="space-y-1.5">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.16em]"
              style={{ color: 'var(--theme-gold)' }}
            >
              Trois continents
            </p>
            <h2
              className="font-display text-3xl font-medium sm:text-4xl"
              style={{ color: 'var(--text-primary)' }}
            >
              La carte du voyage
            </h2>
          </div>

          <LazyJourneyGlobe milestones={milestones} accentColor="#E0B865" />
        </section>

        {/* 4. FRISE CHRONOLOGIQUE IMMERSIVE */}
        <section ref={timelineSectionRef} className="scroll-mt-24 space-y-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <p
                className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.16em]"
                style={{ color: activeActAccent }}
              >
                Chronologie complète
              </p>
              <h2
                className="font-display text-3xl font-medium sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Chaque date <span className="text-grad-gold italic">a compté</span>
              </h2>
            </div>

            {/* Barre de filtres compacte sur une ligne */}
            <div
              role="tablist"
              aria-label="Filtrer la frise chronologique"
              className="flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-2xl border p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                borderColor: 'rgba(255, 255, 255, 0.08)',
              }}
            >
              {FILTERS.map((f) => {
                const active = scope === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setScope(f.id);
                      setSelectedActId(null);
                    }}
                    className="press-scale inline-flex min-h-10 shrink-0 items-center rounded-xl px-4 text-xs font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 sm:text-sm"
                    style={{
                      backgroundColor: active
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'transparent',
                      color: active
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                      boxShadow: active
                        ? 'inset 0 1px 0 rgba(255, 255, 255, 0.14)'
                        : 'none',
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div
              className="surface-panel rounded-[var(--radius-lg)] p-8 text-sm"
              style={{ color: 'var(--text-muted)' }}
            >
              Aucune étape pour ce filtre.
            </div>
          ) : (
            <div ref={listRef} className="relative">
              {/* Ligne de fond */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3 w-px lg:left-1/2 lg:-translate-x-1/2"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.09)' }}
              />
              {/* Ligne dorée progressive (scaleY = composite-only) */}
              <div
                ref={progressLineRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3 w-px origin-top lg:left-1/2 lg:-translate-x-1/2"
                style={{
                  transform: 'scaleY(0.15)',
                  background:
                    'linear-gradient(180deg, rgba(255,138,31,0.9) 0%, var(--gold-500) 55%, var(--gold-300) 100%)',
                }}
              />

              <ol className="space-y-8 lg:space-y-14">
                {filtered.map((m, idx) => {
                  const isRight = idx % 2 === 1;
                  const year = extractYear(m.date_label);
                  const vis = resolveMilestoneVisual(m);
                  const isMajor = MAJOR_KEYS.has(m.milestone_key);

                  return (
                    <li
                      key={m.id}
                      className="relative pl-9 sm:pl-11 lg:grid lg:grid-cols-2 lg:gap-12 lg:pl-0"
                    >
                      {/* Point lumineux */}
                      <span
                        aria-hidden="true"
                        className="absolute left-[7px] top-7 h-3 w-3 rounded-full border-2 lg:left-1/2 lg:-translate-x-1/2"
                        style={{
                          backgroundColor: vis.accent,
                          borderColor: 'var(--theme-bg)',
                          boxShadow: `0 0 14px ${vis.accent}`,
                        }}
                      />

                      <div className={isRight ? 'lg:col-start-2' : 'lg:col-start-1'}>
                        <Reveal delayMs={Math.min(idx * 55, 220)}>
                          <article
                            className="surface-card relative overflow-hidden rounded-[var(--radius-xl)] p-5 sm:p-7"
                            style={{
                              borderColor: isMajor
                                ? `color-mix(in srgb, ${vis.accent} 38%, rgba(255,255,255,0.08))`
                                : 'rgba(255, 255, 255, 0.08)',
                              boxShadow: isMajor
                                ? `inset 3px 0 0 ${vis.accent}`
                                : undefined,
                            }}
                          >
                            {/* Année monumentale en filigrane */}
                            <span
                              aria-hidden="true"
                              className="font-display pointer-events-none absolute -right-1 -top-4 select-none text-6xl font-semibold italic leading-none opacity-[0.06] sm:-right-2 sm:-top-5 sm:text-8xl"
                              style={{ color: vis.accent }}
                            >
                              {year}
                            </span>

                            <div className="relative z-10 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                  className="inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em]"
                                  style={{
                                    backgroundColor: vis.soft,
                                    color: vis.accent,
                                  }}
                                >
                                  {vis.logoUrl && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={vis.logoUrl}
                                      alt=""
                                      aria-hidden="true"
                                      className="h-3.5 w-3.5 object-contain"
                                    />
                                  )}
                                  <span>{vis.badge}</span>
                                </span>

                                <span
                                  className="font-[family-name:var(--font-mono)] text-xs font-medium tabular-nums"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {m.date_label}
                                </span>
                              </div>

                              <h3
                                className={`font-display font-medium leading-snug ${
                                  isMajor ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                                }`}
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {m.title}
                              </h3>

                              <p
                                className="text-sm leading-relaxed sm:text-[0.95rem]"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {m.description}
                              </p>

                              {(m.transfer_fee_text || m.location_name) && (
                                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                  {m.transfer_fee_text && (
                                    <span
                                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold tabular-nums"
                                      style={{
                                        borderColor: `color-mix(in srgb, ${vis.accent} 55%, transparent)`,
                                        color: vis.accent,
                                      }}
                                    >
                                      <Sparkles className="h-3 w-3" />
                                      <span>{m.transfer_fee_text}</span>
                                    </span>
                                  )}
                                  {m.location_name && (
                                    <span
                                      className="font-[family-name:var(--font-mono)] text-[0.65rem] uppercase tracking-[0.12em]"
                                      style={{ color: 'var(--text-faint)' }}
                                    >
                                      {m.location_name}
                                      {m.country_name ? ` · ${m.country_name}` : ''}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </article>
                        </Reveal>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </section>

        {/* 5. ÉPILOGUE ÉMOTIONNEL */}
        <section className="surface-card relative overflow-hidden rounded-[var(--radius-xl)] px-6 py-12 text-center sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 60% 70% at 50% 0%, rgba(224,184,101,0.16), transparent 70%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-2xl space-y-6">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.18em]"
              style={{ color: 'var(--theme-gold)' }}
            >
              La suite s’écrit maintenant
            </p>
            <h2
              className="font-display text-3xl font-medium leading-tight sm:text-5xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {currentAge !== null ? (
                <>
                  À {currentAge} ans, son histoire{' '}
                  <span className="text-grad-gold italic">ne fait que commencer.</span>
                </>
              ) : (
                <>
                  Son histoire{' '}
                  <span className="text-grad-gold italic">ne fait que commencer.</span>
                </>
              )}
            </h2>
            <p className="text-sm leading-relaxed sm:text-base" style={{ color: 'var(--text-secondary)' }}>
              Sous le maillot blanc du Real Madrid et l’orange des Éléphants,
              chaque match ajoute une nouvelle page à un parcours déjà hors norme.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/trophees"
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--theme-gold)',
                  color: '#0A0B10',
                }}
              >
                <span>Découvrir son palmarès</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/performances"
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border px-6 text-xs font-medium uppercase tracking-[0.12em] transition-[background-color,border-color] hover:bg-white/[0.08]"
                style={{
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>Explorer ses performances</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
