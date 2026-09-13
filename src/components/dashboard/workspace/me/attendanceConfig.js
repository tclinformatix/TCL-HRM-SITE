'use client'

/**
 * The attendance section's domain vocabulary: statuses, colours, labels.
 *
 * Kept out of the components for the same reason
 * `attendance/record-attendance/.../attendanceAnalyticsConfig.js` is — the
 * shared chart kit in `@/components/dashboard` must stay domain-neutral, so the
 * palette and the status names live next to the feature that means them.
 *
 * The hexes match that file deliberately. An employee looking at their own
 * attendance and an HR user looking at the same day on the record-attendance
 * page must not see "late" in two different colours.
 */

export const STATUS_META = {
  present: { label: 'Present', color: '#10b981', variant: 'success', icon: 'solar:check-circle-broken' },
  late: { label: 'Late', color: '#f59e0b', variant: 'warning', icon: 'solar:clock-circle-broken' },
  half_day: { label: 'Half day', color: '#06b6d4', variant: 'info', icon: 'solar:sun-2-broken' },
  on_leave: { label: 'On leave', color: '#8b5cf6', variant: 'secondary', icon: 'solar:suitcase-tag-broken' },
  exchanged_leave: { label: 'Exchanged leave', color: '#a78bfa', variant: 'secondary', icon: 'solar:refresh-broken' },
  absent: { label: 'Absent', color: '#ef4444', variant: 'danger', icon: 'solar:close-circle-broken' },
  holiday: { label: 'Holiday', color: '#94a3b8', variant: 'secondary', icon: 'solar:confetti-broken' },
  // Not statuses on the record — states the series derives. Both are deliberately
  // grey: neither is a judgement about the employee, and colouring them like one
  // is how a data gap starts reading as absence.
  off: { label: 'Day off', color: '#cbd5e1', variant: 'secondary', icon: 'solar:moon-broken' },
  no_record: { label: 'No record', color: '#e2e8f0', variant: 'secondary', icon: 'solar:question-circle-broken' },
}

export const metaFor = (status) => STATUS_META[status] || STATUS_META.no_record

export const CHART_COLORS = {
  hours: '#6366f1',
  overtime: '#f59e0b',
  expected: '#94a3b8',
  late: '#ef4444',
  weekday: '#0ea5e9',
}

/**
 * The order statuses are listed in, everywhere.
 *
 * Best-to-worst then the two non-judgements, so the donut legend, the
 * composition bar and the tile row all read the same way round. A chart whose
 * legend reorders itself by count makes two months impossible to compare.
 */
export const STATUS_ORDER = [
  'present', 'late', 'half_day', 'on_leave', 'exchanged_leave',
  'absent', 'no_record', 'holiday', 'off',
]

/** Tiles for the headline row. `status` marks the ones that filter the table. */
export const buildTiles = (data) => {
  const totals = data?.totals || {}
  const counts = data?.by_status || {}
  const punctuality = data?.punctuality || {}

  return [
    {
      key: 'present',
      status: 'present',
      label: 'Present',
      value: counts.present ?? 0,
      sub: `${counts.late ?? 0} late · ${counts.half_day ?? 0} half`,
      icon: STATUS_META.present.icon,
      variant: 'success',
    },
    {
      key: 'absent',
      status: 'absent',
      label: 'Absent',
      value: counts.absent ?? 0,
      sub: totals.working_days ? `of ${totals.working_days} owed days` : 'nothing owed yet',
      icon: STATUS_META.absent.icon,
      variant: 'danger',
    },
    {
      key: 'on_leave',
      status: 'on_leave',
      label: 'On leave',
      value: (counts.on_leave ?? 0) + (counts.exchanged_leave ?? 0),
      sub: `${totals.off_days ?? 0} days off`,
      icon: STATUS_META.on_leave.icon,
      // `secondary`, not `purple`: Bootstrap has no purple variant, and
      // `var(--bs-purple)` resolving to nothing renders the tile unstyled.
      variant: 'secondary',
    },
    {
      key: 'hours',
      label: 'Hours worked',
      value: punctuality.total_work_hours ?? 0,
      sub: punctuality.avg_work_hours ? `${punctuality.avg_work_hours}h/day average` : 'no hours recorded',
      icon: 'solar:hourglass-broken',
      variant: 'primary',
    },
    {
      key: 'overtime',
      label: 'Overtime',
      value: punctuality.total_overtime_hours ?? 0,
      sub: 'hours beyond your shift',
      icon: 'solar:alarm-broken',
      variant: 'warning',
    },
    {
      key: 'late',
      status: 'late',
      label: 'Late arrivals',
      value: punctuality.late_days ?? 0,
      sub: punctuality.on_time_rate === null || punctuality.on_time_rate === undefined
        ? 'no attended days yet'
        : `${punctuality.on_time_rate}% on time`,
      icon: STATUS_META.late.icon,
      variant: 'danger',
    },
  ]
}
