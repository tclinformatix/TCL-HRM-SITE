import { fmtDuration } from '@/components/dashboard/dashboardHelpers'

/**
 * Everything the attendance dashboard knows about *attendance* specifically:
 * the status vocabulary, its colours, and where each number can take you next.
 *
 * Kept apart from the components so the shared dashboard kit
 * (`@/components/dashboard/*`) stays domain-neutral and reusable, and so there is
 * exactly one place to change when a status is added or a route moves.
 */

/**
 * Canonical status values, matching `attendance.models.AttendanceStatus` on the
 * server. The pre-migration spellings ('half day', 'on leave', 'exchanged leave')
 * are gone from the database, and the old dashboard still tested for them — which
 * is why its half-day and leave counters were permanently zero.
 */
export const STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  HALF_DAY: 'half_day',
  ON_LEAVE: 'on_leave',
  EXCHANGED_LEAVE: 'exchanged_leave',
  HOLIDAY: 'holiday',
}

/**
 * Colour per status.
 *
 * `color` is a literal hex because ApexCharts writes it into SVG attributes, which
 * do not resolve CSS custom properties. `variant` must be a Bootstrap theme colour
 * that actually exists — the tiles and chips build `text-{variant}-emphasis`,
 * `bg-{variant}-subtle` and `--bs-{variant}-rgb` from it, and a made-up name like
 * "purple" renders an unstyled, invisible tile.
 */
export const STATUS_META = {
  [STATUS.PRESENT]: { label: 'Present', color: '#10b981', variant: 'success', icon: 'solar:check-circle-broken' },
  [STATUS.LATE]: { label: 'Late', color: '#f59e0b', variant: 'warning', icon: 'solar:clock-circle-broken' },
  [STATUS.HALF_DAY]: { label: 'Half Day', color: '#06b6d4', variant: 'info', icon: 'solar:sun-2-broken' },
  [STATUS.ABSENT]: { label: 'Absent', color: '#ef4444', variant: 'danger', icon: 'solar:close-circle-broken' },
  [STATUS.ON_LEAVE]: { label: 'On Leave', color: '#8b5cf6', variant: 'secondary', icon: 'solar:calendar-broken' },
  [STATUS.EXCHANGED_LEAVE]: { label: 'Exchanged Leave', color: '#64748b', variant: 'dark', icon: 'solar:refresh-broken' },
  [STATUS.HOLIDAY]: { label: 'Holiday', color: '#6366f1', variant: 'primary', icon: 'solar:sun-fog-broken' },
}

export const statusMeta = (status) =>
  STATUS_META[status] || { label: status, color: '#94a3b8', variant: 'secondary', icon: 'solar:question-circle-broken' }

const withParams = (path, params) => {
  const search = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  })
  const query = search.toString()
  return query ? `${path}?${query}` : path
}

/**
 * Deep links. Each number on the dashboard should be able to hand the user the page
 * that number is about — a count of people on leave is only useful if you can go
 * and see who they are.
 *
 * The parameter names here are the ones those pages actually read; they are not
 * interchangeable (`employee-leave-management` reads `company`, not `company_id`).
 */
export const links = {
  /** Employee leave requests, scoped to the same company and day. */
  leave: ({ companyId, date }) =>
    withParams('/leave-management/employee-leave-management', {
      company: companyId,
      start_date: date,
      end_date: date,
    }),

  /** Manual attendance — where a missing punch actually gets corrected. */
  manualAttendance: ({ companyId, date, locationId, departmentId }) =>
    withParams('/attendance/manual-attendance', {
      company_id: companyId,
      date,
      location_id: locationId,
      department_id: departmentId,
    }),

  /** Overtime records, preserving the active company context when available. */
  overtime: ({ companyId } = {}) =>
    withParams('/attendance/overtime', {
      tab: 'overtime-record',
      company_id: companyId,
    }),

  /** Regularization requests, preserving the active company context when available. */
  regularization: ({ companyId } = {}) =>
    withParams('/attendance/employee-regularization', {
      company_id: companyId,
    }),

  /** An employee's own page. Takes the primary key, not the employee code. */
  employee: (pk) => (pk ? `/employees/${pk}` : null),
}

/**
 * The KPI strip. Order is deliberate: the denominator first, then the good news,
 * then the things that need doing something about.
 *
 * `status` is the value the tile filters the table by; `null` means the tile is
 * informational and does not filter.
 */
export const buildKpiTiles = ({ headcount, rates, hours, companyId, date }) => [
  {
    key: 'scheduled',
    label: 'Scheduled',
    value: headcount.scheduled,
    sub: `${headcount.total} record${headcount.total === 1 ? '' : 's'} on this day`,
    icon: 'solar:users-group-rounded-broken',
    variant: 'primary',
    status: null,
  },
  {
    key: 'attended',
    label: 'Attended',
    value: headcount.attended,
    sub: rates.attendance_rate === null ? 'No one was scheduled' : `${rates.attendance_rate}% of scheduled`,
    icon: 'solar:check-circle-broken',
    variant: 'success',
    status: STATUS.PRESENT,
  },
  {
    key: 'late',
    label: 'Late',
    value: headcount[STATUS.LATE],
    sub: rates.punctuality_rate === null ? '—' : `${rates.punctuality_rate}% on time`,
    icon: 'solar:clock-circle-broken',
    variant: 'warning',
    status: STATUS.LATE,
  },
  {
    key: 'absent',
    label: 'Absent',
    value: headcount[STATUS.ABSENT],
    sub: rates.absence_rate === null ? '—' : `${rates.absence_rate}% of scheduled`,
    icon: 'solar:close-circle-broken',
    variant: 'danger',
    status: STATUS.ABSENT,
  },
  {
    key: 'on_leave',
    label: 'On Leave',
    value: headcount[STATUS.ON_LEAVE],
    sub: 'View leave requests',
    icon: 'solar:calendar-broken',
    variant: 'secondary',
    status: STATUS.ON_LEAVE,
    href: links.leave({ companyId, date }),
  },
  {
    key: 'overtime',
    label: 'Overtime',
    // Hours and minutes, not a decimal: "1.75h" is not a duration anyone reads.
    value: fmtDuration(hours.total_overtime_hours),
    sub: `${hours.overtime_employee_count} employee${hours.overtime_employee_count === 1 ? '' : 's'}`,
    icon: 'solar:alarm-add-broken',
    variant: 'info',
    status: null,
    href: links.overtime({ companyId }),
  },
]

