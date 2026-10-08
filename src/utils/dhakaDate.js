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
