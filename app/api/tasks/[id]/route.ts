import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import type { TaskTemplate } from '@/lib/types';

export const runtime = 'nodejs';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json() as Partial<{
    name: string;
    active_from_day: number;
    active_until_day: number | null;
  }>;

  const current = await sql`SELECT * FROM task_templates WHERE id = ${Number(id)}`;
  if (!current.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const cur = current[0] as TaskTemplate;
  const newName = body.name ?? cur.name;
  const newFrom = body.active_from_day ?? cur.active_from_day;
  const newUntil = body.hasOwnProperty('active_until_day') ? body.active_until_day : cur.active_until_day;

  const rows = await sql`
    UPDATE task_templates
    SET name = ${newName}, active_from_day = ${newFrom}, active_until_day = ${newUntil ?? null}
    WHERE id = ${Number(id)}
    RETURNING *
  `;

  return NextResponse.json(rows[0] as TaskTemplate);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await sql`DELETE FROM task_templates WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}
