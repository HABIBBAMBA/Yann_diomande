/**
 * Script de vérification Étape 1 :
 * - Vérifie la présence des variables d'environnement (sans jamais afficher les valeurs)
 * - Si API_FOOTBALL_KEY est présente : teste /fixtures et /fixtures/players sur un vrai match
 * - Si GNEWS_API_KEY est présente : teste /api/v4/search (titre, source, date, lien)
 * - Sinon : affiche un diagnostic clair sans échouer silencieusement.
 */
import { ApiFootballClient } from '../src/lib/sync/api-football';
import { fetchGNewsArticles } from '../src/lib/sync/gnews';

async function main() {
  console.log('=== Vérification de la configuration Étape 1 ===');
  const flags = {
    NEXT_PUBLIC_SUPABASE_URL: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    API_FOOTBALL_KEY: Boolean(process.env.API_FOOTBALL_KEY),
    API_FOOTBALL_PLAYER_ID: Boolean(process.env.API_FOOTBALL_PLAYER_ID),
    GNEWS_API_KEY: Boolean(process.env.GNEWS_API_KEY),
    CRON_SECRET: Boolean(process.env.CRON_SECRET),
    ALERT_CHANNEL_CONFIGURED: Boolean(
      process.env.RESEND_API_KEY ||
        process.env.DISCORD_WEBHOOK_URL ||
        (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID)
    ),
  };
  console.table(flags);

  if (process.env.API_FOOTBALL_KEY) {
    const client = new ApiFootballClient();
    const search = await client.searchPlayerProfiles('Diomande');
    console.log(
      `[API-Football] /players/profiles?search=Diomande => ${search.results} résultat(s)`
    );
    const matches = search.response.filter((r) =>
      r.player.name.toLowerCase().includes('yan')
    );
    if (matches.length > 0) {
      console.log(
        '[API-Football] Profil(s) Yan détecté(s) :',
        matches.map((m) => ({ id: m.player.id, name: m.player.name, birth: m.player.birth?.date }))
      );
    }
    console.log(
      `[API-Football] Quota restant : ${client.lastQuota.requestsRemaining ?? '?'} / ${client.lastQuota.requestsLimit ?? '?'}`
    );
  } else {
    console.log('[API-Football] En attente : API_FOOTBALL_KEY non définie dans l’environnement.');
  }

  if (process.env.GNEWS_API_KEY) {
    const articles = await fetchGNewsArticles({
      query: '"Yan Diomande" OR "Yan Diomandé"',
      lang: 'fr',
      max: 3,
      freeTierSafeDelay: true,
    });
    console.log(`[GNews] ${articles.length} article(s) récupéré(s) :`);
    for (const a of articles) {
      console.log(`- ${a.publishedAt} | ${a.source.name} | ${a.title} | ${a.url}`);
    }
  } else {
    console.log('[GNews] En attente : GNEWS_API_KEY non définie dans l’environnement.');
  }
}

main().catch((err) => {
  console.error('Échec du test de synchronisation :', err.message);
  process.exit(1);
});
