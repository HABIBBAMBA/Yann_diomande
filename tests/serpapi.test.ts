import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getKitBySlug } from '../src/config/kits.config';
import {
  extractSerpApiFixtures,
  parseSerpApiDateAndTime,
  parseSerpApiStatus,
} from '../src/lib/sync/serpapi-client';
import {
  formatFixtureKickoffFr,
  formatFixtureMatchup,
} from '../src/lib/stats/rating';

describe('Client SerpApi (Google Sports Results)', () => {
  const now = new Date('2026-12-29T15:00:00Z');

  it('gère le changement d’année et les différents formats de date/heure', () => {
    const jan3 = parseSerpApiDateAndTime('Sun, Jan 3', '15:00 GMT', undefined, now);
    assert.ok(jan3);
    assert.equal(jan3.kickoffAt, '2027-01-03T15:00:00.000Z');
    assert.equal(jan3.matchDateUtc, '2027-01-03');
    assert.equal(jan3.timeConfirmed, true);

    const et = parseSerpApiDateAndTime('Jan 10, 2027', '3:00 PM ET', undefined, now);
    assert.ok(et);
    assert.equal(et.kickoffAt, '2027-01-10T20:00:00.000Z');
    assert.equal(et.timeConfirmed, true);

    const tbd = parseSerpApiDateAndTime('Tomorrow', 'TBD', undefined, now);
    assert.ok(tbd);
    assert.equal(tbd.matchDateUtc, '2026-12-30');
    assert.equal(tbd.timeConfirmed, false);
  });

  it('mappe correctement les statuts de match Google Sports', () => {
    const past = now.getTime() - 3600_000;
    const future = now.getTime() + 3600_000;
    assert.equal(parseSerpApiStatus('Final', true, past, now.getTime()), 'FT');
    assert.equal(parseSerpApiStatus('Live', true, past, now.getTime()), 'LIVE');
    assert.equal(parseSerpApiStatus('Halftime', true, past, now.getTime()), 'HT');
    assert.equal(parseSerpApiStatus('Postponed', false, future, now.getTime()), 'PST');
    assert.equal(parseSerpApiStatus('Scheduled', false, future, now.getTime()), 'NS');
  });

  it('extrait game_spotlight et games, déduplique et n’invente aucune donnée', () => {
    const rma = getKitBySlug('real-madrid');
    const fixtures = extractSerpApiFixtures(
      {
        sports_results: {
          league: 'La Liga',
          game_spotlight: {
            date: 'Sun, Jan 3',
            time: '15:00 GMT',
            tournament: 'La Liga',
            venue: 'Coliseum',
            status: 'Scheduled',
            teams: [
              { name: 'Getafe', home: true },
              { name: 'Real Madrid', home: false },
            ],
          },
          games: [
            // Doublon du game_spotlight -> doit être ignoré
            {
              date: 'Sun, Jan 3',
              time: '15:00 GMT',
              tournament: 'La Liga',
              teams: [
                { name: 'Getafe', home: true },
                { name: 'Real Madrid', home: false },
              ],
            },
            // Match sans drapeau explicite -> Google Sports football place teams[0] à domicile
            {
              date: 'Jan 10, 2027',
              time: '20:00 UTC',
              tournament: 'Supercopa',
              teams: [{ name: 'Real Madrid' }, { name: 'Barcelona' }],
            },
            // Entrée sans date -> ignorée
            {
              teams: [{ name: 'Real Madrid' }, { name: 'Valencia' }],
            },
            // Autre équipe -> ignorée
            {
              date: 'Jan 4, 2027',
              time: '16:00 UTC',
              teams: [{ name: 'Sevilla' }, { name: 'Betis' }],
            },
          ],
        },
      },
      rma,
      now
    );

    assert.equal(fixtures.length, 2);
    assert.equal(fixtures[0].opponentName, 'Getafe');
    assert.equal(fixtures[0].homeAway, 'away');
    assert.equal(fixtures[0].matchStatus, 'NS');
    assert.equal(fixtures[0].venueName, 'Coliseum');

    assert.equal(fixtures[1].opponentName, 'Barcelona');
    assert.equal(fixtures[1].homeAway, 'home');
    assert.equal(fixtures[1].competitionName, 'Supercopa');
  });

  it('gère aussi la sélection Ivory Coast / Côte d’Ivoire', () => {
    const civ = getKitBySlug('cote-divoire');
    const fixtures = extractSerpApiFixtures(
      {
        sports_results: {
          games: [
            {
              date: '2027-03-23',
              time: 'TBD',
              tournament: 'AFCON Qualifiers',
              teams: [{ name: 'Ivory Coast', home: true }, { name: 'Zambia', home: false }],
            },
          ],
        },
      },
      civ,
      now
    );

    assert.equal(fixtures.length, 1);
    assert.equal(fixtures[0].teamSlug, 'cote-divoire');
    assert.equal(fixtures[0].opponentName, 'Zambia');
    assert.equal(fixtures[0].timeConfirmed, false);
    assert.match(
      formatFixtureKickoffFr(fixtures[0].kickoffAt, fixtures[0].rawGame),
      /Heure à confirmer/
    );
    assert.equal(
      formatFixtureMatchup({
        home_away: null,
        team_name: 'Real Madrid',
        opponent_name: 'Barcelona',
      }),
      'Real Madrid vs Barcelona'
    );
  });
});
