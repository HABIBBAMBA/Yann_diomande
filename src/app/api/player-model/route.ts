import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Vérifie côté serveur si public/models/player.glb existe afin d'éviter
 * toute erreur 404 dans la console du navigateur quand le mannequin provisoire est utilisé.
 */
export async function GET() {
  const modelPath = path.join(process.cwd(), 'public', 'models', 'player.glb');
  const exists = fs.existsSync(modelPath);
  return NextResponse.json({
    exists,
    url: exists ? '/models/player.glb' : null,
  });
}
