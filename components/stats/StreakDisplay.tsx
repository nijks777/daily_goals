interface StreakDisplayProps {
  bestStreak: number;
  currentStreak: number;
}

export function StreakDisplay({ bestStreak, currentStreak }: StreakDisplayProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="bg-white rounded-2xl border border-slate-100 p-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Current Streak</p>
        <p className="text-4xl font-bold text-indigo-600 tabular-nums">{currentStreak}</p>
        <p className="text-xs text-slate-400 mt-1">days ≥80%</p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 p-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Best Streak</p>
        <p className="text-4xl font-bold text-emerald-600 tabular-nums">{bestStreak}</p>
        <p className="text-xs text-slate-400 mt-1">days ≥80%</p>
      </div>
    </div>
  );
}
