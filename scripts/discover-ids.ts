/**
 * Script de découverte des identifiants officiels via API-Football v3.
 * Ne devine AUCUN identifiant : interroge directement /players/profiles et /teams.
 *
 * Usage :
 *   npm run sync:discover
 *   (nécessite API_FOOTBALL_KEY dans .env.local ou l'environnement)
 */
import { ApiFootballClient } from '../src/lib/sync/api-football';
import { KITS } from '../src/config/kits.config';

async function main() {
  const client = new ApiFootballClient();

  console.log('1) Recherche du profil joueur "Diomande"...');
  const players = await client.searchPlayerProfiles('Diomande');
  const matches = players.response.filter((p) =>
    p.player.name.toLowerCase().includes('yan') ||
    (p.player.firstname ?? '').toLowerCase().includes('yan')
  );

  console.log('Résultats joueur correspondants :');
  for (const item of matches) {
    console.log({
      id: item.player.id,
      name: item.player.name,
      firstname: item.player.firstname,
      lastname: item.player.lastname,
      birthDate: item.player.birth?.date,
      birthPlace: item.player.birth?.place,
      nationality: item.player.nationality,
      height: item.player.height,
    });
  }

  console.log('\n2) Recherche des équipes listées dans kits.config.ts...');
  for (const kit of KITS) {
    const rawQuery = kit.slug === 'cote-divoire' ? 'Ivory Coast' : kit.teamName;
    const query = rawQuery.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const teams = await client.searchTeams(query);
    console.log(`\n- ${kit.teamName} (slug: ${kit.slug}) :`);
    for (const t of teams.response.slice(0, 5)) {
      console.log({
        id: t.team.id,
        name: t.team.name,
        country: t.team.country,
        national: t.team.national,
      });
    }
  }

  console.log('\nAppels effectués :', client.callsMade);
  console.log('Quota restant :', client.lastQuota.requestsRemaining, '/', client.lastQuota.requestsLimit);
}

main().catch((err) => {
  console.error('Erreur découverte IDs :', err.message);
  process.exit(1);
});
