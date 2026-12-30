-- ============================================================================
-- Seed local de contrôle — Yan Diomandé
-- Données de référence vérifiées au 26 décembre 2026.
-- RÈGLE ABSOLUE : aucun chiffre inventé. Toute donnée absente des sources
-- de référence est volontairement laissée à NULL (affichée « En attente »).
-- Ce script est idempotent (ré-exécutable sans doublon).
-- ============================================================================

-- 1. Profil joueur
INSERT INTO public.player_profile (
  id,
  full_name,
  api_search_name,
  api_player_id,
  birth_date,
  birth_place,
  nationality,
  position_label,
  preferred_foot,
  height_cm,
  current_club_slug,
  current_club_name,
  current_club_since,
  contract_until,
  current_shirt_number,
  national_team_slug,
  national_shirt_number
) VALUES (
  'yan-diomande',
  'Yan Diomandé',
  'Yan Diomande',
  NULL, -- Découvert automatiquement via scripts/discover-ids.ts
  '2006-11-14',
  'Abidjan, Côte d''Ivoire',
  'Côte d''Ivoire',
  'Ailier',
  'Droitier',
  181,
  'real-madrid',
  'Real Madrid',
  '2026-08-06',
  '2033-06-30',
  25,
  'cote-divoire',
  10
)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  api_search_name = EXCLUDED.api_search_name,
  birth_date = EXCLUDED.birth_date,
  birth_place = EXCLUDED.birth_place,
  nationality = EXCLUDED.nationality,
  position_label = EXCLUDED.position_label,
  preferred_foot = EXCLUDED.preferred_foot,
  height_cm = EXCLUDED.height_cm,
  current_club_slug = EXCLUDED.current_club_slug,
  current_club_name = EXCLUDED.current_club_name,
  current_club_since = EXCLUDED.current_club_since,
  contract_until = EXCLUDED.contract_until,
  current_shirt_number = EXCLUDED.current_shirt_number,
  national_team_slug = EXCLUDED.national_team_slug,
  national_shirt_number = EXCLUDED.national_shirt_number;

-- 2. Stats de contrôle officielles (valeurs de référence du 26 décembre 2026)
--    Sources : Foot Mercato pour les clubs, FotMob pour la sélection.
INSERT INTO public.season_control_stats (
  control_key, team_slug, team_name, team_type, period_label, season_label,
  matches, goals, assists, minutes_played, average_rating, source_name, as_of_date
) VALUES
  (
    'real-madrid-2026-2027-control', 'real-madrid', 'Real Madrid', 'club',
    'depuis août 2026', '2026-2027',
    23, 5, 6, NULL, NULL, 'Foot Mercato', '2026-12-26'
  ),
  (
    'rb-leipzig-2025-2026-control', 'rb-leipzig', 'RB Leipzig', 'club',
    '2025-2026', '2025-2026',
    36, 13, 9, NULL, NULL, 'Foot Mercato', '2026-05-31'
  ),
  (
    'leganes-2025-control', 'leganes', 'Leganés', 'club',
    '2025', '2024-2025',
    10, 2, 1, NULL, NULL, 'Foot Mercato', '2025-07-15'
  ),
  (
    'cote-divoire-since-2025-control', 'cote-divoire', 'Côte d''Ivoire', 'national',
    'depuis octobre 2025', '2025-2027',
    19, 3, NULL, NULL, NULL, 'FotMob', '2026-12-26'
  )
ON CONFLICT (control_key) DO UPDATE SET
  matches = EXCLUDED.matches,
  goals = EXCLUDED.goals,
  assists = EXCLUDED.assists,
  source_name = EXCLUDED.source_name,
  as_of_date = EXCLUDED.as_of_date;

-- 3. Calendrier de référence (dernier match connu + prochain match connu)
INSERT INTO public.fixtures (
  fixture_key, team_slug, team_name, team_type, opponent_name, home_away,
  competition_name, competition_category, season_label, kickoff_at,
  match_status, team_score, opponent_score, score_display, data_source
) VALUES
  (
    'ref-real-madrid-la-corogne-2026-12-20',
    'real-madrid', 'Real Madrid', 'club', 'La Corogne', 'away',
    'Championnat', 'league', '2026-2027', '2026-12-20T20:00:00Z',
    'FT', 3, 0, '0-3', 'Données de contrôle'
  ),
  (
    'ref-real-madrid-getafe-2027-01-03',
    'real-madrid', 'Real Madrid', 'club', 'Getafe', 'away',
    'Championnat', 'league', '2026-2027', '2027-01-03T15:00:00Z',
    'NS', NULL, NULL, NULL, 'Données de contrôle'
  )
