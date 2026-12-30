import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="surface-card mx-auto my-12 max-w-lg rounded-2xl p-8 text-center">
      <p
        className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider"
        style={{ color: 'var(--text-muted)' }}
      >
        Erreur 404
      </p>
      <h1
        className="mt-2 text-2xl font-bold"
        style={{ color: 'var(--text-primary)' }}
      >
        Page introuvable
      </h1>
      <p
        className="mt-2 text-sm"
        style={{ color: 'var(--text-secondary)' }}
      >
        Cette vue n’existe pas encore ou l’adresse est incorrecte.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-10 items-center justify-center rounded-lg border px-4 text-sm font-medium transition-colors hover:bg-[var(--surface-overlay)]"
        style={{
          backgroundColor: 'var(--surface-base)',
          borderColor: 'var(--border-default)',
          color: 'var(--text-primary)',
        }}
      >
        Retour à l’accueil
      </Link>
    </div>
  );
}
