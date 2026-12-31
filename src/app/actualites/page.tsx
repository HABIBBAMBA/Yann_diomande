import type { Metadata } from 'next';
import { ArrowUpRight, Newspaper } from 'lucide-react';
import { loadSiteData } from '@/lib/stats/queries';
import { formatDateTimeFr } from '@/lib/stats/rating';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Reveal } from '@/components/ui/Reveal';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Actualités',
  description: 'Revue de presse et derniers titres consacrés à Yann Diomandé.',
};

export default async function ActualitesPage() {
  const { news } = await loadSiteData();

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] theme-transition"
      style={{
        color: 'var(--text-primary)',
        paddingBlock: 'clamp(56px, 8vw, 110px)',
      }}
    >
      <div className="mx-auto max-w-[1320px] space-y-12 px-4 sm:px-6 lg:px-8">
        <SectionHeader
          as="h1"
          eyebrow="05 — REVUE DE PRESSE"
          title="Dernières"
          highlight="actualités"
          subtitle="Sélection des derniers articles consacrés à Yann Diomandé, avec liens vers les sources."
        />

        {news.length === 0 ? (
          <div className="surface-card flex flex-col items-center justify-center rounded-[var(--radius-xl)] px-6 py-20 text-center">
            <Newspaper
              className="mb-4 h-8 w-8"
              strokeWidth={1.5}
              style={{ color: 'var(--theme-gold)' }}
            />
            <h2 className="font-display text-3xl font-medium">
              Actualités en attente
            </h2>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Aucun article récent pour le moment. Revenez bientôt pour
              retrouver les dernières actualités sur Yann Diomandé.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {news.map((article, idx) => (
              <Reveal key={article.id} delayMs={Math.min(idx * 60, 240)}>
                <article className="group surface-card flex h-full flex-col justify-between rounded-[var(--radius-lg)] p-6">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-[family-name:var(--font-mono)] text-[0.65rem] uppercase tracking-[0.14em] tabular-nums">
                      <span style={{ color: 'var(--theme-gold)' }}>
                        {article.source_name}
                      </span>
                      <span style={{ color: 'var(--text-faint)' }}>
                        {formatDateTimeFr(article.published_at)}
                      </span>
                    </div>
                    <h2 className="line-clamp-2 text-[1.15rem] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                      {article.title}
                    </h2>
                  </div>

                  <div className="mt-6 pt-4">
                    <div className="mb-4 h-px w-full" style={{ backgroundColor: 'var(--theme-border)' }}>
                      <div
                        className="h-full w-0 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:w-full"
                        style={{ backgroundColor: 'var(--theme-accent)' }}
                      />
                    </div>
                    <a
                      href={article.article_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.12em] transition-colors hover:text-[var(--text-primary)]"
                      style={{ color: 'var(--theme-gold)' }}
                    >
                      <span>Lire sur {article.source_name}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