ON CONFLICT (fixture_key) DO UPDATE SET
  kickoff_at = EXCLUDED.kickoff_at,
  match_status = EXCLUDED.match_status,
  team_score = EXCLUDED.team_score,
  opponent_score = EXCLUDED.opponent_score,
  score_display = EXCLUDED.score_display,
  data_source = EXCLUDED.data_source;

-- 4. Matchs documentés avec faits vérifiés uniquement
--    Tous les champs absents de la fiche de contrôle restent NULL (jamais inventés).
--    L'import historique API-Football remplacera/complétera ces lignes par les
--    données complètes (minutes, tirs, passes clés, dribbles, duels, cartons, note).
INSERT INTO public.player_match_stats (
  match_key, fixture_id, team_slug, team_name, team_type,
  season_label, calendar_year, competition_name, competition_category,
  match_date, opponent_name, home_away,
  team_score, opponent_score, score_display, match_status,
  shirt_number, goals, is_motm,
  rating, rating_source, summary_fr, highlight_note,
  stats_source, is_verified_detail
) VALUES
  (
    'ref-leganes-real-madrid-2025-03-29',
    NULL,
    'leganes', 'Leganés', 'club',
    '2024-2025', 2025, 'Championnat', 'league',
    '2025-03-29', 'Real Madrid', 'away',
    2, 3, '3-2', 'FT',
    NULL, NULL, NULL,
    NULL, NULL,
    'Débuts professionnels au Santiago Bernabéu contre le Real Madrid (défaite 3-2). Détails individuels en attente de synchronisation API-Football.',
    'Débuts professionnels avec Leganés au Bernabéu',
    'Données de contrôle', false
  ),
  (
    'ref-leganes-espanyol-2025-05-11',
    NULL,
    'leganes', 'Leganés', 'club',
    '2024-2025', 2025, 'Championnat', 'league',
    '2025-05-11', 'Espanyol', 'home',
    3, 2, '3-2', 'FT',
    NULL, 1, NULL,
    NULL, NULL,
    'Premier but professionnel inscrit face à l''Espanyol (victoire 3-2). Détails complets en attente de synchronisation API-Football.',
    'Premier but professionnel',
    'Données de contrôle', false
  ),
  (
    'ref-civ-seychelles-2025-10-10',
    NULL,
    'cote-divoire', 'Côte d''Ivoire', 'national',
    '2025-2026', 2025, 'Match international', 'qualifiers',
    '2025-10-10', 'Seychelles', 'home',
    7, 0, '7-0', 'FT',
    10, 1, NULL,
    NULL, NULL,
    'Première sélection et premier but avec la Côte d''Ivoire contre les Seychelles (7-0).',
    'Première sélection et premier but avec les Éléphants',
    'Données de contrôle', false
  ),
  (
    'ref-leipzig-francfort-2025-12-06',
    NULL,
    'rb-leipzig', 'RB Leipzig', 'club',
    '2025-2026', 2025, 'Championnat', 'league',
    '2025-12-06', 'Francfort', 'home',
    6, 0, '6-0', 'FT',
    49, 3, NULL,
    NULL, NULL,
    'Triplé inscrit contre Francfort (6-0) avec le RB Leipzig.',
    'Triplé contre Francfort (6-0)',
    'Données de contrôle', false
  ),
  (
    'ref-civ-burkina-faso-2026-01-06',
    NULL,
    'cote-divoire', 'Côte d''Ivoire', 'national',
    '2025-2026', 2026, 'Coupe d''Afrique des nations', 'afcon',
    '2026-01-06', 'Burkina Faso', 'neutral',
    3, 0, '3-0', 'FT',
    10, 1, NULL,
    NULL, NULL,
    'But inscrit en CAN contre le Burkina Faso (3-0).',
    'But en CAN contre le Burkina Faso',
    'Données de contrôle', false
  ),
  (
    'ref-real-madrid-villarreal-2026-10-10',
    NULL,
    'real-madrid', 'Real Madrid', 'club',
    '2026-2027', 2026, 'Championnat', 'league',
    '2026-10-10', 'Villarreal', 'home',
    1, 0, '1-0', 'FT',
    25, 1, NULL,
    NULL, NULL,
    'Premier but avec le Real Madrid contre Villarreal (1-0).',
    'Premier but avec le Real Madrid',
    'Données de contrôle', false
  ),
  (
    'ref-real-madrid-la-corogne-2026-12-20',
    (SELECT id FROM public.fixtures WHERE fixture_key = 'ref-real-madrid-la-corogne-2026-12-20'),
    'real-madrid', 'Real Madrid', 'club',
    '2026-2027', 2026, 'Championnat', 'league',
    '2026-12-20', 'La Corogne', 'away',
    3, 0, '0-3', 'FT',
    25, NULL, NULL,
    NULL, NULL,
    'Victoire à l''extérieur face à La Corogne (0-3).',
    'Dernier match de référence (20 décembre 2026)',
    'Données de contrôle', false
  )
