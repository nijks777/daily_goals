import { clsx } from 'clsx';

interface BadgeProps {
  percent: number | null;
  size?: 'sm' | 'md';
}

export function Badge({ percent, size = 'sm' }: BadgeProps) {
  if (percent === null) {
    return (
      <span className={clsx(
        'inline-flex items-center rounded-full font-medium text-slate-400 bg-slate-100',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      )}>
        —
      </span>
    );
  }

  const color =
    percent >= 80 ? 'bg-emerald-100 text-emerald-700' :
    percent >= 50 ? 'bg-amber-100 text-amber-700' :
    percent > 0   ? 'bg-red-100 text-red-700' :
                    'bg-slate-100 text-slate-400';

  return (
    <span className={clsx(
      'inline-flex items-center rounded-full font-semibold',
      color,
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
    )}>
      {percent}%
    </span>
  );
}
