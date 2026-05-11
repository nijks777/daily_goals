'use client';

import { clsx } from 'clsx';
import { Badge } from '@/components/ui/Badge';
import { DayAccordion } from './DayAccordion';
import { formatDayLabel, dayRangeForWeek } from '@/lib/dateUtils';
import type { DayTaskRow, Section } from '@/lib/types';
import { weightedScore } from '@/lib/statsCalculations';

interface WeekAccordionProps {
  weekNumber: number;
  currentDay: number | null;
  expandedDays: Set<number>;
  dayCache: Map<number, DayTaskRow[]>;
  loadingDays: Set<number>;
  isExpanded: boolean;
  onToggleWeek: () => void;
  onToggleDay: (day: number) => void;
  onAddTaskToDay: (day: number) => void;
  onTaskChange: (day: number, taskId: number, patch: Partial<Pick<DayTaskRow, 'status' | 'task_info' | 'description' | 'duration_minutes' | 'screen_time_hours'>>) => void;
  onSectionReorder: (section: Section, orderedIds: number[]) => void;
  onDeleteTask: (taskId: number, day: number, scope: 'day' | 'all') => void;
  onRenameTask: (taskId: number, newName: string) => void;
}

export function WeekAccordion({
  weekNumber, currentDay, expandedDays, dayCache, loadingDays,
  isExpanded, onToggleWeek, onToggleDay, onAddTaskToDay, onTaskChange, onSectionReorder,
  onDeleteTask, onRenameTask,
}: WeekAccordionProps) {
  const { start, end } = dayRangeForWeek(weekNumber);
  const days = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const hasCurrentDay = currentDay !== null && currentDay >= start && currentDay <= end;

  const weekTasks = days.flatMap(d => dayCache.get(d) ?? []);
  const weekScore = weekTasks.length > 0
    ? weightedScore(
        weekTasks.filter(t => t.status === 'completed').length,
        weekTasks.filter(t => t.status === 'partial_completed').length,
        weekTasks.length
      )
    : null;

  const scoreColor =
    weekScore === null ? 'border-slate-200' :
    weekScore >= 80    ? 'border-emerald-300' :
    weekScore >= 50    ? 'border-amber-300' :
    weekScore > 0      ? 'border-red-300' :
                         'border-slate-200';

  return (
    <div className={clsx(
      'rounded-2xl border-2 transition-all',
      hasCurrentDay ? 'border-indigo-200 shadow-md' : scoreColor,
      isExpanded ? 'bg-slate-50/60' : 'bg-white'
    )}>
      <button
        onClick={onToggleWeek}
        className="w-full flex items-center justify-between px-4 sm:px-5 py-4 text-left hover:bg-white/80 rounded-2xl transition-colors cursor-pointer touch-manipulation"
      >
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <span className={clsx(
            'font-bold text-base',
            hasCurrentDay ? 'text-indigo-600' : 'text-slate-700'
          )}>
            Week {weekNumber}
          </span>
          <span className="text-xs text-slate-400 tabular-nums">
            Day {start}–{end}
          </span>
          {hasCurrentDay && (
            <span className="text-xs font-semibold bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full">
              This Week
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          <Badge percent={weekScore} size="md" />
          <svg
            className={clsx('w-5 h-5 text-slate-400 transition-transform shrink-0', isExpanded && 'rotate-180')}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isExpanded && (
        <div className="px-3 sm:px-4 pb-4 space-y-2">
          {days.map(day => (
            <DayAccordion
              key={day}
              dayNumber={day}
              dateLabel={formatDayLabel(day)}
              tasks={dayCache.get(day) ?? null}
              isExpanded={expandedDays.has(day)}
              isCurrent={currentDay === day}
              isLoading={loadingDays.has(day)}
              onToggle={() => onToggleDay(day)}
              onAddTask={() => onAddTaskToDay(day)}
              onTaskChange={(taskId, patch) => onTaskChange(day, taskId, patch)}
              onSectionReorder={onSectionReorder}
              onDeleteTask={(taskId, scope) => onDeleteTask(taskId, day, scope)}
              onRenameTask={onRenameTask}
            />
          ))}
        </div>
      )}
    </div>
  );
}
