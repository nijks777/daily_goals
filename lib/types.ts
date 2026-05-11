export type TaskStatus = 'completed' | 'not_complete' | 'partial_completed';
export type Section = 'diet_exercise' | 'reading_studying' | 'lifestyle';

export const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240] as const;
export type DurationMinutes = (typeof DURATION_OPTIONS)[number];

export const SECTION_LABELS: Record<Section, string> = {
  diet_exercise: 'Diet & Exercise',
  reading_studying: 'Reading & Studying',
  lifestyle: 'Lifestyle',
};

export const SECTIONS: Section[] = ['diet_exercise', 'reading_studying', 'lifestyle'];

export interface TaskTemplate {
  id: number;
  name: string;
  section: Section;
  order_index: number;
  is_junk_indicator: boolean;
  has_screen_time_input: boolean;
  active_from_day: number;
  active_until_day: number | null;
  created_at: string;
}

export interface DayTaskStatus {
  id: number | null;
  day_number: number;
  task_template_id: number;
  status: TaskStatus;
  task_info: string | null;
  description: string | null;
  duration_minutes: DurationMinutes | null;
  screen_time_hours: number | null;
  updated_at: string | null;
}

export interface DayTaskRow {
  id: number | null;
  day_number: number;
  task_template_id: number;
  status: TaskStatus;
  task_info: string | null;
  description: string | null;
  duration_minutes: DurationMinutes | null;
  screen_time_hours: number | null;
  updated_at: string | null;
  name: string;
  section: Section;
  order_index: number;
  is_junk_indicator: boolean;
  has_screen_time_input: boolean;
  active_from_day: number;
  active_until_day: number | null;
}

export interface WeekStats {
  week_number: number;
  day_start: number;
  day_end: number;
  score_percent: number;
  days_filled: number;
  total_days: number;
}

export interface TaskRate {
  task_id: number;
  name: string;
  section: Section;
  rate: number;
  completed_days: number;
  partial_days: number;
  total_days: number;
}

export interface AggregatedStats {
  overall_percent: number;
  days_tracked: number;
  weeks: WeekStats[];
  task_rates: TaskRate[];
  section_percents: Record<Section, number>;
  junk_days: number;
  junk_by_week: number[];
  best_streak: number;
  current_streak: number;
}
