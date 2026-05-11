import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import { TOTAL_DAYS } from '@/lib/constants';
import type { TaskTemplate, Section } from '@/lib/types';

export const runtime = 'nodejs';

export async function GET() {
  const rows = await sql`
    SELECT * FROM task_templates ORDER BY order_index ASC
  `;
  return NextResponse.json(rows as TaskTemplate[]);
}

export async function POST(req: NextRequest) {
  const body = await req.json() as {
    name: string;
    section: Section;
    active_from_day?: number;
    active_until_day?: number | null;
  };

  const { name, section } = body;
  const active_from_day = body.active_from_day ?? 1;
  const active_until_day = body.active_until_day ?? null;

  if (!name?.trim()) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  // Get max order_index for this section to keep sections grouped
  const maxRows = await sql`SELECT COALESCE(MAX(order_index), 0) AS max FROM task_templates`;
  const nextIndex = (maxRows[0] as { max: number }).max + 1;

  const inserted = await sql`
    INSERT INTO task_templates (name, section, order_index, active_from_day, active_until_day)
    VALUES (${name.trim()}, ${section}, ${nextIndex}, ${active_from_day}, ${active_until_day})
    RETURNING *
  `;
  const tmpl = inserted[0] as TaskTemplate;

  // Bulk insert day_task_status for applicable days using UNNEST
  const fromDay = active_from_day;
  const untilDay = active_until_day ?? TOTAL_DAYS;
  const dayNums: number[] = [];
  const tmplIds: number[] = [];

  for (let day = fromDay; day <= untilDay; day++) {
    dayNums.push(day);
    tmplIds.push(tmpl.id);
  }

  if (dayNums.length > 0) {
    await sql`
      INSERT INTO day_task_status (day_number, task_template_id, status)
      SELECT unnest(${dayNums}::int[]), unnest(${tmplIds}::int[]), 'not_complete'
      ON CONFLICT DO NOTHING
    `;
  }

  return NextResponse.json(tmpl, { status: 201 });
}
