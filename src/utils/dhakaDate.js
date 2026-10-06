// Today's calendar date in the company timezone (Asia/Dhaka) as YYYY-MM-DD.
// `new Date().toISOString().split('T')[0]` is the UTC date, which is yesterday
// between 00:00 and 06:00 in Dhaka.
export const todayDhaka = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())
