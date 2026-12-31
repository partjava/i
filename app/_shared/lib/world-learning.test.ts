import { expect, it } from 'vitest';
import { nextStudyDayDelay } from './study-day';
import { worldCalendar, worldMetrics } from './world-learning';

it('aligns sparse days across a year boundary without repeating data', () => {
  const cal = worldCalendar([
    { date: '2026-01-01', level: 4, duration: 120 },
    { date: '2025-12-29', level: 3, duration: 20 },
    { date: '2025-12-31', level: 1, duration: 80 },
  ], new Date('2026-01-01T00:00:00+08:00'));
  expect(cal.heatmap).toHaveLength(182);
  expect(cal.heatmap.slice(-4)).toEqual([3, 0, 1, 4]);
  expect(cal.weekSeconds).toEqual([0, 0, 0, 20, 0, 80, 120]);
  expect(cal.streakDays).toBe(2);
  expect(cal.todayStudyMinutes).toBe(2);
  expect(worldCalendar([]).heatmap.every(n => n === 0)).toBe(true);
});

it('uses earned badges and seconds before rounded minutes', () => {
  expect(worldMetrics({ notes: { total: 9 }, achievements: { total: 12, earned: 2 },
    learning: { totalStudyTimeSeconds: 5400, totalStudyTime: 89 } }))
    .toEqual({ notesCount: 9, badgesCount: 2, studyHours: 1.5 });
  expect(worldMetrics({ learning: { totalStudyTime: 120 } }).studyHours).toBe(2);
});

it('refreshes at the next Shanghai midnight and shifts the weekly window', () => {
  const now = new Date('2026-12-31T23:59:59.750+08:00');
  expect(nextStudyDayDelay(now)).toBe(250);
  const next = new Date(now.getTime() + nextStudyDayDelay(now));
  const events = [{ date: '2026-12-31', level: 2, duration: 180 }];
  expect(worldCalendar(events, now).todayStudyMinutes).toBe(3);
  expect(worldCalendar(events, next).todayStudyMinutes).toBe(0);
  expect(worldCalendar(events, next).weekSeconds.slice(-2)).toEqual([180, 0]);
});
