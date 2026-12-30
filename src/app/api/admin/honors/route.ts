import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAdminSession } from '@/lib/admin/auth';

export const dynamic = 'force-dynamic';

const safeUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), {
    message: 'URL http/https invalide',
  })
  .nullable()
  .optional();

const honorCreateSchema = z.object({
  title: z.string().trim().min(3).max(200),
  category: z.enum(['collective', 'individual']),
  scope: z.enum(['club', 'national', 'other']).default('club'),
  team_slug: z.string().trim().max(80).nullable().optional(),
  team_name: z.string().trim().max(120).nullable().optional(),
  season_or_date: z.string().trim().min(2).max(80),
  awarded_at: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  source_name: z.string().trim().min(2).max(120),
  source_url: safeUrlSchema,
  display_order: z.number().int().min(0).max(9999).default(100),
});

const honorUpdateSchema = honorCreateSchema.partial().extend({
  id: z.string().uuid(),
});

function toSlugKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export async function POST(req: NextRequest) {
  const session = await checkAdminSession();
  if (!session.isAuthenticated) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: 'Accès administrateur refusé.' }, { status: 403 });
  }

  try {
    const parsed = honorCreateSchema.parse(await req.json());
    const honorKey = `${toSlugKey(parsed.title)}-${toSlugKey(parsed.season_or_date)}-${Date.now().toString(36)}`;

    const { data, error } = await session.supabase
      .from('honors_trophies')
      .insert({
        honor_key: honorKey,
        title: parsed.title,
        category: parsed.category,
        scope: parsed.scope,
        team_slug: parsed.team_slug || null,
        team_name: parsed.team_name || null,
        season_or_date: parsed.season_or_date,
        awarded_at: parsed.awarded_at || null,
        source_name: parsed.source_name,
        source_url: parsed.source_url || null,
        display_order: parsed.display_order,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ item: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Données invalides.' },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await checkAdminSession();
  if (!session.isAuthenticated) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: 'Accès administrateur refusé.' }, { status: 403 });
  }

  try {
    const { id, ...updates } = honorUpdateSchema.parse(await req.json());
    const { data, error } = await session.supabase
      .from('honors_trophies')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ item: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Données invalides.' },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await checkAdminSession();
  if (!session.isAuthenticated) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: 'Accès administrateur refusé.' }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
  }

  const { error } = await session.supabase
    .from('honors_trophies')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
