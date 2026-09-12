'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DeltaBadge from '@/components/dashboard/DeltaBadge'
import KpiDetailModal from '@/components/dashboard/KpiDetailModal'
import StatTile from '@/components/dashboard/StatTile'
import { fmtInt, useBreakpoint, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import { STATUS_COLORS } from './attendanceVisuals'
import { delta } from './hrAnalytics'
import {
  EMPLOYEE_HIERARCHY,
  EMPLOYEE_PAGE,
  LEAVE_PAGE,
  MANUAL_ATTENDANCE_PAGE as RECORD_PAGE,
  REGULARIZATION_PAGE,
  TERMINATION_PAGE,
  WORKSHIFT_PAGE as SCHEDULE_PAGE,
  attendanceLink,
  employeeLink,
} from './hrLinks'

/**
 * Twelve numbers in three groups, and every one of them goes somewhere.
 *
 * ## Why the rail is grouped rather than a flat strip
 *
 * The eight tiles this replaces were two undifferentiated rows, and a reader
 * scanning them had to work out from the labels alone that four described a
 * headcount over a period and four described attendance within it. Three named
 * groups -- **the workforce**, **attendance in the period**, **today** -- say it
 * once, in a caption, and let the tiles get smaller. Smaller is the point: the
 * whole rail now costs less vertical space than the old eight did, and carries
 * four more figures, because the reader is no longer paying for the ambiguity.
 *
 * "Today" is new and is the group HR opens this page for in the morning. It was
 * previously one tile ("Off today") sharing a card with a monthly attendance
 * rate, which put a figure that changes hourly next to three that change monthly.
 *
 * ## Every tile is a control
 *
 * A tile with a page behind it navigates there -- Headcount to the employee
 * list, Absent to the attendance records, the two leave tiles to leave
 * management. A tile whose figure is DERIVED has no page to open, and those were
 * inert: clicking "Net change" or "Late" did nothing, which teaches a reader
 * that the rail as a whole is decoration. Those open `KpiDetailModal` instead,
 * with the parts the figure is made of, the arithmetic behind it, and links into
 * the modules that can change it.
 *
 * Nothing here fetches. Every modal is built from payloads the bands on this
 * page already hold, which is why opening one is instant and costs no request.
 *
 * ## Two boundaries, not one
 *
 * Workforce and attendance are separate queries with separate failure modes, so
 * they get separate boundaries. A single boundary round the whole strip meant a
 * slow attendance aggregate blanked the headcount tiles that had already arrived.
 *
 * ## Why the rate can say "Low data"
 *
 * `coverage_is_low` means most of the period was never recorded, and the rate is
 * then a finding about the attendance sync rather than about the workforce.
 * Printing 9.9% in red would report a data-entry problem as a performance
 * catastrophe -- so the tile says so, goes grey, and the real figure moves into
 * the modal where it is qualified.
 */
const percent = (rate) => (rate === null || rate === undefined ? 'N/A' : `${rate.toFixed(1)}%`)

const rateVariant = (rate) => {
  if (rate === null || rate === undefined) return 'secondary'
  if (rate >= 95) return 'success'
  if (rate >= 85) return 'warning'
  return 'danger'
}


/**
 * A tile whose caption leads with the change against the previous period.
 *
 * The column steps are the readability fix and they are not arbitrary. A group
 * is a third of the page from `xxl` up, so four tiles in one row inside it are
 * about 115px wide each -- narrow enough that "HEADCOUNT" truncated to "HEA...",
 * every caption lost its second word, and the rail became twelve numbers with no
 * labels. Two per row inside a narrow group doubles that to ~235px, which fits
 * the longest label and caption this rail has.
 *
 * Below `xxl` the group is full width, so the reverse applies: two per row there
 * would leave each tile half a screen wide with a two-word caption in it, and
 * four across is the right density -- but only from `lg`. At `md` (768-991) a
 * full-width group split four ways is as cramped as a third-width group split
 * four ways was, and "ABSENT TODAY" truncated on a portrait tablet for exactly
 * the same reason it did on a phone. So `md` keeps two per row.
 */
const Tile = ({ change, sub, icon, ...props }) => {
  // The icon is dropped on the narrowest phones and nowhere else. `StatTile`
  // lays the label and the icon out as one flex row, so at two tiles across a
  // 360px screen the label is left about 61px -- enough for "JOINERS" and not
  // for "HEADCOUNT", "NET CHANGE" or "AWAITING YOU", all of which arrived as
  // "HEADCO...". The label is the half that says what the number IS; the icon
  // is decoration that the tile's own accent border already duplicates.
  const bare = useBreakpoint() === 'xs'

  return (
  <Col xs={6} lg={3} xxl={6}>
    <StatTile
      compact
      icon={bare ? undefined : icon}
      {...props}
      sub={change ? (
        <span className="d-flex align-items-center gap-1" style={{ minWidth: 0 }}>
          <DeltaBadge delta={change} className="flex-shrink-0" />
          <span className="text-truncate">{sub}</span>
        </span>
      ) : sub}
    />
  </Col>
  )
}

const Group = ({ icon, title, hint, children, boundary }) => (
  <Col xs={12} xxl={4}>
    <Card className="h-100 mb-0">
      <CardBody className="p-2">
        <div className="d-flex align-items-center gap-2 px-1 pb-2">
          <IconifyIcon icon={icon} className="text-primary" style={{ width: 15, height: 15 }} />
          <span className="fw-semibold text-uppercase text-body-secondary"
                style={{ fontSize: '0.62rem', letterSpacing: '0.06em' }}>
            {title}
          </span>
          {hint && (
            <span className="text-muted text-truncate ms-auto d-none d-sm-inline"
                  style={{ fontSize: '0.64rem' }}>
              {hint}
            </span>
          )}
        </div>
        {boundary ? boundary(<Row className="g-2">{children}</Row>) : <Row className="g-2">{children}</Row>}
      </CardBody>
    </Card>
  </Col>
)

const KpiRail = ({ workforce, attendance, leave, comparison, filters }) => {
  // `useLastGood` keeps the previous answer on screen while a filter change
  // refetches, so changing the period repaints rather than blanking.
  const { value: workforceData } = useLastGood(workforce.data)
  const { value: attendanceData } = useLastGood(attendance.data)
  const { value: leaveData } = useLastGood(leave.data)

  const [detail, setDetail] = useState(null)

  const headcount = workforceData?.headcount || {}
  const movement = workforceData?.movement || {}
  const totals = attendanceData?.totals || {}
  const quality = attendanceData?.data_quality || {}
  const period = attendanceData?.period || workforceData?.period || {}

  const changes = useMemo(() => {
    const previousWorkforce = comparison?.workforce
    const previousAttendance = comparison?.attendance
    return {
      // Headcount is an as-at figure, and the previous window's `employed` is
      // "how many are employed NOW" asked with a different date filter -- the
      // same answer. So there is deliberately no delta on it; the headcount
      // chart below is where its movement over time is shown.
      joiners: delta(movement.joiners, previousWorkforce?.movement?.joiners),
      leavers: delta(movement.leavers, previousWorkforce?.movement?.leavers,
                     { higherIsBetter: false }),
      net: delta(movement.net, previousWorkforce?.movement?.net),
      rate: delta(totals.rate, previousAttendance?.totals?.rate, { unit: 'point' }),
      absent: delta(totals.absent, previousAttendance?.totals?.absent,
                    { higherIsBetter: false }),
      late: delta(totals.late, previousAttendance?.totals?.late, { higherIsBetter: false }),
      coverage: delta(quality.coverage, previousAttendance?.data_quality?.coverage,
                      { unit: 'point' }),
    }
  }, [comparison, movement, totals, quality])

  /** The day mix, shared by the rate and coverage modals. */
  const daySegments = useMemo(() => ([
    { key: 'present', label: 'Present', value: totals.present || 0, color: STATUS_COLORS.present },
    { key: 'late', label: 'Late', value: totals.late || 0, color: STATUS_COLORS.late },
    { key: 'half_day', label: 'Half day', value: totals.half_day || 0, color: STATUS_COLORS.half_day },
    { key: 'on_leave', label: 'On leave', value: totals.on_leave || 0, color: STATUS_COLORS.on_leave },
    { key: 'exchanged_leave', label: 'Exchanged', value: totals.exchanged_leave || 0, color: STATUS_COLORS.exchanged_leave },
    { key: 'absent', label: 'Absent', value: totals.absent || 0, color: STATUS_COLORS.absent },
    { key: 'unrecorded', label: 'Not recorded', value: totals.unrecorded_days || 0, color: STATUS_COLORS.unrecorded },
  ].filter((segment) => segment.value > 0)), [totals])

  const periodLabel = period.label || 'this period'

  return (
    <>
      <Row className="g-2 mb-3">
        <Group
          icon="solar:users-group-two-rounded-broken"
          title="The workforce"
          hint={periodLabel}
          boundary={(children) => (
            <WidgetBoundary
              bare
              minHeight={92}
              status={workforce.status === 'loading' && workforceData ? 'ready' : workforce.status}
              error={workforce.error}
              onRetry={workforce.refetch}>
              {children}
            </WidgetBoundary>
          )}>
          <Tile
            label="Headcount"
            value={headcount.employed ?? '—'}
            sub={`${headcount.total_on_file ?? 0} on file`}
            icon="solar:users-group-rounded-broken"
            variant="primary"
            href={employeeLink({ filters })}
          />
          <Tile
            label="Joiners"
            value={movement.joiners ?? '—'}
            sub="In this period"
            icon="solar:user-plus-broken"
            variant="success"
            change={changes.joiners}
            onClick={() => setDetail({
              label: 'Joiners', icon: 'solar:user-plus-broken', variant: 'success',
              caption: `Joined during ${periodLabel}`,
              value: fmtInt(movement.joiners || 0),
              delta: changes.joiners,
              people: movement.joiners_people,
              peopleLabel: 'Who joined',
              capped: movement.joiners_truncated,
              method: 'Counted from the joining date on each employee record, where that '
                + 'date falls inside the period, over the companies and locations in '
                + 'your scope.',
              actions: [
                { label: 'Employee list', href: employeeLink({ filters }), icon: 'solar:users-group-rounded-broken' },
                { label: 'Reporting lines', href: EMPLOYEE_HIERARCHY, icon: 'solar:hierarchy-square-broken' },
              ],
            })}
          />
          <Tile
            label="Leavers"
            value={movement.leavers ?? '—'}
            sub="Departures"
            icon="solar:user-minus-broken"
            variant="danger"
            change={changes.leavers}
            onClick={() => setDetail({
              label: 'Leavers', icon: 'solar:user-minus-broken', variant: 'danger',
              caption: `Left during ${periodLabel}`,
              value: fmtInt(movement.leavers || 0),
              delta: changes.leavers,
              people: movement.leavers_people,
              peopleLabel: 'Who left',
              capped: movement.leavers_truncated,
              method: 'Any of the three departure dates -- resigned, terminated or '
                + 'retired -- falling inside the period. They are recorded in three '
                + 'separate fields, so a count that reads only one of them '
                + 'under-reports.',
              actions: [
                { label: 'Termination approvals', href: TERMINATION_PAGE, icon: 'solar:user-cross-broken' },
                { label: 'Employee list', href: employeeLink({ filters }), icon: 'solar:users-group-rounded-broken' },
              ],
            })}
          />
          <Tile
            label="Net change"
            value={movement.net === undefined
              ? '—'
              : movement.net > 0 ? `+${movement.net}` : movement.net}
            sub={movement.net >= 0 ? 'Growing' : 'Shrinking'}
            icon="solar:transfer-horizontal-broken"
            variant={movement.net >= 0 ? 'info' : 'warning'}
            change={changes.net}
            onClick={() => setDetail({
              label: 'Net change', icon: 'solar:transfer-horizontal-broken',
              variant: movement.net >= 0 ? 'info' : 'warning',
              caption: `Movement during ${periodLabel}`,
              value: movement.net > 0 ? `+${movement.net}` : String(movement.net ?? '—'),
              delta: changes.net,
              stats: [
                { label: 'Joiners', value: fmtInt(movement.joiners || 0) },
                { label: 'Leavers', value: fmtInt(movement.leavers || 0) },
                { label: 'Employed now', value: fmtInt(headcount.employed || 0) },
                { label: 'On file', value: fmtInt(headcount.total_on_file || 0) },
              ],
              segments: [
                { key: 'in', label: 'Joined', value: movement.joiners || 0, color: '#22c55e' },
                { key: 'out', label: 'Left', value: movement.leavers || 0, color: '#ef4444' },
              ],
              segmentsTitle: 'In and out',
              segmentsTotalLabel: 'People moved',
              method: movement.basis
                ? `${movement.basis} This is not a turnover rate: a rate needs an `
                  + 'average headcount over the period, and the employee table keeps '
                  + 'no headcount history to average. The headcount chart below '
                  + 'reconstructs one, and reports its run-rate there.'
                : '',
              actions: [
                { label: 'Employee list', href: employeeLink({ filters }), icon: 'solar:users-group-rounded-broken' },
              ],
            })}
          />
        </Group>

        <Group
          icon="solar:clock-circle-broken"
          title="Attendance in the period"
          hint={quality.coverage_is_low ? 'largely unrecorded' : `${percent(quality.coverage)} recorded`}
          boundary={(children) => (
            <WidgetBoundary
              bare
              minHeight={92}
              status={attendance.status === 'loading' && attendanceData ? 'ready' : attendance.status}
              error={attendance.error}
              onRetry={attendance.refetch}>
              {children}
            </WidgetBoundary>
          )}>
          <Tile
            label="Attendance"
            value={quality.coverage_is_low ? 'Low data' : percent(totals.rate)}
            sub={
              totals.rate === null || totals.rate === undefined
                ? 'No working days owed'
                : `${totals.credited_days}/${totals.working_days} owed`
            }
            icon="solar:clock-circle-broken"
            variant={quality.coverage_is_low ? 'secondary' : rateVariant(totals.rate)}
            change={quality.coverage_is_low ? null : changes.rate}
            onClick={() => setDetail({
              label: 'Attendance rate', icon: 'solar:clock-circle-broken',
              variant: quality.coverage_is_low ? 'secondary' : rateVariant(totals.rate),
              caption: periodLabel,
              value: percent(totals.rate),
              delta: quality.coverage_is_low ? null : changes.rate,
              warning: quality.coverage_is_low
                ? `Only ${percent(quality.coverage)} of owed days have a record, so this `
                  + 'rate describes the attendance sync rather than the workforce. '
                  + 'Treat every attendance figure on this page with the same caveat.'
                : null,
              stats: [
                { label: 'Credited days', value: fmtInt(totals.credited_days || 0),
                  hint: 'Present, late, half day, leave and exchanged leave' },
                { label: 'Owed days', value: fmtInt(totals.working_days || 0),
                  hint: 'Days that were neither a holiday nor a weekly off, on which a shift was scheduled, and which have already happened' },
                { label: 'Coverage', value: percent(quality.coverage) },
                { label: 'People', value: fmtInt(totals.employees || 0) },
              ],
              segments: daySegments,
              segmentsTitle: 'How the days went',
              segmentsTotalLabel: 'Owed days',
              method: 'Sum of credited days over sum of owed days across the whole '
                + 'population -- not the mean of everybody’s percentages, which '
                + 'would let a part-timer with four owed days pull the average as '
                + 'hard as someone with twenty-two.',
              actions: [
                { label: 'Attendance records', href: attendanceLink({ filters }), icon: 'solar:clipboard-list-broken' },
                { label: 'Record attendance', href: RECORD_PAGE, icon: 'solar:pen-new-square-broken' },
              ],
            })}
          />
          <Tile
            label="Absent"
            value={totals.absent ?? '—'}
            sub="Recorded"
            icon="solar:user-cross-broken"
            variant="danger"
            // Scope and status travel with the link, so the register opens on
            // the absences rather than on everything. The PERIOD cannot: the
            // register takes a `date`, not a range, so it lands on today --
            // which is why the caption says "recorded absences" and the modal,
            // not this tile, is where the period figure is explained.
            href={attendanceLink({ filters, status: 'absent' })}
            change={changes.absent}
          />
          <Tile
            label="Late"
            value={totals.late ?? '—'}
            sub={`${totals.half_day ?? 0} half days`}
            icon="solar:alarm-broken"
            variant="warning"
            change={changes.late}
            onClick={() => setDetail({
              label: 'Late arrivals', icon: 'solar:alarm-broken', variant: 'warning',
              caption: periodLabel,
              value: fmtInt(totals.late || 0),
              delta: changes.late,
              stats: [
                { label: 'Late days', value: fmtInt(totals.late || 0) },
                { label: 'Half days', value: fmtInt(totals.half_day || 0) },
                { label: 'On time', value: fmtInt(totals.present || 0) },
                { label: 'Share of owed', value: totals.working_days
                  ? `${((totals.late / totals.working_days) * 100).toFixed(1)}%` : '—' },
              ],
              segments: daySegments,
              segmentsTitle: 'How the days went',
              segmentsTotalLabel: 'Owed days',
              method: 'A late day still counts as attendance: it is credited in the '
                + 'rate above and shown separately here, because punctuality and '
                + 'presence are different problems with different remedies.',
              actions: [
                { label: 'Late days', href: attendanceLink({ filters, status: 'late' }), icon: 'solar:clipboard-list-broken' },
                { label: 'Regularizations', href: REGULARIZATION_PAGE, icon: 'solar:pen-new-square-broken' },
              ],
            })}
          />
          <Tile
            label="Coverage"
            value={percent(quality.coverage)}
            sub={`${fmtInt(quality.unrecorded_days || 0)} unrecorded`}
            icon="solar:database-broken"
            variant={quality.coverage_is_low ? 'danger' : 'info'}
            change={changes.coverage}
            onClick={() => setDetail({
              label: 'Recording coverage', icon: 'solar:database-broken',
              variant: quality.coverage_is_low ? 'danger' : 'info',
              caption: `${periodLabel} — how much of it was actually recorded`,
              value: percent(quality.coverage),
              delta: changes.coverage,
              warning: quality.coverage_is_low
                ? 'Below 80%. Every attendance figure on this page is a statement '
                  + 'about the sync until this is fixed.'
                : null,
              stats: [
                { label: 'Owed days', value: fmtInt(totals.working_days || 0) },
                { label: 'Unrecorded', value: fmtInt(quality.unrecorded_days || 0) },
                { label: 'No schedule', value: fmtInt(quality.employees_without_schedule || 0),
                  hint: 'Employees with no work schedule owe no attendance at all' },
                { label: 'Unscheduled days', value: fmtInt(quality.unscheduled_days || 0) },
              ],
              method: 'Owed days that have any attendance row at all, over owed days. '
                + 'An unrecorded day is a gap, not an absence -- absence is a recorded '
                + 'judgement, and folding the two together turns an unsynced morning '
                + 'into a hundred no-shows.',
              actions: [
                { label: 'Record attendance', href: RECORD_PAGE, icon: 'solar:pen-new-square-broken' },
                { label: 'Work schedules', href: SCHEDULE_PAGE, icon: 'solar:calendar-mark-broken' },
              ],
            })}
          />
        </Group>

        <Group
          icon="solar:sun-2-broken"
          title="Today"
          hint={leaveData?.as_of || ''}
          boundary={(children) => (
            <WidgetBoundary
              bare
              minHeight={92}
              status={leave.status === 'loading' && leaveData ? 'ready' : leave.status}
              error={leave.error}
              onRetry={leave.refetch}>
              {children}
            </WidgetBoundary>
          )}>
          <Tile
            label="Not in today"
            value={leaveData?.out_today ?? '—'}
            sub="Leave, applied, absent"
            icon="solar:users-group-rounded-broken"
            variant="warning"
            onClick={() => setDetail({
              label: 'Not in today', icon: 'solar:users-group-rounded-broken', variant: 'warning',
              caption: leaveData?.as_of ? `As at ${leaveData.as_of}` : 'As at today',
              value: fmtInt(leaveData?.out_today || 0),
              stats: [
                { label: 'On approved leave', value: fmtInt(leaveData?.on_leave_today || 0) },
                { label: 'Applied, undecided', value: fmtInt(
                  (leaveData?.pending_people || []).filter((row) => row.is_out_today).length) },
                { label: 'Marked absent', value: fmtInt(leaveData?.absent_today_count || 0) },
                { label: 'Back this week', value: fmtInt(leaveData?.starting_within_7_days || 0),
                  hint: 'Approved leave starting within seven days' },
              ],
              segments: [
                { key: 'leave', label: 'On leave', value: leaveData?.on_leave_today || 0, color: STATUS_COLORS.on_leave },
                { key: 'applied', label: 'Applied', value: (leaveData?.pending_people || [])
                  .filter((row) => row.is_out_today).length, color: STATUS_COLORS.late },
                { key: 'absent', label: 'Absent', value: leaveData?.absent_today_count || 0, color: STATUS_COLORS.absent },
              ],
              segmentsTitle: 'Why they are out',
              segmentsTotalLabel: 'People out',
              method: 'Approved leave overlapping today, plus applications covering '
                + 'today that nobody has decided yet, plus attendance records dated '
                + 'today with a status of absent. The full list, with approve and '
                + 'reject on the rows waiting for you, is in "Not in today" below.',
              actions: [
                { label: 'Leave management', href: LEAVE_PAGE, icon: 'solar:suitcase-tag-broken' },
                { label: "Today's register", href: attendanceLink({ filters, date: leaveData?.as_of }), icon: 'solar:clipboard-list-broken' },
              ],
            })}
          />
          <Tile
            label="On leave"
            value={leaveData?.on_leave_today ?? '—'}
            sub={leaveData
              ? `${leaveData.starting_within_7_days} start this week`
              : 'On approved leave'}
            icon="solar:suitcase-tag-broken"
            variant="info"
            href={LEAVE_PAGE}
          />
          <Tile
            label="Awaiting you"
            value={leaveData?.pending_actionable ?? '—'}
            sub={`of ${leaveData?.pending_requests ?? 0} pending`}
            icon="solar:hand-stars-broken"
            variant={leaveData?.pending_actionable ? 'primary' : 'secondary'}
            onClick={() => setDetail({
              label: 'Leave awaiting a decision', icon: 'solar:hand-stars-broken',
              variant: leaveData?.pending_actionable ? 'primary' : 'secondary',
              caption: 'Requests you can decide, and the module total',
              value: fmtInt(leaveData?.pending_actionable || 0),
              stats: [
                { label: 'Yours to decide', value: fmtInt(leaveData?.pending_actionable || 0) },
                { label: 'Pending in total', value: fmtInt(leaveData?.pending_requests || 0),
                  hint: 'Includes requests waiting on somebody else' },
                { label: 'Listed below', value: fmtInt(leaveData?.pending_showing || 0),
                  hint: 'Applications covering the next 30 days' },
              ],
              method: 'Whether a request is yours to decide is answered by the leave '
                + 'module itself, per request, using the same rule the Approval '
                + 'Center uses. The dashboard offers the buttons; the decision is '
                + 'still made and re-authorised where the record lives.',
              actions: [
                { label: 'Leave management', href: LEAVE_PAGE, icon: 'solar:suitcase-tag-broken' },
              ],
            })}
          />
          <Tile
            label="Absent today"
            value={leaveData?.absent_today_count ?? '—'}
            sub="Recorded today"
            icon="solar:user-cross-broken"
            variant={leaveData?.absent_today_count ? 'danger' : 'secondary'}
            onClick={() => setDetail({
              label: 'Absent today', icon: 'solar:user-cross-broken',
              variant: leaveData?.absent_today_count ? 'danger' : 'secondary',
              caption: leaveData?.as_of ? `Recorded on ${leaveData.as_of}` : 'Recorded today',
              value: fmtInt(leaveData?.absent_today_count || 0),
              people: leaveData?.absent_today,
              peopleLabel: 'Marked absent',
              method: 'Attendance records dated today with a status of absent. An owed '
                + 'day with no record at all is a sync gap rather than an absence, and '
                + 'is counted under Coverage instead.',
              actions: [
                { label: "Today's absences", href: attendanceLink({ filters, status: 'absent', date: leaveData?.as_of }), icon: 'solar:clipboard-list-broken' },
                { label: 'Regularizations', href: REGULARIZATION_PAGE, icon: 'solar:pen-new-square-broken' },
              ],
            })}
          />
        </Group>
      </Row>

      <KpiDetailModal spec={detail} onHide={() => setDetail(null)} />
    </>
  )
}

export default KpiRail
