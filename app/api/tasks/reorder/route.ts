import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import type { Section } from '@/lib/types';

export const runtime = 'nodejs';

export async function PUT(req: NextRequest) {
  const { section, ordered_ids } = await req.json() as {
    section: Section;
    ordered_ids: number[];
  };

  if (!section || !ordered_ids?.length) {
    return NextResponse.json({ error: 'section and ordered_ids required' }, { status: 400 });
  }

  const current = await sql`
    SELECT id, order_index FROM task_templates
    WHERE section = ${section}
    ORDER BY order_index ASC
  ` as Array<{ id: number; order_index: number }>;

  if (!current.length) return NextResponse.json({ ok: true });

  const baseIndex = Math.min(...current.map(t => t.order_index));

  // Step 1: batch-move all section tasks to safe temp values (avoids UNIQUE conflicts)
  await sql`
    UPDATE task_templates
    SET order_index = 1000000 + id
    WHERE section = ${section}
  `;

  // Step 2: assign new sequential indices in one UNNEST batch
  const newIndexes = ordered_ids.map((_, i) => baseIndex + i);
  await sql`
    UPDATE task_templates t
    SET order_index = u.new_idx
    FROM unnest(${ordered_ids}::int[], ${newIndexes}::int[]) AS u(id, new_idx)
    WHERE t.id = u.id
  `;

  return NextResponse.json({ ok: true });
}
