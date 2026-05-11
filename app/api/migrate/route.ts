import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get('secret');
  if (secret !== process.env.SEED_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await sql`ALTER TABLE day_task_status ADD COLUMN IF NOT EXISTS task_info TEXT NULL`;

  await sql`
    CREATE TABLE IF NOT EXISTS day_task_exclusions (
      day_number        INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 100),
      task_template_id  INTEGER NOT NULL REFERENCES task_templates(id) ON DELETE CASCADE,
      PRIMARY KEY (day_number, task_template_id)
    )
  `;

  return NextResponse.json({ ok: true, message: 'Migrations complete' });
}
