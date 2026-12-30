import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  findKitByApiTeam,
  getKitBySlug,
  KITS,
  NEUTRAL_KIT,
} from '../src/config/kits.config';
import {
  classifyCompetition,
  isDueByInterval,
  isWithinMatchWindow,
} from '../src/lib/sync/sync-engine';
import { buildMatchSummaryFr } from '../src/lib/sync/summary';

describe('kits.config.ts', () => {
  it('contient les 4 équipes de référence avec les bons numéros et couleurs', () => {
    assert.equal(KITS.length, 4);

    const civ = getKitBySlug('cote-divoire');
    assert.equal(civ.shirtNumber, 10);
    assert.equal(civ.palette.primary, '#F77F00');
    assert.equal(civ.palette.accent, '#009E60');

    const rma = getKitBySlug('real-madrid');
    assert.equal(rma.shirtNumber, 25);
    assert.equal(rma.palette.secondary, '#FEBE10');
    assert.equal(rma.palette.accent, '#111113');

    const rbl = getKitBySlug('rb-leipzig');
    assert.equal(rbl.shirtNumber, 49);
    assert.equal(rbl.palette.secondary, '#DD0741');
    assert.equal(rbl.palette.accent, '#001F47');

    const leg = getKitBySlug('leganes');
    assert.equal(leg.shirtNumber, 30); // vérifié via API-Football /fixtures/players
  });

  it('résout les alias et retourne le maillot neutre pour un club inconnu', () => {
    assert.equal(findKitByApiTeam(null, 'Ivory Coast').kit.slug, 'cote-divoire');
    assert.equal(findKitByApiTeam(null, 'CD Leganés').kit.slug, 'leganes');
    assert.equal(findKitByApiTeam(null, 'RasenBallSport Leipzig').kit.slug, 'rb-leipzig');
    assert.equal(findKitByApiTeam(null, 'Real Madrid CF').kit.slug, 'real-madrid');

    const unknown = findKitByApiTeam(999999, 'FC Inconnu');
    assert.equal(unknown.isUnknown, true);
    assert.equal(unknown.kit.slug, NEUTRAL_KIT.slug);
  });
});

describe('Logique Cron conditionnelle', () => {
  it('active la fenêtre lineups uniquement dans [H-45 min ; H+15 min]', () => {
    const kickoff = '2027-01-03T15:00:00Z';
    const twoHoursBefore = new Date('2027-01-03T13:00:00Z').getTime();
    const thirtyMinBefore = new Date('2027-01-03T14:30:00Z').getTime();
    const finished = isWithinMatchWindow(kickoff, 'FT', thirtyMinBefore);

    assert.equal(isWithinMatchWindow(kickoff, 'NS', twoHoursBefore).inLineupWindow, false);
    assert.equal(isWithinMatchWindow(kickoff, 'NS', thirtyMinBefore).inLineupWindow, true);
    assert.equal(finished.inLineupWindow, false);
  });

  it('active la fenêtre live/post-match pendant le match, +10 min, +2 h et +24 h', () => {
    const kickoff = '2027-01-03T15:00:00Z';
    const dayBefore = new Date('2027-01-02T15:00:00Z').getTime();
    const during = new Date('2027-01-03T15:45:00Z').getTime();
    const twoHoursAfter = new Date('2027-01-03T18:50:00Z').getTime(); // ~230 min after kickoff
    const dayAfter = new Date('2027-01-04T17:00:00Z').getTime(); // ~1560 min after kickoff

    assert.equal(isWithinMatchWindow(kickoff, 'NS', dayBefore).inLiveWindow, false);
    assert.equal(isWithinMatchWindow(kickoff, '1H', during).inLiveWindow, true);
    assert.equal(isWithinMatchWindow(kickoff, 'FT', twoHoursAfter).inPostMatchRecheck, true);
    assert.equal(isWithinMatchWindow(kickoff, 'FT', dayAfter).inPostMatchRecheck, true);
  });

  it('respecte les intervalles de synchronisation', () => {
    const now = new Date('2026-12-26T12:00:00Z').getTime();
    assert.equal(isDueByInterval(null, 60, now), true);
    assert.equal(isDueByInterval('2026-12-26T11:30:00Z', 60, now), false);
    assert.equal(isDueByInterval('2026-12-26T10:55:00Z', 60, now), true);
  });

  it('classe correctement les compétitions', () => {
    assert.equal(classifyCompetition('UEFA Champions League', 'club'), 'european_cup');
    assert.equal(classifyCompetition('La Liga', 'club'), 'league');
    assert.equal(classifyCompetition('Copa del Rey', 'club'), 'domestic_cup');
    assert.equal(classifyCompetition('Africa Cup of Nations', 'national'), 'afcon');
    assert.equal(classifyCompetition('World Cup', 'national'), 'world_cup');
    assert.equal(classifyCompetition('International Friendlies', 'national'), 'friendly');
  });
});

