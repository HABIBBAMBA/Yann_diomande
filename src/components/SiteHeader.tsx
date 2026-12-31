'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Flag,
  Home,
  Lock,
  MapPin,
  Menu,
  Newspaper,
  Shield,
  Shirt,
  Trophy,
  X,
} from 'lucide-react';
import { useKitTheme } from './KitThemeProvider';
import { ScrollProgressBar } from './ScrollProgressBar';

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
    { href: '/', label: 'Accueil', hint: 'Vue d’ensemble', icon: Home, match: (p: string) => p === '/' },
    {
      href: '/selection',
      label: 'Sélection',
      hint: 'Côte d’Ivoire · N°10',
      icon: Flag,
      match: (p: string) => p.startsWith('/selection'),
    },
    {
      href: `/club/${currentClubSlug}`,
      label: 'Club',
      hint: 'Real Madrid · N°25',
      icon: Shield,
      match: (p: string) => p.startsWith('/club'),
    },
    {
      href: '/performances',
      label: 'Stats',
      hint: 'Buts, passes & notes',
      icon: BarChart3,
      match: (p: string) => p.startsWith('/performances'),
    },
    {
      href: '/trophees',
      label: 'Trophées',
      hint: 'Coupes & prix',
      icon: Trophy,
      match: (p: string) => p.startsWith('/trophees'),
    },
  ];

  const allDrawerLinks = [
    ...primaryLinks.map((item) => ({
      href: item.href,
      label: item.label,
      hint: item.hint,
      icon: item.icon,
    })),
    { href: '/vestiaire', label: 'Maillots', hint: 'Changer les couleurs', icon: Shirt },
    { href: '/histoire', label: 'Histoire', hint: 'D’Abidjan à Madrid', icon: MapPin },
    { href: '/actualites', label: 'Actualités', hint: 'Dernières infos', icon: Newspaper },
    { href: '/admin', label: 'Espace privé', hint: 'Gestion du site', icon: Lock },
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

          {/* Navigation centrale avec icônes nettes */}
          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-2 lg:flex"
          >
            {primaryLinks.map(({ href, label, icon: Icon, match }) => {
              const active = match(pathname);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm transition-colors duration-200 hover:bg-[var(--theme-chip-bg)]"
                  style={{
                    backgroundColor: active ? 'var(--theme-chip-bg)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <Icon
                    className="h-4 w-4"
                    strokeWidth={active ? 2.2 : 1.75}
                    style={{ color: active ? 'var(--theme-accent)' : 'currentColor' }}
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Actions droites (>= 44px tactile) */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/vestiaire"
              className="press-scale hidden min-h-10 items-center gap-2 rounded-full border px-5 font-[family-name:var(--font-mono)] text-[0.68rem] font-semibold uppercase tracking-[0.14em] hover:-translate-y-0.5 sm:inline-flex"
              style={{
                backgroundColor: 'var(--theme-gold-fill)',
                borderColor: 'var(--theme-gold-fill)',
                color: 'var(--theme-on-gold)',
              }}
            >
              <Shirt className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Maillots</span>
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
        <ScrollProgressBar />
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

              <nav aria-label="Menu complet" className="mt-6 space-y-1.5">
                {allDrawerLinks.map(({ href, label, hint, icon: Icon }) => {
                  const base = href.split('/').slice(0, 2).join('/');
                  const active = href === '/' ? pathname === '/' : pathname.startsWith(base);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className="group flex min-h-12 items-center gap-3.5 rounded-[var(--radius-md)] border px-3 py-2.5 transition-colors hover:bg-[var(--theme-chip-bg)]"
                      style={{
                        backgroundColor: active ? 'var(--theme-chip-bg)' : 'transparent',
                        borderColor: active ? 'var(--theme-border-strong)' : 'transparent',
                      }}
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: active ? '#F77F00' : 'var(--theme-chip-bg)',
                          color: active ? '#082E22' : 'var(--text-primary)',
                        }}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2} />
                      </span>
                      <div className="min-w-0">
                        <p
                          className="font-display truncate text-xl font-bold leading-tight"
                          style={{ color: active ? 'var(--theme-accent)' : 'var(--text-primary)' }}
                        >
                          {label}
                        </p>
                        <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                          {hint}
                        </p>
                      </div>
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
