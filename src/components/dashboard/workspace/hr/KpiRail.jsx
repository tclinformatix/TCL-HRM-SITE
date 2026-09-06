'use client'

import { useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import StatTile from '@/components/dashboard/StatTile'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import DeltaBadge from './DeltaBadge'
import { delta } from './hrAnalytics'

/**
 * The eight numbers the page opens on, each against the same number last period.
 *
 * ## Two boundaries, not one
 *
 * Workforce and attendance are separate queries with separate failure modes, so
 * they get separate boundaries. The version this replaces put a single boundary
 * round the whole strip, which meant a slow attendance aggregate blanked the
 * headcount tiles that had already arrived.
 *
 * ## Why the rate can say "Low data"
 *
 * `coverage_is_low` means most of the period was never recorded, and the rate is
 * then a finding about the attendance sync rather than about the workforce.
 * Printing 9.9% in red would report a data-entry problem as a performance
 * catastrophe — so the tile says so, goes grey, and the real figure moves to the
 * caption where it is qualified. Carried over from the page this replaces,
 * because it was the one thing that page got exactly right.
 */
const percent = (rate) => (rate === null || rate === undefined ? 'N/A' : `${rate.toFixed(1)}%`)

const rateVariant = (rate) => {
  if (rate === null || rate === undefined) return 'secondary'
  if (rate >= 95) return 'success'
  if (rate >= 85) return 'warning'
  return 'danger'
}

const Tile = ({ children, ...props }) => (
  <Col xs={6} md={4} xl={3} xxl>
    <StatTile compact {...props} />
    {children}
  </Col>
)

/**
 * A tile whose caption leads with the change.
 *
 * The delta goes INSIDE `sub` rather than floating over the tile. Positioned
 * absolutely it overlapped the caption it was meant to sit beside — "Recorded
 * absences" arrived on screen as "Recorded absen…" with a badge on top of it —
 * and the caption is the part that says what the number counts.
 *
 * Change first, caption second: the delta is the shorter and the more scannable
 * of the two, and it is the half that survives when the tile is narrow.
 */
const WithDelta = ({ change, sub, ...props }) => (
  <Col xs={6} md={4} xl={3} xxl>
    <StatTile
      compact
      {...props}
      sub={
        <span className="d-flex align-items-center gap-1" style={{ minWidth: 0 }}>
          <DeltaBadge delta={change} className="flex-shrink-0" />
          <span className="text-truncate">{sub}</span>
        </span>
      }
    />
  </Col>
)

const KpiRail = ({ workforce, attendance, leave, comparison }) => {
  // `useLastGood` keeps the previous answer on screen while a filter change
  // refetches, so changing the period repaints rather than blanking.
  const { value: workforceData } = useLastGood(workforce.data)
  const { value: attendanceData } = useLastGood(attendance.data)
  const { value: leaveData } = useLastGood(leave.data)

  const headcount = workforceData?.headcount || {}
  const movement = workforceData?.movement || {}
  const totals = attendanceData?.totals || {}
  const quality = attendanceData?.data_quality || {}

  const changes = useMemo(() => {
    const previousWorkforce = comparison?.workforce
    const previousAttendance = comparison?.attendance
    return {
      // Headcount is an as-at figure, and the previous window's `employed` is
      // "how many are employed NOW" asked with a different date filter — the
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
    }
  }, [comparison, movement, totals])

  return (
    <Row className="g-2 mb-3">
      <Col xs={12} xxl={6}>
        <Card className="h-100 mb-0">
          <CardBody className="p-2">
            <WidgetBoundary
              bare
              minHeight={92}
              status={workforce.status === 'loading' && workforceData ? 'ready' : workforce.status}
              error={workforce.error}
              onRetry={workforce.refetch}>
              <Row className="g-2">
                <Tile
                  label="Headcount"
                  value={headcount.employed ?? '—'}
                  sub={`${headcount.total_on_file ?? 0} on file`}
                  icon="solar:users-group-rounded-broken"
                  variant="primary"
                  href="/employees"
                />
                <WithDelta
                  label="Joiners"
                  value={movement.joiners ?? '—'}
                  sub="In this period"
                  icon="solar:user-plus-broken"
                  variant="success"
                  change={changes.joiners}
                />
                <WithDelta
                  label="Leavers"
                  value={movement.leavers ?? '—'}
                  sub="Resigned, terminated or retired"
                  icon="solar:user-minus-broken"
                  variant="danger"
                  change={changes.leavers}
                />
                <WithDelta
                  label="Net change"
                  value={movement.net === undefined
                    ? '—'
                    : movement.net > 0 ? `+${movement.net}` : movement.net}
                  sub={movement.net >= 0 ? 'Growing' : 'Shrinking'}
                  icon="solar:transfer-horizontal-broken"
                  variant={movement.net >= 0 ? 'info' : 'warning'}
                  change={changes.net}
                />
              </Row>
            </WidgetBoundary>
          </CardBody>
        </Card>
      </Col>

      <Col xs={12} xxl={6}>
        <Card className="h-100 mb-0">
          <CardBody className="p-2">
            <WidgetBoundary
              bare
              minHeight={92}
              status={attendance.status === 'loading' && attendanceData ? 'ready' : attendance.status}
              error={attendance.error}
              onRetry={attendance.refetch}>
              <Row className="g-2">
                <WithDelta
                  label="Attendance"
                  value={quality.coverage_is_low ? 'Low data' : percent(totals.rate)}
                  sub={
                    totals.rate === null || totals.rate === undefined
                      ? 'No working days owed'
                      : quality.coverage_is_low
                        ? `${percent(totals.rate)} over ${percent(quality.coverage)} of owed days`
                        : `${totals.credited_days} of ${totals.working_days} owed days`
                  }
                  icon="solar:clock-circle-broken"
                  variant={quality.coverage_is_low ? 'secondary' : rateVariant(totals.rate)}
                  change={quality.coverage_is_low ? null : changes.rate}
                />
                <WithDelta
                  label="Absent"
                  value={totals.absent ?? '—'}
                  sub="Recorded absences"
                  icon="solar:user-cross-broken"
                  variant="danger"
                  href="/attendance/attendance-records"
                  change={changes.absent}
                />
                <WithDelta
                  label="Late"
                  value={totals.late ?? '—'}
                  sub={`${totals.half_day ?? 0} half days`}
                  icon="solar:alarm-broken"
                  variant="warning"
                  change={changes.late}
                />
                <Tile
                  label="Off today"
                  value={leaveData?.on_leave_today ?? '—'}
                  sub={leaveData
                    ? `${leaveData.starting_within_7_days} start this week`
                    : 'On approved leave'}
                  icon="solar:suitcase-tag-broken"
                  variant="info"
                  href="/leave-management/employee-leave-management"
                />
              </Row>
            </WidgetBoundary>
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default KpiRail
