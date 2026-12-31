'use client';

import Link from 'next/link';
import { RotateCcw } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      className="flex min-h-[70dvh] flex-col items-center justify-center px-6 py-20 text-center"
      style={{ color: 'var(--text-primary)' }}
    >
      <p
        className="font-[family-name:var(--font-mono)] text-[0.7rem] font-medium uppercase tracking-[0.2em]"
        style={{ color: 'var(--theme-gold)' }}
      >
        Interruption momentanée
      </p>
      <h1 className="font-display mt-3 text-4xl font-medium sm:text-5xl">
        Une erreur est survenue
      </h1>
      <p
        className="mt-3 max-w-md text-sm leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        La page n’a pas pu être chargée correctement. Vous pouvez réessayer ou
        revenir à l’accueil.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="press-scale inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.14em]"
          style={{ backgroundColor: 'var(--theme-gold-fill)', color: 'var(--theme-on-gold)' }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Réessayer</span>
        </button>
        <Link
          href="/"
          className="press-scale inline-flex min-h-11 items-center rounded-full border px-6 text-xs font-medium uppercase tracking-[0.12em]"
          style={{
            borderColor: 'var(--theme-border)',
            backgroundColor: 'var(--theme-surface-card)',
            color: 'var(--text-primary)',
          }}
        >
          Retour à l’accueil
        </Link>
      </div>
    </div>
  );
}
