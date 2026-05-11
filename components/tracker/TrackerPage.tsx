'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { WeekAccordion } from './WeekAccordion';
import { AddTaskModal } from './AddTaskModal';
import { getCurrentDay, weekForDay } from '@/lib/dateUtils';
import { TOTAL_DAYS, TOTAL_WEEKS } from '@/lib/constants';
import type { DayTaskRow, Section } from '@/lib/types';

type ModalScope = 'all' | 'remaining' | number | null;

export function TrackerPage() {
  const [dayCache, setDayCache] = useState<Map<number, DayTaskRow[]>>(new Map());
  const [loadingDays, setLoadingDays] = useState<Set<number>>(new Set());
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(new Set());
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set());
  const [currentDay] = useState<number | null>(getCurrentDay);
  const [modalScope, setModalScope] = useState<ModalScope>(null);

  // Pending changes tracking
  const pendingTaskKeys = useRef<Set<string>>(new Set()); // "${day}-${taskId}"
  const pendingReorders = useRef<Map<Section, number[]>>(new Map());
  const [hasPending, setHasPending] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<'idle' | 'saved' | 'error'>('idle');

  const dayCacheRef = useRef(dayCache);
  dayCacheRef.current = dayCache;

  useEffect(() => {
    if (currentDay === null) return;
    const week = weekForDay(currentDay);
    setExpandedWeeks(new Set([week]));
    setExpandedDays(new Set([currentDay]));
  }, [currentDay]);

  const loadDay = useCallback(async (day: number) => {
    if (dayCacheRef.current.has(day)) return;
    setLoadingDays(prev => new Set(prev).add(day));
    try {
      const res = await fetch(`/api/day-tasks?day=${day}`);
      const rows: DayTaskRow[] = await res.json();
      setDayCache(prev => new Map(prev).set(day, rows));
    } finally {
      setLoadingDays(prev => { const s = new Set(prev); s.delete(day); return s; });
    }
  }, []);

  const toggleWeek = useCallback((week: number) => {
    setExpandedWeeks(prev => {
      const next = new Set(prev);
      if (next.has(week)) next.delete(week); else next.add(week);
      return next;
    });
  }, []);

  const toggleDay = useCallback((day: number) => {
    setExpandedDays(prev => {
      const next = new Set(prev);
      if (next.has(day)) { next.delete(day); } else { next.add(day); loadDay(day); }
      return next;
    });
  }, [loadDay]);

  useEffect(() => {
    if (currentDay !== null && expandedDays.has(currentDay)) loadDay(currentDay);
  }, [currentDay, expandedDays, loadDay]);

  // Optimistic update — no API call; marks change as pending
  const handleTaskChange = useCallback((
    day: number,
    taskId: number,
    patch: Partial<Pick<DayTaskRow, 'status' | 'task_info' | 'description' | 'duration_minutes' | 'screen_time_hours'>>
  ) => {
    setDayCache(prev => {
      const next = new Map(prev);
      const dayTasks = next.get(day);
      if (!dayTasks) return prev;
      next.set(day, dayTasks.map(t => t.task_template_id === taskId ? { ...t, ...patch } : t));
      return next;
    });
    pendingTaskKeys.current.add(`${day}-${taskId}`);
    setHasPending(true);
    setSaveMsg('idle');
  }, []);

  // Optimistic reorder — no API call; marks reorder as pending
  const handleSectionReorder = useCallback((section: Section, orderedIds: number[]) => {
    const idxMap = new Map(orderedIds.map((id, i) => [id, i]));
    setDayCache(prev => {
      const next = new Map<number, DayTaskRow[]>();
      for (const [day, tasks] of prev) {
        next.set(day, [...tasks].sort((a, b) => {
          if (a.section !== section || b.section !== section) return a.order_index - b.order_index;
          return (idxMap.get(a.task_template_id) ?? 0) - (idxMap.get(b.task_template_id) ?? 0);
        }));
      }
      return next;
    });
    pendingReorders.current.set(section, orderedIds);
    setHasPending(true);
    setSaveMsg('idle');
  }, []);

  // Save all pending changes at once
  const handleSaveProgress = useCallback(async () => {
    if (!hasPending || isSaving) return;
    setIsSaving(true);
    setSaveMsg('idle');

    try {
      // 1. Save all pending task field updates
      const taskUpdates = Array.from(pendingTaskKeys.current).map(key => {
        const [dayStr, taskIdStr] = key.split('-');
        const day = Number(dayStr), taskId = Number(taskIdStr);
        const task = dayCacheRef.current.get(day)?.find(t => t.task_template_id === taskId);
        if (!task) return null;
        return {
          day_number: day,
          task_template_id: taskId,
          status: task.status,
          task_info: task.task_info ?? null,
          description: task.description ?? null,
          duration_minutes: task.duration_minutes ?? null,
          screen_time_hours: task.screen_time_hours ?? null,
        };
      }).filter(Boolean);

      await Promise.all(taskUpdates.map(u =>
        fetch('/api/day-tasks', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(u),
        })
      ));
      pendingTaskKeys.current.clear();

      // 2. Save all pending reorders
      const reorderEntries = Array.from(pendingReorders.current.entries());
      await Promise.all(reorderEntries.map(([section, ordered_ids]) =>
        fetch('/api/tasks/reorder', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ section, ordered_ids }),
        })
      ));
      pendingReorders.current.clear();

      setHasPending(false);
      setSaveMsg('saved');
      setTimeout(() => setSaveMsg('idle'), 2500);
    } catch {
      setSaveMsg('error');
    } finally {
      setIsSaving(false);
    }
  }, [hasPending, isSaving]);

  const handleDeleteTask = useCallback(async (taskId: number, day: number, scope: 'day' | 'all') => {
    if (scope === 'day') {
      await fetch(`/api/day-tasks?day=${day}&taskId=${taskId}`, { method: 'DELETE' });
      setDayCache(prev => {
        const next = new Map(prev);
        const dayTasks = next.get(day);
        if (dayTasks) next.set(day, dayTasks.filter(t => t.task_template_id !== taskId));
        return next;
      });
    } else {
      await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      setDayCache(prev => {
        const next = new Map<number, DayTaskRow[]>();
        for (const [d, tasks] of prev) {
          next.set(d, tasks.filter(t => t.task_template_id !== taskId));
        }
        return next;
      });
      // Also clear pending changes for this task
      for (const key of [...pendingTaskKeys.current]) {
        if (key.endsWith(`-${taskId}`)) pendingTaskKeys.current.delete(key);
      }
    }
  }, []);

  const handleRenameTask = useCallback(async (taskId: number, newName: string) => {
    await fetch(`/api/tasks/${taskId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName }),
    });
    setDayCache(prev => {
      const next = new Map<number, DayTaskRow[]>();
      for (const [d, tasks] of prev) {
        next.set(d, tasks.map(t => t.task_template_id === taskId ? { ...t, name: newName } : t));
      }
      return next;
    });
  }, []);

  const handleAddTask = useCallback(async (name: string, section: Section) => {
    const scope = modalScope;
    if (scope === null) return;
    const active_from_day = scope === 'all' ? 1 : scope === 'remaining' ? (currentDay ?? 1) : (scope as number);
    const active_until_day = (scope !== 'all' && scope !== 'remaining') ? (scope as number) : null;

    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, section, active_from_day, active_until_day }),
    });

    setDayCache(prev => {
      const next = new Map(prev);
      for (const [day] of prev) {
        const from = active_from_day;
        const until = active_until_day ?? TOTAL_DAYS;
        if (day >= from && day <= until) next.delete(day);
      }
      return next;
    });
    setModalScope(null);
  }, [modalScope, currentDay]);

  const daysRemaining = currentDay !== null ? 100 - currentDay : 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/40">
      {/* Top nav bar */}
      <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-sm border-b border-slate-100 shadow-sm">
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight whitespace-nowrap">
              100-Day Discipline
            </h1>
            {currentDay !== null && (
              <span className="hidden sm:inline text-xs text-slate-400 tabular-nums">
                Day {currentDay} of 100
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Save Progress button */}
            <button
              onClick={handleSaveProgress}
              disabled={isSaving || (!hasPending && saveMsg === 'idle')}
              className={`
                flex items-center gap-1.5 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold
                transition-all cursor-pointer touch-manipulation
                ${saveMsg === 'saved'
                  ? 'bg-emerald-500 text-white'
                  : saveMsg === 'error'
                  ? 'bg-red-500 text-white'
                  : hasPending
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'}
              `}
            >
              {isSaving ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Saving…
                </>
              ) : saveMsg === 'saved' ? (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  Saved!
                </>
              ) : saveMsg === 'error' ? (
                'Error — Retry'
              ) : (
                <>
                  {hasPending && <span className="w-2 h-2 bg-white rounded-full animate-pulse" />}
                  Save Progress
                </>
              )}
            </button>

            {/* Stats link */}
            <a
              href="/stats"
              className="flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span className="hidden sm:inline">Stats</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8">

        {/* Progress + action bar */}
        <div className="mb-6 space-y-3">
          {currentDay !== null && (
            <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span className="font-semibold text-slate-700">Overall Progress</span>
                <span className="tabular-nums font-medium">{currentDay} / 100 days · {daysRemaining} remaining</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all"
                  style={{ width: `${currentDay}%` }}
                />
              </div>
              {hasPending && (
                <p className="text-xs text-amber-600 font-medium mt-2 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-amber-400 rounded-full inline-block" />
                  You have unsaved changes — press Save Progress
                </p>
              )}
            </div>
          )}

          {/* Add task buttons */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setModalScope('all')}
              className="flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors shadow-sm cursor-pointer touch-manipulation"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add to All Days
            </button>
            {currentDay !== null && (
              <button
                onClick={() => setModalScope('remaining')}
                className="flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors shadow-sm cursor-pointer touch-manipulation"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add to Remaining Days
              </button>
            )}
          </div>
        </div>

        {/* Weeks */}
        <div className="space-y-3">
          {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map(week => (
            <WeekAccordion
              key={week}
              weekNumber={week}
              currentDay={currentDay}
              expandedDays={expandedDays}
              dayCache={dayCache}
              loadingDays={loadingDays}
              isExpanded={expandedWeeks.has(week)}
              onToggleWeek={() => toggleWeek(week)}
              onToggleDay={toggleDay}
              onAddTaskToDay={day => setModalScope(day)}
              onTaskChange={handleTaskChange}
              onSectionReorder={handleSectionReorder}
              onDeleteTask={handleDeleteTask}
              onRenameTask={handleRenameTask}
            />
          ))}
        </div>
      </div>

      {modalScope !== null && (
        <AddTaskModal
          scope={modalScope}
          currentDay={currentDay}
          onConfirm={handleAddTask}
          onClose={() => setModalScope(null)}
        />
      )}
    </div>
  );
}
