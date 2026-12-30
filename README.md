# Yan Diomandé — Site 3D immersif *(non officiel)*

> **État actuel : Étape 1 terminée** (Base de données Supabase, RLS, seed local de contrôle, `kits.config.ts` et moteur de synchronisation API-Football / GNews).

## Structure Étape 1

- `supabase/migrations/20261226000001_init_schema.sql` : schéma complet (`player_match_stats`, `news_articles`, `honors_trophies`, `partnerships`, `sync_status`, `fixtures`, `season_control_stats`, `player_profile`, `career_milestones`, `unknown_club_alerts`, `admin_allowlist`), RLS activé partout, fonction `is_admin()`, vue `team_match_aggregates` et publication `supabase_realtime`.
- `supabase/seed.sql` : données de contrôle vérifiées au **26 décembre 2026** (zéro chiffre inventé ; champs absents laissés à `NULL`).
- `supabase/cron.sql` : planification `pg_cron` + `pg_net` via Supabase Vault.
- `supabase/functions/sync/index.ts` : Edge Function de synchronisation conditionnelle (`[H-45 min ; H+3 h]`).
- `src/config/kits.config.ts` : source unique de vérité pour les maillots, palettes, numéros et périodes (fallback neutre).
- `src/lib/sync/` : clients serveur API-Football v3, GNews v4, alertes Resend/Discord/Telegram, moteur conditionnel et résumés français basés uniquement sur les stats réelles.
- `src/app/api/cron/sync/route.ts` & `src/app/api/health/route.ts` : endpoints serveur sécurisés (aucune clé exposée au navigateur).
- `scripts/discover-ids.ts`, `scripts/test-sync.ts`, `scripts/run-sync.ts` : outils CLI pour découvrir les identifiants API, tester et exécuter la synchro.

## Mise en route rapide (Étape 1)

1. Copier `.env.example` vers `.env.local` et renseigner vos clés **côté serveur uniquement**.
2. Exécuter `supabase/migrations/20261226000001_init_schema.sql` puis `supabase/seed.sql` dans Supabase (SQL Editor ou `npx supabase db reset`).
3. Ajouter votre email admin dans `public.admin_allowlist`.
4. Découvrir les vrais identifiants API-Football (sans rien deviner) :
   ```bash
   npm run sync:discover
   ```
5. Tester la connexion API-Football / GNews :
   ```bash
   npm run sync:test
   ```
6. Vérifier le code localement :
   ```bash
   npm run typecheck
   npm run test:unit
   ```

## Avertissement
Site de fan non officiel. Aucun article complet n'est reproduit (titre, source, date et lien uniquement). Aucune clé API n'est jamais exposée côté navigateur.