describe('buildMatchSummaryFr', () => {
  it('rédige une phrase uniquement à partir des statistiques réelles fournies', () => {
    const summary = buildMatchSummaryFr({
      opponentName: 'Getafe',
      teamName: 'Real Madrid',
      scoreDisplay: '0-2',
      minutesPlayed: 84,
      goals: 1,
      assists: 1,
      dribblesSuccess: 3,
      duelsWon: 6,
      rating: 8.2,
      ratingSource: 'API-Football',
    });

    assert.match(summary, /84 min jouées/);
    assert.match(summary, /1 but/);
    assert.match(summary, /1 passe décisive/);
    assert.match(summary, /3 dribbles réussis/);
    assert.match(summary, /6 duels gagnés/);
    assert.match(summary, /8,2\/10 \(API-Football\)/);
  });

  it('n’invente aucun chiffre quand les stats individuelles sont absentes', () => {
    const summary = buildMatchSummaryFr({
      opponentName: 'La Corogne',
      teamName: 'Real Madrid',
      scoreDisplay: '0-3',
    });
    assert.match(summary, /en attente/i);
  });
});

describe('Intégrité du schéma SQL et du seed local', () => {
  const migrationSql = fs.readFileSync(
    path.join(process.cwd(), 'supabase/migrations/20261226000001_init_schema.sql'),
    'utf8'
  );
  const seedSql = fs.readFileSync(
    path.join(process.cwd(), 'supabase/seed.sql'),
    'utf8'
  );

  it('crée les 5 tables principales avec RLS activé et Realtime', () => {
    for (const table of [
      'player_match_stats',
      'news_articles',
      'honors_trophies',
      'partnerships',
      'sync_status',
    ]) {
      assert.ok(
        migrationSql.includes(`CREATE TABLE IF NOT EXISTS public.${table}`),
        `Table manquante : ${table}`
      );
      assert.ok(
        migrationSql.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`),
        `RLS manquant : ${table}`
      );
    }
    assert.ok(migrationSql.includes('supabase_realtime'));
    assert.ok(migrationSql.includes('public.is_admin()'));
  });

  it('contient les chiffres de contrôle vérifiés au 26 décembre 2026 et les matchs repères', () => {
    // Real Madrid : 23 / 5 / 6
    assert.match(seedSql, /'real-madrid-2026-2027-control'[\s\S]*?23,\s*5,\s*6/);
    // RB Leipzig : 36 / 13 / 9
    assert.match(seedSql, /'rb-leipzig-2025-2026-control'[\s\S]*?36,\s*13,\s*9/);
    // Leganés : 10 / 2 / 1
    assert.match(seedSql, /'leganes-2025-control'[\s\S]*?10,\s*2,\s*1/);
    // Côte d'Ivoire : 19 / 3 / NULL
    assert.match(seedSql, /'cote-divoire-since-2025-control'[\s\S]*?19,\s*3,\s*NULL/);
    // Dernier match et prochain match
    assert.ok(seedSql.includes('La Corogne'));
    assert.ok(seedSql.includes('2026-12-20'));
    assert.ok(seedSql.includes('Getafe'));
    assert.ok(seedSql.includes('2027-01-03'));
  });
});
