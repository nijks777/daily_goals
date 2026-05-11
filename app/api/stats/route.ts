import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { TOTAL_DAYS } from '@/lib/constants';
import { calculateStreaks, weightedScore } from '@/lib/statsCalculations';
import type { AggregatedStats, Section, TaskRate, WeekStats } from '@/lib/types';

export const runtime = 'nodejs';

export async function GET() {
  // 1. All day_task_status rows joined with template info
  const allRows = await sql`
    SELECT
      d.day_number,
      d.status,
      t.section,
      t.id AS task_template_id,
      t.name,
      t.active_from_day,
      t.active_until_day,
      t.is_junk_indicator
    FROM day_task_status d
    JOIN task_templates t ON t.id = d.task_template_id
    ORDER BY d.day_number ASC, t.order_index ASC
  ` as Array<{
    day_number: number;
    status: string;
    section: Section;
    task_template_id: number;
    name: string;
    active_from_day: number;
    active_until_day: number | null;
    is_junk_indicator: boolean;
  }>;

  // 2. All templates for denominator calculations
  const templates = await sql`
    SELECT id, name, section, active_from_day, active_until_day, is_junk_indicator
    FROM task_templates
    ORDER BY order_index ASC
  ` as Array<{
    id: number;
    name: string;
    section: Section;
    active_from_day: number;
    active_until_day: number | null;
    is_junk_indicator: boolean;
  }>;

  // Group rows by day
  const byDay = new Map<number, typeof allRows>();
  for (const row of allRows) {
    if (!byDay.has(row.day_number)) byDay.set(row.day_number, []);
    byDay.get(row.day_number)!.push(row);
  }

  const today = (() => {
    const START_MS = new Date('2026-05-11T00:00:00.000+05:30').getTime();
    const days = Math.floor((Date.now() - START_MS) / 86400000) + 1;
    return Math.min(Math.max(days, 1), TOTAL_DAYS);
  })();

  // 3. Day-level scores (up to today)
  const dayScores: Array<{ day: number; score: number; total_tasks: number }> = [];
  let overallCompleted = 0, overallPartial = 0, overallTotal = 0;
  let junkDays = 0;

  // Section accumulators
  const sectionCompleted: Record<Section, number> = { diet_exercise: 0, reading_studying: 0, lifestyle: 0 };
  const sectionPartial: Record<Section, number>   = { diet_exercise: 0, reading_studying: 0, lifestyle: 0 };
  const sectionTotal: Record<Section, number>     = { diet_exercise: 0, reading_studying: 0, lifestyle: 0 };

  for (let day = 1; day <= today; day++) {
    const rows = byDay.get(day) ?? [];
    let comp = 0, part = 0, total = 0;
    for (const r of rows) {
      total++;
      if (r.status === 'completed') { comp++; if (r.is_junk_indicator && day === day) { /* count per day */ } }
      if (r.status === 'partial_completed') part++;
      sectionTotal[r.section]++;
      if (r.status === 'completed') sectionCompleted[r.section]++;
      if (r.status === 'partial_completed') sectionPartial[r.section]++;
    }
    overallCompleted += comp;
    overallPartial += part;
    overallTotal += total;

    // Junk days: count days where junk task is completed
    const junkRow = rows.find(r => r.is_junk_indicator);
    if (junkRow?.status === 'completed') junkDays++;

    dayScores.push({ day, score: weightedScore(comp, part, total), total_tasks: total });
  }

  // 4. Week stats
  const TOTAL_WEEKS = Math.ceil(TOTAL_DAYS / 7);
  const weeks: WeekStats[] = [];
  const junkByWeek: number[] = [];

  for (let w = 1; w <= TOTAL_WEEKS; w++) {
    const dayStart = (w - 1) * 7 + 1;
    const dayEnd = Math.min(w * 7, TOTAL_DAYS);
    let wComp = 0, wPart = 0, wTotal = 0, daysFilled = 0, junkThisWeek = 0;

    for (let d = dayStart; d <= dayEnd; d++) {
      const rows = byDay.get(d) ?? [];
      let hasActivity = false;
      for (const r of rows) {
        wTotal++;
        if (r.status === 'completed') { wComp++; hasActivity = true; }
        if (r.status === 'partial_completed') { wPart++; hasActivity = true; }
      }
      if (hasActivity) daysFilled++;
      const junk = rows.find(r => r.is_junk_indicator);
      if (junk?.status === 'completed') junkThisWeek++;
    }

    junkByWeek.push(junkThisWeek);
    weeks.push({
      week_number: w,
      day_start: dayStart,
      day_end: dayEnd,
      score_percent: weightedScore(wComp, wPart, wTotal),
      days_filled: daysFilled,
      total_days: dayEnd - dayStart + 1,
    });
  }

  // 5. Task rates
  const taskRates: TaskRate[] = templates.map(tmpl => {
    const fromDay = tmpl.active_from_day;
    const untilDay = tmpl.active_until_day ?? TOTAL_DAYS;
    const applicableDays = Math.min(untilDay, today) - fromDay + 1;
    if (applicableDays <= 0) return { task_id: tmpl.id, name: tmpl.name, section: tmpl.section, rate: 0, completed_days: 0, partial_days: 0, total_days: 0 };

    let comp = 0, part = 0;
    for (let d = fromDay; d <= Math.min(untilDay, today); d++) {
      const rows = byDay.get(d) ?? [];
      const r = rows.find(row => row.task_template_id === tmpl.id);
      if (r?.status === 'completed') comp++;
      if (r?.status === 'partial_completed') part++;
    }

    return {
      task_id: tmpl.id,
      name: tmpl.name,
      section: tmpl.section,
      rate: weightedScore(comp, part, applicableDays),
      completed_days: comp,
      partial_days: part,
      total_days: applicableDays,
    };
  });

  // 6. Streaks
  const { best, current } = calculateStreaks(dayScores);

  // 7. Section percents
  const sectionPercents = {
    diet_exercise:    weightedScore(sectionCompleted.diet_exercise,    sectionPartial.diet_exercise,    sectionTotal.diet_exercise),
    reading_studying: weightedScore(sectionCompleted.reading_studying, sectionPartial.reading_studying, sectionTotal.reading_studying),
    lifestyle:        weightedScore(sectionCompleted.lifestyle,        sectionPartial.lifestyle,        sectionTotal.lifestyle),
  } as Record<Section, number>;

  const stats: AggregatedStats = {
    overall_percent: weightedScore(overallCompleted, overallPartial, overallTotal),
    days_tracked: today,
    weeks,
    task_rates: taskRates,
    section_percents: sectionPercents,
    junk_days: junkDays,
    junk_by_week: junkByWeek,
    best_streak: best,
    current_streak: current,
  };

  return NextResponse.json(stats);
}
