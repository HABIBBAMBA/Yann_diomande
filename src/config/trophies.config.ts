/**
 * Association entre `honor_key` (Supabase `honors_trophies`) et les visuels PNG
 * des trophées dans `public/images/trophies/`.
 * (Aucun chiffre ni titre en dur — seul le chemin d'illustration est résolu ici.)
 */
export const TROPHY_IMAGE_BY_KEY: Record<string, string> = {
  'upsl-premier-division-2023':
    '/images/trophies/upsl-premier-division-2023.png',
  'caf-young-player-2026': '/images/trophies/caf-young-player-2026.png',
  'real-madrid-potm-2026-11': '/images/trophies/real-madrid-potm-2026-11.png',
  'bundesliga-rookie-season-2025-2026':
    '/images/trophies/bundesliga-rookie-season-2025-2026.png',
  'bundesliga-potm-2026-04': '/images/trophies/bundesliga-potm-2026-04.png',
  'bundesliga-rookie-month-2025-12':
    '/images/trophies/bundesliga-rookie-month-2025-12.png',
  'bundesliga-rookie-month-2026-02':
    '/images/trophies/bundesliga-rookie-month-2026-02.png',
};

export function getTrophyImageUrl(honorKey: string): string | null {
  return TROPHY_IMAGE_BY_KEY[honorKey] ?? null;
}
