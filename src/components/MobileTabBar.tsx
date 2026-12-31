'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Home, MapPin, Shirt, Trophy } from 'lucide-react';

interface MobileTabBarProps {
  currentClubSlug: string;
}

/**
 * Barre de navigation basse dédiée au mobile/tablette (< lg) :
 * 5 icônes + mots courts très lisibles, accessibles au pouce (>= 48 px de haut),
 * avec indicateur actif orange vif / émeraude selon le thème.
 */
export function MobileTabBar({ currentClubSlug }: MobileTabBarProps) {
  const pathname = usePathname();
  if (pathname.startsWith('/admin')) return null;

  const tabs = [
    {
      href: '/',
      label: 'Accueil',
      icon: Home,
      active: pathname === '/',
    },
    {
      href: '/performances',
      label: 'Stats',
      icon: BarChart3,
      active: pathname.startsWith('/performances'),
    },
    {
      href: '/vestiaire',
      label: 'Maillots',
      icon: Shirt,
      active:
        pathname.startsWith('/vestiaire') ||
        pathname.startsWith('/selection') ||
        pathname.startsWith('/club'),
    },
    {
      href: '/trophees',
      label: 'Trophées',
      icon: Trophy,
      active: pathname.startsWith('/trophees'),
    },
    {
      href: '/histoire',
      label: 'Histoire',
      icon: MapPin,
      active: pathname.startsWith('/histoire'),
    },
  ];

  // Garde la prop prête si on ajoute un onglet Club dédié plus tard
  void currentClubSlug;

  return (
    <nav
      aria-label="Navigation rapide mobile"
      className="fixed inset-x-0 bottom-0 z-50 border-t lg:hidden"
      style={{
        backgroundColor: 'var(--theme-header-bg)',
        borderColor: 'var(--theme-border)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <ul className="grid h-16 grid-cols-5 items-stretch">
        {tabs.map(({ href, label, icon: Icon, active }) => (
          <li key={href} className="flex">
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className="press-scale relative flex w-full flex-col items-center justify-center gap-1 text-[0.65rem] transition-colors"
              style={{
                color: active ? 'var(--theme-accent)' : 'var(--text-muted)',
                fontWeight: active ? 700 : 500,
              }}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-4 top-0 h-[3px] rounded-b-full"
                  style={{ backgroundColor: '#F77F00' }}
                />
              )}
              <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.75} />
              <span className="leading-none">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
