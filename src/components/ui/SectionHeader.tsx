import type { ReactNode } from 'react';

interface SectionHeaderProps {
  /** Ex: "01 — PARCOURS" */
  eyebrow: string;
  /** Titre principal (Cormorant Garamond) */
  title: ReactNode;
  /** Mot-clé optionnel affiché en dégradé or */
  highlight?: string;
  /** Sous-titre concis */
  subtitle?: string;
  /** Alignement */
  align?: 'left' | 'center';
  /** Action optionnelle alignée à droite */
  action?: ReactNode;
  /** Balise sémantique */
  as?: 'h1' | 'h2' | 'h3';
  /** Afficher le filet lumineux doré sous l'en-tête */
  rule?: boolean;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  highlight,
  subtitle,
  align = 'left',
  action,
  as: Heading = 'h2',
  rule = true,
  className = '',
}: SectionHeaderProps) {
  const isCenter = align === 'center';

  return (
    <header className={['space-y-4', isCenter ? 'text-center' : '', className].join(' ')}>
      <div
        className={
          isCenter
            ? 'flex flex-col items-center gap-3'
            : 'flex flex-col justify-between gap-4 md:flex-row md:items-end'
        }
      >
        <div className={isCenter ? 'mx-auto max-w-2xl space-y-3' : 'max-w-2xl space-y-3'}>
          <p
            className="font-[family-name:var(--font-mono)] text-[0.72rem] font-medium uppercase tracking-[var(--tracking-mono)]"
            style={{ color: 'var(--theme-gold)' }}
          >
            {eyebrow}
          </p>
          <Heading
            className="font-display font-medium leading-[1.03] tracking-[var(--tracking-display)]"
            style={{
              fontSize:
                Heading === 'h1'
                  ? 'var(--text-h1)'
                  : Heading === 'h2'
                    ? 'var(--text-h2)'
                    : 'var(--text-h3)',
              color: 'var(--text-primary)',
            }}
          >
            {title}
            {highlight ? (
              <>
                {' '}
                <span style={{ color: 'var(--theme-gold)' }}>{highlight}</span>
              </>
            ) : null}
          </Heading>
          {subtitle && (
            <p
              className="text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              {subtitle}
            </p>
          )}
        </div>

        {action && !isCenter && <div className="shrink-0">{action}</div>}
      </div>

      {action && isCenter && <div className="pt-1">{action}</div>}

      {rule && <div className="rule-gold mt-6 w-full" aria-hidden="true" />}
    </header>
  );
}
