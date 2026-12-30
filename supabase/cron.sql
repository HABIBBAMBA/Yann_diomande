-- ============================================================================
-- Configuration Supabase Cron (pg_cron + pg_net)
-- À exécuter une seule fois dans l'éditeur SQL de Supabase après déploiement
-- de l'Edge Function `sync` et ajout des secrets dans Vault.
-- ============================================================================
--
-- 1. Créez les secrets dans Supabase Vault (Project Settings -> Vault) :
--    SELECT vault.create_secret('https://<PROJECT_REF>.supabase.co', 'project_url');
--    SELECT vault.create_secret('<CRON_SECRET>', 'cron_secret');
--
-- 2. Activez pg_cron et pg_net :
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- 3. Appel principal chaque minute : la fonction `sync` vérifie d'abord en base
--    si un match est dans la fenêtre [H-45 min ; H+3 h] avant d'appeler
--    les endpoints haute fréquence. Aucun appel API inutile les jours sans match !
SELECT cron.schedule(
  'yan-diomande-sync-tick',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'project_url') || '/functions/v1/sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret')
    ),
    body := jsonb_build_object('mode', 'auto', 'triggered_at', now())
  );
  $$
);

-- Notes de planification gérées automatiquement par `mode = 'auto'` :
-- - /fixtures              : toutes les heures
-- - /fixtures/lineups      : toutes les 5 min uniquement dans [H-45 min ; H]
-- - /fixtures/players      : chaque minute pendant le match et jusqu'à +10 min après FT, puis +2 h et +24 h
-- - /players               : 1 fois par jour
-- - /injuries              : toutes les 4 h
-- - /transfers, /trophies  : 1 fois par semaine
-- - GNews /api/v4/search   : toutes les 3 h
