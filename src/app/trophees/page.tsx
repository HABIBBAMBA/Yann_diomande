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
    'La Trophy Room de Yann Diomandé : titres collectifs, récompenses individuelles et partenaires.',
};

export default async function TropheesPage() {
  const { honors, partnerships } = await loadSiteData();

  const collective = honors.filter((h) => h.category === 'collective');
  const individual = honors.filter((h) => h.category === 'individual');
  const activePartners = partnerships.filter((p) => p.is_active);

  return (
    <div
      className="relative min-h-[calc(100dvh-4rem)] overflow-x-clip"
      style={{
        backgroundColor: '#082E22',
        color: '#F4F1EA',
      }}
    >
      <div className="relative z-10 mx-auto max-w-[1320px] space-y-20 px-4 pb-24 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        {/* 1. ENTRÉE MAJESTUEUSE DE LA SALLE DES TROPHÉES */}
        <header className="mx-auto max-w-3xl space-y-6 text-center">
          <Reveal>
            <p
              className="inline-flex items-center gap-2 rounded-full border px-4 py-1 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.2em]"
              style={{
                borderColor: '#F77F00',
                backgroundColor: '#051F17',
                color: '#F77F00',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Trophy Room · Palmarès</span>
            </p>
          </Reveal>

          <Reveal delayMs={60}>
            <h1
              className="font-display font-extrabold leading-[0.96] tracking-[-0.035em]"
              style={{
                fontSize: 'clamp(3rem, 7.2vw, 5.6rem)',
                color: '#F4F1EA',
              }}
            >
              La Salle{' '}
              <span style={{ color: '#F77F00' }}>des Trophées</span>
            </h1>
          </Reveal>

          <Reveal delayMs={120}>
            <p
              className="mx-auto max-w-2xl text-sm leading-relaxed sm:text-lg"
              style={{ color: '#D8E2DC' }}
            >
              Des États-Unis à Madrid, de la Bundesliga à l’Afrique : chaque coupe
              exposée témoigne d’une ascension fulgurante.
            </p>
          </Reveal>

          {/* Compteurs de collection en papier ivoire #F4F1EA */}
          <Reveal delayMs={180}>
            <dl
              className="mx-auto grid max-w-xl grid-cols-3 divide-x rounded-2xl border"
              style={{
                backgroundColor: '#F4F1EA',
                borderColor: '#DCD4C4',
                color: '#0B0D11',
              }}
            >
              {[
                { label: 'Total', value: honors.length, color: '#0B0D11' },
                { label: 'Individuels', value: individual.length, color: '#8F6512' },
                { label: 'Collectif', value: collective.length, color: '#082E22' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="px-3 py-4 sm:px-6"
                  style={{ borderColor: '#DCD4C4' }}
                >
                  <dt
                    className="font-display text-3xl font-extrabold tabular-nums sm:text-4xl"
                    style={{ color: stat.color }}
                  >
                    {stat.value}
                  </dt>
                  <dd
                    className="mt-0.5 font-[family-name:var(--font-mono)] text-[0.62rem] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: '#595348' }}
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

        {/* 3. VITRINE I — TITRES COLLECTIFS (split ivoire / sable) */}
        <section className="space-y-8">
          <div className="flex flex-col items-center gap-2 text-center">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
              style={{ color: '#E6B84C' }}
            >
              Vitrine I · {String(collective.length).padStart(2, '0')}
            </p>
            <h2
              className="font-display text-3xl font-bold sm:text-5xl"
              style={{ color: '#F4F1EA' }}
            >
              Titres{' '}
              <span style={{ color: '#E6B84C' }}>collectifs</span>
            </h2>
          </div>

          {collective.length === 0 ? (
            <p
              className="rounded-2xl border p-6 text-center text-sm"
              style={{ borderColor: '#165842', color: '#A9BFB4' }}
            >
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
                      className="group grid overflow-hidden rounded-[var(--radius-xl)] border sm:grid-cols-5"
                      style={{
                        borderColor: '#DCD4C4',
                        backgroundColor: '#F4F1EA',
                        color: '#0B0D11',
                      }}
                    >
                      <div
                        className="flex h-48 items-end justify-center p-6 sm:col-span-2 sm:h-auto"
                        style={{ backgroundColor: '#E7E1D3' }}
                      >
                        {imgUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgUrl}
                            alt={h.title}
                            loading="lazy"
                            decoding="async"
                            className="h-full max-h-44 w-auto max-w-full select-none object-contain drop-shadow-[0_14px_22px_rgba(11,13,17,0.22)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:scale-105"
                          />
                        ) : (
                          <Trophy className="h-20 w-20" strokeWidth={1.25} style={{ color: '#8F6512' }} />
                        )}
                      </div>

                      <div className="flex flex-col justify-center space-y-2.5 p-7 sm:col-span-3 sm:p-10">
                        <span
                          className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-0.5 font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]"
                          style={{
                            backgroundColor: '#082E22',
                            color: '#F4F1EA',
                          }}
                        >
                          <Trophy className="h-3 w-3" />
                          <span>{h.season_or_date}</span>
                        </span>
                        <h3 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl" style={{ color: '#0B0D11' }}>
                          {h.title}
                        </h3>
                        {h.team_name && (
                          <p className="text-sm font-medium" style={{ color: '#595348' }}>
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

        {/* 4. VITRINE II — DISTINCTIONS INDIVIDUELLES (ivoire vs orange/émeraude) */}
        <section className="space-y-8">
          <div className="flex flex-col items-center gap-2 text-center">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
              style={{ color: '#F77F00' }}
            >
              Vitrine II · {String(individual.length).padStart(2, '0')}
            </p>
            <h2
              className="font-display text-3xl font-bold sm:text-5xl"
              style={{ color: '#F4F1EA' }}
            >
              Distinctions{' '}
              <span style={{ color: '#F77F00' }}>individuelles</span>
            </h2>
          </div>

          {individual.length === 0 ? (
            <p
              className="rounded-2xl border p-6 text-center text-sm"
              style={{ borderColor: '#165842', color: '#A9BFB4' }}
            >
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
                      className="group flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border transition-transform duration-200 hover:-translate-y-1"
                      style={{
                        borderColor: isNational ? '#D96F00' : '#DCD4C4',
                        backgroundColor: isNational ? '#051F17' : '#F4F1EA',
                        color: isNational ? '#F4F1EA' : '#0B0D11',
                      }}
                    >
                      {/* Alcôve supérieure de couleur franche */}
                      <div
                        className="flex h-48 items-end justify-center pb-4 pt-6"
                        style={{
                          backgroundColor: isNational ? '#F77F00' : '#E7E1D3',
                        }}
                      >
                        {imgUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgUrl}
                            alt={h.title}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-auto max-w-full select-none object-contain drop-shadow-[0_12px_20px_rgba(11,13,17,0.22)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5 group-hover:scale-105"
                          />
                        ) : (
                          <Award
                            className="h-16 w-16"
                            strokeWidth={1.25}
                            style={{ color: isNational ? '#082E22' : '#8F6512' }}
                          />
                        )}
                      </div>

                      <div className="space-y-1.5 p-6 text-center">
                        <p
                          className="font-[family-name:var(--font-mono)] text-[0.65rem] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: isNational ? '#F77F00' : '#8F6512' }}
                        >
                          {h.season_or_date}
                          {isNational ? ' · Sélection' : ''}
                        </p>
                        <h3
                          className="font-display text-2xl font-bold leading-snug tracking-tight"
                          style={{ color: isNational ? '#F4F1EA' : '#0B0D11' }}
                        >
                          {h.title}
                        </h3>
                        {h.team_name && (
                          <p
                            className="text-xs font-medium"
                            style={{ color: isNational ? '#A9BFB4' : '#595348' }}
                          >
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
          <section className="space-y-8 border-t pt-16" style={{ borderColor: '#165842' }}>
            <div className="flex flex-col items-center gap-2 text-center">
              <p
                className="font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
                style={{ color: '#E6B84C' }}
              >
                Partenaires & représentation
              </p>
              <h2
                className="font-display text-3xl font-bold sm:text-4xl"
                style={{ color: '#F4F1EA' }}
              >
                Ils accompagnent{' '}
                <span style={{ color: '#E6B84C' }}>l’ascension</span>
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {activePartners.map((p, idx) => {
                const logoUrl = getPartnerLogoUrl(p.partner_key, p.name);
                return (
                  <Reveal key={p.id} delayMs={idx * 65}>
                    <article
                      className="group flex h-full flex-col justify-between rounded-[var(--radius-xl)] border p-6 transition-transform duration-200 hover:-translate-y-1"
                      style={{
                        borderColor: '#DCD4C4',
                        backgroundColor: '#F4F1EA',
                        color: '#0B0D11',
                      }}
                    >
                      <div className="space-y-4">
                        <p
                          className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.62rem] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: '#8F6512' }}
                        >
                          <Handshake className="h-3.5 w-3.5" />
                          <span>{p.category ?? 'Partenaire'}</span>
                        </p>

                        {logoUrl ? (
                          <div
                            className="flex h-28 w-full items-center justify-center rounded-2xl border p-5 transition-transform duration-300 group-hover:scale-[1.02]"
                            style={{
                              backgroundColor: '#FFFFFF',
                              borderColor: '#DCD4C4',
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
                          <h3 className="font-display text-2xl font-bold" style={{ color: '#0B0D11' }}>
                            {p.name}
                          </h3>
                        )}

                        {p.started_at && (
                          <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums" style={{ color: '#595348' }}>
                            Depuis {formatDateFr(p.started_at)}
                          </p>
                        )}
                      </div>

                      {p.url && (
                        <div className="mt-5 border-t pt-3.5" style={{ borderColor: '#DCD4C4' }}>
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.12em] hover:underline"
                            style={{ color: '#082E22' }}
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
