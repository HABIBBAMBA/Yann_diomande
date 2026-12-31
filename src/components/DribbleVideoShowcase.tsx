'use client';

import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { useKitTheme } from '@/components/KitThemeProvider';

interface DribbleVideoItem {
  id: string;
  label: string;
  title: string;
  channel: string;
  tag: string;
}

const DRIBBLE_VIDEOS: readonly DribbleVideoItem[] = [
  {
    id: 'TZejWrAjkRY',
    label: 'Dribbles & gestes 2026',
    title: 'Yan Diomandé 2026 - Magic Dribbling Skills, Goals & Assists | HD',
    channel: 'XKM Comps',
    tag: 'Sélection dribbles',
  },
  {
    id: 'e74fwv1fv8w',
    label: '3 min en Bundesliga',
    title: '3 minutes of DIOMANDE cooking Bundesliga defenders',
    channel: 'RB Leipzig',
    tag: 'Officiel club',
  },
  {
    id: 'UICrX_bdAE4',
    label: 'Skills 2026–2027',
    title: 'Yan Diomande 2026/27 - Elite Skills, Goals & Assists | HD',
    channel: 'XKM Comps',
    tag: 'Saison en cours',
  },
  {
    id: '8TV_rRjl8-Q',
    label: '27 buts & passes (2025–2026)',
    title: 'Yan Diomande - All 27 Goals & Assists 2025/2026',
    channel: 'ScoutNation',
    tag: 'Compilation complète',
  },
];

/**
 * Salle vidéo des dribbles de Yann Diomandé (intégration YouTube officielle) :
 * - Façade HD (`maxresdefault.jpg`) : zéro JavaScript ni cookie tiers avant le clic.
 * - Utilise `youtube-nocookie.com` pour le respect de la vie privée.
 * - Attribue proprement chaque chaîne source avec lien direct vers YouTube.
 */
export function DribbleVideoShowcase() {
  const { activeKit } = useKitTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const selected = DRIBBLE_VIDEOS[activeIndex] ?? DRIBBLE_VIDEOS[0];
  const isPlaying = playingId === selected.id;
  const accent = activeKit.pageTheme.accent;

  const handleSelect = (idx: number) => {
    setActiveIndex(idx);
    const next = DRIBBLE_VIDEOS[idx];
    if (next && playingId !== null) {
      setPlayingId(next.id);
    }
  };

  return (
    <section
      aria-labelledby="dribble-videos-heading"
      className="border-b theme-transition"
      style={{
        backgroundColor: 'var(--theme-bg-alt)',
        borderColor: 'var(--theme-border)',
        paddingBlock: 'clamp(52px, 8vw, 112px)',
      }}
    >
      <div className="mx-auto max-w-[1320px] space-y-8 px-4 sm:px-6 lg:px-8">
        {/* En-tête sobre */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
              style={{ color: accent }}
            >
              En vidéo · Compilations HD
            </p>
            <h2
              id="dribble-videos-heading"
              className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Ses dribbles{' '}
              <span style={{ color: accent }}>en action</span>
            </h2>
          </div>

          <a
            href={`https://www.youtube.com/watch?v=${selected.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 self-start font-[family-name:var(--font-mono)] text-[0.68rem] font-medium uppercase tracking-[0.12em] transition-opacity hover:opacity-80 sm:self-auto"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Ouvrir sur YouTube</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Lecteur principal 16:9 */}
        <div
          className="relative overflow-hidden rounded-[var(--radius-xl)] border-2"
          style={{
            borderColor: '#082E22',
            backgroundColor: '#051F17',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="relative aspect-video w-full">
            {isPlaying ? (
              <iframe
                key={selected.id}
                src={`https://www.youtube-nocookie.com/embed/${selected.id}?autoplay=1&rel=0&modestbranding=1`}
                title={selected.title}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlayingId(selected.id)}
                aria-label={`Lire la vidéo : ${selected.title}`}
                className="group relative flex h-full w-full items-center justify-center overflow-hidden text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.ytimg.com/vi/${selected.id}/maxresdefault.jpg`}
                  alt={selected.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(5,31,23,0.18) 0%, rgba(5,31,23,0.18) 45%, rgba(5,31,23,0.88) 100%)',
                  }}
                />

                {/* Bouton lecture central net */}
                <span
                  className="press-scale relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 transition-transform duration-200 group-hover:scale-105 sm:h-20 sm:w-20"
                  style={{
                    backgroundColor: '#F77F00',
                    borderColor: '#F4F1EA',
                  }}
                >
                  <Play
                    className="ml-1 h-7 w-7 sm:h-8 sm:w-8"
                    fill="#082E22"
                    color="#082E22"
                  />
                </span>

                {/* Titre & chaîne en bas de l'affiche */}
                <div className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-end justify-between gap-3 p-4 sm:p-7">
                  <div className="space-y-1">
                    <span
                      className="inline-block rounded-full border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.6rem] font-semibold uppercase tracking-[0.14em]"
                      style={{
                        backgroundColor: '#082E22',
                        borderColor: '#F77F00',
                        color: '#F77F00',
                      }}
                    >
                      {selected.tag} · {selected.channel}
                    </span>
                    <p
                      className="font-display text-xl font-bold leading-tight sm:text-3xl"
                      style={{ color: '#F4F1EA' }}
                    >
                      {selected.label}
                    </p>
                  </div>
                  <span
                    className="rounded-full px-3.5 py-1.5 text-xs font-bold"
                    style={{ backgroundColor: '#F77F00', color: '#082E22' }}
                  >
                    Appuyer pour lire
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Playlist horizontale sur mobile / 4 colonnes sur bureau */}
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {DRIBBLE_VIDEOS.map((video, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => handleSelect(idx)}
                aria-pressed={active}
                className="press-scale group relative flex w-[72vw] max-w-[260px] shrink-0 snap-start flex-col overflow-hidden rounded-[var(--radius-lg)] border text-left transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 sm:w-auto sm:max-w-none"
                style={{
                  borderColor: active ? '#F77F00' : 'var(--theme-border)',
                  backgroundColor: active ? '#082E22' : 'var(--theme-surface-card)',
                }}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#051F17]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    style={{ opacity: active ? 1 : 0.85 }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border"
                    style={{
                      backgroundColor: active ? '#F77F00' : '#082E22',
                      borderColor: '#F4F1EA',
                    }}
                  >
                    <Play
                      className="ml-0.5 h-3 w-3"
                      fill={active ? '#082E22' : '#F4F1EA'}
                      color={active ? '#082E22' : '#F4F1EA'}
                    />
                  </span>
                </div>

                <div className="space-y-0.5 p-3.5">
                  <p
                    className="font-[family-name:var(--font-mono)] text-[0.6rem] font-semibold uppercase tracking-[0.12em]"
                    style={{ color: active ? '#F77F00' : 'var(--theme-accent)' }}
                  >
                    {video.channel}
                  </p>
                  <p
                    className="truncate text-sm font-semibold"
                    style={{ color: active ? '#F4F1EA' : 'var(--text-primary)' }}
                  >
                    {video.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
