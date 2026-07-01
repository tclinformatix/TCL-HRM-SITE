export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export const computeHours = (start, end, brk) => {
  if (!start || !end) return 0
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  let mins = eh * 60 + em - (sh * 60 + sm) - (Number(brk) || 0)
  if (mins < 0) mins = 0
  return Math.round((mins / 60) * 100) / 100
}
