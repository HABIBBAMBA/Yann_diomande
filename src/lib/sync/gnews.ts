/**
 * Client serveur GNews API v4 (https://gnews.io/api/v4/search)
 * Paramètres vérifiés sur la documentation officielle :
 * - apikey, q, lang, max (10 max sur le plan gratuit), from (ISO 8601), to (ISO 8601, <= -12h sur plan gratuit)
 *
 * Respect des droits d'auteur :
 * - Seuls le titre, la source, la date et l'URL sont enregistrés.
 * - Aucun article complet n'est jamais stocké ni affiché.
 */

export interface GNewsArticle {
  title: string;
  url: string;
  image?: string | null;
  publishedAt: string;
  source: {
    name: string;
    url?: string;
  };
}

interface GNewsResponse {
  totalArticles: number;
  articles: GNewsArticle[];
}

export async function fetchGNewsArticles(options: {
  query: string;
  lang?: 'fr' | 'en';
  max?: number;
  freeTierSafeDelay?: boolean;
  apiKey?: string;
}): Promise<GNewsArticle[]> {
  const apiKey = options.apiKey ?? process.env.GNEWS_API_KEY;
  if (!apiKey) {
    throw new Error('Variable GNEWS_API_KEY manquante côté serveur.');
  }

  const url = new URL('https://gnews.io/api/v4/search');
  url.searchParams.set('q', options.query);
  url.searchParams.set('lang', options.lang ?? 'fr');
  url.searchParams.set('max', String(Math.min(options.max ?? 10, 10)));
  url.searchParams.set('apikey', apiKey);

  // Sur le plan gratuit, `to` doit être au moins 12 h avant l'heure courante
  if (options.freeTierSafeDelay) {
    const twelveHoursAgo = new Date(Date.now() - 12.5 * 60 * 60 * 1000);
    url.searchParams.set('to', twelveHoursAgo.toISOString());
  }

  const res = await fetch(url.toString(), {
    method: 'GET',
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`GNews /api/v4/search a répondu HTTP ${res.status}`);
  }

  const json = (await res.json()) as GNewsResponse;
  return Array.isArray(json.articles) ? json.articles : [];
}
