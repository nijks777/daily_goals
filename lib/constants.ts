import type { Section } from './types';

export const START_DATE = new Date('2026-05-11T00:00:00.000+05:30');
export const TOTAL_DAYS = 100;
export const TOTAL_WEEKS = Math.ceil(TOTAL_DAYS / 7); // 15

export const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240] as const;

export interface SeedTask {
  name: string;
  section: Section;
  order_index: number;
  is_junk_indicator: boolean;
  has_screen_time_input: boolean;
}

export const SEED_TASKS: SeedTask[] = [
  // ── Diet & Exercise (1-9) ──
  { name: '4 Litres of Water',          section: 'diet_exercise',    order_index: 1,  is_junk_indicator: false, has_screen_time_input: false },
  { name: '1 Hour of Exercise',          section: 'diet_exercise',    order_index: 2,  is_junk_indicator: false, has_screen_time_input: false },
  { name: '10,000 Steps',                section: 'diet_exercise',    order_index: 3,  is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Protein Goal (90g) Achieved', section: 'diet_exercise',    order_index: 4,  is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Ate Fruit',                   section: 'diet_exercise',    order_index: 5,  is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Calories Below 2200',         section: 'diet_exercise',    order_index: 6,  is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Ate Junk',                    section: 'diet_exercise',    order_index: 7,  is_junk_indicator: true,  has_screen_time_input: false },
  { name: 'Took Creatine',               section: 'diet_exercise',    order_index: 8,  is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Took Protein',                section: 'diet_exercise',    order_index: 9,  is_junk_indicator: false, has_screen_time_input: false },
  // ── Reading & Studying (10-20) ──
  { name: 'Read Sci-Fi',                 section: 'reading_studying', order_index: 10, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Read Thriller',               section: 'reading_studying', order_index: 11, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Read Self-Improvement',       section: 'reading_studying', order_index: 12, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Did DSA',                     section: 'reading_studying', order_index: 13, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Read System Design',          section: 'reading_studying', order_index: 14, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Read About AI',               section: 'reading_studying', order_index: 15, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Read About Development',      section: 'reading_studying', order_index: 16, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Read About Algorithms',       section: 'reading_studying', order_index: 17, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Did Brainstorming',           section: 'reading_studying', order_index: 18, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Did Hobby Reading',           section: 'reading_studying', order_index: 19, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'Did Study Reading',           section: 'reading_studying', order_index: 20, is_junk_indicator: false, has_screen_time_input: false },
  // ── Lifestyle (21-24) ──
  { name: 'Screen Time',                 section: 'lifestyle',        order_index: 21, is_junk_indicator: false, has_screen_time_input: true  },
  { name: 'P Count',                     section: 'lifestyle',        order_index: 22, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'D Count',                     section: 'lifestyle',        order_index: 23, is_junk_indicator: false, has_screen_time_input: false },
  { name: 'F Count',                     section: 'lifestyle',        order_index: 24, is_junk_indicator: false, has_screen_time_input: false },
];
