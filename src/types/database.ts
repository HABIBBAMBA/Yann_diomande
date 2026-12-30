export type TeamType = 'club' | 'national';

export type CompetitionCategory =
  | 'league'
  | 'domestic_cup'
  | 'european_cup'
  | 'world_cup'
  | 'afcon'
  | 'qualifiers'
  | 'friendly'
  | 'other';

export type HomeAway = 'home' | 'away' | 'neutral';

export type SyncJobName =
  | 'global'
  | 'fixtures'
  | 'serpapi_fixtures'
  | 'lineups'
  | 'live_players'
  | 'season_stats'
  | 'injuries'
  | 'transfers_trophies'
  | 'news';

export type SyncJobStatus = 'idle' | 'ok' | 'skipped' | 'error' | 'degraded';

export interface PlayerProfileRow {
  id: string;
  full_name: string;
  api_search_name: string;
  api_player_id: number | null;
  birth_date: string | null;
  birth_place: string | null;
  nationality: string | null;
  position_label: string | null;
  preferred_foot: string | null;
  height_cm: number | null;
  current_club_slug: string;
  current_club_name: string;
  current_club_since: string | null;
  contract_until: string | null;
  current_shirt_number: number | null;
  national_team_slug: string;
  national_shirt_number: number | null;
  injury_status: string | null;
  injury_reason: string | null;
  injury_updated_at: string | null;
  last_transfer_check_at: string | null;
  updated_at: string;
}

export interface FixtureRow {
  id: string;
  fixture_key: string;
  api_fixture_id: number | null;
  team_slug: string;
  api_team_id: number | null;
  team_name: string;
  team_type: TeamType;
  opponent_name: string;
  api_opponent_id: number | null;
  home_away: HomeAway | null;
  venue_name: string | null;
  competition_name: string;
  competition_category: CompetitionCategory;
  api_league_id: number | null;
  season_label: string | null;
  kickoff_at: string;
  match_status: string;
  elapsed_minute: number | null;
  team_score: number | null;
  opponent_score: number | null;
  score_display: string | null;
  lineup_confirmed: boolean;
  player_in_squad: boolean | null;
  player_is_starter: boolean | null;
  player_shirt_number: number | null;
  is_unknown_team: boolean;
  rating_pending_until: string | null;
  last_lineup_sync_at: string | null;
  last_live_sync_at: string | null;
  data_source: string;
  raw_payload: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface PlayerMatchStatsRow {
  id: string;
  match_key: string;
  api_fixture_id: number | null;
  fixture_id: string | null;
  team_slug: string;
  api_team_id: number | null;
  team_name: string;
  team_type: TeamType;
  season_label: string;
  calendar_year: number;
  competition_name: string;
  competition_category: CompetitionCategory;
  api_league_id: number | null;
  match_date: string;
  kickoff_at: string | null;
  opponent_name: string;
  home_away: HomeAway | null;
  team_score: number | null;
  opponent_score: number | null;
  score_display: string | null;
  match_status: string;
  is_starter: boolean | null;
  shirt_number: number | null;
  position: string | null;
  minutes_played: number | null;
  is_captain: boolean | null;
  is_motm: boolean | null;
  goals: number | null;
  assists: number | null;
  shots_total: number | null;
  shots_on_target: number | null;
  passes_total: number | null;
  key_passes: number | null;
  passes_accuracy: number | null;
  dribbles_attempts: number | null;
  dribbles_success: number | null;
  duels_total: number | null;
  duels_won: number | null;
  tackles_total: number | null;
  fouls_drawn: number | null;
  fouls_committed: number | null;
  yellow_cards: number | null;
  red_cards: number | null;
  offsides: number | null;
  rating: number | null;
  rating_source: string | null;
  summary_fr: string | null;
  highlight_note: string | null;
  stats_source: string;
  is_verified_detail: boolean;
  is_unknown_team: boolean;
  raw_payload: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface SeasonControlStatsRow {
  id: string;
  control_key: string;
  team_slug: string;
  team_name: string;
  team_type: TeamType;
  period_label: string;
  season_label: string | null;
  club_matches?: number | null;
  matches: number | null;
  starts?: number | null;
  goals: number | null;
  assists: number | null;
  minutes_played: number | null;
  average_rating: number | null;
  source_name: string;
  as_of_date: string | null;
  is_active: boolean;
  raw_payload?: Record<string, unknown> | null;
}

export interface NewsArticleRow {
  id: string;
  article_url: string;
  title: string;
  source_name: string;
  source_url: string | null;
  published_at: string;
  language: string;
  scope: 'all' | 'club' | 'national';
  team_slug: string | null;
  image_url: string | null;
  provider: string;
}

export interface HonorTrophyRow {
  id: string;
  honor_key: string;
  title: string;
  category: 'collective' | 'individual';
  scope: 'club' | 'national' | 'other';
  team_slug: string | null;
  team_name: string | null;
  season_or_date: string;
  awarded_at: string | null;
  source_name: string;
  source_url: string | null;
  display_order: number;
}

export interface PartnershipRow {
  id: string;
  partner_key: string;
  name: string;
  category: string | null;
  started_at: string | null;
  ended_at: string | null;
  url: string | null;
  description: string | null;
  is_active: boolean;
  display_order: number;
  source_name: string | null;
}

export interface CareerMilestoneRow {
  id: string;
  milestone_key: string;
  date_label: string;
  milestone_date: string | null;
  title: string;
  description: string;
  scope: 'club' | 'national' | 'origin';
  location_name: string | null;
  country_name: string | null;
  latitude: number | null;
  longitude: number | null;
  team_slug: string | null;
  transfer_fee_text: string | null;
  source_name: string;
  display_order: number;
}

export interface SyncStatusRow {
  job_name: SyncJobName;
  last_attempt_at: string | null;
  last_success_at: string | null;
  status: SyncJobStatus;
  last_error: string | null;
  requests_used_today: number | null;
  requests_limit_today: number | null;
  records_upserted: number;
  details: Record<string, unknown> | null;
  updated_at: string;
}
