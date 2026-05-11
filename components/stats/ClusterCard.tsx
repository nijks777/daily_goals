import { clsx } from 'clsx';

interface StatRow {
  label: string;
  value: number;
  type: 'percent' | 'days';
  isWarning?: boolean;
}

interface ClusterCardProps {
  title: string;
  rows: StatRow[];
}

export function ClusterCard({ title, rows }: ClusterCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">{title}</h3>
      <div className="space-y-3">
        {rows.map(row => (
          <div key={row.label} className="flex items-center gap-3">
            <p className="w-40 shrink-0 text-sm text-slate-500 truncate">{row.label}</p>
            {row.type === 'percent' ? (
              <>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={clsx(
                      'h-full rounded-full transition-all',
                      row.isWarning && row.value > 0 ? 'bg-red-400' :
                      row.value >= 80 ? 'bg-emerald-400' :
                      row.value >= 50 ? 'bg-amber-400' : 'bg-red-300'
                    )}
                    style={{ width: `${row.value}%` }}
                  />
                </div>
                <span className={clsx(
                  'w-10 text-right text-xs font-semibold tabular-nums shrink-0',
                  row.isWarning && row.value > 0 ? 'text-red-600' :
                  row.value >= 80 ? 'text-emerald-600' :
                  row.value >= 50 ? 'text-amber-600' : 'text-red-500'
                )}>
                  {row.value}%
                </span>
              </>
            ) : (
              <span className="text-sm font-semibold text-slate-700 tabular-nums">
                {row.value} days
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