ON CONFLICT (match_key) DO UPDATE SET
  fixture_id = EXCLUDED.fixture_id,
  score_display = EXCLUDED.score_display,
  highlight_note = EXCLUDED.highlight_note,
  summary_fr = EXCLUDED.summary_fr;

-- Note : le match de Coupe du monde juin 2026 contre l'Équateur (1-0, homme du match)
-- est enregistré dans career_milestones tant que la date exacte du jour n'a pas été
-- confirmée par API-Football (pas de jour inventé dans match_date).

-- 5. Parcours vérifié (frise chronologique + globe 3D)
INSERT INTO public.career_milestones (
  milestone_key, date_label, milestone_date, title, description,
  scope, location_name, country_name, latitude, longitude,
  team_slug, transfer_fee_text, source_name, display_order
) VALUES
  (
    'dme-academy-2022-2024', '2022-2024', '2022-01-01',
    'Départ pour la DME Academy',
    'Quitte Abidjan à 15 ans pour la DME Academy, en Floride.',
    'origin', 'Daytona Beach (Floride)', 'États-Unis', 29.21080, -81.02280,
    NULL, NULL, 'Données de référence', 10
  ),
  (
    'abidjan-origin', 'Origines', '2006-11-14',
    'Naissance à Abidjan',
    'Né le 14 novembre 2006 à Abidjan, en Côte d''Ivoire.',
    'origin', 'Abidjan', 'Côte d''Ivoire', 5.35995, -4.00826,
    'cote-divoire', NULL, 'Données de référence', 5
  ),
  (
    'debut-leganes-2025-03-29', '29 mars 2025', '2025-03-29',
    'Débuts professionnels avec Leganés',
    'Première apparition professionnelle avec Leganés, au Santiago Bernabéu, contre le Real Madrid (défaite 3-2).',
    'club', 'Leganés (Madrid)', 'Espagne', 40.32718, -3.76350,
    'leganes', NULL, 'Données de référence', 20
  ),
  (
    'first-goal-leganes-2025-05-11', '11 mai 2025', '2025-05-11',
    'Premier but professionnel',
    'Inscrit son premier but professionnel contre l''Espanyol (victoire 3-2).',
    'club', 'Leganés (Madrid)', 'Espagne', 40.32718, -3.76350,
    'leganes', NULL, 'Données de référence', 30
  ),
  (
    'sign-leipzig-2025-07-16', '16 juillet 2025', '2025-07-16',
    'Signature au RB Leipzig',
    'Rejoint le RB Leipzig pour un montant de 20 M€.',
    'club', 'Leipzig', 'Allemagne', 51.33969, 12.37307,
    'rb-leipzig', '20 M€', 'Données de référence', 40
  ),
  (
    'first-cap-civ-2025-10-10', '10 octobre 2025', '2025-10-10',
    'Première sélection et premier but avec les Éléphants',
    'Première cape et premier but avec la Côte d''Ivoire, contre les Seychelles (7-0).',
    'national', 'Abidjan', 'Côte d''Ivoire', 5.35995, -4.00826,
    'cote-divoire', NULL, 'Données de référence', 50
  ),
  (
    'hat-trick-frankfurt-2025-12-06', '6 décembre 2025', '2025-12-06',
    'Triplé contre Francfort',
    'Réalise un triplé avec le RB Leipzig contre Francfort (6-0).',
    'club', 'Leipzig', 'Allemagne', 51.33969, 12.37307,
    'rb-leipzig', NULL, 'Données de référence', 60
  ),
  (
    'afcon-goal-burkina-2026-01-06', '6 janvier 2026', '2026-01-06',
    'But en CAN contre le Burkina Faso',
    'Marque en Coupe d''Afrique des nations contre le Burkina Faso (3-0).',
    'national', 'CAN 2025-2026', NULL, NULL, NULL,
    'cote-divoire', NULL, 'Données de référence', 70
  ),
  (
    'world-cup-ecuador-2026-06', 'Juin 2026', '2026-06-01',
    'Coupe du monde : homme du match contre l''Équateur',
    'Élu homme du match contre l''Équateur (1-0) ; devient le plus jeune Ivoirien à jouer une Coupe du monde.',
    'national', 'Coupe du monde 2026', NULL, NULL, NULL,
    'cote-divoire', NULL, 'Données de référence', 80
  ),
  (
    'sign-real-madrid-2026-08-06', '6 août 2026', '2026-08-06',
    'Transfert au Real Madrid',
    'Rejoint le Real Madrid pour 125 M€, plus 15 M€ de bonus possibles (contrat jusqu''au 30 juin 2033).',
    'club', 'Madrid', 'Espagne', 40.45305, -3.68834,
    'real-madrid', '125 M€ + 15 M€ bonus', 'Données de référence', 90
  ),
  (
    'first-goal-real-madrid-2026-10-10', '10 octobre 2026', '2026-10-10',
    'Premier but avec le Real Madrid',
    'Inscrit son premier but sous les couleurs du Real Madrid contre Villarreal (1-0).',
    'club', 'Madrid', 'Espagne', 40.45305, -3.68834,
    'real-madrid', NULL, 'Données de référence', 100
  )
