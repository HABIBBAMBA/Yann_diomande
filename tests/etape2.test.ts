import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAggregates,
  filterMatchesByPeriod,
  getWeekBoundsAbidjan,
  groupByCompetition,
} from '../src/lib/stats/periods';
import { formatRatingFr, getRatingTone } from '../src/lib/stats/rating';
import type { PlayerMatchStatsRow } from '../src/types/database';

function makeMatch(overrides: Partial<PlayerMatchStatsRow>): PlayerMatchStatsRow {
  return {
    id: overrides.id ?? 'id-1',
    match_key: overrides.match_key ?? 'k-1',
    api_fixture_id: null,
    fixture_id: null,
    team_slug: overrides.team_slug ?? 'real-madrid',
    api_team_id: null,
    team_name: overrides.team_name ?? 'Real Madrid',
    team_type: overrides.team_type ?? 'club',
    season_label: overrides.season_label ?? '2026-2027',
    calendar_year: overrides.calendar_year ?? 2026,
    competition_name: overrides.competition_name ?? 'Championnat',
    competition_category: overrides.competition_category ?? 'league',
    api_league_id: null,
    match_date: overrides.match_date ?? '2026-12-20',
    kickoff_at: null,
    opponent_name: overrides.opponent_name ?? 'La Corogne',
    home_away: overrides.home_away ?? 'away',
    team_score: 3,
    opponent_score: 0,
    score_display: overrides.score_display ?? '0-3',
    match_status: 'FT',
    is_starter: overrides.is_starter ?? null,
    shirt_number: 25,
    position: null,
    minutes_played: overrides.minutes_played ?? null,
    is_captain: null,
    is_motm: null,
    goals: overrides.goals ?? null,
    assists: overrides.assists ?? null,
    shots_total: null,
    shots_on_target: overrides.shots_on_target ?? null,
    passes_total: null,
    key_passes: overrides.key_passes ?? null,
    passes_accuracy: null,
    dribbles_attempts: null,
    dribbles_success: overrides.dribbles_success ?? null,
    duels_total: null,
    duels_won: overrides.duels_won ?? null,
    tackles_total: null,
    fouls_drawn: null,
    fouls_committed: null,
    yellow_cards: overrides.yellow_cards ?? null,
    red_cards: overrides.red_cards ?? null,
    offsides: null,
    rating: overrides.rating ?? null,
    rating_source: overrides.rating_source ?? null,
    summary_fr: null,
    highlight_note: null,
    stats_source: 'test',
    is_verified_detail: false,
    is_unknown_team: false,
    raw_payload: null,
    created_at: '2026-12-26T00:00:00Z',
    updated_at: '2026-12-26T00:00:00Z',
  };
}

