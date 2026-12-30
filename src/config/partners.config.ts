/**
 * Association entre `partner_key` (Supabase `partnerships`) et les logos PNG
 * dans `public/images/partners/`.
 * (Aucune donnée métier ni date en dur — seul le chemin du logo est résolu ici.)
 */
export const PARTNER_LOGO_BY_KEY: Record<string, string> = {
  'new-balance': '/images/partners/new-balance.png',
  'sporty-group': '/images/partners/sporty-group.png',
  'roc-nation-sports': '/images/partners/roc-nation-sports.png',
  'red-bull': '/images/partners/red-bull.png',
};

export function getPartnerLogoUrl(
  partnerKey?: string | null,
  partnerName?: string | null
): string | null {
  if (partnerKey && PARTNER_LOGO_BY_KEY[partnerKey]) {
    return PARTNER_LOGO_BY_KEY[partnerKey];
  }
  if (partnerName) {
    const normalized = partnerName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (PARTNER_LOGO_BY_KEY[normalized]) {
      return PARTNER_LOGO_BY_KEY[normalized];
    }
  }
  return null;
}
