/**
 * Source unique de vérité pour les maillots, couleurs, numéros et périodes.
 * Ajouter un club revient à ajouter une entrée dans `KITS`.
 *
 * IMPORTANT :
 * - Aucun identifiant API-Football n'est deviné ici : `apiTeamId` reste `null`
 *   tant qu'il n'a pas été découvert via `npm run sync:discover`.
 * - Droits : couleurs et numéros uniquement (pas d'écusson, sponsor ni logo).
 */

export type KitType = 'club' | 'national';

export interface KitPalette {
  primary: string;
  secondary: string;
  accent: string;
  /** Couleur de fond du stade / ambiance */
  stageBg: string;
  /** Couleur des particules dominantes */
  particles: [string, string];
  /** Couleur lisible du texte/flocage sur le maillot */
  shirtText: string;
}

export interface KitPageTheme {
  /** Fond principal de la page entière */
  bg: string;
  /** Fond secondaire alterné (bandes éditoriales, footer) */
  bgAlt: string;
  /** Surface des panneaux */
  surface: string;
  /** Surface des cartes surélevées */
  surfaceRaised: string;
  /** Surface teintée accent (badges, hover) */
  surfaceTint: string;
  /** Couleur de bordure principale */
  border: string;
  /** Couleur de bordure accentuée */
  borderStrong: string;
  /** Couleur d'accent principale (club / pays) */
  accent: string;
  /** Couleur d'accent secondaire */
  accentAlt: string;
  /** Or commun de filet / lumière entre tous les thèmes */
  gold: string;
  /** Texte lisible sur un bouton accent */
  onAccent: string;
  /** Mot monumental en contour derrière l'image */
  watermark: string;
}

export interface KitConfig {
  slug: string;
  teamName: string;
  shortName: string;
  type: KitType;
  /** Identifiant officiel API-Football (découvert via l'API, jamais deviné) */
  apiTeamId: number | null;
  /** Noms alternatifs retournés par les APIs pour la correspondance initiale */
  aliases: string[];
  /** Numéro de maillot par défaut (null = récupéré via l'API) */
  shirtNumber: number | null;
  shirtName: string;
  /** Visuel principal du maillot / joueur */
  imageUrl: string | null;
  /** Photo d'arrière-plan plein écran de la page */
  backgroundUrl?: string;
  /** Logo / écusson affiché en filigrane de fond */
  logoUrl: string | null;
  palette: KitPalette;
  /** Thème complet appliqué à toute la page quand ce maillot est actif */
  pageTheme: KitPageTheme;
  /** Période couverte (ISO YYYY-MM-DD, null si en cours) */
  since: string;
  until: string | null;
  /** Libellé français affiché pour la période des stats */
  periodLabel: string;
  /** Style de motif 3D (sans logo ni écusson) */
  jerseyPattern: 'solid' | 'trim' | 'sash' | 'stripes';
}