describe('Périodes Africa/Abidjan', () => {
  it('calcule correctement la semaine du lundi 21 au dimanche 27 décembre 2026', () => {
    const bounds = getWeekBoundsAbidjan('2026-12-26');
    assert.equal(bounds.monday, '2026-12-21');
    assert.equal(bounds.sunday, '2026-12-27');
  });

  it('retourne 0 match pour la semaine du 21 décembre quand le dernier match est le 20 décembre', () => {
    const matches = [
      makeMatch({ id: '1', match_date: '2026-12-20', opponent_name: 'La Corogne' }),
      makeMatch({ id: '2', match_date: '2026-10-10', opponent_name: 'Villarreal', goals: 1 }),
    ];

    const res = filterMatchesByPeriod(matches, {
      view: 'semaine',
      weekAnchor: '2026-12-26',
    });
    assert.equal(res.matches.length, 0);
  });

  it('gère les vues récent (5 max), mois comparé et année civile vs saison', () => {
    const matches = [
      makeMatch({ id: 'm1', match_date: '2026-12-20', calendar_year: 2026, season_label: '2026-2027' }),
      makeMatch({ id: 'm2', match_date: '2026-11-15', calendar_year: 2026, season_label: '2026-2027', goals: 2 }),
      makeMatch({ id: 'm3', match_date: '2026-10-10', calendar_year: 2026, season_label: '2026-2027', goals: 1 }),
      makeMatch({ id: 'm4', match_date: '2026-01-06', calendar_year: 2026, season_label: '2025-2026', team_slug: 'cote-divoire', competition_category: 'afcon', goals: 1 }),
      makeMatch({ id: 'm5', match_date: '2025-12-06', calendar_year: 2025, season_label: '2025-2026', team_slug: 'rb-leipzig', goals: 3 }),
      makeMatch({ id: 'm6', match_date: '2025-05-11', calendar_year: 2025, season_label: '2024-2025', team_slug: 'leganes', goals: 1 }),
    ];

    assert.equal(filterMatchesByPeriod(matches, { view: 'recent' }).matches.length, 5);

    const monthRes = filterMatchesByPeriod(matches, { view: 'mois', month: '2026-12' });
    assert.equal(monthRes.matches.length, 1);
    assert.equal(monthRes.comparisonMatches.length, 1);
    assert.equal(monthRes.comparisonMatches[0].id, 'm2');

    const civil2026 = filterMatchesByPeriod(matches, {
      view: 'annee',
      yearMode: 'civil',
      yearValue: '2026',
    });
    assert.equal(civil2026.matches.length, 4);

    const season2526 = filterMatchesByPeriod(matches, {
      view: 'annee',
      yearMode: 'season',
      yearValue: '2025-2026',
    });
    assert.equal(season2526.matches.length, 2);
  });
});

describe('Agrégations sans valeur inventée', () => {
  it('conserve null quand toutes les valeurs d’une métrique manquent', () => {
    const agg = computeAggregates([
      makeMatch({ id: 'a', goals: null, minutes_played: null, rating: null }),
    ]);
    assert.equal(agg.matches, 1);
    assert.equal(agg.goals, null);
    assert.equal(agg.minutes, null);
    assert.equal(agg.averageRating, null);
    assert.equal(agg.bestMatch, null);
  });

  it('calcule correctement la moyenne des notes, la courbe et le meilleur match', () => {
    const agg = computeAggregates([
      makeMatch({ id: 'a', match_date: '2026-10-10', rating: 7.4, goals: 1, minutes_played: 80 }),
      makeMatch({ id: 'b', match_date: '2026-12-20', rating: 8.6, goals: 2, minutes_played: 90 }),
    ]);
    assert.equal(agg.averageRating, 8.0);
    assert.equal(agg.goals, 3);
    assert.equal(agg.minutes, 170);
    assert.equal(agg.bestMatch?.id, 'b');
    assert.equal(agg.ratingSeries.length, 2);
    assert.equal(agg.ratingSeries[0].id, 'a');
  });

  it('groupe par compétition', () => {
    const groups = groupByCompetition([
      makeMatch({ id: '1', competition_category: 'league', goals: 1 }),
      makeMatch({ id: '2', competition_category: 'league', goals: 2 }),
      makeMatch({ id: '3', competition_category: 'afcon', goals: 1 }),
    ]);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].category, 'league');
    assert.equal(groups[0].matches, 2);
    assert.equal(groups[0].goals, 3);
  });
});

describe('Barème couleur des notes', () => {
  it('respecte exactement rouge < 6, orange 6–6,9, vert 7–7,9, doré >= 8', () => {
    assert.equal(getRatingTone(5.9), 'red');
    assert.equal(getRatingTone(6.0), 'orange');
    assert.equal(getRatingTone(6.9), 'orange');
    assert.equal(getRatingTone(7.0), 'green');
    assert.equal(getRatingTone(7.9), 'green');
    assert.equal(getRatingTone(8.0), 'gold');
    assert.equal(getRatingTone(null), 'pending');
    assert.equal(formatRatingFr(8.2), '8,2');
    assert.equal(formatRatingFr(null), 'En attente');
  });
});
