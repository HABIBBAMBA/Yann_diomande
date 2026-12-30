-- ============================================================================
-- Site 3D immersif — Yan Diomandé
-- Migration initiale : schéma complet, index, RLS, Realtime
-- Date de référence : 26 décembre 2026
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Utilitaires (updated_at + vérification admin via Supabase Auth)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- Liste blanche des emails administrateurs autorisés à écrire via Supabase Auth
CREATE TABLE IF NOT EXISTS public.admin_allowlist (
  email TEXT PRIMARY KEY,
  active BOOLEAN NOT NULL DEFAULT true,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT admin_allowlist_email_lower CHECK (email = lower(email))
);

ALTER TABLE public.admin_allowlist ENABLE ROW LEVEL SECURITY;

-- Aucun accès public sur la liste blanche admin (seul service_role y accède librement)
CREATE POLICY "admin_allowlist_self_select"
  ON public.admin_allowlist
  FOR SELECT
  TO authenticated
  USING (email = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_allowlist a
    WHERE a.active = true
      AND a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2. Fiche dynamique du joueur (mise à jour par l'API /admin)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.player_profile (
  id TEXT PRIMARY KEY DEFAULT 'yan-diomande',
  full_name TEXT NOT NULL,
  api_search_name TEXT NOT NULL,
  api_player_id INTEGER,
  birth_date DATE,
  birth_place TEXT,
  nationality TEXT,
  position_label TEXT,
  preferred_foot TEXT,
  height_cm INTEGER,
  current_club_slug TEXT NOT NULL,
  current_club_name TEXT NOT NULL,
  current_club_since DATE,
  contract_until DATE,
  current_shirt_number INTEGER,
  national_team_slug TEXT NOT NULL DEFAULT 'cote-divoire',
  national_shirt_number INTEGER,
  injury_status TEXT,
  injury_reason TEXT,
  injury_updated_at TIMESTAMPTZ,
  last_transfer_check_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_player_profile_updated_at
  BEFORE UPDATE ON public.player_profile
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Calendrier complet des matchs (à venir, en direct, terminés)
--    Sert au Cron conditionnel [H-45 min ; H+3 h], au bandeau "En direct"
--    et à l'affichage du prochain match sans polluer player_match_stats.
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.fixtures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_key TEXT NOT NULL UNIQUE,
  api_fixture_id INTEGER UNIQUE,
  team_slug TEXT NOT NULL,
  api_team_id INTEGER,
  team_name TEXT NOT NULL,
  team_type TEXT NOT NULL CHECK (team_type IN ('club', 'national')),
  opponent_name TEXT NOT NULL,
  api_opponent_id INTEGER,
  home_away TEXT CHECK (home_away IN ('home', 'away', 'neutral')),
  venue_name TEXT,
  competition_name TEXT NOT NULL,
  competition_category TEXT NOT NULL DEFAULT 'other'
    CHECK (competition_category IN (
      'league',
      'domestic_cup',
      'european_cup',
      'world_cup',
      'afcon',
      'qualifiers',
      'friendly',
      'other'
    )),
  api_league_id INTEGER,
  season_label TEXT,
  kickoff_at TIMESTAMPTZ NOT NULL,
  match_status TEXT NOT NULL DEFAULT 'NS',
  elapsed_minute INTEGER,
  team_score INTEGER,
  opponent_score INTEGER,
  score_display TEXT,
  lineup_confirmed BOOLEAN NOT NULL DEFAULT false,
  player_in_squad BOOLEAN,
  player_is_starter BOOLEAN,
  player_shirt_number INTEGER,
  is_unknown_team BOOLEAN NOT NULL DEFAULT false,
  rating_pending_until TIMESTAMPTZ,
  last_lineup_sync_at TIMESTAMPTZ,
  last_live_sync_at TIMESTAMPTZ,
  data_source TEXT NOT NULL DEFAULT 'API-Football',
  raw_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_fixtures_kickoff_at ON public.fixtures (kickoff_at DESC);
CREATE INDEX IF NOT EXISTS idx_fixtures_team_kickoff ON public.fixtures (team_slug, kickoff_at DESC);
CREATE INDEX IF NOT EXISTS idx_fixtures_status ON public.fixtures (match_status);

CREATE TRIGGER trg_fixtures_updated_at
  BEFORE UPDATE ON public.fixtures
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Table centrale : player_match_stats (une ligne par match joué)
--    Toutes les périodes (match par match, récent, semaine, mois, année)
--    se calculent à partir de cette table.
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.player_match_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_key TEXT NOT NULL UNIQUE,
  api_fixture_id INTEGER UNIQUE,
  fixture_id UUID REFERENCES public.fixtures(id) ON DELETE SET NULL,
  team_slug TEXT NOT NULL,
  api_team_id INTEGER,
  team_name TEXT NOT NULL,
  team_type TEXT NOT NULL CHECK (team_type IN ('club', 'national')),
  season_label TEXT NOT NULL,
  calendar_year INTEGER NOT NULL,
  competition_name TEXT NOT NULL,
  competition_category TEXT NOT NULL DEFAULT 'other'
    CHECK (competition_category IN (
      'league',
      'domestic_cup',
      'european_cup',
      'world_cup',
      'afcon',
      'qualifiers',
      'friendly',
      'other'
    )),
  api_league_id INTEGER,
  match_date DATE NOT NULL,
  kickoff_at TIMESTAMPTZ,
  opponent_name TEXT NOT NULL,
  home_away TEXT CHECK (home_away IN ('home', 'away', 'neutral')),
  team_score INTEGER,
  opponent_score INTEGER,
  score_display TEXT,
  match_status TEXT NOT NULL DEFAULT 'FT',
  is_starter BOOLEAN,
  shirt_number INTEGER,
  position TEXT,
  minutes_played INTEGER CHECK (minutes_played IS NULL OR minutes_played >= 0),
  is_captain BOOLEAN,
  is_motm BOOLEAN,
  goals INTEGER CHECK (goals IS NULL OR goals >= 0),
  assists INTEGER CHECK (assists IS NULL OR assists >= 0),
  shots_total INTEGER CHECK (shots_total IS NULL OR shots_total >= 0),
  shots_on_target INTEGER CHECK (shots_on_target IS NULL OR shots_on_target >= 0),
  passes_total INTEGER CHECK (passes_total IS NULL OR passes_total >= 0),
  key_passes INTEGER CHECK (key_passes IS NULL OR key_passes >= 0),
  passes_accuracy NUMERIC(5,2),
  dribbles_attempts INTEGER CHECK (dribbles_attempts IS NULL OR dribbles_attempts >= 0),
  dribbles_success INTEGER CHECK (dribbles_success IS NULL OR dribbles_success >= 0),
  duels_total INTEGER CHECK (duels_total IS NULL OR duels_total >= 0),
  duels_won INTEGER CHECK (duels_won IS NULL OR duels_won >= 0),
  tackles_total INTEGER CHECK (tackles_total IS NULL OR tackles_total >= 0),
  fouls_drawn INTEGER CHECK (fouls_drawn IS NULL OR fouls_drawn >= 0),
  fouls_committed INTEGER CHECK (fouls_committed IS NULL OR fouls_committed >= 0),
  yellow_cards INTEGER CHECK (yellow_cards IS NULL OR yellow_cards >= 0),
  red_cards INTEGER CHECK (red_cards IS NULL OR red_cards >= 0),
  offsides INTEGER CHECK (offsides IS NULL OR offsides >= 0),
  rating NUMERIC(3,1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 10)),
  rating_source TEXT,
  summary_fr TEXT,
  highlight_note TEXT,
  stats_source TEXT NOT NULL DEFAULT 'API-Football',
  is_verified_detail BOOLEAN NOT NULL DEFAULT true,
  is_unknown_team BOOLEAN NOT NULL DEFAULT false,
  raw_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_pms_match_date ON public.player_match_stats (match_date DESC);
CREATE INDEX IF NOT EXISTS idx_pms_team_date ON public.player_match_stats (team_slug, match_date DESC);
CREATE INDEX IF NOT EXISTS idx_pms_competition ON public.player_match_stats (competition_category, match_date DESC);
CREATE INDEX IF NOT EXISTS idx_pms_season ON public.player_match_stats (season_label, team_slug);
CREATE INDEX IF NOT EXISTS idx_pms_calendar_year ON public.player_match_stats (calendar_year, team_slug);
CREATE INDEX IF NOT EXISTS idx_pms_rating ON public.player_match_stats (rating) WHERE rating IS NOT NULL;

CREATE TRIGGER trg_pms_updated_at
  BEFORE UPDATE ON public.player_match_stats
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Totaux officiels de contrôle (/players + valeurs vérifiées)
--    Permet de comparer les agrégats match par match et d'afficher les totaux
--    exactement sourcés (Foot Mercato / FotMob) tant que l'import API historique
--    complet n'a pas encore été exécuté.
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.season_control_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  control_key TEXT NOT NULL UNIQUE,
  team_slug TEXT NOT NULL,
  team_name TEXT NOT NULL,
  team_type TEXT NOT NULL CHECK (team_type IN ('club', 'national')),
  period_label TEXT NOT NULL,
  season_label TEXT,
  matches INTEGER,
  goals INTEGER,
  assists INTEGER,
  minutes_played INTEGER,
  average_rating NUMERIC(3,2),
  source_name TEXT NOT NULL,
  as_of_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  raw_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_scs_team_slug ON public.season_control_stats (team_slug);

CREATE TRIGGER trg_scs_updated_at
  BEFORE UPDATE ON public.season_control_stats
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Actualités (GNews API v4)
--    Droit d'auteur : uniquement titre, source, date, lien (jamais l'article entier)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.news_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_url TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT,
  published_at TIMESTAMPTZ NOT NULL,
  language TEXT NOT NULL DEFAULT 'fr',
  scope TEXT NOT NULL DEFAULT 'all' CHECK (scope IN ('all', 'club', 'national')),
  team_slug TEXT,
  image_url TEXT,
  provider TEXT NOT NULL DEFAULT 'GNews',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_news_published_at ON public.news_articles (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_scope ON public.news_articles (scope, published_at DESC);

CREATE TRIGGER trg_news_updated_at
  BEFORE UPDATE ON public.news_articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Titres collectifs et distinctions individuelles
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.honors_trophies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  honor_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('collective', 'individual')),
  scope TEXT NOT NULL DEFAULT 'club' CHECK (scope IN ('club', 'national', 'other')),
  team_slug TEXT,
  team_name TEXT,
  season_or_date TEXT NOT NULL,
  awarded_at DATE,
  source_name TEXT NOT NULL,
  source_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_honors_category ON public.honors_trophies (category, display_order);
