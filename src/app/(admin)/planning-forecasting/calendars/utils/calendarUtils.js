export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export const computeHours = (start, end, brk = 0) => {
  if (!start || !end) return 0
  const [sh, sm] = String(start).split(':').map(Number)
  const [eh, em] = String(end).split(':').map(Number)
  if (!Number.isFinite(sh) || !Number.isFinite(sm) || !Number.isFinite(eh) || !Number.isFinite(em)) {
    return 0
  }
  let mins = eh * 60 + em - (sh * 60 + sm) - (Number(brk) || 0)
  if (mins < 0) mins = 0
  return Math.round((mins / 60) * 100) / 100
}

export const buildDefaultWorkdays = (cal) => {
  const byDay = {}
  ;(cal?.workdays || []).forEach((w) => {
    byDay[w.weekday] = w
  })
  return WEEKDAYS.map((_, i) => {
    const w = byDay[i]
    return {
      weekday: i,
      is_working: w ? Boolean(w.is_working) : i < 5,
      work_start: w?.work_start || '09:00',
      work_end: w?.work_end || '17:00',
      break_minutes: w?.break_minutes ?? 60,
    }
  })
}

export const groupDatesByMonth = (dates = []) => {
  const groups = {}
  dates.forEach((dateStr) => {
    const parts = String(dateStr || '').split('-')
    if (parts.length !== 3) return
    const year = parts[0]
    const monthIndex = parseInt(parts[1], 10) - 1
    const month = MONTH_NAMES[monthIndex]
    const day = parseInt(parts[2], 10)
    if (!month || !Number.isFinite(day)) return

    if (!groups[year]) groups[year] = {}
    if (!groups[year][month]) groups[year][month] = []
    groups[year][month].push(day)
  })
  return groups
}

export const parseImportHolidaysCsv = (raw = '') =>
  String(raw || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [datePart, ...rest] = line.split(',')
      return {
        date: (datePart || '').trim(),
        name: rest.join(',').trim() || 'Holiday',
      }
    })
    .filter((item) => Boolean(item.date))
