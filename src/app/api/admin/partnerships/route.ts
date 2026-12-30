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

const partnershipCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().max(80).nullable().optional(),
  started_at: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  ended_at: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  url: safeUrlSchema,
  description: z.string().trim().max(400).nullable().optional(),
  is_active: z.boolean().default(true),
  display_order: z.number().int().min(0).max(9999).default(100),
  source_name: z.string().trim().max(120).nullable().optional(),
});

const partnershipUpdateSchema = partnershipCreateSchema.partial().extend({
  id: z.string().uuid(),
});

function toSlugKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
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
    const parsed = partnershipCreateSchema.parse(await req.json());
    const partnerKey = `${toSlugKey(parsed.name)}-${Date.now().toString(36)}`;

    const { data, error } = await session.supabase
      .from('partnerships')
      .insert({
        partner_key: partnerKey,
        name: parsed.name,
        category: parsed.category || null,
        started_at: parsed.started_at || null,
        ended_at: parsed.ended_at || null,
        url: parsed.url || null,
        description: parsed.description || null,
        is_active: parsed.is_active,
        display_order: parsed.display_order,
        source_name: parsed.source_name || 'Admin',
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
    const { id, ...updates } = partnershipUpdateSchema.parse(await req.json());
    const { data, error } = await session.supabase
      .from('partnerships')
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
    .from('partnerships')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
