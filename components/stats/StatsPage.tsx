'use client';

import { useEffect, useState } from 'react';
import { ScoreCard } from './ScoreCard';
import { TaskCompletionBar } from './TaskCompletionBar';
import { StreakDisplay } from './StreakDisplay';
import { ClusterCard } from './ClusterCard';
import type { AggregatedStats, Section } from '@/lib/types';
import { SECTION_LABELS } from '@/lib/types';

const SECTION_ORDER: Section[] = ['diet_exercise', 'reading_studying', 'lifestyle'];

export function StatsPage() {
  const [stats, setStats] = useState<AggregatedStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/stats')
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false); });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-400 text-sm">Loading stats…</p>
      </div>
    );
  }

  if (!stats) return null;

  // Build health cluster rows
  const healthRows = (stats.task_rates ?? []).filter(t =>
    t.section === 'diet_exercise' && !t.name.includes('Junk')
  ).map(t => ({
    label: t.name,
    value: t.rate,
    type: 'percent' as const,
  }));

  // Build reading cluster rows
  const readingRows = (stats.task_rates ?? []).filter(t =>
    t.section === 'reading_studying'
  ).map(t => ({
    label: t.name,
    value: t.rate,
    type: 'percent' as const,
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-8">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Your Stats</h1>
            <p className="text-sm text-slate-500 mt-1">100-Day Discipline Tracker</p>
          </div>
          <a
            href="/"
            className="flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors shadow-sm"
          >
            ← Tracker
          </a>
        </div>

        {/* Overall + Streaks */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Overview</h2>

          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs text-slate-400 mb-1">Overall Completion</p>
                <p className="text-5xl font-bold text-slate-800 tabular-nums">{stats.overall_percent}%</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Days Tracked</p>
                <p className="text-3xl font-bold text-slate-600 tabular-nums">{stats.days_tracked}</p>
                <p className="text-xs text-slate-400">of 100</p>
              </div>
            </div>
            <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all"
                style={{ width: `${stats.overall_percent}%` }}
              />
            </div>
          </div>

          <StreakDisplay bestStreak={stats.best_streak} currentStreak={stats.current_streak} />
        </section>

        {/* Section breakdown */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">By Section</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SECTION_ORDER.map(sec => (
              <div key={sec} className="bg-white rounded-2xl border border-slate-100 p-4 flex flex-col gap-2">
                <p className="text-xs font-semibold text-slate-500">{SECTION_LABELS[sec]}</p>
                <p className="text-3xl font-bold text-slate-700 tabular-nums">{stats.section_percents[sec]}%</p>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      stats.section_percents[sec] >= 80 ? 'bg-emerald-400' :
                      stats.section_percents[sec] >= 50 ? 'bg-amber-400' : 'bg-red-400'
                    }`}
                    style={{ width: `${stats.section_percents[sec]}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Junk food */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Junk Food Alert</h2>
          <div className="bg-red-50 border border-red-100 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-700">Days with Junk Food</p>
              <p className="text-xs text-red-400 mt-0.5">Lower is better</p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-bold text-red-600 tabular-nums">{stats.junk_days}</p>
              <p className="text-xs text-red-400">/ {stats.days_tracked} days</p>
            </div>
          </div>

          {/* Junk by week */}
          {stats.junk_by_week.some(v => v > 0) && (
            <div className="bg-white rounded-2xl border border-slate-100 p-4">
              <p className="text-xs font-semibold text-slate-400 mb-3">Junk Food by Week</p>
              <div className="flex items-end gap-1 h-16">
                {stats.junk_by_week.map((count, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full bg-red-300 rounded-sm transition-all"
                      style={{ height: `${Math.max(4, (count / 7) * 60)}px` }}
                    />
                    <span className="text-[9px] text-slate-400">W{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Health cluster */}
        {healthRows.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Diet & Exercise</h2>
            <ClusterCard title="Health Metrics" rows={healthRows} />
          </section>
        )}

        {/* Reading cluster */}
        {readingRows.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Reading & Studying</h2>
            <ClusterCard title="Study & Reading Habits" rows={readingRows} />
          </section>
        )}

        {/* Week-wise scores */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Week by Week</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {stats.weeks.map(week => (
              <ScoreCard key={week.week_number} week={week} />
            ))}
          </div>
        </section>

        {/* Task completion rates */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Task Completion Rates</h2>
          <div className="bg-white rounded-2xl border border-slate-100 p-5 space-y-3">
            <div className="flex items-center gap-3 text-xs text-slate-400 mb-2">
              <span className="w-44">Task</span>
              <span className="flex-1 flex gap-2">
                <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-400 rounded-full inline-block" />Completed</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 bg-amber-300 rounded-full inline-block" />Partial</span>
              </span>
              <span className="w-10 text-right">Score</span>
            </div>
            {(stats.task_rates ?? []).filter(t => t.name !== 'Ate Junk').map(task => (
              <TaskCompletionBar key={task.task_id} task={task} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
