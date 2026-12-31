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
  /** Polarité visuelle du thème (claire papier ivoire ou sombre émeraude/nuit) */
  mode: 'light' | 'dark';
  /** Fond principal de la page entière */
  bg: string;
  /** Fond secondaire alterné (bandes éditoriales, blocs de contraste) */
  bgAlt: string;
  /** Surface des panneaux plats */
  surface: string;
  /** Surface des cartes surélevées */
  surfaceRaised: string;
  /** Panneau latéral de contraste (derrière portrait / logo dans les cartes) */
  panelAlt: string;
  /** Surface teintée accent (badges, hover) */
  surfaceTint: string;
  /** Couleur de bordure principale */
  border: string;
  /** Couleur de bordure accentuée */
  borderStrong: string;
  /** Couleur d'accent principale lisible en texte */
  accent: string;
  /** Couleur de remplissage d'accent pleine (boutons, panneaux) */
  accentFill: string;
  /** Couleur d'accent secondaire */
  accentAlt: string;
  /** Or / laiton éditorial lisible en texte */
  gold: string;
  /** Remplissage doré / CTA primaire */
  goldFill: string;
  /** Texte lisible sur un bouton accent */
  onAccent: string;
  /** Texte lisible sur un bouton goldFill */
  onGold: string;
  /** Encres sémantiques adaptées à la polarité */
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textFaint: string;
  /** Surfaces de puces / contrôles neutres */
  chipBg: string;
  chipActiveBg: string;
  chipActiveFg: string;
  /** En-tête collant */
  headerBg: string;
  /** Contour du filigrane monumental */
  watermarkStroke: string;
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
      mode: 'dark',
      bg: '#082E22',
      bgAlt: '#051F17',
      surface: '#0B3B2B',
      surfaceRaised: '#0E4533',
      panelAlt: '#F77F00',
      surfaceTint: 'rgba(247, 127, 0, 0.16)',
      border: '#165842',
      borderStrong: '#F77F00',
      accent: '#F77F00',
      accentFill: '#F77F00',
      accentAlt: '#F4F1EA',
      gold: '#FF9626',
      goldFill: '#F77F00',
      onAccent: '#082E22',
      onGold: '#082E22',
      textPrimary: '#F4F1EA',
      textSecondary: '#D8E2DC',
      textMuted: '#A9BFB4',
      textFaint: '#88A697',
      chipBg: 'rgba(244, 241, 234, 0.08)',
      chipActiveBg: '#F77F00',
      chipActiveFg: '#082E22',
      headerBg: 'rgba(5, 31, 23, 0.94)',
      watermarkStroke: 'rgba(244, 241, 234, 0.08)',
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
      mode: 'light',
      bg: '#F4F1EA',
      bgAlt: '#E7E1D3',
      surface: '#EFEAE0',
      surfaceRaised: '#FAF8F3',
      panelAlt: '#E7E1D3',
      surfaceTint: 'rgba(166, 120, 24, 0.12)',
      border: '#DCD4C4',
      borderStrong: '#A67818',
      accent: '#8F6512',
      accentFill: '#082E22',
      accentAlt: '#082E22',
      gold: '#8F6512',
      goldFill: '#082E22',
      onAccent: '#F4F1EA',
      onGold: '#F4F1EA',
      textPrimary: '#0B0D11',
      textSecondary: '#2E2B25',
      textMuted: '#595348',
      textFaint: '#6F685B',
      chipBg: 'rgba(11, 13, 17, 0.06)',
      chipActiveBg: '#082E22',
      chipActiveFg: '#F4F1EA',
      headerBg: 'rgba(244, 241, 234, 0.94)',
      watermarkStroke: 'rgba(11, 13, 17, 0.06)',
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
      mode: 'dark',
      bg: '#051F17',
      bgAlt: '#082E22',
      surface: '#0B3628',
      surfaceRaised: '#0E4231',
      panelAlt: '#F77F00',
      surfaceTint: 'rgba(247, 127, 0, 0.14)',
      border: '#165842',
      borderStrong: '#D6A83A',
      accent: '#FF9626',
      accentFill: '#F77F00',
      accentAlt: '#F4F1EA',
      gold: '#E6B84C',
      goldFill: '#F77F00',
      onAccent: '#082E22',
      onGold: '#082E22',
      textPrimary: '#F4F1EA',
      textSecondary: '#D8E2DC',
      textMuted: '#A9BFB4',
      textFaint: '#88A697',
      chipBg: 'rgba(244, 241, 234, 0.08)',
      chipActiveBg: '#F4F1EA',
      chipActiveFg: '#082E22',
      headerBg: 'rgba(5, 31, 23, 0.94)',
      watermarkStroke: 'rgba(244, 241, 234, 0.08)',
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
      mode: 'light',
      bg: '#E7E1D3',
      bgAlt: '#F4F1EA',
      surface: '#F4F1EA',
      surfaceRaised: '#FAF8F3',
      panelAlt: '#082E22',
      surfaceTint: 'rgba(8, 46, 34, 0.10)',
      border: '#D5CCB9',
      borderStrong: '#082E22',
      accent: '#082E22',
      accentFill: '#082E22',
      accentAlt: '#8F6512',
      gold: '#8F6512',
      goldFill: '#082E22',
      onAccent: '#F4F1EA',
      onGold: '#F4F1EA',
      textPrimary: '#0B0D11',
      textSecondary: '#2E2B25',
      textMuted: '#595348',
      textFaint: '#6F685B',
      chipBg: 'rgba(11, 13, 17, 0.06)',
      chipActiveBg: '#082E22',
      chipActiveFg: '#F4F1EA',
      headerBg: 'rgba(231, 225, 211, 0.94)',
      watermarkStroke: 'rgba(11, 13, 17, 0.06)',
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
    mode: 'light',
    bg: '#F4F1EA',
    bgAlt: '#E7E1D3',
    surface: '#EFEAE0',
    surfaceRaised: '#FAF8F3',
    panelAlt: '#E7E1D3',
    surfaceTint: 'rgba(166, 120, 24, 0.12)',
    border: '#DCD4C4',
    borderStrong: '#A67818',
    accent: '#8F6512',
    accentFill: '#082E22',
    accentAlt: '#082E22',
    gold: '#8F6512',
    goldFill: '#082E22',
    onAccent: '#F4F1EA',
    onGold: '#F4F1EA',
    textPrimary: '#0B0D11',
    textSecondary: '#2E2B25',
    textMuted: '#595348',
    textFaint: '#6F685B',
    chipBg: 'rgba(11, 13, 17, 0.06)',
    chipActiveBg: '#082E22',
    chipActiveFg: '#F4F1EA',
    headerBg: 'rgba(244, 241, 234, 0.94)',
    watermarkStroke: 'rgba(11, 13, 17, 0.06)',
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
