import { clsx } from 'clsx';
import type { WeekStats } from '@/lib/types';

interface ScoreCardProps {
  week: WeekStats;
}

export function ScoreCard({ week }: ScoreCardProps) {
  const pct = week.score_percent;
  const color =
    pct >= 80 ? 'bg-emerald-500' :
    pct >= 50 ? 'bg-amber-400' :
    pct > 0   ? 'bg-red-400' :
                'bg-slate-200';

  const textColor =
    pct >= 80 ? 'text-emerald-700' :
    pct >= 50 ? 'text-amber-700' :
    pct > 0   ? 'text-red-700' :
                'text-slate-400';

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Week {week.week_number}</p>
          <p className="text-xs text-slate-400 mt-0.5">Day {week.day_start}–{week.day_end}</p>
        </div>
        <span className={clsx('text-2xl font-bold tabular-nums', textColor)}>
          {pct}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all', color)}
          style={{ width: `${pct}%` }}
        />
      </div>

      <p className="text-xs text-slate-400">
        {week.days_filled} / {week.total_days} days active
      </p>
    </div>
  );
}
