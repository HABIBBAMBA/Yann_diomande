-- Ajoute les deux métriques de bilan global pour les anciens clubs :
--   1. club_matches : nombre total de matchs du club pendant le passage du joueur
--   2. starts       : nombre de titularisations du joueur dans ce club
ALTER TABLE public.season_control_stats
  ADD COLUMN IF NOT EXISTS club_matches INTEGER CHECK (club_matches IS NULL OR club_matches >= 0),
  ADD COLUMN IF NOT EXISTS starts INTEGER CHECK (starts IS NULL OR starts >= 0);

COMMENT ON COLUMN public.season_control_stats.club_matches IS
  'Nombre total de matchs disputés par le club durant la période du joueur.';
COMMENT ON COLUMN public.season_control_stats.starts IS
  'Nombre total de titularisations du joueur durant son passage au club.';
