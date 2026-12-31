type ActivityDay = { date: string; level: number; duration: number };

export function worldCalendar(entries: ActivityDay[], now = new Date()) {
  const byDay = new Map(entries.map(entry => [entry.date, entry]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const key = (ago: number) => new Date(today - ago * 86400000).toISOString().slice(0, 10);
  const heatmap = Array.from({ length: 182 }, (_, i) =>
    Math.max(0, Math.min(4, Math.trunc(byDay.get(key(181 - i))?.level || 0))));
  const weekSeconds = Array.from({ length: 7 }, (_, i) =>
    Math.max(0, Number(byDay.get(key(6 - i))?.duration) || 0));
  const start = byDay.has(key(0)) ? 0 : 1;
  let streakDays = 0;
  while (byDay.has(key(start + streakDays))) streakDays++;
  return { heatmap, weekSeconds, streakDays, todayStudyMinutes: Math.round(weekSeconds[6] / 60) };
}

export function worldMetrics(stats: Record<string, any>) {
  const seconds = stats.learning?.totalStudyTimeSeconds ?? stats.totalStudyTime;
  return {
    notesCount: stats.notes?.total ?? stats.totalNotes ?? stats.notes ?? 0,
    badgesCount: stats.achievements?.earned ?? stats.unlockedAchievements ?? stats.achievements ?? 0,
    studyHours: typeof seconds === 'number' ? Math.round(seconds / 360) / 10
      : Math.round((stats.learning?.totalStudyTime ?? 0) / 6) / 10 || stats.studyHours || 0,
  };
}

export function nextLocalDayDelay(now: Date) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(1, next.getTime() - now.getTime());
}
