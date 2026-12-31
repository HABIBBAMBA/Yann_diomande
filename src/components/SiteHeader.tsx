'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useKitTheme } from './KitThemeProvider';

interface SiteHeaderProps {
  currentClubSlug: string;
  lastSyncAt: string | null;
}

/**
 * Barre de navigation éditoriale fixe (64 px) :
 * - Fond glass qui s'opacifie au scroll (> 40 px) via état booléen (1 seule transition)
 * - Tiroir latéral avec focus trap clavier, restauration du focus, Escape et overscroll-behavior: contain
 * - Cibles tactiles >= 44x44 px (a11y)
 */
export function SiteHeader({ currentClubSlug }: SiteHeaderProps) {
  const pathname = usePathname();
  const { activeKit } = useKitTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 40;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Gestion complète du focus clavier & verrouillage scroll d'arrière-plan
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        return;
      }
      if (e.key === 'Tab' && drawerPanelRef.current) {
        const focusables = drawerPanelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      menuBtnRef.current?.focus();
    };
  }, [drawerOpen]);

  const primaryLinks = [
    { href: '/', label: 'Accueil', match: (p: string) => p === '/' },
    {
      href: '/selection',
      label: 'Sélection',
      match: (p: string) => p.startsWith('/selection'),
    },
    {
      href: `/club/${currentClubSlug}`,
      label: 'Club',
      match: (p: string) => p.startsWith('/club'),
    },
    {
      href: '/performances',
      label: 'Performances',
      match: (p: string) => p.startsWith('/performances'),
    },
    {
      href: '/trophees',
      label: 'Trophées',
      match: (p: string) => p.startsWith('/trophees'),
    },
  ];

  const allDrawerLinks = [
    ...primaryLinks.map((item) => ({ href: item.href, label: item.label })),
    { href: '/vestiaire', label: 'Vestiaire' },
    { href: '/histoire', label: 'Histoire & Origines' },
    { href: '/actualites', label: 'Actualités' },
    { href: '/admin', label: 'Espace privé' },
  ];

  return (
    <>
      <header
        className="sticky top-0 z-50 h-16 border-b transition-[background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundColor: 'var(--theme-header-bg)',
          borderColor: 'var(--theme-border)',
          backdropFilter: scrolled ? 'blur(12px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(12px)' : 'none',
        }}
      >
        <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Marque éditoriale */}
          <Link
            href="/"
            className="flex min-h-11 shrink-0 items-center gap-2 transition-opacity hover:opacity-85"
            aria-label="Accueil Yann Diomandé"
          >
            <span
              className="font-display text-lg font-extrabold uppercase tracking-[0.02em] sm:text-xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Y. <span style={{ color: 'var(--theme-accent)' }}>DIOMANDÉ</span>
            </span>
          </Link>

          {/* Navigation centrale */}
          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-7 lg:flex"
          >
            {primaryLinks.map(({ href, label, match }) => {
              const active = match(pathname);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className="nav-link-underline relative py-2 text-sm tracking-wide transition-colors duration-200 hover:text-[var(--text-primary)]"
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
                      style={{ backgroundColor: 'var(--theme-accent)' }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Actions droites (>= 44px tactile) */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/vestiaire"
              className="press-scale hidden min-h-10 items-center rounded-full border px-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em] hover:-translate-y-0.5 sm:inline-flex"
              style={{
                backgroundColor: 'var(--theme-gold-fill)',
                borderColor: 'var(--theme-gold-fill)',
                color: 'var(--theme-on-gold)',
              }}
            >
              Vestiaire
            </Link>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu"
              aria-expanded={drawerOpen}
              aria-controls="site-drawer"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors hover:border-[var(--theme-accent)] active:scale-95"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
                color: 'var(--text-primary)',
              }}
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Tiroir latéral net avec containment scroll & focus trap */}
      {drawerOpen && (
        <div
          id="site-drawer"
          className="fixed inset-0 z-[70] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navigation"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Fermer le menu"
            className="flex-1 cursor-default"
            style={{ backgroundColor: 'rgba(5, 31, 23, 0.62)' }}
            onClick={() => setDrawerOpen(false)}
          />

          <div
            ref={drawerPanelRef}
            className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto overscroll-contain border-s p-6 sm:p-10"
            style={{
              backgroundColor: 'var(--theme-bg)',
              borderColor: 'var(--theme-border)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <div>
              <div
                className="flex items-center justify-between border-b pb-5"
                style={{ borderColor: 'var(--theme-border)' }}
              >
                <span
                  className="font-[family-name:var(--font-mono)] text-[0.7rem] font-semibold uppercase tracking-[var(--tracking-mono)]"
                  style={{ color: 'var(--theme-accent)' }}
                >
                  {activeKit.teamName}
                </span>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Fermer le menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors hover:border-[var(--theme-accent)]"
                  style={{
                    borderColor: 'var(--theme-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <nav aria-label="Menu complet" className="mt-8 space-y-1">
                {allDrawerLinks.map(({ href, label }, index) => {
                  const base = href.split('/').slice(0, 2).join('/');
                  const active = href === '/' ? pathname === '/' : pathname.startsWith(base);
                  const num = String(index + 1).padStart(2, '0');
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className="group flex min-h-11 items-baseline gap-4 rounded-[var(--radius-sm)] px-3 py-2.5 transition-colors hover:bg-[var(--theme-chip-bg)]"
                    >
                      <span
                        className="font-[family-name:var(--font-mono)] text-[0.7rem] tracking-[0.14em]"
                        style={{ color: active ? 'var(--theme-accent)' : 'var(--text-faint)' }}
                      >
                        {num}
                      </span>
                      <span
                        className="font-display text-2xl font-bold transition-colors group-hover:text-[var(--text-primary)] sm:text-3xl"
                        style={{ color: active ? 'var(--theme-accent)' : 'var(--text-secondary)' }}
                      >
                        {label}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3 pt-6">
              <div className="rule-gold" aria-hidden="true" />
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Site de fan non officiel · Yann Diomandé
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
