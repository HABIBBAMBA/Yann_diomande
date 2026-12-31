'use client';

import { useMemo, useState } from 'react';
import { Award, ChevronLeft, ChevronRight, Sparkles, Trophy } from 'lucide-react';
import type { HonorTrophyRow } from '@/types/database';
import { getTrophyImageUrl } from '@/config/trophies.config';

interface TrophyShowcase3DProps {
  honors: HonorTrophyRow[];
}

/**
 * Grand Piédestal de la Trophy Room (palette émeraude #051F17 / ivoire #F4F1EA / orange #F77F00 / or #E6B84C) :
 * - Arches lumineuses de musée sur velours émeraude profond
 * - Reflet miroir au sol parfaitement centré sous la coupe sélectionnée
 * - Cartel de musée éditorial en papier ivoire #F4F1EA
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
        className="rounded-[var(--radius-xl)] border p-10 text-center text-sm"
        style={{
          backgroundColor: '#051F17',
          borderColor: '#165842',
          color: '#A9BFB4',
        }}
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
      className="relative overflow-hidden rounded-[var(--radius-xl)] border-2"
      style={{
        borderColor: '#165842',
        backgroundColor: '#051F17',
        boxShadow: '0 26px 64px -24px rgba(5, 31, 23, 0.6)',
      }}
    >
      {/* Scène galerie émeraude */}
      <div
        className="relative overflow-hidden px-4 pb-10 pt-14 sm:px-8 sm:pb-12 sm:pt-16"
        style={{ perspective: '1400px' }}
      >
        {/* Rayons de plafond champagne-or discrets */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 50% 0%, rgba(230, 184, 76, 0.20) 0%, transparent 68%)',
          }}
        />

        {/* Arches géométriques de musée en arrière-plan */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-6 flex justify-center gap-6"
        >
          <div
            className="hidden h-[300px] w-[220px] rounded-t-full border-x border-t lg:block"
            style={{ borderColor: 'rgba(244, 241, 234, 0.12)' }}
          />
          <div
            className="h-[340px] w-[280px] rounded-t-full border-x border-t sm:w-[340px]"
            style={{
              borderColor: 'rgba(230, 184, 76, 0.45)',
              backgroundColor: 'rgba(8, 46, 34, 0.45)',
            }}
          />
          <div
            className="hidden h-[300px] w-[220px] rounded-t-full border-x border-t lg:block"
            style={{ borderColor: 'rgba(244, 241, 234, 0.12)' }}
          />
        </div>

        {/* Filigrane net */}
        <div
          aria-hidden="true"
          className="font-display pointer-events-none absolute inset-x-0 top-5 select-none text-center text-[clamp(2.8rem,9vw,6.8rem)] font-extrabold uppercase leading-none tracking-tighter"
          style={{ color: 'rgba(244, 241, 234, 0.05)' }}
        >
          Palmarès
        </div>

        {/* Flèches de navigation tactiles (>= 44px) */}
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Trophée précédent"
          className="press-scale absolute start-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border transition-[transform,border-color,background-color] duration-200 hover:scale-105 hover:border-[#F77F00] sm:start-5"
          style={{
            backgroundColor: '#082E22',
            borderColor: '#165842',
            color: '#F4F1EA',
          }}
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Trophée suivant"
          className="press-scale absolute end-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border transition-[transform,border-color,background-color] duration-200 hover:scale-105 hover:border-[#F77F00] sm:end-5"
          style={{
            backgroundColor: '#082E22',
            borderColor: '#165842',
            color: '#F4F1EA',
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
            const isNational = honor.scope === 'national';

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
                    ? 'scale(1.18) translateY(-8px)'
                    : 'scale(0.9)',
                  opacity: isSelected ? 1 : 0.72,
                  zIndex: isSelected ? 15 : 5,
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Coupe flottante haute résolution */}
                <div
                  className={`relative flex h-[215px] w-full items-end justify-center ${
                    isSelected ? 'trophy-float-active' : 'trophy-float-idle'
                  }`}
                  style={{
                    filter: isSelected
                      ? 'drop-shadow(0 18px 26px rgba(0, 0, 0, 0.65))'
                      : 'drop-shadow(0 10px 18px rgba(0, 0, 0, 0.5))',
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
                        backgroundColor: '#082E22',
                        borderColor: '#E6B84C',
                        color: '#E6B84C',
                      }}
                    >
                      <Trophy className="h-12 w-12" strokeWidth={1.4} />
                      <span className="mt-1 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-widest">
                        {honor.season_or_date}
                      </span>
                    </div>
                  )}
                </div>

                {/* Reflet miroir au sol centré (sans double translateX Tailwind v4) */}
                {isSelected && imgUrl && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-[-38px] left-1/2 flex h-12 w-24 -translate-x-1/2 items-start justify-center overflow-hidden opacity-25"
                    style={{
                      transform: 'scaleY(-1)',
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

                {/* Socle laiton & émeraude */}
                <div className="relative mt-2 flex w-full flex-col items-center">
                  <div
                    className="h-2.5 w-[88%] rounded-full border transition-[border-color,background-color] duration-300"
                    style={{
                      backgroundColor: isSelected
                        ? isNational
                          ? '#F77F00'
                          : '#E6B84C'
                        : '#165842',
                      borderColor: isSelected ? '#F4F1EA' : '#1E6E53',
                    }}
                  />
                  <div
                    className="h-5 w-[94%] rounded-b-lg border-x border-b"
                    style={{
                      backgroundColor: '#082E22',
                      borderColor: isSelected ? '#E6B84C' : '#165842',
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
          style={{ color: '#A9BFB4' }}
        >
          ← Glisser pour parcourir →
        </p>
      </div>

      {/* Cartel de musée éditorial en papier ivoire #F4F1EA */}
      <div
        className="space-y-5 border-t px-5 py-6 sm:px-8 sm:py-7"
        style={{
          backgroundColor: '#F4F1EA',
          borderColor: '#DCD4C4',
          color: '#0B0D11',
        }}
      >
        {selected && (
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              {selectedImage && (
                <div
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border p-2 sm:h-24 sm:w-24"
                  style={{
                    backgroundColor: '#E7E1D3',
                    borderColor: '#DCD4C4',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedImage}
                    alt={selected.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full select-none object-contain drop-shadow-[0_6px_12px_rgba(11,13,17,0.2)]"
                  />
                </div>
              )}

              <div className="min-w-0 space-y-1.5">
                <div
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.62rem] font-semibold uppercase tracking-[0.14em]"
                  style={{
                    backgroundColor:
                      selected.scope === 'national' ? '#F77F00' : '#082E22',
                    borderColor:
                      selected.scope === 'national' ? '#F77F00' : '#082E22',
                    color:
                      selected.scope === 'national' ? '#082E22' : '#F4F1EA',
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
                  className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl"
                  style={{ color: '#0B0D11' }}
                >
                  {selected.title}
                </h2>
                {selected.team_name && (
                  <p className="text-xs sm:text-sm" style={{ color: '#595348' }}>
                    {selected.team_name}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 md:flex-col md:items-end md:gap-0.5">
              <Sparkles className="h-4 w-4 md:hidden" style={{ color: '#8F6512' }} />
              <p
                className="font-display text-3xl font-extrabold tabular-nums tracking-tight sm:text-5xl"
                style={{ color: '#8F6512' }}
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
