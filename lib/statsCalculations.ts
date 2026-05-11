export interface DayScore {
  day: number;
  score: number; // 0-100 weighted
  total_tasks: number;
}

export function calculateStreaks(dayScores: DayScore[], threshold = 80): {
  best: number;
  current: number;
} {
  let best = 0;
  let running = 0;
  let current = 0;

  for (const { score } of dayScores) {
    if (score >= threshold) {
      running++;
      if (running > best) best = running;
    } else {
      running = 0;
    }
  }

  for (let i = dayScores.length - 1; i >= 0; i--) {
    if (dayScores[i].score >= threshold) current++;
    else break;
  }

  return { best, current };
}

export function weightedScore(completed: number, partial: number, total: number): number {
  if (total === 0) return 0;
  return Math.round(((completed * 1 + partial * 0.5) / total) * 100);
}
