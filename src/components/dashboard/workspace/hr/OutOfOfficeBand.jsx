'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import IconActionButton from '@/components/ui/buttons/IconActionButton'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatusDonut from '@/components/dashboard/StatusDonut'
import { fmtInt, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import ApprovalDecisionModal from '../ApprovalDecisionModal'
import useInlineApproval from '../useInlineApproval'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { STATUS_COLORS, TYPE_COLORS } from './attendanceVisuals'
import { safeHref } from '@/utils/safeNavigation'

/**
 * Not in today: who is away, why, and what you can do about it from here.
 *
 * ## The three reasons somebody is not at work
 *
 * The panel this replaces was called "Who is off" and listed exactly one of
 * them: people on APPROVED leave. That is a third of the answer. Somebody who
 * has APPLIED for leave and is waiting on an approver is equally not coming in
 * -- and when the approver is the person reading this page, the reason they are
 * not coming in is that nobody has decided yet. Somebody marked ABSENT this
 * morning is not coming in either, and the page said nothing about them at all.
 *
 * So the list has three tabs, each with its count in the strip, and the tab
 * with work in it opens first: if anything is waiting on you, you land on
 * Applied rather than having to find it.
 *
 * ## Deciding from the list, not beside it
 *
 * A pending row carries the leave module's own approve and reject endpoints when
 * -- and only when -- the backend has established the reader can act on it right
 * now, through `LeaveRequestApproval._can_user_act_now()`. Those rows get the
 * buttons. Every other row gets a link to the application, because the honest
 * answer for a request that is not yours is "here it is", not a button that
 * 403s.
 *
 * The decision itself is `useInlineApproval`, shared with the Approval Center,
 * so both places confirm the same way, post to the same module endpoints, hide
 * the decided row immediately, and refresh in the background rather than
 * dropping the page's caches and rebuilding the section.
 *
 * ## The two charts stay
 *
 * `by_type` and `by_department` answer "why" and "where", they were already on
 * the wire, and they cost a fifth of a row here rather than a third of the page.
 * They describe the approved-leave population, which is what they have always
 * described -- said in the caption, because a distribution sitting beside a
 * three-tab list will otherwise be read as describing whichever tab is open.
 */

const LEAVE_PAGE = '/leave-management/employee-leave-management'
const ATTENDANCE_PAGE = '/attendance/record-attendance'

/** One decidable row's identity, for optimistic hiding. */
const rowKey = (row) => (row?.record_id ? `leave-${row.record_id}` : '')

const asRows = (mapping) =>
  Object.entries(mapping || {})
    .map(([key, value]) => ({ label: key, value }))
    .sort((a, b) => b.value - a.value)

const STATUS_STYLE = {
  Approved: { bg: 'info-subtle', text: 'info-emphasis' },
  Pending: { bg: 'warning-subtle', text: 'warning-emphasis' },
  Absent: { bg: 'danger-subtle', text: 'danger-emphasis' },
}

const PersonRow = ({ row, kind, decision, allowActions }) => {
  const canDecide = allowActions && kind === 'pending' && row.can_act
  const busy = decision.busyVerb(row)
  const style = STATUS_STYLE[kind === 'absent' ? 'Absent' : row.status] || STATUS_STYLE.Approved

  return (
    // `flex-nowrap` at every width, and the reason is that half-wrapping is
    // worse than either. On a phone this row wrapped only when the subtitle was
    // long enough to push the buttons over, so one row in five was two lines
    // tall with its actions floating under it and the rest were not -- a list
    // that looks broken rather than dense. The name block carries `min-w-0` and
    // `text-truncate`, so refusing to wrap costs a few characters of a
    // department name and nothing else; the dates, which are the widest part,
    // are already hidden below `sm`.
    <div className="d-flex align-items-center gap-2 gap-sm-3 px-3 py-2 border-bottom flex-nowrap">
      <div className="min-w-0 flex-grow-1">
        <div className="fw-semibold text-truncate" style={{ fontSize: '0.8rem' }}
             title={`${row.name} · ${row.employee_id}`}>
          {row.name}
        </div>
        <div className="text-muted text-truncate" style={{ fontSize: '0.68rem' }}>
          {[row.department, row.designation, row.leave_type].filter(Boolean).join(' · ')}
        </div>
      </div>

      <div className="text-end flex-shrink-0 d-none d-sm-block" style={{ fontSize: '0.68rem' }}>
        {kind === 'absent' ? (
          <span className="text-muted">no record of leave</span>
        ) : (
          <>
            <div className="text-body-secondary text-nowrap">{row.from} → {row.to}</div>
            <div className="text-muted text-nowrap">
              {row.days} day{row.days === 1 ? '' : 's'}
              {kind === 'leave' && row.returns_on ? ` · back ${row.returns_on}` : ''}
              {kind === 'pending' && row.starts_in_days > 0
                ? ` · starts in ${row.starts_in_days}d`
                : ''}
              {kind === 'pending' && row.is_out_today ? ' · out today' : ''}
            </div>
          </>
        )}
      </div>

      {/* Hidden on the narrowest phones, where it is pure repetition: the tab
          strip directly above already says whether you are looking at leave,
          applications or absences, and the ~68px it costs is the difference
          between "Farhan Ishrak T..." and the person's whole name. It comes back
          from `sm`, where a mixed list is easier to misread. */}
      <Badge bg={style.bg} text={style.text} className="flex-shrink-0 d-none d-sm-inline-block"
             style={{ fontSize: '0.64rem' }}>
        {kind === 'absent' ? 'Absent' : row.status}
      </Badge>

      <div className="d-flex align-items-center gap-1 flex-shrink-0">
        <IconActionButton
          as={Link}
          href={safeHref(row.deep_link || (kind === 'absent' ? ATTENDANCE_PAGE : LEAVE_PAGE))}
          icon="solar:arrow-right-up-broken"
          variant="soft-secondary"
          label={kind === 'absent' ? 'Open attendance records' : 'Open this leave application'}
        />
        {canDecide && (
          <>
            <IconActionButton
              variant="soft-danger"
              icon="solar:close-circle-broken"
              label="Reject"
              hint="Sends the request back to whoever raised it"
              loading={busy === 'reject'}
              disabled={Boolean(busy)}
              onClick={() => decision.open(row, 'reject')}
            />
            <IconActionButton
              variant="soft-success"
              icon="solar:check-circle-broken"
              label="Approve"
              hint="Passes it to the next approver, or completes it"
              loading={busy === 'approve'}
              disabled={Boolean(busy)}
              onClick={() => decision.open(row, 'approve')}
            />
          </>
        )}
        {allowActions && kind === 'pending' && !row.can_act && (
          <span className="text-muted d-none d-md-inline" style={{ fontSize: '0.64rem' }}>
            not yours
          </span>
        )}
      </div>
    </div>
  )
}

const TabButton = ({ active, icon, label, count, variant, onClick }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`btn btn-sm d-inline-flex align-items-center gap-1 ${
      active ? `btn-${variant}` : `btn-outline-${variant}`
    }`}
    style={{ fontSize: '0.72rem' }}>
    <IconifyIcon icon={icon} style={{ width: 13, height: 13 }} />
    {label}
    <span className="fw-bold">{count}</span>
  </button>
)

