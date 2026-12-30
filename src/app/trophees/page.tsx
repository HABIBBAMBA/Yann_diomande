import type { Metadata } from 'next';
import { Award, ExternalLink, Handshake, Sparkles, Trophy } from 'lucide-react';
import { loadSiteData } from '@/lib/stats/queries';
import { formatDateFr } from '@/lib/stats/rating';
import { TrophyShowcase3D } from '@/components/three/TrophyShowcase3D';
import { getTrophyImageUrl } from '@/config/trophies.config';
import { getPartnerLogoUrl } from '@/config/partners.config';
import { Reveal } from '@/components/ui/Reveal';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Salle des Trophées',
  description:
    'La Trophy Room lumineuse de Yann Diomandé : titres collectifs, récompenses individuelles et partenaires.',
};

const GOLD_MOTES = [
  { left: '8%', top: '12%', size: 3, dur: '7.5s', delay: '0s' },
  { left: '16%', top: '28%', size: 2, dur: '9s', delay: '1.2s' },
  { left: '24%', top: '9%', size: 4, dur: '8.2s', delay: '0.4s' },
  { left: '34%', top: '22%', size: 2, dur: '6.8s', delay: '2.1s' },
  { left: '44%', top: '14%', size: 3, dur: '8.6s', delay: '0.9s' },
  { left: '53%', top: '8%', size: 2, dur: '7.2s', delay: '1.7s' },
  { left: '62%', top: '19%', size: 4, dur: '9.4s', delay: '0.2s' },
  { left: '72%', top: '11%', size: 3, dur: '7.9s', delay: '2.6s' },
  { left: '81%', top: '25%', size: 2, dur: '8.5s', delay: '0.8s' },
  { left: '90%', top: '15%', size: 3, dur: '6.9s', delay: '1.5s' },
  { left: '12%', top: '52%', size: 2, dur: '8.8s', delay: '1.9s' },
  { left: '88%', top: '48%', size: 3, dur: '9.1s', delay: '0.6s' },
];