/**
 * What "Unverified" means on *this* day, and what — if anything — clears it.
 *
 * A bare count was the whole of the previous message, and it is close to useless:
 * `unverified` is not a defect in an individual record that somebody can go and
 * correct, it is the stamp every row carried before ingest coverage began being
 * tracked, so it lands on entire historical days at once. Told only "Unverified 344",
 * a user reasonably asks why, and what they are supposed to do about it.
 *
 * There are two genuinely different answers and the server sends the facts that
 * separate them: whether the punches behind this day have since been fetched
 * (`day_covered`), and when coverage tracking started at all
 * (`coverage_tracked_from`). One case is fixable by re-running the sync; the other
 * never will be, and saying so is more use than implying an action that cannot work.
 *
 * Returns `null` when there is nothing to explain.
 */
export const confidenceNote = ({ coverage, date }) => {
  if (!coverage || !coverage.unverified) return null

  const trackedFrom = coverage.coverage_tracked_from

  if (!trackedFrom) {
    return (
      'These records predate any recorded BioTime fetch, so whether the punches ' +
      'behind them were complete is unknown. Until a sync records its coverage, ' +
      'they cannot be confirmed.'
    )
  }

  if (coverage.day_covered) {
    return (
      `These were written before coverage tracking began, but the punches for ` +
      `${date} have since been fetched. Re-sync this day (Sync BioTime, ` +
      `${date} to ${date}) to re-derive them — they become "Confirmed" once ` +
      `rebuilt against data known to be complete.`
    )
  }

  return (
    `This day is older than the earliest BioTime fetch on record (${trackedFrom}), ` +
    `so nothing can prove the punches behind it were complete. These records stay ` +
    `unverified — re-syncing will not change that. Days from ${trackedFrom} onward can be confirmed.`
  )
}

/**
 * The "needs attention" chips. Only non-zero entries survive, so a clean day shows
 * the panel's empty state rather than a row of zeroes.
 *
 * A chip carrying `listKey` picks which list the panel shows underneath. Every such
 * list gets its own chip — including the default one — because without a chip of its
 * own the late list was reachable only by clicking whichever *other* chip happened to
 * be selected, which nothing on screen suggested.
 */
export const buildAttentionChips = ({
  coverage,
  hours,
  punctuality,
  companyId,
  date,
  locationId,
  departmentId,
}) =>
  [
    {
      key: 'late_arrivals',
      label: 'Late arrivals',
      value: punctuality?.late_count || 0,
      icon: 'solar:alarm-broken',
      variant: 'warning',
      title: 'Arrived after the grace period. Select to list the latest.',
      listKey: 'late',
    },
    {
      key: 'missing_checkout',
      label: 'Missing checkout',
      value: coverage.missing_checkout,
      icon: 'solar:exit-broken',
      variant: 'warning',
      title: 'Checked in but never checked out. Fix these in Manual Attendance.',
      href: links.manualAttendance({ companyId, date, locationId, departmentId }),
    },
    {
      // Named for the threshold it actually applies. "Short days" alone said
      // nothing about what counts as short, and had nothing behind it to click.
      key: 'short_days',
      label: `Under ${fmtDuration(hours.short_day_threshold)}`,
      value: hours.short_day_count,
      icon: 'solar:hourglass-broken',
      variant: 'warning',
      title:
        `Turned up but worked less than ${fmtDuration(hours.short_day_threshold)} ` +
        `against a ${fmtDuration(hours.standard_work_hours)} standard day. ` +
        'Select to list the shortest.',
      listKey: 'short_days',
    },
    {
      key: 'provisional',
      label: 'Provisional data',
      value: coverage.provisional,
      icon: 'solar:shield-warning-broken',
      variant: 'danger',
      title:
        'Computed from punch data that may be incomplete — the source window was ' +
        'not fully covered by a fetch. Re-sync the day to confirm these.',
    },
    {
      key: 'unverified',
      label: 'Unverified',
      value: coverage.unverified,
      icon: 'solar:question-circle-broken',
      variant: 'secondary',
      title: confidenceNote({ coverage, date }) || 'Completeness of the source punch data is unknown.',
    },
    {
      key: 'manual_entries',
      label: 'Manual entries',
      value: coverage.manual_entries,
      icon: 'solar:pen-new-square-broken',
      variant: 'info',
      title: 'Entered by hand rather than measured by a device.',
      href: links.manualAttendance({ companyId, date, locationId, departmentId }),
    },
    {
      key: 'regularized',
      label: 'Regularized',
      value: coverage.regularized,
      icon: 'solar:check-read-broken',
      variant: 'primary',
      title: 'Corrected through an approved regularization request.',
      href: links.regularization({ companyId }),
    },
  ].filter((chip) => Number(chip.value) > 0)