const OutOfOfficeBand = ({ leave, filters, widget, allowActions = true }) => {
  const { value: data } = useLastGood(leave.data)
  const donutHeight = useChartHeight(200, { narrow: 175, floor: 165 })
  const barHeight = useChartHeight(200, { narrow: 175, floor: 165 })

  const decision = useInlineApproval({
    keyOf: rowKey,
    // The approval center's badge and this panel's own counts both move when a
    // leave request is decided, so both are refreshed -- in the background, with
    // their current values still on screen.
    revalidate: ['approvals', '/api/dashboard/hr/leave/'],
  })

  const onLeave = data?.people || []
  const absent = data?.absent_today || []
  const pending = useMemo(
    () => (data?.pending_people || []).filter((row) => !decision.isDecided(row)),
    [data, decision],
  )

  // Requests you can act on outrank everything else on this panel, so the tab
  // holding them opens first. Only until the reader chooses, though: `touched`
  // stops the panel yanking the tab back every time the poll returns.
  const [tab, setTab] = useState(null)
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    if (touched || tab !== null) return
    if (!data) return
    const actionable = pending.some((row) => row.can_act)
    setTab(actionable ? 'pending' : onLeave.length ? 'leave' : pending.length ? 'pending' : 'absent')
  }, [data, touched, tab, pending, onLeave.length])

  const active = tab || 'leave'
  const rows = active === 'pending' ? pending : active === 'absent' ? absent : onLeave

  const byType = useMemo(() => asRows(data?.by_type), [data])
  const byDepartment = useMemo(() => asRows(data?.by_department), [data])

  const status = leave.status === 'loading' && data ? 'ready' : leave.status
  const actionable = pending.filter((row) => row.can_act).length

  const choose = (key) => {
    setTouched(true)
    setTab(key)
  }

  return (
    <Row className="g-3 mb-3">
      <Col xs={12} xl={7}>
        <Card className="h-100 mb-0">
          <CardBody className="p-0 d-flex flex-column">
            <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom flex-wrap">
              <IconifyIcon icon="solar:users-group-rounded-broken" className="text-warning fs-18" />
              <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>Not in today</span>
              {data && (
                <Badge bg="warning-subtle" text="warning-emphasis">
                  {data.out_today} out
                </Badge>
              )}
              {actionable > 0 && (
                <Badge bg="primary">{actionable} awaiting you</Badge>
              )}
              <div className="ms-auto">
                <WidgetExports widget={widget} filters={filters} />
              </div>
            </div>

            <div className="d-flex flex-wrap gap-1 px-3 py-2 border-bottom">
              <TabButton
                active={active === 'leave'}
                icon="solar:suitcase-tag-broken"
                label="On leave"
                count={data?.on_leave_today ?? 0}
                variant="info"
                onClick={() => choose('leave')}
              />
              <TabButton
                active={active === 'pending'}
                icon="solar:hand-stars-broken"
                label="Applied"
                count={pending.length}
                variant="warning"
                onClick={() => choose('pending')}
              />
              <TabButton
                active={active === 'absent'}
                icon="solar:user-cross-broken"
                label="Absent"
                count={data?.absent_today_count ?? 0}
                variant="danger"
                onClick={() => choose('absent')}
              />
              {active === 'pending' && (
                <span className="text-muted align-self-center ms-1 d-none d-md-inline"
                      style={{ fontSize: '0.66rem' }}>
                  applications covering the next 30 days
                </span>
              )}
            </div>

            <WidgetBoundary
              bare
              minHeight={220}
              status={status}
              error={leave.error}
              isEmpty={status === 'ready' && !rows.length}
              emptyMessage={
                active === 'pending' ? 'Nothing waiting'
                  : active === 'absent' ? 'Nobody marked absent'
                    : 'Everyone is in'
              }
              emptyHint={
                active === 'pending'
                  ? 'Leave applications covering the next 30 days appear here, with approve and reject on the ones it is your turn to decide.'
                  : active === 'absent'
                    ? 'Attendance records dated today with a status of absent appear here.'
                    : 'People currently on approved leave appear here, soonest back first.'
              }
              onRetry={leave.refetch}>
              <div className="flex-grow-1" style={{ maxHeight: 330, overflowY: 'auto' }}>
                {rows.map((row) => (
                  <PersonRow
                    key={`${active}-${row.record_id || row.employee_id}`}
                    row={row}
                    kind={active}
                    decision={decision}
                    allowActions={allowActions}
                  />
                ))}
                {active === 'leave' && data?.on_leave_today > onLeave.length && (
                  <div className="px-3 py-2 text-center">
                    <Link href={LEAVE_PAGE} className="small">
                      See all {data.on_leave_today}
                    </Link>
                  </div>
                )}
                {active === 'pending' && data?.pending_requests > pending.length && (
                  <div className="px-3 py-2 text-muted" style={{ fontSize: '0.68rem' }}>
                    {data.pending_requests} pending in total, including requests
                    outside the next 30 days and those waiting on somebody else.
                    {' '}
                    <Link href={LEAVE_PAGE}>Open leave management</Link>.
                  </div>
                )}
              </div>
            </WidgetBoundary>
          </CardBody>
        </Card>
      </Col>

      <Col xs={12} xl={5}>
        <Card className="h-100 mb-0">
          <CardBody className="p-0 d-flex flex-column">
            <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
              <IconifyIcon icon="solar:pie-chart-2-broken" className="text-info fs-18" />
              <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>Why, and where</span>
              <span className="text-muted d-none d-lg-inline ms-auto" style={{ fontSize: '0.66rem' }}>
                approved leave only
              </span>
            </div>
            <WidgetBoundary
              bare
              minHeight={200}
              status={status}
              error={leave.error}
              isEmpty={status === 'ready' && !byType.length}
              emptyMessage="Nobody is on leave"
              emptyHint="What people are taking, and which departments are short-handed, appear here."
              onRetry={leave.refetch}>
              <Row className="g-0 flex-grow-1">
                <Col xs={12} md={6} className="border-end p-2">
                  <div className="text-muted px-2 pb-1" style={{ fontSize: '0.68rem' }}>
                    What they are taking
                  </div>
                  <StatusDonut
                    bare
                    title=""
                    data={byType.map((row, index) => ({
                      label: row.label,
                      value: row.value,
                      color: TYPE_COLORS[index % TYPE_COLORS.length],
                    }))}
                    totalLabel="Away"
                    height={donutHeight}
                    valueFormatter={fmtInt}
                    showDataLabels={false}
                    legendShowsValues
                    emptyText="Nobody is on leave."
                  />
                </Col>
                <Col xs={12} md={6} className="p-2">
                  <div className="text-muted px-2 pb-1" style={{ fontSize: '0.68rem' }}>
                    Where the gaps are
                  </div>
                  <RankedBarChart
                    bare
                    title=""
                    data={byDepartment.slice(0, 6)}
                    color={STATUS_COLORS.on_leave}
                    height={barHeight}
                    valueFormatter={fmtInt}
                    labelFormatter={fmtInt}
                    emptyText="No department is short-handed."
                  />
                </Col>
              </Row>
            </WidgetBoundary>
          </CardBody>
        </Card>
      </Col>

      <ApprovalDecisionModal
        decision={decision}
        nameOf={(row) => (row ? `${row.name} — ${row.leave_type} (${row.from} → ${row.to})` : '')}
      />
    </Row>
  )
}

export default OutOfOfficeBand
