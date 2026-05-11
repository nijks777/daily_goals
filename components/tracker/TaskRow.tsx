'use client';

import { clsx } from 'clsx';
import type { DraggableAttributes } from '@dnd-kit/core';
import type { SyntheticListenerMap } from '@dnd-kit/core/dist/hooks/utilities';
import { DURATION_OPTIONS, type DayTaskRow, type TaskStatus, type DurationMinutes } from '@/lib/types';

interface TaskRowProps {
  row: DayTaskRow;
  serialNumber: number;
  isDragging?: boolean;
  dragHandleProps?: {
    attributes: DraggableAttributes;
    listeners: SyntheticListenerMap | undefined;
  };
  onChange: (patch: Partial<Pick<DayTaskRow, 'status' | 'task_info' | 'description' | 'duration_minutes' | 'screen_time_hours'>>) => void;
  onEditClick: () => void;
  onDeleteClick: () => void;
}

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'not_complete',      label: 'Not Complete' },
  { value: 'completed',         label: 'Completed' },
  { value: 'partial_completed', label: 'Partial' },
];

const STATUS_STYLES: Record<TaskStatus, string> = {
  completed:         'text-emerald-700 bg-emerald-50 border-emerald-300',
  not_complete:      'text-slate-500 bg-slate-50 border-slate-200',
  partial_completed: 'text-amber-700 bg-amber-50 border-amber-300',
};

export function TaskRow({ row, serialNumber, isDragging, dragHandleProps, onChange, onEditClick, onDeleteClick }: TaskRowProps) {
  const isJunkCompleted = row.is_junk_indicator && row.status === 'completed';
  const showExtra = row.status !== 'not_complete';

  return (
    <div className={clsx(
      'rounded-xl border transition-all select-none',
      isDragging ? 'shadow-lg ring-2 ring-indigo-300 rotate-1' : '',
      isJunkCompleted
        ? 'bg-red-50 border-red-200'
        : 'bg-white border-slate-100 hover:border-slate-200'
    )}>
      <div className="flex items-start gap-2 p-3">
        {/* Drag handle */}
        <button
          type="button"
          {...dragHandleProps?.attributes}
          {...dragHandleProps?.listeners}
          className="mt-0.5 shrink-0 cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 touch-manipulation p-1 rounded"
          title="Drag to reorder"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M7 2a1 1 0 011 1v1a1 1 0 01-2 0V3a1 1 0 011-1zm6 0a1 1 0 011 1v1a1 1 0 01-2 0V3a1 1 0 011-1zM7 8a1 1 0 011 1v1a1 1 0 01-2 0V9a1 1 0 011-1zm6 0a1 1 0 011 1v1a1 1 0 01-2 0V9a1 1 0 011-1zm-6 6a1 1 0 011 1v1a1 1 0 01-2 0v-1a1 1 0 011-1zm6 0a1 1 0 011 1v1a1 1 0 01-2 0v-1a1 1 0 011-1z" />
          </svg>
        </button>

        {/* Serial number */}
        <span className="mt-1.5 min-w-[1.25rem] text-center text-xs font-medium text-slate-400 shrink-0">
          {serialNumber}
        </span>

        {/* Task name + extra fields */}
        <div className="flex-1 min-w-0">
          <p className={clsx(
            'text-sm font-medium leading-snug',
            isJunkCompleted ? 'text-red-700' : 'text-slate-700'
          )}>
            {row.name}
            {isJunkCompleted && (
              <span className="ml-2 text-xs text-red-500 font-normal">⚠ Junk Day</span>
            )}
          </p>

          {showExtra && (
            <div className="mt-2 space-y-2">
              <input
                type="text"
                placeholder="Task info (e.g. ran 5km, chapter 3–5)"
                value={row.task_info ?? ''}
                onChange={e => onChange({ task_info: e.target.value || null })}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-transparent"
              />

              <div className="flex flex-wrap gap-2">
                <select
                  value={row.duration_minutes ?? ''}
                  onChange={e => onChange({ duration_minutes: e.target.value ? Number(e.target.value) as DurationMinutes : null })}
                  className="cursor-pointer rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="">Duration (optional)</option>
                  {DURATION_OPTIONS.map(d => (
                    <option key={d} value={d}>{d} min</option>
                  ))}
                </select>

                {row.has_screen_time_input && (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="24"
                      placeholder="Hours"
                      value={row.screen_time_hours ?? ''}
                      onChange={e => onChange({ screen_time_hours: e.target.value ? parseFloat(e.target.value) : null })}
                      className="w-20 rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <span className="text-xs text-slate-400">hrs</span>
                  </div>
                )}
              </div>

              <textarea
                placeholder="Description (optional)"
                value={row.description ?? ''}
                onChange={e => onChange({ description: e.target.value || null })}
                rows={2}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 placeholder-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
          )}
        </div>

        {/* Right side: status + action buttons */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <select
            value={row.status}
            onChange={e => onChange({ status: e.target.value as TaskStatus })}
            className={clsx(
              'cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-300',
              STATUS_STYLES[row.status]
            )}
          >
            {STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* Edit + Delete buttons */}
          <div className="flex gap-1">
            <button
              type="button"
              onClick={onEditClick}
              title="Edit task name"
              className="p-1 rounded-lg text-slate-300 hover:text-indigo-500 hover:bg-indigo-50 transition-colors cursor-pointer touch-manipulation"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onDeleteClick}
              title="Delete task"
              className="p-1 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer touch-manipulation"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
