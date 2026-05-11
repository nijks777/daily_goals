import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import { SEED_TASKS, TOTAL_DAYS } from '@/lib/constants';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get('secret');
  if (secret !== process.env.SEED_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Create tables
  await sql`
    CREATE TABLE IF NOT EXISTS task_templates (
      id                    SERIAL PRIMARY KEY,
      name                  TEXT        NOT NULL,
      section               TEXT        NOT NULL DEFAULT 'lifestyle'
                              CHECK (section IN ('diet_exercise', 'reading_studying', 'lifestyle')),
      order_index           INTEGER     NOT NULL,
      is_junk_indicator     BOOLEAN     NOT NULL DEFAULT false,
      has_screen_time_input BOOLEAN     NOT NULL DEFAULT false,
      active_from_day       INTEGER     NOT NULL DEFAULT 1,
      active_until_day      INTEGER     NULL,
      created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (order_index)
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS day_task_status (
      id                  SERIAL PRIMARY KEY,
      day_number          INTEGER      NOT NULL CHECK (day_number BETWEEN 1 AND 100),
      task_template_id    INTEGER      NOT NULL REFERENCES task_templates(id) ON DELETE CASCADE,
      status              TEXT         NOT NULL DEFAULT 'not_complete'
                            CHECK (status IN ('completed', 'not_complete', 'partial_completed')),
      description         TEXT         NULL,
      duration_minutes    INTEGER      NULL
                            CHECK (duration_minutes IN (15,30,45,60,90,120,150,180,240)),
      screen_time_hours   NUMERIC(4,2) NULL,
      updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
      UNIQUE (day_number, task_template_id)
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_dts_day  ON day_task_status(day_number)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_dts_tmpl ON day_task_status(task_template_id)`;

  const existing = await sql`SELECT COUNT(*)::int AS count FROM task_templates`;
  if ((existing[0] as { count: number }).count > 0) {
    return NextResponse.json({ message: 'Already seeded', count: (existing[0] as { count: number }).count });
  }

  // Insert task templates one by one
  const inserted: Array<{ id: number; active_from_day: number; active_until_day: number | null }> = [];
  for (const task of SEED_TASKS) {
    const rows = await sql`
      INSERT INTO task_templates (name, section, order_index, is_junk_indicator, has_screen_time_input, active_from_day, active_until_day)
      VALUES (${task.name}, ${task.section}, ${task.order_index}, ${task.is_junk_indicator}, ${task.has_screen_time_input}, 1, NULL)
      RETURNING id, active_from_day, active_until_day
    `;
    inserted.push(rows[0] as { id: number; active_from_day: number; active_until_day: number | null });
  }

  // Bulk insert day_task_status using UNNEST for efficiency
  const dayNums: number[] = [];
  const tmplIds: number[] = [];

  for (const tmpl of inserted) {
    const fromDay = tmpl.active_from_day;
    const untilDay = tmpl.active_until_day ?? TOTAL_DAYS;
    for (let day = fromDay; day <= untilDay; day++) {
      dayNums.push(day);
      tmplIds.push(tmpl.id);
    }
  }

  await sql`
    INSERT INTO day_task_status (day_number, task_template_id, status)
    SELECT unnest(${dayNums}::int[]), unnest(${tmplIds}::int[]), 'not_complete'
    ON CONFLICT DO NOTHING
  `;

  return NextResponse.json({
    message: 'Seeded successfully',
    templates: inserted.length,
    status_rows: dayNums.length,
  });
}
