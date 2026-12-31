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
        backgroundColor: 'var(--ink-950)',
        borderColor: 'rgba(255, 255, 255, 0.07)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Filet doré lumineux pulsant en haut du footer */}
      <div
        aria-hidden="true"
        className="footer-rule-glow pointer-events-none h-px w-full"
        style={{
          background:
            'linear-gradient(90deg, transparent 5%, var(--theme-gold) 50%, transparent 95%)',
        }}
      />

      <div className="mx-auto max-w-[1320px] px-4 pb-10 pt-12 sm:px-6 sm:pb-12 sm:pt-16 lg:px-8 lg:pt-20">
        {/* Filigrane monumental */}
        <p
          aria-hidden="true"
          className="font-display outline-watermark mb-8 whitespace-nowrap text-[clamp(2.15rem,10.5vw,8.5rem)] font-extrabold uppercase tracking-tighter sm:mb-12"
        >
          Yann Diomandé
        </p>

        {/* 3 colonnes : Navigation / Données / Crédits */}
        <div className="grid gap-8 md:grid-cols-3 md:gap-12">
          <div className="space-y-4 text-sm">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[var(--tracking-mono)]"
              style={{ color: 'var(--theme-gold)' }}
            >
              Navigation
            </p>
            <ul
              className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:gap-x-6"
              style={{ color: 'var(--text-secondary)' }}
            >
              <li><Link href="/" className="transition-colors hover:text-[var(--text-primary)]">Accueil</Link></li>
              <li><Link href="/selection" className="transition-colors hover:text-[var(--text-primary)]">Côte d’Ivoire</Link></li>
              <li><Link href="/club/real-madrid" className="transition-colors hover:text-[var(--text-primary)]">Real Madrid</Link></li>
              <li><Link href="/club/rb-leipzig" className="transition-colors hover:text-[var(--text-primary)]">RB Leipzig</Link></li>
              <li><Link href="/club/leganes" className="transition-colors hover:text-[var(--text-primary)]">CD Leganés</Link></li>
              <li><Link href="/vestiaire" className="transition-colors hover:text-[var(--text-primary)]">Vestiaire</Link></li>
              <li><Link href="/performances" className="transition-colors hover:text-[var(--text-primary)]">Performances</Link></li>
              <li><Link href="/trophees" className="transition-colors hover:text-[var(--text-primary)]">Trophées</Link></li>
              <li><Link href="/histoire" className="transition-colors hover:text-[var(--text-primary)]">Histoire</Link></li>
              <li><Link href="/actualites" className="transition-colors hover:text-[var(--text-primary)]">Actualités</Link></li>
            </ul>
          </div>

          <div className="space-y-4 text-sm tabular-nums">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[var(--tracking-mono)]"
              style={{ color: 'var(--theme-gold)' }}
            >
              Suivi des données
            </p>
            <p style={{ color: 'var(--text-secondary)' }}>
              Dernière mise à jour :{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {lastSyncAt ? formatDateTimeFr(lastSyncAt) : 'En attente'}
              </strong>
            </p>
            <p style={{ color: 'var(--text-muted)' }}>
              Fuseau de référence : Africa/Abidjan
            </p>
            {dbError && (
              <p className="text-xs" style={{ color: 'var(--rating-orange)' }}>
                Mode dégradé : dernières données conservées
              </p>
            )}
          </div>

          <div className="space-y-4 text-sm">
            <p
              className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[var(--tracking-mono)]"
              style={{ color: 'var(--theme-gold)' }}
            >
              Crédits
            </p>
            <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Site de fan non officiel dédié à Yann Diomandé.
            </p>
            <p>
              <Link
                href="/admin"
                rel="nofollow"
                className="font-[family-name:var(--font-mono)] text-[0.7rem] uppercase tracking-[0.14em] transition-colors hover:text-[var(--theme-gold)]"
                style={{ color: 'var(--text-faint)' }}
              >
                Espace privé →
              </Link>
            </p>
          </div>
        </div>

        <div
          className="mt-14 flex flex-col gap-3 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.07)',
            color: 'var(--text-muted)',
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
