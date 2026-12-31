import Link from 'next/link';
import { formatDateTimeFr } from '@/lib/stats/rating';

interface SiteFooterProps {
  lastSyncAt: string | null;
  dbError?: string | null;
}

export function SiteFooter({ lastSyncAt, dbError }: SiteFooterProps) {
  return (
    <footer
      className="relative overflow-hidden border-t"
      style={{
        backgroundColor: 'var(--footer-bg)',
        borderColor: 'var(--footer-border)',
        color: 'var(--footer-fg)',
      }}
    >
      {/* Liseré orange / or net en tête de pied de page */}
      <div aria-hidden="true" className="grid h-1 w-full grid-cols-3">
        <div style={{ backgroundColor: '#F4F1EA' }} />
        <div style={{ backgroundColor: '#F77F00' }} />
        <div style={{ backgroundColor: '#A67818' }} />
      </div>

      <div className="mx-auto max-w-[1320px] px-4 pb-10 pt-12 sm:px-6 sm:pb-12 sm:pt-16 lg:px-8 lg:pt-20">
        {/* Filigrane monumental */}
        <p
          aria-hidden="true"
          className="font-display mb-8 whitespace-nowrap text-[clamp(2.15rem,10.5vw,8.5rem)] font-extrabold uppercase leading-[0.88] tracking-tighter sm:mb-12"
          style={{
            color: 'transparent',
            WebkitTextStroke: '1.5px rgba(244, 241, 234, 0.12)',
          }}
        >
          Yann Diomandé
        </p>

        {/* 3 colonnes : Navigation / Données / Crédits */}
        <div className="grid gap-8 md:grid-cols-3 md:gap-12">
          <div className="space-y-4 text-sm">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.7rem] font-semibold uppercase tracking-[var(--tracking-mono)]"
              style={{ color: '#F77F00' }}
            >
              Navigation
            </p>
            <ul
              className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:gap-x-6"
              style={{ color: '#D8E2DC' }}
            >
              <li><Link href="/" className="transition-colors hover:text-[#F4F1EA]">Accueil</Link></li>
              <li><Link href="/selection" className="transition-colors hover:text-[#F4F1EA]">Côte d’Ivoire</Link></li>
              <li><Link href="/club/real-madrid" className="transition-colors hover:text-[#F4F1EA]">Real Madrid</Link></li>
              <li><Link href="/club/rb-leipzig" className="transition-colors hover:text-[#F4F1EA]">RB Leipzig</Link></li>
              <li><Link href="/club/leganes" className="transition-colors hover:text-[#F4F1EA]">CD Leganés</Link></li>
              <li><Link href="/vestiaire" className="transition-colors hover:text-[#F4F1EA]">Vestiaire</Link></li>
              <li><Link href="/performances" className="transition-colors hover:text-[#F4F1EA]">Performances</Link></li>
              <li><Link href="/trophees" className="transition-colors hover:text-[#F4F1EA]">Trophées</Link></li>
              <li><Link href="/histoire" className="transition-colors hover:text-[#F4F1EA]">Histoire</Link></li>
              <li><Link href="/actualites" className="transition-colors hover:text-[#F4F1EA]">Actualités</Link></li>
            </ul>
          </div>

          <div className="space-y-4 text-sm tabular-nums">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.7rem] font-semibold uppercase tracking-[var(--tracking-mono)]"
              style={{ color: '#E6B84C' }}
            >
              Suivi des données
            </p>
            <p style={{ color: '#D8E2DC' }}>
              Dernière mise à jour :{' '}
              <strong style={{ color: '#F4F1EA' }}>
                {lastSyncAt ? formatDateTimeFr(lastSyncAt) : 'En attente'}
              </strong>
            </p>
            <p style={{ color: 'var(--footer-muted)' }}>
              Fuseau de référence : Africa/Abidjan
            </p>
            {dbError && (
              <p className="text-xs" style={{ color: '#FF9A36' }}>
                Mode dégradé : dernières données conservées
              </p>
            )}
          </div>

          <div className="space-y-4 text-sm">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.7rem] font-semibold uppercase tracking-[var(--tracking-mono)]"
              style={{ color: '#F4F1EA' }}
            >
              Crédits
            </p>
            <p className="leading-relaxed" style={{ color: '#D8E2DC' }}>
              Site de fan non officiel dédié à Yann Diomandé.
            </p>
            <p>
              <Link
                href="/admin"
                rel="nofollow"
                className="font-[family-name:var(--font-mono)] text-[0.7rem] uppercase tracking-[0.14em] transition-colors hover:text-[#F77F00]"
                style={{ color: 'var(--footer-faint)' }}
              >
                Espace privé →
              </Link>
            </p>
          </div>
        </div>

        <div
          className="mt-14 flex flex-col gap-3 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between"
          style={{
            borderColor: 'var(--footer-border)',
            color: 'var(--footer-muted)',
          }}
        >
          <p>
            © {new Date().getFullYear()} · Site de fan non officiel consacré à
            Yann Diomandé.
          </p>
        </div>
      </div>
    </footer>
  );
}