CREATE INDEX IF NOT EXISTS idx_honors_scope ON public.honors_trophies (scope, display_order);

CREATE TRIGGER trg_honors_updated_at
  BEFORE UPDATE ON public.honors_trophies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Partenariats & sponsors (gérables depuis /admin)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.partnerships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT,
  started_at DATE,
  ended_at DATE,
  url TEXT,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 100,
  source_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_partnerships_updated_at
  BEFORE UPDATE ON public.partnerships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. Parcours vérifié (frise chronologique & globe 3D)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.career_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_key TEXT NOT NULL UNIQUE,
  date_label TEXT NOT NULL,
  milestone_date DATE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'club' CHECK (scope IN ('club', 'national', 'origin')),
  location_name TEXT,
  country_name TEXT,
  latitude NUMERIC(8,5),
  longitude NUMERIC(8,5),
  team_slug TEXT,
  transfer_fee_text TEXT,
  source_name TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_milestones_order ON public.career_milestones (display_order, milestone_date);

CREATE TRIGGER trg_milestones_updated_at
  BEFORE UPDATE ON public.career_milestones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. État de synchronisation (fallback si panne API + monitoring quotas)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.sync_status (
  job_name TEXT PRIMARY KEY,
  last_attempt_at TIMESTAMPTZ,
  last_success_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'idle'
    CHECK (status IN ('idle', 'ok', 'skipped', 'error', 'degraded')),
  last_error TEXT,
  requests_used_today INTEGER,
  requests_limit_today INTEGER,
  records_upserted INTEGER NOT NULL DEFAULT 0,
  details JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_sync_status_updated_at
  BEFORE UPDATE ON public.sync_status
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. Journal des alertes clubs inconnus (évite le spam email/webhook)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.unknown_club_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_team_id INTEGER,
  team_name TEXT NOT NULL,
  alert_channel TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  payload JSONB
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_unknown_club_alerts_team
  ON public.unknown_club_alerts (COALESCE(api_team_id, -1), lower(team_name));

-- ----------------------------------------------------------------------------
-- 12. Row Level Security (RLS)
--     Lecture publique sur les données affichables ;
--     Écriture réservée au service_role (contourne RLS) et à l'admin connecté.
-- ----------------------------------------------------------------------------

ALTER TABLE public.player_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixtures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_match_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.season_control_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.honors_trophies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unknown_club_alerts ENABLE ROW LEVEL SECURITY;

-- Lecture publique
CREATE POLICY "public_read_player_profile" ON public.player_profile FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public_read_fixtures" ON public.fixtures FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public_read_player_match_stats" ON public.player_match_stats FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public_read_season_control_stats" ON public.season_control_stats FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public_read_news_articles" ON public.news_articles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public_read_honors_trophies" ON public.honors_trophies FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public_read_partnerships" ON public.partnerships FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public_read_career_milestones" ON public.career_milestones FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public_read_sync_status" ON public.sync_status FOR SELECT TO anon, authenticated USING (true);

-- Alertes internes : lecture réservée à l'admin
CREATE POLICY "admin_read_unknown_club_alerts" ON public.unknown_club_alerts FOR SELECT TO authenticated USING (public.is_admin());

-- Écriture réservée à l'admin connecté (le service_role bypass automatiquement RLS)
CREATE POLICY "admin_write_player_profile" ON public.player_profile FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_fixtures" ON public.fixtures FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_player_match_stats" ON public.player_match_stats FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_season_control_stats" ON public.season_control_stats FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_news_articles" ON public.news_articles FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_honors_trophies" ON public.honors_trophies FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_partnerships" ON public.partnerships FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_career_milestones" ON public.career_milestones FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_sync_status" ON public.sync_status FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_write_unknown_club_alerts" ON public.unknown_club_alerts FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 13. Vue utile : synthèse par équipe depuis player_match_stats
-- ----------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.team_match_aggregates
WITH (security_invoker = true) AS
SELECT
  team_slug,
  team_name,
  team_type,
  COUNT(*)::INTEGER AS matches_played,
  COUNT(*) FILTER (WHERE is_starter IS TRUE)::INTEGER AS starts,
  SUM(minutes_played)::INTEGER AS minutes_played,
  SUM(goals)::INTEGER AS goals,
  SUM(assists)::INTEGER AS assists,
  SUM(shots_on_target)::INTEGER AS shots_on_target,
  SUM(key_passes)::INTEGER AS key_passes,
  SUM(dribbles_success)::INTEGER AS dribbles_success,
  SUM(duels_won)::INTEGER AS duels_won,
  SUM(yellow_cards)::INTEGER AS yellow_cards,
  SUM(red_cards)::INTEGER AS red_cards,
  ROUND(AVG(rating), 2) AS average_rating,
  COUNT(rating)::INTEGER AS rated_matches
FROM public.player_match_stats
GROUP BY team_slug, team_name, team_type;

-- ----------------------------------------------------------------------------
-- 14. Publication Supabase Realtime (pour l'étape 4 : note en temps réel)
-- ----------------------------------------------------------------------------

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.player_match_stats;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.fixtures;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.sync_status;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.player_profile;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
