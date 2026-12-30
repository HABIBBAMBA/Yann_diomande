'use client';

import { useMemo, useState } from 'react';
import { Award, ChevronLeft, ChevronRight, Sparkles, Trophy } from 'lucide-react';
import type { HonorTrophyRow } from '@/types/database';
import { getTrophyImageUrl } from '@/config/trophies.config';

interface TrophyShowcase3DProps {
  honors: HonorTrophyRow[];
}

/**
 * Grand Piédestal de la Trophy Room (60/120 fps, composite-only) :
 * - Triple projecteur doré volumétrique descendant sur la pièce choisie
 * - Arches lumineuses de musée inspirées du Santiago Bernabéu
 * - Reflet miroir au sol sur socle en laiton brossé
 * - Navigation clavier/tactile >= 44px et ruban horizontal épuré sur mobile
 */
export function TrophyShowcase3D({ honors }: TrophyShowcase3DProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const safeIndex = honors.length > 0 ? selectedIndex % honors.length : 0;
  const selected = honors[safeIndex] ?? null;

  const selectedImage = useMemo(
    () => (selected ? getTrophyImageUrl(selected.honor_key) : null),
    [selected]
  );

  if (honors.length === 0) {
    return (
      <div
        className="surface-panel rounded-[var(--radius-xl)] p-10 text-center text-sm"
        style={{ color: 'var(--text-muted)' }}
      >
        Trophées et distinctions à venir.
      </div>
    );
  }

  const go = (dir: -1 | 1) => {
    setSelectedIndex((idx) => (idx + dir + honors.length) % honors.length);
  };

  return (
    <div
      className="relative overflow-hidden rounded-[var(--radius-xl)] border"
      style={{
        borderColor: 'rgba(242, 204, 118, 0.34)',
        background:
          'linear-gradient(180deg, rgba(28, 22, 12, 0.94) 0%, rgba(16, 13, 8, 0.96) 55%, rgba(10, 8, 6, 0.98) 100%)',
        boxShadow:
          '0 32px 90px -28px rgba(230, 185, 86, 0.28), inset 0 1px 0 rgba(255, 238, 190, 0.28)',
      }}
    >
      {/* Scène galerie dorée */}
      <div
        className="relative overflow-hidden px-4 pb-10 pt-14 sm:px-8 sm:pb-12 sm:pt-16"
        style={{ perspective: '1400px' }}
      >
        {/* Rayons de plafond champagne-or */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 50% 0%, rgba(255, 225, 145, 0.28) 0%, rgba(230, 185, 86, 0.11) 42%, transparent 74%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
          style={{
            background:
              'radial-gradient(ellipse 75% 80% at 50% 100%, rgba(242, 204, 118, 0.16) 0%, transparent 72%)',
          }}
        />

        {/* Arches de cathédrale / vitrine de musée en arrière-plan */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-6 flex justify-center gap-6 opacity-40"
        >
          <div
            className="hidden h-[300px] w-[220px] rounded-t-full border-x border-t lg:block"
            style={{ borderColor: 'rgba(242, 204, 118, 0.22)' }}
          />
          <div
            className="h-[340px] w-[280px] rounded-t-full border-x border-t sm:w-[340px]"
            style={{
              borderColor: 'rgba(255, 232, 168, 0.42)',
              boxShadow: 'inset 0 24px 60px -24px rgba(255, 220, 130, 0.22)',
            }}
          />
          <div
            className="hidden h-[300px] w-[220px] rounded-t-full border-x border-t lg:block"
            style={{ borderColor: 'rgba(242, 204, 118, 0.22)' }}
          />
        </div>

        {/* Filigrane lumineux */}
        <div
          aria-hidden="true"
          className="font-display pointer-events-none absolute inset-x-0 top-4 select-none text-center text-[clamp(3.2rem,10vw,7.6rem)] italic leading-none tracking-tight"
          style={{ color: 'rgba(255, 232, 175, 0.06)' }}
        >
          Salle des Trophées
        </div>

        {/* Flèches de navigation tactiles (>= 44px) */}
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Trophée précédent"
          className="press-scale absolute start-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color,background-color] duration-200 hover:scale-105 hover:border-[#F7E3A8] hover:bg-[#F7E3A8]/15 sm:start-5"
          style={{
            backgroundColor: 'rgba(20, 16, 10, 0.72)',
            borderColor: 'rgba(242, 204, 118, 0.36)',
            color: '#FFF6DE',
          }}
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Trophée suivant"
          className="press-scale absolute end-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border backdrop-blur-md transition-[transform,border-color,background-color] duration-200 hover:scale-105 hover:border-[#F7E3A8] hover:bg-[#F7E3A8]/15 sm:end-5"
          style={{
            backgroundColor: 'rgba(20, 16, 10, 0.72)',
            borderColor: 'rgba(242, 204, 118, 0.36)',
            color: '#FFF6DE',
          }}
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
        </button>

        {/* Galerie des trophées */}
        <div
          className="relative z-10 mx-auto flex max-w-6xl snap-x snap-mandatory items-end justify-start gap-4 overflow-x-auto overscroll-x-contain scroll-px-6 pb-12 pt-14 [scrollbar-width:none] sm:gap-6 lg:justify-center [&::-webkit-scrollbar]:hidden"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {honors.map((honor, idx) => {
            const isSelected = idx === safeIndex;
            const imgUrl = getTrophyImageUrl(honor.honor_key);
            const isCollective = honor.category === 'collective';

            return (
              <button
                key={honor.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-pressed={isSelected}
                aria-label={`${honor.title} (${honor.season_or_date})`}
                className="group relative flex w-[134px] shrink-0 snap-center origin-bottom flex-col items-center rounded-[var(--radius-md)] transition-[transform,opacity] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] sm:w-[152px]"
                style={{
                  transform: isSelected
                    ? 'scale(1.2) translateY(-8px)'
                    : 'scale(0.9)',
                  opacity: isSelected ? 1 : 0.78,
                  zIndex: isSelected ? 15 : 5,
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Faisceau de lumière doré intense sur le trophée sélectionné */}
                {isSelected && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-16 left-1/2 h-[330px] w-[140%] -translate-x-1/2"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(255, 232, 165, 0.30) 0%, rgba(242, 204, 118, 0.12) 48%, rgba(242, 204, 118, 0) 100%)',
                        clipPath: 'polygon(30% 0%, 70% 0%, 100% 100%, 0% 100%)',
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255, 224, 130, 0.28) 0%, transparent 70%)',
                      }}
                    />
                  </>
                )}

                {/* Coupe flottante haute résolution */}
                <div
                  className={`relative flex h-[215px] w-full items-end justify-center ${
                    isSelected ? 'trophy-float-active' : 'trophy-float-idle'
                  }`}
                  style={{
                    filter: isSelected
                      ? 'drop-shadow(0 20px 30px rgba(242, 199, 92, 0.32)) drop-shadow(0 18px 26px rgba(0, 0, 0, 0.72))'
                      : 'drop-shadow(0 10px 18px rgba(0, 0, 0, 0.52))',
                  }}
                >
                  {imgUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgUrl}
                      alt={honor.title}
                      loading={idx < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="h-full w-auto max-w-full select-none object-contain"
                      draggable={false}
                    />
                  ) : (
                    <div
                      className="flex h-32 w-32 flex-col items-center justify-center rounded-full border-2"
                      style={{
                        backgroundColor: 'rgba(30, 24, 14, 0.9)',
                        borderColor: '#F2CC76',
                        color: '#F7E3A8',
                      }}
                    >
                      <Trophy className="h-12 w-12" strokeWidth={1.4} />
                      <span className="mt-1 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-widest">
                        {honor.season_or_date}
                      </span>
                    </div>
                  )}
                </div>

                {/* Reflet miroir au sol sur la pièce maîtresse */}
                {isSelected && imgUrl && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-[-38px] left-1/2 flex h-12 w-24 -translate-x-1/2 items-start justify-center overflow-hidden opacity-25"
                    style={{
                      transform: 'translateX(-50%) scaleY(-1)',
                      maskImage: 'linear-gradient(to bottom, white 0%, transparent 90%)',
                      WebkitMaskImage: 'linear-gradient(to bottom, white 0%, transparent 90%)',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt=""
                      className="h-[180px] w-auto object-contain"
                      draggable={false}
                    />
                  </div>
                )}

                {/* Socle en laiton doré & marbre noir */}
                <div className="relative mt-2 flex w-full flex-col items-center">
                  <div
                    className="h-2.5 w-[88%] rounded-full border transition-[border-color,background-color,box-shadow] duration-300"
                    style={{
                      background: isSelected
                        ? 'linear-gradient(90deg, #9A7020 0%, #FCE9B0 50%, #9A7020 100%)'
                        : 'linear-gradient(90deg, #2B2418 0%, #52432A 50%, #2B2418 100%)',
                      borderColor: isSelected
                        ? '#FFF0C2'
                        : 'rgba(242, 204, 118, 0.25)',
                      boxShadow: isSelected
                        ? isCollective
                          ? '0 0 28px 2px rgba(255, 224, 130, 0.55)'
                          : '0 0 24px 0px rgba(242, 204, 118, 0.42)'
                        : 'none',
                    }}
                  />
                  <div
                    className="h-5 w-[94%] rounded-b-lg border-x border-b"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(46, 36, 20, 0.92) 0%, rgba(16, 12, 7, 0.98) 100%)',
                      borderColor: isSelected
                        ? 'rgba(242, 204, 118, 0.36)'
                        : 'rgba(242, 204, 118, 0.14)',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <p
          aria-hidden="true"
          className="text-center font-[family-name:var(--font-mono)] text-[0.62rem] uppercase tracking-[0.16em] lg:hidden"
          style={{ color: 'rgba(247, 227, 168, 0.62)' }}
        >
          ← Glisser pour parcourir →
        </p>
      </div>

      {/* Cartel de musée doré */}
      <div
        className="space-y-5 border-t px-5 py-6 sm:px-8 sm:py-7"
        style={{
          background:
            'linear-gradient(180deg, rgba(28, 22, 12, 0.92) 0%, rgba(14, 11, 7, 0.96) 100%)',
          borderColor: 'rgba(242, 204, 118, 0.26)',
        }}
      >
        {selected && (
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              {selectedImage && (
                <div
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border p-2 sm:h-24 sm:w-24"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 35%, rgba(255, 228, 150, 0.2), rgba(14, 11, 7, 0.92))',
                    borderColor: 'rgba(242, 204, 118, 0.36)',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedImage}
                    alt={selected.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full select-none object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
                  />
                </div>
              )}

              <div className="min-w-0 space-y-1.5">
                <div
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.62rem] font-semibold uppercase tracking-[0.14em]"
                  style={{
                    backgroundColor: 'rgba(242, 204, 118, 0.12)',
                    borderColor: 'rgba(242, 204, 118, 0.35)',
                    color: '#FCE9B0',
                  }}
                >
                  {selected.category === 'collective' ? (
                    <Trophy className="h-3 w-3" strokeWidth={1.75} />
                  ) : (
                    <Award className="h-3 w-3" strokeWidth={1.75} />
                  )}
                  <span>
                    {selected.category === 'collective'
                      ? 'Titre collectif'
                      : 'Distinction individuelle'}
                  </span>
                </div>

                <h2
                  className="font-display text-2xl font-medium leading-tight sm:text-3xl"
                  style={{ color: '#FFFBF2' }}
                >
                  {selected.title}
                </h2>
                {selected.team_name && (
                  <p className="text-xs sm:text-sm" style={{ color: 'rgba(255, 244, 214, 0.72)' }}>
                    {selected.team_name}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 md:flex-col md:items-end md:gap-0.5">
              <Sparkles className="h-4 w-4 md:hidden" style={{ color: '#F2CC76' }} />
              <p
                className="font-display text-3xl font-semibold italic tabular-nums sm:text-5xl"
                style={{
                  background: 'linear-gradient(135deg, #FFF3CC 0%, #E6B956 60%, #C48F2D 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {selected.season_or_date}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
