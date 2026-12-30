/**
 * Vérifie la connexion Supabase (clés anon & service_role), les tables seedées
 * et le bon fonctionnement du RLS — SANS jamais afficher aucune clé ni email.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return false;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
  return true;
}

async function main() {
  const hasEnvLocal = loadEnvLocal();
  console.log('.env.local trouvé :', hasEnvLocal);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const isPlaceholder = (v?: string) =>
    !v || v.includes('YOUR_PROJECT_REF') || v.includes('YOUR_SUPABASE_');

  console.table({
    NEXT_PUBLIC_SUPABASE_URL: !isPlaceholder(url),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: !isPlaceholder(anonKey),
    SUPABASE_SERVICE_ROLE_KEY: !isPlaceholder(serviceKey),
    ADMIN_EMAIL_SET: Boolean(
      process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL !== 'admin@example.com'
    ),
    API_FOOTBALL_KEY: Boolean(process.env.API_FOOTBALL_KEY),
    GNEWS_API_KEY: Boolean(process.env.GNEWS_API_KEY),
  });

  if (isPlaceholder(url)) {
    console.error('NEXT_PUBLIC_SUPABASE_URL manquante dans .env.local.');
    process.exit(1);
  }

  const tables = [
    'player_profile',
    'season_control_stats',
    'fixtures',
    'player_match_stats',
    'career_milestones',
    'honors_trophies',
    'partnerships',
    'sync_status',
    'news_articles',
  ] as const;

  // 1. Test client public (anon) si renseigné
  if (!isPlaceholder(anonKey)) {
    const anon = createClient(url!, anonKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    console.log('\n=== Lecture publique (clé anon / publishable) ===');
    for (const t of tables) {
      const { count, error } = await anon
        .from(t)
        .select('*', { count: 'exact', head: true });
      if (error) {
        console.log(`❌ ${t} : ${error.message}`);
      } else {
        console.log(`✅ ${t} : ${count ?? 0} ligne(s)`);
      }
    }

    console.log('\n=== Vérification RLS ===');
    const { error: anonWriteErr } = await anon.from('partnerships').insert({
      partner_key: 'rls-test-should-fail',
      name: 'RLS Test',
    });
    console.log(
      anonWriteErr
        ? `✅ Écriture anon bloquée par RLS (${anonWriteErr.code ?? 'refusé'})`
        : '❌ ALERTE : écriture anon autorisée !'
    );

    const { data: alertsAnon, error: alertsErr } = await anon
      .from('unknown_club_alerts')
      .select('id');
    console.log(
      alertsErr || (alertsAnon?.length ?? 0) === 0
        ? '✅ unknown_club_alerts protégée en lecture publique'
        : `❌ ALERTE : ${alertsAnon?.length} alerte(s) visible(s) publiquement`
    );
  } else {
    console.log(
      '\n⚠️ NEXT_PUBLIC_SUPABASE_ANON_KEY est vide dans .env.local — test public/RLS ignoré pour l’instant.'
    );
  }

  // 2. Test client serveur (service_role / secret)
  if (!isPlaceholder(serviceKey)) {
    const admin = createClient(url!, serviceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    console.log('\n=== Vérification tables & seed (service_role / secret) ===');
    for (const t of tables) {
      const { count, error } = await admin
        .from(t)
        .select('*', { count: 'exact', head: true });
      if (error) {
        console.log(`❌ ${t} : ${error.message}`);
      } else {
        console.log(`✅ ${t} : ${count ?? 0} ligne(s)`);
      }
    }

    const { data: control, error: controlErr } = await admin
      .from('season_control_stats')
      .select('team_slug, matches, goals, assists, source_name, as_of_date')
      .order('team_slug');
    if (controlErr) {
      console.log('❌ Erreur lecture control stats :', controlErr.message);
    } else {
      console.log('\n=== Valeurs de contrôle (season_control_stats) ===');
      console.table(control);
    }

    const { data: fixtures, error: fxErr } = await admin
      .from('fixtures')
      .select('team_slug, opponent_name, kickoff_at, match_status, score_display')
      .order('kickoff_at');
    if (fxErr) {
      console.log('❌ Erreur lecture fixtures :', fxErr.message);
    } else {
      console.log('\n=== Calendrier (fixtures) ===');
      console.table(fixtures);
    }

    const { count: adminCount, error: adminErr } = await admin
      .from('admin_allowlist')
      .select('*', { count: 'exact', head: true });
    if (adminErr) {
      console.log(`❌ Erreur admin_allowlist : ${adminErr.message}`);
    } else {
      console.log(
        `\n✅ admin_allowlist contient ${adminCount ?? 0} email(s) autorisé(s)`
      );
    }
  }
}

main().catch((err) => {
  console.error('Erreur vérification Supabase :', err.message);
  process.exit(1);
});
