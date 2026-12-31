'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  MapPin,
  Newspaper,
  Shirt,
  Trophy,
} from 'lucide-react';
import { useKitTheme } from './KitThemeProvider';

interface NextStepGuideProps {
  currentClubSlug: string;
}

interface GuideDestination {
  key: string;
  href: string;
  title: string;
  hint: string;
  bg: string;
  fg: string;
  muted: string;
  border: string;
  iconBg: string;
  iconFg: string;
  icon?: typeof BarChart3;
  logoUrl?: string;
  match: (p: string) => boolean;
}

/**
 * Bloc « Continuer la visite » affiché automatiquement en bas de chaque page publique.
 * Permet à n'importe quel visiteur (même sans lire les menus) de passer à la suite en 1 clic.
 */
export function NextStepGuide({ currentClubSlug }: NextStepGuideProps) {
  const pathname = usePathname();
  const { activeKit } = useKitTheme();

  if (pathname.startsWith('/admin') || pathname === '/') return null;

  const destinations: GuideDestination[] = [
    {
      key: 'performances',
      href: '/performances',
      title: 'Matchs & Notes',
      hint: 'Ses buts, passes et notes',
      bg: '#F4F1EA',
      fg: '#0B0D11',
      muted: '#595348',
      border: '#DCD4C4',
      iconBg: '#082E22',
      iconFg: '#F4F1EA',
      icon: BarChart3,
      match: (p) => p.startsWith('/performances'),
    },
    {
      key: 'vestiaire',
      href: '/vestiaire',
      title: 'Essayer les maillots',
      hint: 'Change tout le site en 1 clic',
      bg: '#F77F00',
      fg: '#082E22',
      muted: 'rgba(8, 46, 34, 0.78)',
      border: '#D96F00',
      iconBg: '#082E22',
      iconFg: '#F77F00',
      icon: Shirt,
      match: (p) => p.startsWith('/vestiaire'),
    },
    {
      key: 'selection',
      href: '/selection',
      title: 'Côte d’Ivoire',
      hint: 'Ses matchs avec les Éléphants',
      bg: '#082E22',
      fg: '#F4F1EA',
      muted: '#A9BFB4',
      border: '#165842',
      iconBg: '#F77F00',
      iconFg: '#082E22',
      logoUrl: '/images/logos/cote-divoire.png',
      match: (p) => p.startsWith('/selection'),
    },
    {
      key: 'club',
      href: `/club/${currentClubSlug}`,
      title: 'Real Madrid',
      hint: 'Sa saison actuelle en club',
      bg: '#E7E1D3',
      fg: '#0B0D11',
      muted: '#595348',
      border: '#C9BFA9',
      iconBg: '#F4F1EA',
      iconFg: '#0B0D11',
      logoUrl: '/images/logos/real-madrid.png',
      match: (p) => p.startsWith('/club'),
    },
    {
      key: 'trophees',
      href: '/trophees',
      title: 'Trophées & Prix',
      hint: 'Coupes et récompenses',
      bg: '#082E22',
      fg: '#F4F1EA',
      muted: '#A9BFB4',
      border: '#165842',
      iconBg: '#E6B84C',
      iconFg: '#082E22',
      icon: Trophy,
      match: (p) => p.startsWith('/trophees'),
    },
    {
      key: 'histoire',
      href: '/histoire',
      title: 'Son histoire',
      hint: 'D’Abidjan jusqu’à Madrid',
      bg: '#F4F1EA',
      fg: '#0B0D11',
      muted: '#595348',
      border: '#DCD4C4',
      iconBg: '#F77F00',
      iconFg: '#082E22',
      icon: MapPin,
      match: (p) => p.startsWith('/histoire'),
    },
    {
      key: 'actualites',
      href: '/actualites',
      title: 'Actualités',
      hint: 'Dernières infos publiées',
      bg: '#E7E1D3',
      fg: '#0B0D11',
      muted: '#595348',
      border: '#C9BFA9',
      iconBg: '#082E22',
      iconFg: '#E6B84C',
      icon: Newspaper,
      match: (p) => p.startsWith('/actualites'),
    },
  ];

  // Sélectionne 3 destinations différentes de la page courante
  const nextItems = destinations.filter((d) => !d.match(pathname)).slice(0, 3);
  const isOnTrophees = pathname.startsWith('/trophees');

  return (
    <section
      aria-label="Continuer la visite"
      className="border-t"
      style={{
        backgroundColor: isOnTrophees ? '#051F17' : 'var(--theme-bg-alt)',
        borderColor: isOnTrophees ? '#165842' : 'var(--theme-border)',
        paddingBlock: 'clamp(40px, 6vw, 64px)',
      }}
    >
      <div className="mx-auto max-w-[1320px] space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
            style={{ color: isOnTrophees ? '#F4F1EA' : 'var(--text-primary)' }}
          >
            Continuer la visite
          </h2>
          <p
            className="text-xs font-medium"
            style={{
              color: isOnTrophees ? '#A9BFB4' : 'var(--text-muted)',
            }}
          >
            Choisissez la prochaine section ({activeKit.shortName})
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
          {nextItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
                className="press-scale group flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border p-4 transition-transform duration-200 hover:-translate-y-0.5 sm:p-5"
                style={{
                  backgroundColor: item.bg,
                  borderColor: item.border,
                  color: item.fg,
                }}
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: item.iconBg,
                      color: item.iconFg,
                    }}
                  >
                    {item.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.logoUrl}
                        alt=""
                        aria-hidden="true"
                        className="h-7 w-7 object-contain"
                      />
                    ) : Icon ? (
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    ) : null}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display truncate text-lg font-bold leading-tight">
                      {item.title}
                    </p>
                    <p
                      className="mt-0.5 truncate text-xs font-medium"
                      style={{ color: item.muted }}
                    >
                      {item.hint}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  strokeWidth={2}
                />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
