import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import type { DayTaskRow, DayTaskStatus } from '@/lib/types';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const dayParam = req.nextUrl.searchParams.get('day');
  const day = Number(dayParam);
  if (!day || day < 1 || day > 100) {
    return NextResponse.json({ error: 'Invalid day' }, { status: 400 });
  }

  // Ensure exclusions table exists (idempotent — no-op after first run)
  await sql`
    CREATE TABLE IF NOT EXISTS day_task_exclusions (
      day_number        INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 100),
      task_template_id  INTEGER NOT NULL REFERENCES task_templates(id) ON DELETE CASCADE,
      PRIMARY KEY (day_number, task_template_id)
    )
  `;

  const rows = await sql`
    SELECT
      t.id AS task_template_id,
      t.name,
      t.section,
      t.order_index,
      t.is_junk_indicator,
      t.has_screen_time_input,
      t.active_from_day,
      t.active_until_day,
      ${day} AS day_number,
      COALESCE(d.id, NULL) AS id,
      COALESCE(d.status, 'not_complete') AS status,
      d.task_info,
      d.description,
      d.duration_minutes,
      d.screen_time_hours,
      d.updated_at
    FROM task_templates t
    LEFT JOIN day_task_status d
      ON d.task_template_id = t.id AND d.day_number = ${day}
    LEFT JOIN day_task_exclusions exc
      ON exc.task_template_id = t.id AND exc.day_number = ${day}
    WHERE t.active_from_day <= ${day}
      AND (t.active_until_day IS NULL OR t.active_until_day >= ${day})
      AND exc.task_template_id IS NULL
    ORDER BY t.order_index ASC
  `;

  return NextResponse.json(rows as DayTaskRow[]);
}

export async function PUT(req: NextRequest) {
  const body = await req.json() as {
    day_number: number;
    task_template_id: number;
    status: string;
    task_info?: string | null;
    description?: string | null;
    duration_minutes?: number | null;
    screen_time_hours?: number | null;
  };

  const { day_number, task_template_id, status } = body;
  const task_info = body.task_info ?? null;
  const description = body.description ?? null;
  const duration_minutes = body.duration_minutes ?? null;
  const screen_time_hours = body.screen_time_hours ?? null;

  const rows = await sql`
    INSERT INTO day_task_status (day_number, task_template_id, status, task_info, description, duration_minutes, screen_time_hours, updated_at)
    VALUES (${day_number}, ${task_template_id}, ${status}, ${task_info}, ${description}, ${duration_minutes}, ${screen_time_hours}, NOW())
    ON CONFLICT (day_number, task_template_id)
    DO UPDATE SET
      status            = EXCLUDED.status,
      task_info         = EXCLUDED.task_info,
      description       = EXCLUDED.description,
      duration_minutes  = EXCLUDED.duration_minutes,
      screen_time_hours = EXCLUDED.screen_time_hours,
      updated_at        = NOW()
    RETURNING *
  `;

  return NextResponse.json(rows[0] as DayTaskStatus);
}

// Exclude a task from a specific day only
export async function DELETE(req: NextRequest) {
  const day = Number(req.nextUrl.searchParams.get('day'));
  const taskId = Number(req.nextUrl.searchParams.get('taskId'));

  if (!day || !taskId) {
    return NextResponse.json({ error: 'day and taskId required' }, { status: 400 });
  }

  await sql`
    CREATE TABLE IF NOT EXISTS day_task_exclusions (
      day_number        INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 100),
      task_template_id  INTEGER NOT NULL REFERENCES task_templates(id) ON DELETE CASCADE,
      PRIMARY KEY (day_number, task_template_id)
    )
  `;

  await sql`
    INSERT INTO day_task_exclusions (day_number, task_template_id)
    VALUES (${day}, ${taskId})
    ON CONFLICT DO NOTHING
  `;

  return NextResponse.json({ ok: true });
}
