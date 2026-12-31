'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getKitBySlug } from '@/config/kits.config';
import type { CareerMilestoneRow } from '@/types/database';
import { useKitTheme } from '@/components/KitThemeProvider';
import { AnimatedKitShowcase } from '@/components/AnimatedKitShowcase';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Button } from '@/components/ui/Button';

interface AtelierStep {
  number: number;
  label: string;
  title: string;
  period: string;
  description: string;
  kitSlug: string;
}

const STEPS: AtelierStep[] = [
  {
    number: 1,
    label: 'Origines',
    title: 'Naissance à Abidjan',
    period: '14 novembre 2006',
    description:
      'Tout commence à Abidjan en Côte d’Ivoire, berceau de son jeu direct, explosif et décomplexé.',
    kitSlug: 'cote-divoire',
  },
  {
    number: 2,
    label: 'Formation',
    title: 'DME Academy en Floride',
    period: '2022–2024',
    description:
      'Il quitte Abidjan à 15 ans pour rejoindre les États-Unis et parfaire sa formation technique et athlétique.',
    kitSlug: 'leganes',
  },
  {
    number: 3,
    label: 'Les débuts pros',
    title: 'CD Leganés en Liga',
    period: 'Mars – Mai 2025',
    description:
      'Débuts professionnels au Santiago Bernabéu contre le Real Madrid (3-2) puis premier but pro face à l’Espanyol (3-2).',
    kitSlug: 'leganes',
  },
  {
    number: 4,
    label: 'La révélation',
    title: 'RB Leipzig en Bundesliga',
    period: '2025–2026',
    description:
      'Recruté pour 20 M€, 36 matchs, 13 buts et un triplé contre Francfort (6-0) : Rookie de la saison de Bundesliga.',
    kitSlug: 'rb-leipzig',
  },
  {
    number: 5,
    label: 'Les Éléphants',
    title: 'Sélection de Côte d’Ivoire',
    period: 'Depuis octobre 2025',
    description:
      'Première sélection et premier but contre les Seychelles (7-0), but en CAN et homme du match en Coupe du monde contre l’Équateur.',
    kitSlug: 'cote-divoire',
  },
  {
    number: 6,
    label: 'La consécration',
    title: 'Signature au Real Madrid',
    period: '6 août 2026',
    description:
      'Rejoint le Real Madrid jusqu’en 2033 pour 125 M€ (+15 M€ de bonus). Premier but contre Villarreal (1-0) le 10 octobre 2026.',
    kitSlug: 'real-madrid',
  },
];

/**
 * Parcours interactif chapitre par chapitre :
 * chaque étape affiche l'image HD animée correspondante ET change la couleur de la page.
 */
export function AtelierBlueprint3D({ milestones = [] }: { milestones?: CareerMilestoneRow[] }) {
  const { setActiveSlug } = useKitTheme();
  const [index, setIndex] = useState(STEPS.length - 1);
  const step = STEPS[index];
  const kit = getKitBySlug(step.kitSlug);

  const milestoneCount = useMemo(() => milestones.length, [milestones]);

  const goTo = (nextIdx: number) => {
    setIndex(nextIdx);
    const target = STEPS[nextIdx];
    if (target) setActiveSlug(target.kitSlug);
  };

  return (
    <section
      aria-label="Le parcours étape par étape"
      className="blueprint-grid relative overflow-hidden border-b"
      style={{
        borderColor: 'var(--theme-border)',
        color: 'var(--text-primary)',
        paddingBlock: 'clamp(52px, 9vw, 140px)',
      }}
    >
      <div
        aria-hidden="true"
        className="font-display outline-watermark absolute -top-6 start-6 text-[clamp(4rem,13vw,11rem)] font-extrabold uppercase tracking-tighter"
      >
        Parcours
      </div>

      {/* Logo de l'équipe du chapitre actif verrouillé en filigrane discret */}
      {kit.logoUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-0 flex w-1/2 items-center justify-start overflow-hidden pl-6"
          style={{ opacity: 0.1 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={`atelier-logo-${kit.slug}`}
            src={kit.logoUrl}
            alt=""
            className="h-[72%] w-auto max-w-full select-none object-contain"
          />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <SectionHeader
            eyebrow={`02 — PARCOURS · ÉTAPE ${String(step.number).padStart(2, '0')} / ${String(STEPS.length).padStart(2, '0')}`}
            title="L’histoire,"
            highlight="chapitre par chapitre."
            subtitle={step.period}
          />
        </div>

        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="surface-card space-y-4 rounded-[var(--radius-lg)] p-6 sm:p-8">
              <p
                className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[var(--tracking-mono)]"
                style={{ color: 'var(--theme-gold)' }}
              >
                {step.label} · {step.period}
              </p>
              <h3
                className="font-display text-3xl font-bold leading-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {step.title}
              </h3>
              <p
                className="text-sm leading-relaxed sm:text-base"
                style={{ color: 'var(--text-secondary)' }}
              >
                {step.description}
              </p>

              <div className="space-y-4 pt-3">
                <div className="flex gap-1.5" role="tablist" aria-label="Étapes du parcours">
                  {STEPS.map((s, i) => (
                    <button
                      key={s.number}
                      type="button"
                      role="tab"
                      aria-selected={i === index}
                      aria-label={`Étape ${s.number} : ${s.label}`}
                      onClick={() => goTo(i)}
                      className="h-1 flex-1 rounded-full transition-colors duration-300"
                      style={{
                        backgroundColor:
                          i <= index
                            ? 'var(--theme-accent)'
                            : 'var(--theme-border)',
                      }}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => goTo(Math.max(0, index - 1))}
                    disabled={index === 0}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Précédent
                  </Button>
                  <Button
                    variant="gold"
                    size="sm"
                    onClick={() => goTo((index + 1) % STEPS.length)}
                  >
                    {index === STEPS.length - 1 ? 'Rejouer' : 'Suivant'}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[460px] lg:col-span-7 lg:max-w-[480px]">
            <AnimatedKitShowcase
              kit={kit}
              onSelectKit={(slug) => {
                const found = STEPS.findIndex((s) => s.kitSlug === slug);
                if (found >= 0) goTo(found);
                else setActiveSlug(slug);
              }}
              showControls
              showSwatches={false}
              heightClass="aspect-[3/4]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
