/**
 * Lance la synchronisation conditionnelle côté serveur (local ou CI).
 * Usage :
 *   npm run sync:run -- auto
 *   npm run sync:run -- all
 *   npm run sync:run -- fixtures
 */
import { createSupabaseAdminClient } from '../src/lib/supabase/admin';
import { runConditionalSync, type SyncMode } from '../src/lib/sync/sync-engine';

async function main() {
  const mode = (process.argv[2] ?? 'auto') as SyncMode;
  const supabase = createSupabaseAdminClient();
  const report = await runConditionalSync(supabase, mode);
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error('Erreur sync :', err.message);
  process.exit(1);
});
