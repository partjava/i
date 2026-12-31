// 学习统计与 MySQL 的 Asia/Shanghai 业务日对齐，场景光影仍使用设备时间。
const formatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function studyDay(now = new Date()) {
  return formatter.format(now);
}

export function nextStudyDayDelay(now: Date) {
  const midnight = Date.parse(studyDay(now) + 'T00:00:00+08:00');
  return Math.max(1, midnight + 86400000 - now.getTime());
}

export function calendarKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')].join('-');
}