export default async function TropheesPage() {
  const { honors, partnerships } = await loadSiteData();

  const collective = honors.filter((h) => h.category === 'collective');
  const individual = honors.filter((h) => h.category === 'individual');
  const activePartners = partnerships.filter((p) => p.is_active);

  return (
    <div
      className="relative min-h-[calc(100dvh-4rem)] overflow-x-clip"
      style={{
        background:
          'linear-gradient(180deg, #17120A 0%, #0E0B07 38%, #090705 100%)',
        color: '#FFFBF2',
      }}
    >
      {/* Voûte lumineuse champagne-or qui illumine toute la salle */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-x-0 top-0 h-[760px]"
          style={{
            background:
              'radial-gradient(ellipse 85% 65% at 50% -6%, rgba(255, 224, 138, 0.34) 0%, rgba(226, 178, 76, 0.14) 40%, transparent 74%)',
          }}
        />
        <div
          className="absolute -left-24 top-48 h-[480px] w-[420px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 212, 112, 0.12) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -right-24 top-72 h-[520px] w-[460px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 226, 148, 0.11) 0%, transparent 70%)',
          }}
        />

        {/* Poussière d'or en suspension */}
        {GOLD_MOTES.map((m, i) => (
          <span
            key={i}
            className="gold-mote absolute rounded-full"
            style={
              {
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                backgroundColor: '#FFE8A3',
                boxShadow: '0 0 10px 1px rgba(255, 222, 130, 0.7)',
                '--mote-dur': m.dur,
                '--mote-delay': m.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto max-w-[1320px] space-y-20 px-4 pb-24 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        {/* 1. ENTRÉE MAJESTUEUSE DE LA SALLE DES TROPHÉES */}
        <header className="mx-auto max-w-3xl space-y-6 text-center">
          <Reveal>
            <p
              className="inline-flex items-center gap-2 rounded-full border px-4 py-1 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.2em]"
              style={{
                borderColor: 'rgba(255, 226, 148, 0.42)',
                backgroundColor: 'rgba(255, 222, 130, 0.1)',
                color: '#FCE9B0',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Trophy Room · Palmarès</span>
            </p>
          </Reveal>

          <Reveal delayMs={60}>
            <h1
              className="font-display font-medium leading-[0.98] tracking-[-0.025em]"
              style={{
                fontSize: 'clamp(3rem, 7.2vw, 5.8rem)',
                color: '#FFFBF2',
                textShadow: '0 10px 44px rgba(242, 199, 92, 0.24)',
              }}
            >
              La Salle{' '}
              <span
                className="italic"
                style={{
                  background:
                    'linear-gradient(135deg, #FFF7DC 0%, #F2CC76 48%, #C8932E 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                des Trophées
              </span>
            </h1>
          </Reveal>

          <Reveal delayMs={120}>
            <p
              className="mx-auto max-w-2xl text-sm leading-relaxed sm:text-lg"
              style={{ color: 'rgba(255, 245, 220, 0.78)' }}
            >
              Des États-Unis à Madrid, de la Bundesliga à l’Afrique : chaque coupe
              exposée sous les projecteurs témoigne d’une ascension fulgurante.
            </p>
          </Reveal>

          {/* Compteurs de collection (calculés depuis Supabase) */}
          <Reveal delayMs={180}>
            <dl
              className="mx-auto grid max-w-xl grid-cols-3 divide-x rounded-2xl border backdrop-blur-md"
              style={{
                backgroundColor: 'rgba(255, 240, 200, 0.06)',
                borderColor: 'rgba(242, 204, 118, 0.28)',
                boxShadow: 'inset 0 1px 0 rgba(255, 244, 210, 0.2)',
              }}
            >
              {[
                { label: 'Total', value: honors.length },
                { label: 'Individuels', value: individual.length },
                { label: 'Collectif', value: collective.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="px-3 py-4 sm:px-6"
                  style={{ borderColor: 'rgba(242, 204, 118, 0.2)' }}
                >
                  <dt
                    className="font-display text-3xl font-semibold tabular-nums sm:text-4xl"
                    style={{ color: '#FCE9B0' }}
                  >
                    {stat.value}
                  </dt>
                  <dd
                    className="mt-0.5 font-[family-name:var(--font-mono)] text-[0.62rem] uppercase tracking-[0.14em]"
                    style={{ color: 'rgba(255, 245, 220, 0.65)' }}
                  >
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </header>

        {/* 2. GRAND PIÉDESTAL INTERACTIF */}
        <section aria-label="Piédestal interactif des trophées">
          <TrophyShowcase3D honors={honors} />
        </section>

        {/* 3. VITRINE I — TITRES COLLECTIFS */}
        <section className="space-y-8">
          <div className="flex flex-col items-center gap-2 text-center">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
              style={{ color: '#F2CC76' }}
            >
              Vitrine I · {String(collective.length).padStart(2, '0')}
            </p>
            <h2
              className="font-display text-3xl font-medium sm:text-5xl"
              style={{ color: '#FFFBF2' }}
            >
              Titres{' '}
              <span className="italic" style={{ color: '#FCE9B0' }}>
                collectifs
              </span>
            </h2>
          </div>

          {collective.length === 0 ? (
            <p className="rounded-2xl border border-white/10 p-6 text-center text-sm" style={{ color: 'rgba(255,245,220,0.65)' }}>
              Titres collectifs à venir.
            </p>
          ) : (
            <ul
              className={
                collective.length === 1
                  ? 'mx-auto max-w-3xl'
                  : 'grid gap-6 md:grid-cols-2'
              }
            >
              {collective.map((h, idx) => {
                const imgUrl = getTrophyImageUrl(h.honor_key);
                return (
                  <Reveal key={h.id} delayMs={idx * 70}>
                    <li
                      className="group relative flex flex-col items-center gap-6 overflow-hidden rounded-[var(--radius-xl)] border p-8 text-center sm:flex-row sm:p-10 sm:text-left"
                      style={{
                        borderColor: 'rgba(242, 204, 118, 0.36)',
                        background:
                          'linear-gradient(145deg, rgba(42, 32, 16, 0.72) 0%, rgba(16, 12, 8, 0.92) 100%)',
                        boxShadow:
                          '0 24px 64px -24px rgba(242, 199, 92, 0.28), inset 0 1px 0 rgba(255, 240, 196, 0.28)',
                      }}
                    >
                      {/* Faisceau doré d'écrin */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-12 left-1/2 h-64 w-80 -translate-x-1/2 sm:left-28 sm:translate-x-0"
                        style={{
                          background:
                            'radial-gradient(ellipse at top, rgba(255, 224, 138, 0.28) 0%, transparent 72%)',
                        }}
                      />

                      <div className="relative flex h-44 w-40 shrink-0 items-end justify-center sm:h-48 sm:w-44">
                        {imgUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgUrl}
                            alt={h.title}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-auto max-w-full select-none object-contain drop-shadow-[0_18px_28px_rgba(242,199,92,0.28)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5 group-hover:scale-105"
                          />
                        ) : (
                          <Trophy className="h-20 w-20" strokeWidth={1.25} style={{ color: '#FCE9B0' }} />
                        )}
                      </div>

                      <div className="relative z-10 space-y-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]"
                          style={{
                            backgroundColor: 'rgba(242, 204, 118, 0.14)',
                            borderColor: 'rgba(242, 204, 118, 0.36)',
                            color: '#FCE9B0',
                          }}
                        >
                          <Trophy className="h-3 w-3" />
                          <span>{h.season_or_date}</span>
                        </span>
                        <h3 className="font-display text-3xl font-medium leading-tight sm:text-4xl" style={{ color: '#FFFBF2' }}>
                          {h.title}
                        </h3>
                        {h.team_name && (
                          <p className="text-sm" style={{ color: 'rgba(255, 245, 220, 0.72)' }}>
                            {h.team_name}
                          </p>
                        )}
                      </div>
                    </li>
                  </Reveal>
                );
              })}
            </ul>
          )}
        </section>

        {/* 4. VITRINE II — DISTINCTIONS INDIVIDUELLES (vitrines de verre illuminées) */}
        <section className="space-y-8">
          <div className="flex flex-col items-center gap-2 text-center">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
              style={{ color: '#F2CC76' }}
            >
              Vitrine II · {String(individual.length).padStart(2, '0')}
            </p>
            <h2
              className="font-display text-3xl font-medium sm:text-5xl"
              style={{ color: '#FFFBF2' }}
            >
              Distinctions{' '}
              <span className="italic" style={{ color: '#FCE9B0' }}>
                individuelles
              </span>
            </h2>
          </div>

          {individual.length === 0 ? (
            <p className="rounded-2xl border border-white/10 p-6 text-center text-sm" style={{ color: 'rgba(255,245,220,0.65)' }}>
              Distinctions individuelles à venir.
            </p>
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {individual.map((h, idx) => {
                const imgUrl = getTrophyImageUrl(h.honor_key);
                const isNational = h.scope === 'national';
                return (
                  <Reveal key={h.id} delayMs={Math.min(idx * 55, 220)}>
                    <li
                      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border p-6 text-center transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1"
                      style={{
                        borderColor: isNational
                          ? 'rgba(255, 178, 72, 0.34)'
                          : 'rgba(242, 204, 118, 0.24)',
                        background:
                          'linear-gradient(180deg, rgba(36, 28, 15, 0.64) 0%, rgba(15, 12, 8, 0.9) 100%)',
                        boxShadow: 'inset 0 1px 0 rgba(255, 240, 198, 0.18)',
                      }}
                    >
                      {/* Projecteur vertical dans chaque vitrine */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-52"
                        style={{
                          background: isNational
                            ? 'radial-gradient(ellipse 68% 95% at 50% 0%, rgba(255, 168, 56, 0.26) 0%, transparent 72%)'
                            : 'radial-gradient(ellipse 68% 95% at 50% 0%, rgba(255, 228, 150, 0.24) 0%, transparent 72%)',
                        }}
                      />

                      <div className="relative z-10 flex h-48 items-end justify-center pb-3 pt-4">
                        {imgUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgUrl}
                            alt={h.title}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-auto max-w-full select-none object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.62)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5 group-hover:scale-105"
                          />
                        ) : (
                          <Award className="h-16 w-16" strokeWidth={1.25} style={{ color: '#FCE9B0' }} />
                        )}
                      </div>

                      {/* Fin socle doré */}
                      <div
                        aria-hidden="true"
                        className="mx-auto mb-5 h-px w-2/3"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(255, 228, 150, 0.65) 50%, transparent 100%)',
                        }}
                      />

                      <div className="relative z-10 space-y-1.5">
                        <p
                          className="font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: isNational ? '#FFB24A' : '#F2CC76' }}
                        >
                          {h.season_or_date}
                          {isNational ? ' · Sélection' : ''}
                        </p>
                        <h3
                          className="font-display text-2xl font-medium leading-snug"
                          style={{ color: '#FFFBF2' }}
                        >
                          {h.title}
                        </h3>
                        {h.team_name && (
                          <p className="text-xs" style={{ color: 'rgba(255, 245, 220, 0.62)' }}>
                            {h.team_name}
                          </p>
                        )}
                      </div>
                    </li>
                  </Reveal>
                );
              })}
            </ul>
          )}
        </section>

        {/* 5. PARTENAIRES OFFICIELS */}
        {activePartners.length > 0 && (
          <section className="space-y-8 border-t pt-16" style={{ borderColor: 'rgba(242, 204, 118, 0.18)' }}>
            <div className="flex flex-col items-center gap-2 text-center">
              <p
                className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
                style={{ color: '#F2CC76' }}
              >
                Partenaires & représentation
              </p>
              <h2
                className="font-display text-3xl font-medium sm:text-4xl"
                style={{ color: '#FFFBF2' }}
              >
                Ils accompagnent{' '}
                <span className="italic" style={{ color: '#FCE9B0' }}>
                  l’ascension
                </span>
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {activePartners.map((p, idx) => {
                const logoUrl = getPartnerLogoUrl(p.partner_key, p.name);
                return (
                  <Reveal key={p.id} delayMs={idx * 65}>
                    <article
                      className="group flex h-full flex-col justify-between rounded-[var(--radius-xl)] border p-6 transition-[transform,border-color] duration-300 hover:-translate-y-1"
                      style={{
                        borderColor: 'rgba(242, 204, 118, 0.22)',
                        background:
                          'linear-gradient(180deg, rgba(30, 24, 14, 0.56) 0%, rgba(14, 11, 7, 0.86) 100%)',
                      }}
                    >
                      <div className="space-y-4">
                        <p
                          className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.62rem] font-medium uppercase tracking-[0.14em]"
                          style={{ color: '#F2CC76' }}
                        >
                          <Handshake className="h-3.5 w-3.5" />
                          <span>{p.category ?? 'Partenaire'}</span>
                        </p>

                        {logoUrl ? (
                          <div
                            className="flex h-28 w-full items-center justify-center rounded-2xl border p-5 transition-transform duration-300 group-hover:scale-[1.02]"
                            style={{
                              backgroundColor: '#FFFFFF',
                              borderColor: 'rgba(242, 204, 118, 0.42)',
                              boxShadow: '0 14px 34px -14px rgba(242, 199, 92, 0.22)',
                            }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={logoUrl}
                              alt={p.name}
                              className="max-h-full max-w-full select-none object-contain transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                              loading="lazy"
                            />
                            <h3 className="sr-only">{p.name}</h3>
                          </div>
                        ) : (
                          <h3 className="font-display text-2xl font-medium" style={{ color: '#FFFBF2' }}>
                            {p.name}
                          </h3>
                        )}

                        {p.started_at && (
                          <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: 'rgba(255,245,220,0.62)' }}>
                            Depuis {formatDateFr(p.started_at)}
                          </p>
                        )}
                      </div>

                      {p.url && (
                        <div className="mt-5 border-t pt-3.5" style={{ borderColor: 'rgba(242, 204, 118, 0.14)' }}>
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.12em] hover:underline"
                            style={{ color: '#FCE9B0' }}
                          >
                            <span>Site officiel</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