export const KITS: readonly KitConfig[] = [
  {
    slug: 'cote-divoire',
    teamName: "Côte d'Ivoire",
    shortName: 'CIV',
    type: 'national',
    apiTeamId: 1501,
    aliases: [
      "cote d'ivoire",
      'ivory coast',
      'cote divoire',
      "côte d'ivoire",
    ],
    shirtNumber: 10,
    shirtName: 'DIOMANDÉ',
    imageUrl: '/images/kits/cote-divoire.png',
    backgroundUrl: '/images/backgrounds/cote-divoire.jpg',
    logoUrl: '/images/logos/cote-divoire.png',
    palette: {
      primary: '#F77F00',
      secondary: '#FFFFFF',
      accent: '#009E60',
      stageBg: '#06291F',
      particles: ['#F77F00', '#009E60'],
      shirtText: '#FFFFFF',
    },
    pageTheme: {
      bg: '#07231C',
      bgAlt: '#041711',
      surface: '#0C3226',
      surfaceRaised: '#114034',
      surfaceTint: 'rgba(255, 138, 31, 0.16)',
      border: 'rgba(245, 242, 234, 0.10)',
      borderStrong: 'rgba(255, 138, 31, 0.45)',
      accent: '#FF8A1F',
      accentAlt: '#12B76A',
      gold: '#E0B865',
      onAccent: '#07231C',
      watermark: 'Éléphants',
    },
    since: '2025-10-10',
    until: null,
    periodLabel: 'sélection, depuis octobre 2025',
    jerseyPattern: 'trim',
  },
  {
    slug: 'real-madrid',
    teamName: 'Real Madrid',
    shortName: 'RMA',
    type: 'club',
    apiTeamId: 541,
    aliases: ['real madrid', 'real madrid cf'],
    shirtNumber: 25,
    shirtName: 'DIOMANDÉ',
    imageUrl: '/images/kits/real-madrid.png',
    backgroundUrl: '/images/backgrounds/real-madrid.jpg',
    logoUrl: '/images/logos/real-madrid.png',
    palette: {
      primary: '#FFFFFF',
      secondary: '#FEBE10',
      accent: '#111113',
      stageBg: '#0B0B0D',
      particles: ['#FEBE10', '#FFFFFF'],
      shirtText: '#111113',
    },
    pageTheme: {
      bg: '#0A0B10',
      bgAlt: '#06070B',
      surface: '#12141D',
      surfaceRaised: '#1A1D29',
      surfaceTint: 'rgba(242, 199, 92, 0.14)',
      border: 'rgba(245, 242, 234, 0.10)',
      borderStrong: 'rgba(242, 199, 92, 0.45)',
      accent: '#F2C75C',
      accentAlt: '#FFFFFF',
      gold: '#E0B865',
      onAccent: '#0A0B10',
      watermark: 'Madrid',
    },
    since: '2026-08-06',
    until: null,
    periodLabel: 'club, depuis août 2026',
    jerseyPattern: 'trim',
  },
  {
    slug: 'rb-leipzig',
    teamName: 'RB Leipzig',
    shortName: 'RBL',
    type: 'club',
    apiTeamId: 173,
    aliases: ['rb leipzig', 'rasenballsport leipzig', 'leipzig'],
    shirtNumber: 49,
    shirtName: 'DIOMANDÉ',
    imageUrl: '/images/kits/rb-leipzig.png',
    backgroundUrl: '/images/backgrounds/rb-leipzig.jpg',
    logoUrl: '/images/logos/rb-leipzig.png',
    palette: {
      primary: '#FFFFFF',
      secondary: '#DD0741',
      accent: '#001F47',
      stageBg: '#0E111E',
      particles: ['#DD0741', '#FFFFFF'],
      shirtText: '#DD0741',
    },
    pageTheme: {
      bg: '#12090E',
      bgAlt: '#0B0509',
      surface: '#1D0E15',
      surfaceRaised: '#2A141D',
      surfaceTint: 'rgba(255, 61, 99, 0.16)',
      border: 'rgba(245, 242, 234, 0.10)',
      borderStrong: 'rgba(255, 61, 99, 0.45)',
      accent: '#FF3D63',
      accentAlt: '#FFFFFF',
      gold: '#E0B865',
      onAccent: '#FFFFFF',
      watermark: 'Leipzig',
    },
    since: '2025-07-16',
    until: '2026-08-05',
    periodLabel: 'saison 2025-2026',
    jerseyPattern: 'sash',
  },
  {
    slug: 'leganes',
    teamName: 'Leganés',
    shortName: 'LEG',
    type: 'club',
    apiTeamId: 537,
    aliases: ['leganes', 'leganés', 'cd leganes', 'cd leganés'],
    shirtNumber: 30, // vérifié via API-Football /fixtures/players
    shirtName: 'DIOMANDÉ',
    imageUrl: '/images/kits/leganes.png',
    backgroundUrl: '/images/backgrounds/leganes.jpg',
    logoUrl: '/images/logos/leganes.png',
    palette: {
      primary: '#00529F',
      secondary: '#FFFFFF',
      accent: '#1B365D',
      stageBg: '#081A33',
      particles: ['#FFFFFF', '#4EA1FF'],
      shirtText: '#FFFFFF',
    },
    pageTheme: {
      bg: '#07162B',
      bgAlt: '#040E1D',
      surface: '#0D2440',
      surfaceRaised: '#133257',
      surfaceTint: 'rgba(92, 176, 255, 0.16)',
      border: 'rgba(245, 242, 234, 0.10)',
      borderStrong: 'rgba(92, 176, 255, 0.45)',
      accent: '#5CB0FF',
      accentAlt: '#FFFFFF',
      gold: '#E0B865',
      onAccent: '#07162B',
      watermark: 'Leganés',
    },
    since: '2025-01-01',
    until: '2025-07-15',
    periodLabel: 'saison 2024-2025',
    jerseyPattern: 'stripes',
  },
] as const;

export const NEUTRAL_KIT: KitConfig = {
  slug: 'neutral',
  teamName: 'Club en attente de configuration',
  shortName: 'CLUB',
  type: 'club',
  apiTeamId: null,
  aliases: [],
  shirtNumber: null,
  shirtName: 'DIOMANDÉ',
  imageUrl: null,
  logoUrl: null,
  palette: {
    primary: '#E5E7EB',
    secondary: '#6B7280',
    accent: '#111827',
    stageBg: '#0F172A',
    particles: ['#9CA3AF', '#E5E7EB'],
    shirtText: '#111827',
  },
  pageTheme: {
    bg: '#0A0C12',
    bgAlt: '#06070B',
    surface: '#131826',
    surfaceRaised: '#1B2233',
    surfaceTint: 'rgba(224, 184, 101, 0.14)',
    border: 'rgba(245, 242, 234, 0.10)',
    borderStrong: 'rgba(224, 184, 101, 0.40)',
    accent: '#E0B865',
    accentAlt: '#F5F2EA',
    gold: '#E0B865',
    onAccent: '#0A0C12',
    watermark: 'Club',
  },
  since: '2025-01-01',
  until: null,
  periodLabel: 'période en attente',
  jerseyPattern: 'solid',
};

export function normalizeTeamName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getKitBySlug(slug: string): KitConfig {
  return KITS.find((kit) => kit.slug === slug) ?? NEUTRAL_KIT;
}

export function findKitByApiTeam(
  apiTeamId?: number | null,
  teamName?: string | null
): { kit: KitConfig; isUnknown: boolean } {
  if (typeof apiTeamId === 'number') {
    const byId = KITS.find((kit) => kit.apiTeamId === apiTeamId);
    if (byId) return { kit: byId, isUnknown: false };
  }

  if (teamName) {
    const normalized = normalizeTeamName(teamName);
    const byAlias = KITS.find(
      (kit) =>
        normalizeTeamName(kit.teamName) === normalized ||
        kit.aliases.some((alias) => normalizeTeamName(alias) === normalized)
    );
    if (byAlias) return { kit: byAlias, isUnknown: false };
  }

  return { kit: NEUTRAL_KIT, isUnknown: true };
}
