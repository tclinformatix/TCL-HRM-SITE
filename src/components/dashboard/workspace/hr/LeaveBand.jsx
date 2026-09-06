'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatusDonut from '@/components/dashboard/StatusDonut'
import { fmtInt, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'

/**
 * Leave: what it is being taken for, where it lands, and who is back when.
 *
 * `hr.leave_summary` has always returned `by_type` and `by_department` and the
 * page this replaces rendered neither — it drew the name list and threw both
 * distributions away. They are the half of the payload that answers "why", and
 * they cost nothing extra to show because they are already on the wire.
 *
 * The counts here are of people on approved leave RIGHT NOW, computed by
 * overlap rather than containment: the endpoint this replaces asked for leave
 * whose start and end both fell inside the window, so anybody already away when
 * it opened was reported as being at work.
 */

const TYPE_COLORS = ['#0ea5e9', '#6366f1', '#22c55e', '#f59e0b', '#8b5cf6', '#14b8a6', '#ef4444', '#94a3b8']

const asRows = (mapping) =>
  Object.entries(mapping || {})
    .map(([key, value]) => ({ label: key, value }))
    .sort((a, b) => b.value - a.value)

const LeaveBand = ({ leave, filters, widget }) => {
  const { value: data } = useLastGood(leave.data)
  const donutHeight = useChartHeight(230, { narrow: 195, floor: 180 })
  const barHeight = useChartHeight(230, { narrow: 195, floor: 180 })

  const byType = useMemo(() => asRows(data?.by_type), [data])
  const byDepartment = useMemo(() => asRows(data?.by_department), [data])
  const people = data?.people || []

  const status = leave.status === 'loading' && data ? 'ready' : leave.status

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom flex-wrap">
          <IconifyIcon icon="solar:suitcase-tag-broken" className="text-info fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>Who is off</span>
          {data && <Badge bg="info">{data.on_leave_today} today</Badge>}
          {data?.pending_requests > 0 && (
            <Link href="/leave-management/employee-leave-management"
                  className="text-decoration-none">
              <Badge bg="warning-subtle" text="warning-emphasis">
                {data.pending_requests} awaiting a decision
              </Badge>
            </Link>
          )}
          {data?.starting_within_7_days > 0 && (
            <Badge bg="secondary-subtle" text="secondary-emphasis">
              {data.starting_within_7_days} start this week
            </Badge>
          )}
          <div className="ms-auto">
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={200}
          status={status}
          error={leave.error}
          isEmpty={status === 'ready' && !people.length && !byType.length}
          emptyMessage="Everyone is in"
          emptyHint="People currently on approved leave appear here, with what they are taking and where."
          onRetry={leave.refetch}>
          <Row className="g-0">
            <Col xs={12} md={4} className="border-end p-2">
              <div className="text-muted px-2 pb-1" style={{ fontSize: '0.7rem' }}>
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
                legendShowsValues
                emptyText="Nobody is on leave."
              />
            </Col>

            <Col xs={12} md={4} className="border-end p-2">
              <div className="text-muted px-2 pb-1" style={{ fontSize: '0.7rem' }}>
                Where the gaps are
              </div>
              <RankedBarChart
                bare
                title=""
                data={byDepartment.slice(0, 8)}
                color="#0ea5e9"
                height={barHeight}
                valueFormatter={fmtInt}
                labelFormatter={fmtInt}
                emptyText="No department is short-handed."
              />
            </Col>

            <Col xs={12} md={4}>
              <div className="text-muted px-3 pt-2 pb-1" style={{ fontSize: '0.7rem' }}>
                Back soonest first
              </div>
              <div style={{ maxHeight: 250, overflowY: 'auto' }}>
                {people.slice(0, 15).map((person) => (
                  <div key={person.employee_id}
                       className="d-flex align-items-center gap-2 px-3 py-1 border-bottom">
                    <div className="min-w-0 flex-grow-1">
                      <div className="fw-semibold text-truncate" style={{ fontSize: '0.78rem' }}>
                        {person.name}
                      </div>
                      <div className="text-muted text-truncate" style={{ fontSize: '0.68rem' }}>
                        {[person.department, person.leave_type].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <span className="text-muted flex-shrink-0" style={{ fontSize: '0.68rem' }}>
                      back {person.returns_on}
                    </span>
                  </div>
                ))}
                {people.length > 15 && (
                  <div className="px-3 py-2 text-center">
                    <Link href="/leave-management/employee-leave-management" className="small">
                      See all {people.length}
                    </Link>
                  </div>
                )}
              </div>
            </Col>
          </Row>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default LeaveBand
