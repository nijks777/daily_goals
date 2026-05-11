import { clsx } from 'clsx';
import type { TaskRate } from '@/lib/types';

interface TaskCompletionBarProps {
  task: TaskRate;
}

export function TaskCompletionBar({ task }: TaskCompletionBarProps) {
  const compPct = task.total_days > 0 ? (task.completed_days / task.total_days) * 100 : 0;
  const partPct = task.total_days > 0 ? (task.partial_days / task.total_days) * 100 : 0;

  return (
    <div className="flex items-center gap-3">
      <p className="w-44 shrink-0 text-sm text-slate-600 truncate">{task.name}</p>
      <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
        <div className="bg-emerald-400 h-full transition-all" style={{ width: `${compPct}%` }} />
        <div className="bg-amber-300 h-full transition-all" style={{ width: `${partPct}%` }} />
      </div>
      <span className={clsx(
        'w-10 text-right text-xs font-semibold tabular-nums shrink-0',
        task.rate >= 80 ? 'text-emerald-600' :
        task.rate >= 50 ? 'text-amber-600' :
        task.rate > 0   ? 'text-red-500' :
                          'text-slate-400'
      )}>
        {task.rate}%
      </span>
    </div>
  );
}
