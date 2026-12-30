import type { MetadataRoute } from 'next';

function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl.replace(/\/$/, '')}`;
  return 'http://localhost:3000';
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '/', changeFrequency: 'daily', priority: 1 },
    { path: '/selection', changeFrequency: 'daily', priority: 0.9 },
    { path: '/club/real-madrid', changeFrequency: 'daily', priority: 0.9 },
    { path: '/performances', changeFrequency: 'daily', priority: 0.85 },
    { path: '/vestiaire', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/trophees', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/histoire', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/actualites', changeFrequency: 'hourly', priority: 0.75 },
    { path: '/club/rb-leipzig', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/club/leganes', changeFrequency: 'monthly', priority: 0.6 },
  ];

  return routes.map((r) => ({
    url: `${baseUrl}${r.path}`,
    lastModified,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
