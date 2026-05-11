'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { clsx } from 'clsx';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Badge } from '@/components/ui/Badge';
import { SortableTaskItem } from './SortableTaskItem';
import { TaskActionsModal } from './TaskActionsModal';
import { SECTION_LABELS, SECTIONS, type DayTaskRow, type Section } from '@/lib/types';
import { weightedScore } from '@/lib/statsCalculations';

const SECTION_STYLES: Record<Section, { header: string; border: string; dot: string }> = {
  diet_exercise:    { header: 'text-emerald-700 bg-emerald-50', border: 'border-l-4 border-emerald-400', dot: 'bg-emerald-400' },
  reading_studying: { header: 'text-blue-700 bg-blue-50',      border: 'border-l-4 border-blue-400',    dot: 'bg-blue-400'    },
  lifestyle:        { header: 'text-violet-700 bg-violet-50',  border: 'border-l-4 border-violet-400',  dot: 'bg-violet-400'  },
};

type ActionModal = {
  mode: 'edit' | 'delete';
  taskId: number;
  taskName: string;
};

interface DayAccordionProps {
  dayNumber: number;
  dateLabel: string;
  tasks: DayTaskRow[] | null;
  isExpanded: boolean;
  isCurrent: boolean;
  isLoading: boolean;
  onToggle: () => void;
  onAddTask: () => void;
  onTaskChange: (taskId: number, patch: Partial<Pick<DayTaskRow, 'status' | 'task_info' | 'description' | 'duration_minutes' | 'screen_time_hours'>>) => void;
  onSectionReorder: (section: Section, orderedIds: number[]) => void;
  onDeleteTask: (taskId: number, scope: 'day' | 'all') => void;
  onRenameTask: (taskId: number, newName: string) => void;
}

export function DayAccordion({
  dayNumber, dateLabel, tasks, isExpanded, isCurrent, isLoading,
  onToggle, onAddTask, onTaskChange, onSectionReorder, onDeleteTask, onRenameTask,
}: DayAccordionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [actionModal, setActionModal] = useState<ActionModal | null>(null);

  useEffect(() => {
    if (isCurrent && isExpanded && ref.current) {
      setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    }
  }, [isCurrent, isExpanded]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor,   { activationConstraint: { delay: 200, tolerance: 8 } })
  );

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !tasks) return;

    const activeId = Number(active.id);
    const overId   = Number(over.id);

    const activeTask = tasks.find(t => t.task_template_id === activeId);
    const overTask   = tasks.find(t => t.task_template_id === overId);

    if (!activeTask || !overTask || activeTask.section !== overTask.section) return;

    const section      = activeTask.section;
    const sectionTasks = tasks.filter(t => t.section === section);
    const oldIndex     = sectionTasks.findIndex(t => t.task_template_id === activeId);
    const newIndex     = sectionTasks.findIndex(t => t.task_template_id === overId);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(sectionTasks, oldIndex, newIndex);
    onSectionReorder(section, reordered.map(t => t.task_template_id));
  }, [tasks, onSectionReorder]);

  const completionPercent = tasks
    ? weightedScore(
        tasks.filter(t => t.status === 'completed').length,
        tasks.filter(t => t.status === 'partial_completed').length,
        tasks.length
      )
    : null;

  return (
    <>
      <div
        ref={ref}
        className={clsx(
          'rounded-xl border transition-all',
          isCurrent ? 'border-indigo-300 ring-2 ring-indigo-100 shadow-sm bg-indigo-50/30' : 'border-slate-100 bg-white'
        )}
      >
        {/* Day header */}
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 rounded-xl transition-colors cursor-pointer touch-manipulation"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className={clsx('text-sm font-bold tabular-nums', isCurrent ? 'text-indigo-600' : 'text-slate-600')}>
              Day {dayNumber}
            </span>
            <span className="text-xs text-slate-400">{dateLabel}</span>
            {isCurrent && (
              <span className="text-xs font-semibold bg-indigo-600 text-white px-2 py-0.5 rounded-full">Today</span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-2">
            <Badge percent={completionPercent} />
            <svg
              className={clsx('w-4 h-4 text-slate-400 transition-transform shrink-0', isExpanded && 'rotate-180')}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>

        {/* Expanded content */}
        {isExpanded && (
          <div className="px-3 pb-4 space-y-4">
            <div className="flex justify-end">
              <button
                onClick={onAddTask}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer touch-manipulation"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add task to this day
              </button>
            </div>

            {isLoading ? (
              <div className="py-6 text-center text-sm text-slate-400 animate-pulse">Loading tasks…</div>
            ) : tasks && tasks.length > 0 ? (
              <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
                <div className="space-y-4">
                  {SECTIONS.map(section => {
                    const sectionTasks = tasks.filter(t => t.section === section);
                    if (sectionTasks.length === 0) return null;
                    const styles   = SECTION_STYLES[section];
                    const sectScore = weightedScore(
                      sectionTasks.filter(t => t.status === 'completed').length,
                      sectionTasks.filter(t => t.status === 'partial_completed').length,
                      sectionTasks.length
                    );

                    return (
                      <div key={section}>
                        <div className={clsx('flex items-center gap-2 mb-2 px-3 py-1.5 rounded-lg', styles.header)}>
                          <span className={clsx('w-2 h-2 rounded-full shrink-0', styles.dot)} />
                          <span className="text-xs font-bold uppercase tracking-wider flex-1">
                            {SECTION_LABELS[section]}
                          </span>
                          <Badge percent={sectScore} />
                        </div>

                        <SortableContext
                          items={sectionTasks.map(t => t.task_template_id)}
                          strategy={verticalListSortingStrategy}
                        >
                          <div className={clsx('space-y-2 pl-2', styles.border)}>
                            {sectionTasks.map(task => (
                              <SortableTaskItem
                                key={task.task_template_id}
                                task={task}
                                serialNumber={tasks.indexOf(task) + 1}
                                onChange={(patch) => onTaskChange(task.task_template_id, patch)}
                                onEditClick={() => setActionModal({ mode: 'edit', taskId: task.task_template_id, taskName: task.name })}
                                onDeleteClick={() => setActionModal({ mode: 'delete', taskId: task.task_template_id, taskName: task.name })}
                              />
                            ))}
                          </div>
                        </SortableContext>
                      </div>
                    );
                  })}
                </div>
              </DndContext>
            ) : (
              <p className="text-center text-sm text-slate-400 py-4">No tasks for this day.</p>
            )}
          </div>
        )}
      </div>

      {actionModal && (
        <TaskActionsModal
          mode={actionModal.mode}
          taskName={actionModal.taskName}
          dayNumber={dayNumber}
          onConfirmDelete={(scope) => {
            onDeleteTask(actionModal.taskId, scope);
            setActionModal(null);
          }}
          onConfirmRename={(newName) => {
            onRenameTask(actionModal.taskId, newName);
            setActionModal(null);
          }}
          onClose={() => setActionModal(null)}
        />
      )}
    </>
  );
}
