import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatFixtureHeadline,
  getRatingHexColor,
  resolveHomeDisplayMode,
} from '../src/lib/realtime/matchMode';
import {
  getCachedSheet,
  POST_MATCH_RATING_SCHEMA,
} from '../src/lib/theatre/project';
import type { FixtureRow, PlayerMatchStatsRow } from '../src/types/database';

function makeFixture(overrides: Partial<FixtureRow>): FixtureRow {
  return {
    id: 'fx-1',
    fixture_key: 'k-fx-1',
    api_fixture_id: null,
    team_slug: 'real-madrid',
    api_team_id: null,
    team_name: 'Real Madrid',
    team_type: 'club',
    opponent_name: 'Getafe',
    api_opponent_id: null,
    home_away: 'away',
    venue_name: null,
    competition_name: 'Championnat',
    competition_category: 'league',
    api_league_id: null,
    season_label: '2026-2027',
    kickoff_at: '2027-01-03T15:00:00Z',
    match_status: overrides.match_status ?? 'NS',
    elapsed_minute: overrides.elapsed_minute ?? null,
    team_score: null,
    opponent_score: null,
    score_display: overrides.score_display ?? null,
    lineup_confirmed: false,
    player_in_squad: null,
    player_is_starter: null,
    player_shirt_number: null,
    is_unknown_team: false,
    rating_pending_until: null,
    last_lineup_sync_at: null,
    last_live_sync_at: null,
    data_source: 'test',
    raw_payload: null,
    created_at: '2026-12-26T00:00:00Z',
    updated_at: '2026-12-26T00:00:00Z',
  };
}

function makeMatch(overrides: Partial<PlayerMatchStatsRow>): PlayerMatchStatsRow {
  return {
    id: overrides.id ?? 'm-1',
    match_key: overrides.match_key ?? 'k-m-1',
    api_fixture_id: null,
    fixture_id: null,
    team_slug: 'real-madrid',
    api_team_id: null,
    team_name: 'Real Madrid',
    team_type: 'club',
    season_label: '2026-2027',
    calendar_year: 2026,
    competition_name: 'Championnat',
    competition_category: 'league',
    api_league_id: null,
    match_date: overrides.match_date ?? '2026-12-20',
    kickoff_at: null,
    opponent_name: overrides.opponent_name ?? 'La Corogne',
    home_away: overrides.home_away ?? 'away',
    team_score: 3,
    opponent_score: 0,
    score_display: '0-3',
    match_status: 'FT',
    is_starter: null,
    shirt_number: 25,
    position: null,
    minutes_played: null,
    is_captain: null,
    is_motm: null,
    goals: null,
    assists: null,
    shots_total: null,
    shots_on_target: null,
    passes_total: null,
    key_passes: null,
    passes_accuracy: null,
    dribbles_attempts: null,
    dribbles_success: null,
    duels_total: null,
    duels_won: null,
    tackles_total: null,
    fouls_drawn: null,
    fouls_committed: null,
    yellow_cards: null,
    red_cards: null,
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

describe('Mode d’affichage temps réel (Étape 4)', () => {
  it('bascule en mode En direct dès qu’un match est en cours', () => {
    const res = resolveHomeDisplayMode(
      [makeFixture({ match_status: '2H', elapsed_minute: 62, score_display: '0-1' })],
      [makeMatch({ rating: 8.4, rating_source: 'API-Football' })]
    );
    assert.equal(res.mode, 'live');
    assert.equal(res.liveFixture?.elapsed_minute, 62);
  });

  it('passe en mode après-match dès qu’une note est publiée et la conserve jusqu’au match suivant', () => {
    const res = resolveHomeDisplayMode(
      [makeFixture({ match_status: 'NS' })],
      [
        makeMatch({ id: 'latest', match_date: '2026-12-20', rating: null }),
        makeMatch({ id: 'prev', match_date: '2026-12-13', rating: 7.8, rating_source: 'API-Football' }),
      ]
    );
    assert.equal(res.mode, 'post_match');
    assert.equal(res.latestRatedMatch?.id, 'prev');
    assert.equal(res.latestRatedMatch?.rating, 7.8);
  });

  it('passe en awaiting_rating quand aucun match n’est encore noté', () => {
    const res = resolveHomeDisplayMode(
      [makeFixture({ match_status: 'NS' })],
      [makeMatch({ rating: null })]
    );
    assert.equal(res.mode, 'awaiting_rating');
  });

  it('associe les couleurs exactes du barème de note (rouge, orange, vert, doré)', () => {
    assert.equal(getRatingHexColor(5.4), '#ef4444');
    assert.equal(getRatingHexColor(6.5), '#f97316');
    assert.equal(getRatingHexColor(7.3), '#22c55e');
    assert.equal(getRatingHexColor(8.2), '#febe10');
    assert.equal(getRatingHexColor(null), '#94a3b8');
  });

  it('formate l’intitulé domicile / extérieur', () => {
    assert.equal(
      formatFixtureHeadline({ team_name: 'Real Madrid', opponent_name: 'La Corogne', home_away: 'away' }),
      'La Corogne - Real Madrid'
    );
    assert.equal(
      formatFixtureHeadline({ team_name: 'Real Madrid', opponent_name: 'Villarreal', home_away: 'home' }),
      'Real Madrid - Villarreal'
    );
  });

  it('initialise la sheet Theatre.js PostMatchRating', () => {
    const sheet = getCachedSheet('PostMatchRating');
    const obj = sheet.object('Counter', POST_MATCH_RATING_SCHEMA, { reconfigure: true });
    let seen = false;
    const unsub = obj.onValuesChange(() => {
      seen = true;
    });
    assert.equal(seen, true);
    unsub();
  });
});
