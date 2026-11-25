// Today's calendar date in the company timezone (Asia/Dhaka) as YYYY-MM-DD.
// `new Date().toISOString().split('T')[0]` is the UTC date, which is yesterday
// between 00:00 and 06:00 in Dhaka.
export const todayDhaka = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())

// Calendar days from `start` to `end` inclusive, both YYYY-MM-DD. Parsed as UTC dates
// on both sides so the difference is whole days whatever the viewer's time zone.
export const inclusiveDayCount = (start, end) => {
  const from = Date.parse(start)
  const to = Date.parse(end)
  if (Number.isNaN(from) || Number.isNaN(to) || to < from) return 0
  return Math.round((to - from) / 86400000) + 1
}

// `ymd` (YYYY-MM-DD) moved by `days` calendar days, as YYYY-MM-DD. UTC math so the
// viewer's time zone cannot shift the day. Returns '' for an empty or invalid date.
export const shiftDate = (ymd, days) => {
  if (!ymd) return ''
  const t = Date.parse(String(ymd).slice(0, 10))
  if (Number.isNaN(t)) return ''
  return new Date(t + days * 86400000).toISOString().slice(0, 10)
}

// An exit date (resigned / termination / retired / inactive) is the first day the
// employee is gone, so the last working day is the day before. Mirrors the backend's
// `_exit_date_after` in employee/tasks.py.
export const lastWorkingDayFor = (exitDate) => shiftDate(exitDate, -1)
export const exitDateFor = (lastWorkingDay) => shiftDate(lastWorkingDay, 1)
