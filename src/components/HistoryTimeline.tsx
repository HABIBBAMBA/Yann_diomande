'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  Compass,
  Footprints,
  Heart,
  PenLine,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getKitBySlug } from '@/config/kits.config';
import type { CareerMilestoneRow } from '@/types/database';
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
  roxanePhotoUrl?: string | null;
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
      accent: '#082E22',
      soft: '#E7E1D3',
      logoUrl: null,
      badge: 'Origines',
    };
  }
  if (m.scope === 'national') {
    const civ = getKitBySlug('cote-divoire');
    return {
      accent: '#F77F00',
      soft: 'rgba(247, 127, 0, 0.16)',
      logoUrl: civ.logoUrl,
      badge: 'Côte d’Ivoire',
    };
  }
  const lower = `${m.team_slug ?? ''} ${m.title} ${m.location_name ?? ''}`.toLowerCase();
  if (lower.includes('legan')) {
    const leg = getKitBySlug('leganes');
    return {
      accent: '#082E22',
      soft: 'rgba(8, 46, 34, 0.12)',
      logoUrl: leg.logoUrl,
      badge: 'Leganés',
    };
  }
  if (lower.includes('leipzig') || lower.includes('francfort')) {
    const rbl = getKitBySlug('rb-leipzig');
    return {
      accent: '#D96F00',
      soft: 'rgba(247, 127, 0, 0.14)',
      logoUrl: rbl.logoUrl,
      badge: 'RB Leipzig',
    };
  }
  const rma = getKitBySlug('real-madrid');
  return {
    accent: '#8F6512',
    soft: 'rgba(166, 120, 24, 0.16)',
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
  currentAge,
  firstCapAge,
  realTransferAge,
  actStats,
  roxanePhotoUrl = null,
}: HistoryTimelineProps) {
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [selectedActId, setSelectedActId] = useState<string | null>(null);
  const tributeSectionRef = useRef<HTMLElement>(null);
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
        accent: '#F77F00',
        accentSoft: 'rgba(247, 127, 0, 0.2)',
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
        accent: '#082E22',
        accentSoft: 'rgba(8, 46, 34, 0.18)',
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
        accent: '#F77F00',
        accentSoft: 'rgba(247, 127, 0, 0.2)',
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
        accent: '#8F6512',
        accentSoft: 'rgba(166, 120, 24, 0.22)',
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
      {/* 1. OUVERTURE ÉDITORIALE (palette ivoire / émeraude / orange / or) */}
      <section
        className="relative overflow-hidden border-b"
        style={{
          backgroundColor: '#082E22',
          borderColor: '#165842',
          color: '#F4F1EA',
          minHeight: 'min(80dvh, 720px)',
        }}
      >
        <div className="relative z-10 mx-auto grid max-w-[1320px] items-center gap-10 px-4 pb-16 pt-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-20 lg:pt-24">
          {/* Colonne narration */}
          <div className="space-y-6 lg:col-span-7">
            <Reveal delayMs={40}>
              <h1
                className="font-display font-extrabold leading-[0.98] tracking-[-0.03em]"
                style={{
                  fontSize: 'clamp(2.65rem, 6.2vw, 5.2rem)',
                  color: '#F4F1EA',
                }}
              >
                De la terre d’Abidjan{' '}
                <span style={{ color: '#F77F00' }}>
                  aux nuits du Bernabéu.
                </span>
              </h1>
            </Reveal>

            <Reveal delayMs={120}>
              <p
                className="max-w-xl text-base leading-relaxed sm:text-lg"
                style={{ color: '#D8E2DC' }}
              >
                Avant les projecteurs de Madrid, il y avait la terre d’Abidjan,
                des sandales en plastique, une famille qui luttait et la voix de
                sa petite sœur Roxane — celle qui a cru en lui avant tout le
                monde. Aujourd’hui, chaque match est une promesse tenue.
              </p>
            </Reveal>

            <Reveal delayMs={180}>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection(tributeSectionRef)}
                  className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: '#F77F00',
                    color: '#082E22',
                  }}
                >
                  <Heart className="h-3.5 w-3.5" strokeWidth={2.2} />
                  <span>Hommage à Roxane</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection(timelineSectionRef)}
                  className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-[#0E4533]"
                  style={{
                    borderColor: '#165842',
                    backgroundColor: '#051F17',
                    color: '#F4F1EA',
                  }}
                >
                  <ArrowDown className="h-3.5 w-3.5" style={{ color: '#E6B84C' }} />
                  <span>Lire le récit</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection(globeSectionRef)}
                  className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-[#0E4533]"
                  style={{
                    borderColor: '#165842',
                    backgroundColor: '#051F17',
                    color: '#F4F1EA',
                  }}
                >
                  <Compass className="h-3.5 w-3.5" style={{ color: '#E6B84C' }} />
                  <span>Le trajet</span>
                </button>
              </div>
            </Reveal>
          </div>

          {/* Double silhouette sur panneaux bicolores (orange / sable) */}
          <div className="relative mx-auto grid h-[320px] w-full max-w-[460px] grid-cols-2 overflow-hidden rounded-[var(--radius-xl)] border sm:h-[400px] lg:col-span-5 lg:h-[440px]" style={{ borderColor: '#165842' }}>
            <div className="relative flex items-end justify-center overflow-hidden pt-4" style={{ backgroundColor: '#F77F00' }}>
              {civKit.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={civKit.imageUrl}
                  alt="Yann Diomandé sous le maillot de la Côte d’Ivoire"
                  className="h-[94%] w-auto select-none object-contain object-bottom"
                />
              )}
            </div>
            <div className="relative flex items-end justify-center overflow-hidden pt-4" style={{ backgroundColor: '#E7E1D3' }}>
              {rmaKit.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={rmaKit.imageUrl}
                  alt="Yann Diomandé sous le maillot du Real Madrid"
                  className="h-[94%] w-auto select-none object-contain object-bottom"
                />
              )}
            </div>
          </div>
        </div>

        {/* Bandeau de 4 repères émotionnels */}
        <div
          className="relative z-10 border-t"
          style={{
            borderColor: '#165842',
            backgroundColor: '#051F17',
          }}
        >
          <dl className="mx-auto grid max-w-[1320px] grid-cols-2 divide-x divide-y divide-[#165842] sm:grid-cols-4 sm:divide-y-0">
            {ageFacts.map((fact) => (
              <div key={fact.label} className="px-4 py-5 sm:px-6">
                <dt className="font-display text-2xl font-extrabold tabular-nums sm:text-3xl" style={{ color: '#F77F00' }}>
                  {fact.value}
                </dt>
                <dd className="mt-1 text-xs leading-snug" style={{ color: '#D8E2DC' }}>
                  {fact.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 1bis. LES DÉBUTS MODESTES À ABIDJAN (récit public The Players' Tribune) */}
      <section
        aria-labelledby="roots-heading"
        className="border-b"
        style={{
          backgroundColor: 'var(--theme-bg)',
          borderColor: 'var(--theme-border)',
          paddingBlock: 'clamp(48px, 7vw, 88px)',
        }}
      >
        <div className="mx-auto max-w-[1320px] space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.16em]"
              style={{ color: 'var(--theme-accent)' }}
            >
              Avant la lumière
            </p>
            <h2
              id="roots-heading"
              className="font-display text-3xl font-bold tracking-tight sm:text-5xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Là où le rêve a commencé
            </h2>
            <p className="text-sm leading-relaxed sm:text-base" style={{ color: 'var(--text-secondary)' }}>
              Ses débuts racontés par lui-même dans sa lettre ouverte publiée dans{' '}
              <span className="font-semibold">The Players’ Tribune</span> (juin 2026).
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Footprints,
                title: 'Les « lêkê » aux pieds',
                text: 'Sur la terre battue d’Abidjan, il jouait pieds nus ou avec de simples sandales blanches en plastique, animé par la seule joie du ballon.',
                bg: '#F4F1EA',
                fg: '#0B0D11',
                muted: '#595348',
                border: '#DCD4C4',
                iconBg: '#082E22',
                iconFg: '#F4F1EA',
              },
              {
                icon: PenLine,
                title: 'Un maillot dessiné à la main',
                text: 'Faute de pouvoir s’offrir un vrai maillot, il écrivait lui-même « Ronaldo 7 » au stylo sur un tee-shirt pour oser rêver des plus grands stades.',
                bg: '#E7E1D3',
                fg: '#0B0D11',
                muted: '#595348',
                border: '#C9BFA9',
                iconBg: '#F77F00',
                iconFg: '#082E22',
              },
              {
                icon: Trophy,
                title: 'Ses premiers crampons à 10 ans',
                text: 'À dix ans, il reçoit enfin sa première paire de chaussures de football. Il la chérissait tellement qu’il s’endormait avec.',
                bg: '#082E22',
                fg: '#F4F1EA',
                muted: '#D8E2DC',
                border: '#165842',
                iconBg: '#E6B84C',
                iconFg: '#082E22',
              },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <Reveal key={card.title} delayMs={i * 75}>
                  <article
                    className="flex h-full flex-col gap-4 rounded-[var(--radius-xl)] border p-6 sm:p-7"
                    style={{
                      backgroundColor: card.bg,
                      borderColor: card.border,
                      color: card.fg,
                    }}
                  >
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: card.iconBg, color: card.iconFg }}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <div className="space-y-2">
                      <h3 className="font-display text-2xl font-bold leading-tight tracking-tight">
                        {card.title}
                      </h3>
                      <p className="text-sm leading-relaxed" style={{ color: card.muted }}>
                        {card.text}
                      </p>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 1ter. HOMMAGE SOLENNEL À SA SŒUR ROXANE */}
      <section
        ref={tributeSectionRef}
        aria-labelledby="roxane-heading"
        className="scroll-mt-20 border-y"
        style={{
          backgroundColor: '#051F17',
          borderColor: '#E6B84C',
          color: '#F4F1EA',
          paddingBlock: 'clamp(56px, 8vw, 108px)',
        }}
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="grid items-stretch gap-8 overflow-hidden rounded-[var(--radius-xl)] border-2 lg:grid-cols-12 lg:gap-0" style={{ borderColor: '#E6B84C', backgroundColor: '#082E22' }}>
            {/* Colonne portrait hommage (affiche automatiquement sa vraie photo si fournie) */}
            <div
              className="relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden p-8 text-center lg:col-span-5 lg:min-h-[500px]"
              style={{
                backgroundColor: '#051F17',
                borderColor: '#165842',
              }}
            >
              {roxanePhotoUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={roxanePhotoUrl}
                    alt="Portrait hommage à Roxane, sœur de Yann Diomandé"
                    className="h-full max-h-[420px] w-full rounded-[var(--radius-lg)] border-2 object-cover object-top"
                    style={{ borderColor: '#E6B84C' }}
                  />
                  <p
                    className="mt-4 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
                    style={{ color: '#E6B84C' }}
                  >
                    En mémoire de Roxane
                  </p>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center gap-6">
                  <div
                    className="relative flex h-44 w-44 items-center justify-center rounded-full border-2 sm:h-52 sm:w-52"
                    style={{
                      borderColor: '#E6B84C',
                      backgroundColor: '#082E22',
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-3 rounded-full border"
                      style={{ borderColor: 'rgba(230, 184, 76, 0.35)' }}
                    />
                    <span
                      className="font-display text-7xl font-extrabold leading-none sm:text-8xl"
                      style={{ color: '#E6B84C' }}
                    >
                      R
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2" style={{ color: '#F77F00' }}>
                      <Heart className="h-4 w-4" fill="#F77F00" strokeWidth={1.75} />
                      <span className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]">
                        En mémoire de Roxane
                      </span>
                    </div>
                    <p
                      className="mx-auto max-w-[260px] text-xs leading-relaxed"
                      style={{ color: '#A9BFB4' }}
                    >
                      Partie trop tôt à 15 ans en 2025. À jamais sa première supportrice.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Colonne lettre papier ivoire */}
            <div
              className="flex flex-col justify-between gap-6 p-7 sm:p-10 lg:col-span-7 lg:p-12"
              style={{
                backgroundColor: '#F4F1EA',
                color: '#0B0D11',
              }}
            >
              <div className="space-y-5">
                <p
                  className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
                  style={{ color: '#8F6512' }}
                >
                  À jamais dans son cœur
                </p>

                <h2
                  id="roxane-heading"
                  className="font-display text-3xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl"
                  style={{ color: '#0B0D11' }}
                >
                  Pour Roxane,{' '}
                  <span style={{ color: '#8F6512' }}>qui a toujours cru en lui.</span>
                </h2>

                <div className="space-y-4 text-[0.95rem] leading-relaxed sm:text-base" style={{ color: '#2E2B25' }}>
                  <p>
                    Bien avant les stades d’Europe et la lumière des caméras, il y avait{' '}
                    <strong>Roxane</strong>. Sa petite sœur était celle qu’il appelait avec
                    tendresse son <strong>« agente »</strong> — la première à répéter à qui
                    voulait l’entendre que son frère deviendrait l’un des meilleurs joueurs du
                    monde.
                  </p>
                  <p>
                    En 2025, peu après ses débuts professionnels en Espagne, Roxane a quitté ce
                    monde à seulement <strong>15 ans</strong>. Une épreuve immense, qui aurait
                    pu briser sa trajectoire, mais qu’il a transformée en force pour avancer et
                    honorer son nom.
                  </p>
                </div>

                {/* Encadré lettre */}
                <blockquote
                  className="rounded-r-[var(--radius-md)] border-l-4 px-5 py-4"
                  style={{
                    backgroundColor: '#E7E1D3',
                    borderColor: '#F77F00',
                    color: '#0B0D11',
                  }}
                >
                  <p className="font-display text-lg font-bold leading-snug sm:text-xl">
                    « Chère Roxane » — une promesse à ciel ouvert
                  </p>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: '#3F3A32' }}>
                    À l’approche de la Coupe du monde 2026, dans une lettre ouverte bouleversante
                    publiée sur <em>The Players’ Tribune</em>, Yann lui a promis que chacun de ses
                    matchs, de ses buts et de ses victoires ferait désormais vivre sa mémoire.
                  </p>
                </blockquote>
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs"
                style={{ borderColor: '#DCD4C4', color: '#595348' }}
              >
                <span>
                  Source publique : lettre ouverte <em>« Dear Roxane »</em>, The Players’ Tribune (juin 2026)
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: '#082E22' }}>
                  <Heart className="h-3.5 w-3.5" fill="#F77F00" color="#F77F00" />
                  <span>Pour toujours</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] space-y-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {/* 2. LES 4 CHAPITRES VISUELS */}
        <section aria-labelledby="acts-heading" className="space-y-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <p
                className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.16em]"
                style={{ color: 'var(--theme-accent)' }}
              >
                Les chapitres d’une ascension
              </p>
              <h2
                id="acts-heading"
                className="font-display text-3xl font-bold tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Quatre maillots, <span style={{ color: 'var(--theme-accent)' }}>une même flamme</span>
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
              const isDarkAct = act.id === 'civ' || act.id === 'rbl';
              const actCardBg = isDarkAct ? '#082E22' : '#F4F1EA';
              const actPanelBg =
                act.id === 'civ'
                  ? '#F77F00'
                  : act.id === 'rbl'
                    ? '#F77F00'
                    : act.id === 'leg'
                      ? '#082E22'
                      : '#E7E1D3';
              const actFg = isDarkAct ? '#F4F1EA' : '#0B0D11';
              const actMuted = isDarkAct ? '#A9BFB4' : '#595348';
              const actAccent = isDarkAct ? '#F77F00' : '#8F6512';
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleSelectAct(act)}
                  className="press-scale group relative flex h-[320px] w-[78vw] max-w-[300px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border text-left transition-[transform,border-color] duration-200 hover:-translate-y-1 sm:w-auto sm:max-w-none"
                  style={{
                    borderColor: isSelected ? actAccent : isDarkAct ? '#165842' : '#DCD4C4',
                    backgroundColor: actCardBg,
                    color: actFg,
                  }}
                >
                  {/* Moitié supérieure photo sur aplat signature */}
                  <div
                    className="relative flex h-[54%] w-full items-end justify-center overflow-hidden pt-3"
                    style={{ backgroundColor: actPanelBg }}
                  >
                    <span
                      className="font-display absolute left-4 top-3 text-3xl font-extrabold leading-none"
                      style={{ color: act.id === 'leg' ? '#F4F1EA' : '#082E22', opacity: 0.7 }}
                    >
                      {act.numeral}
                    </span>
                    {act.logoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={act.logoUrl}
                        alt=""
                        aria-hidden="true"
                        className="absolute right-4 top-3 h-7 w-7 object-contain opacity-90"
                      />
                    )}
                    {act.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={act.imageUrl}
                        alt=""
                        aria-hidden="true"
                        className="relative z-10 h-[94%] w-auto select-none object-contain object-bottom transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    )}
                  </div>

                  {/* Pied de l'acte */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div className="space-y-0.5">
                      <p
                        className="font-[family-name:var(--font-mono)] text-[0.6rem] font-semibold uppercase tracking-[0.14em]"
                        style={{ color: actAccent }}
                      >
                        {act.eyebrow}
                      </p>
                      <h3 className="font-display text-2xl font-bold leading-tight tracking-tight">
                        {act.title}
                      </h3>
                      <p className="text-xs" style={{ color: actMuted }}>
                        {act.period}
                      </p>
                    </div>
                    {stats && (stats.matches !== null || stats.goals !== null) && (
                      <p className="pt-2 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold tabular-nums" style={{ color: actFg }}>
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

          <LazyJourneyGlobe milestones={milestones} accentColor="#F77F00" />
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
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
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
                    className="press-scale inline-flex min-h-10 shrink-0 items-center rounded-xl px-4 text-xs font-medium whitespace-nowrap transition-[background-color,color] duration-200 sm:text-sm"
                    style={{
                      backgroundColor: active
                        ? 'var(--theme-chip-active-bg)'
                        : 'transparent',
                      color: active
                        ? 'var(--theme-chip-active-fg)'
                        : 'var(--text-secondary)',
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
                style={{ backgroundColor: 'var(--theme-border)' }}
              />
              {/* Ligne progressive (scaleY = composite-only) */}
              <div
                ref={progressLineRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3 w-0.5 origin-top lg:left-1/2 lg:-translate-x-1/2"
                style={{
                  transform: 'scaleY(0.15)',
                  backgroundColor: '#F77F00',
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
                                ? `color-mix(in srgb, ${vis.accent} 45%, var(--theme-border))`
                                : 'var(--theme-border)',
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
        <section
          className="relative overflow-hidden rounded-[var(--radius-xl)] border px-6 py-12 text-center sm:px-12 sm:py-16"
          style={{
            backgroundColor: '#082E22',
            borderColor: '#165842',
            color: '#F4F1EA',
          }}
        >
          <div className="relative z-10 mx-auto max-w-2xl space-y-6">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
              style={{ color: '#F77F00' }}
            >
              La suite s’écrit maintenant
            </p>
            <h2
              className="font-display text-3xl font-bold leading-tight sm:text-5xl"
              style={{ color: '#F4F1EA' }}
            >
              {currentAge !== null ? (
                <>
                  À {currentAge} ans, son histoire{' '}
                  <span style={{ color: '#F77F00' }}>ne fait que commencer.</span>
                </>
              ) : (
                <>
                  Son histoire{' '}
                  <span style={{ color: '#F77F00' }}>ne fait que commencer.</span>
                </>
              )}
            </h2>
            <p className="text-sm leading-relaxed sm:text-base" style={{ color: '#D8E2DC' }}>
              Des sandales blanches d’Abidjan aux nuits du Santiago Bernabéu,
              il avance avec une promesse gravée dans le cœur : jouer pour
              que le nom et la lumière de Roxane ne s’éteignent jamais.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/trophees"
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: '#F77F00',
                  color: '#082E22',
                }}
              >
                <span>Découvrir son palmarès</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/performances"
                className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full border px-6 text-xs font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-[#0E4533]"
                style={{
                  borderColor: '#165842',
                  color: '#F4F1EA',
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