ON CONFLICT (milestone_key) DO UPDATE SET
  date_label = EXCLUDED.date_label,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  transfer_fee_text = EXCLUDED.transfer_fee_text;

-- 6. Titres collectifs et distinctions individuelles (Source : Wikipédia)
INSERT INTO public.honors_trophies (
  honor_key, title, category, scope, team_slug, team_name,
  season_or_date, source_name, display_order
) VALUES
  (
    'caf-young-player-2026',
    'Meilleur jeune joueur africain, CAF Awards 2026',
    'individual', 'national', 'cote-divoire', 'Côte d''Ivoire',
    '2026', 'Wikipédia', 10
  ),
  (
    'real-madrid-potm-2026-11',
    'Joueur du mois de novembre 2026 au Real Madrid',
    'individual', 'club', 'real-madrid', 'Real Madrid',
    'Novembre 2026', 'Wikipédia', 20
  ),
  (
    'bundesliga-rookie-season-2025-2026',
    'Rookie de la saison de Bundesliga et révélation de la saison VDV',
    'individual', 'club', 'rb-leipzig', 'RB Leipzig',
    '2025-2026', 'Wikipédia', 30
  ),
  (
    'bundesliga-potm-2026-04',
    'Joueur du mois de Bundesliga',
    'individual', 'club', 'rb-leipzig', 'RB Leipzig',
    'Avril 2026', 'Wikipédia', 40
  ),
  (
    'bundesliga-rookie-month-2025-12',
    'Rookie du mois de Bundesliga',
    'individual', 'club', 'rb-leipzig', 'RB Leipzig',
    'Décembre 2025', 'Wikipédia', 50
  ),
  (
    'bundesliga-rookie-month-2026-02',
    'Rookie du mois de Bundesliga',
    'individual', 'club', 'rb-leipzig', 'RB Leipzig',
    'Février 2026', 'Wikipédia', 60
  ),
  (
    'upsl-premier-division-2023',
    'UPSL Premier Division 2023 avec l''AS Frenzi (États-Unis)',
    'collective', 'club', NULL, 'AS Frenzi',
    '2023', 'Wikipédia', 10
  )
ON CONFLICT (honor_key) DO UPDATE SET
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  scope = EXCLUDED.scope,
  season_or_date = EXCLUDED.season_or_date,
  source_name = EXCLUDED.source_name;

-- 7. Partenaires connus (dates et URLs laissées à NULL => « En attente » jusqu'à saisie admin)
INSERT INTO public.partnerships (
  partner_key, name, category, started_at, url, is_active, display_order, source_name
) VALUES
  ('new-balance', 'New Balance', 'Équipementier', NULL, NULL, true, 10, 'Données de référence'),
  ('sporty-group', 'Sporty Group', 'Partenaire', NULL, NULL, true, 20, 'Données de référence'),
  ('roc-nation-sports', 'Roc Nation Sports', 'Agence', NULL, NULL, true, 30, 'Données de référence'),
  ('red-bull', 'Red Bull', 'Partenaire', NULL, NULL, true, 40, 'Données de référence')
ON CONFLICT (partner_key) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  is_active = EXCLUDED.is_active;

-- 8. État initial des tâches de synchronisation
INSERT INTO public.sync_status (job_name, status, details) VALUES
  ('global', 'idle', '{"note":"En attente de la première synchronisation API-Football / GNews"}'::jsonb),
  ('fixtures', 'idle', NULL),
  ('lineups', 'idle', NULL),
  ('live_players', 'idle', NULL),
  ('season_stats', 'idle', NULL),
  ('injuries', 'idle', NULL),
  ('transfers_trophies', 'idle', NULL),
  ('news', 'idle', NULL)
ON CONFLICT (job_name) DO NOTHING;

-- 9. Rappel pour l'admin : remplacer par votre vrai email puis exécuter :
-- INSERT INTO public.admin_allowlist (email, active, note)
-- VALUES (lower('votre-email@exemple.com'), true, 'Administrateur principal')
-- ON CONFLICT (email) DO UPDATE SET active = true;
