'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import GaugeCard from '@/components/dashboard/GaugeCard'
import TrendChart from '@/components/dashboard/TrendChart'
import RateBar from '@/components/dashboard/RateBar'
import StatusDonut from '@/components/dashboard/StatusDonut'
import { fmtInt } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'

/**
 * My leave — what is left, where it went, and what is booked.
 *
 * The tile this grew out of showed one number and, for anyone with no balance
 * row, quietly showed the company's annual entitlement under the same label.
 * The backend now says which of the two it is sending (`basis`), and this
 * section says so on screen rather than presenting an entitlement as a balance.
 *
 * A dial per policy rather than one combined figure: leave types are not
 * fungible — sick days are not holiday — and summing them into a single "days
 * left" is how somebody books a week off against a balance they do not have.
 */

const POLICY_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6', '#ec4899', '#14b8a6']

const STATUS_COLORS = {
  Approved: '#10b981',
  Pending: '#f59e0b',
  Rejected: '#ef4444',
  Cancelled: '#94a3b8',
}

const UpcomingRow = ({ row }) => (
  <div className="d-flex align-items-center gap-3 px-3 py-2 border-top">
    <div
      className="text-center flex-shrink-0 rounded-3 px-2 py-1"
      style={{ background: 'rgba(var(--bs-primary-rgb), 0.08)', minWidth: 52 }}>
      <div className="fw-bold text-primary" style={{ fontSize: '0.95rem', lineHeight: 1.1 }}>
        {row.from.slice(8)}
      </div>
      <div className="text-muted text-uppercase" style={{ fontSize: '0.58rem' }}>
        {new Date(row.from).toLocaleDateString(undefined, { month: 'short' })}
      </div>
    </div>
    <div className="min-w-0 flex-grow-1">
      <div className="fw-semibold text-truncate" style={{ fontSize: '0.8rem' }}>
        {row.leave_type}
      </div>
      <div className="text-muted text-truncate" style={{ fontSize: '0.7rem' }}>
        {row.from} → {row.to} · {row.days} day{row.days === 1 ? '' : 's'}
        {row.starts_in_days > 0 ? ` · in ${row.starts_in_days} day${row.starts_in_days === 1 ? '' : 's'}` : ''}
      </div>
    </div>
    <Badge
      bg={row.status === 'Approved' ? 'success-subtle' : 'warning-subtle'}
      text={row.status === 'Approved' ? 'success-emphasis' : 'warning-emphasis'}
      className="flex-shrink-0"
      style={{ fontSize: '0.66rem' }}>
      {row.status}
    </Badge>
    <Link href={row.deep_link} className="btn btn-sm btn-outline-secondary flex-shrink-0">
      Open
    </Link>
  </div>
)

const LeaveSection = ({ widget, canApply, onApply }) => {
  const { data, status, error, isRefreshing, refetch } = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/me/leave/',
    refreshSeconds: widget?.refresh_seconds || 300,
    refreshOnFocus: true,
  })

  const balances = data?.balances
  const policies = useMemo(() => balances?.policies || [], [balances])

  const usageTrend = useMemo(() => {
    const rows = data?.usage_by_month || []
    return {
      categories: rows.map((row) => row.month),
      series: [{ name: 'Days taken', data: rows.map((row) => row.days), color: '#6366f1' }],
    }
  }, [data])

  const statusDonut = useMemo(
    () => Object.entries(data?.by_status || {})
      .filter(([, count]) => count > 0)
      .map(([label, count]) => ({
        label, value: count, color: STATUS_COLORS[label] || '#94a3b8',
      })),
    [data],
  )

  const policyMix = useMemo(
    () => (data?.usage_by_policy || []).map((row, index) => ({
      key: row.leave_type,
      label: row.leave_type,
      value: row.days,
      color: POLICY_COLORS[index % POLICY_COLORS.length],
    })),
    [data],
  )

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom flex-wrap">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:suitcase-tag-bold" className="text-info fs-20" />
            <span className="fw-semibold" style={{ fontSize: '0.92rem' }}>My leave</span>
            {balances?.year && (
              <Badge bg="secondary-subtle" text="secondary-emphasis" style={{ fontSize: '0.66rem' }}>
                {balances.year}
              </Badge>
            )}
            {isRefreshing && (
              <span className="spinner-border spinner-border-sm text-muted"
                    style={{ width: 12, height: 12 }} />
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            {canApply && (
              <AppButton variant="soft-info" icon="solar:calendar-add-broken" onClick={onApply}>
                Apply for leave
              </AppButton>
            )}
            <Link href={widget?.drilldown || '/leave-management/my-leave-requests'}
                  className="text-decoration-none" style={{ fontSize: '0.74rem' }}>
              All requests →
            </Link>
          </div>
        </div>

        <div className="p-3">
          <WidgetBoundary bare minHeight={260} status={status} error={error} onRetry={refetch}>
            <>
              {/* Said, not implied. An entitlement is what the company grants in
                  a year; a balance is what is left of it. The old tile labelled
                  both "days remaining". */}
              {balances?.basis === 'entitlement' && (
                <div className="d-flex align-items-start gap-2 px-3 py-2 mb-3 rounded-3 bg-info-subtle text-info-emphasis">
                  <IconifyIcon icon="solar:info-circle-bold" className="fs-16 mt-1 flex-shrink-0" />
                  <div style={{ fontSize: '0.76rem' }}>{balances.note}</div>
                </div>
              )}

              <Row className="g-2 mb-3">
                <Col xs={12} md={4} xl={3}>
                  <GaugeCard
                    label="Days available"
                    value={null}
                    display={String(balances?.total_available ?? '—')}
                    caption={balances?.basis === 'entitlement' ? 'annual entitlement' : 'across all policies'}
                    color="#6366f1"
                    icon="solar:calendar-mark-broken"
                    height={190}
                  />
                </Col>

                {policies.slice(0, 3).map((policy, index) => {
                  const allocated = Number(policy.allocated || 0) + Number(policy.carry_forward || 0)
                  const pct = allocated ? (Number(policy.available) / allocated) * 100 : null
                  return (
                    <Col xs={6} md={4} xl={3} key={policy.leave_policy_id || policy.leave_type}>
                      <GaugeCard
                        label={policy.leave_type}
                        value={pct}
                        display={`${policy.available}`}
                        caption={`of ${allocated} days`}
                        color={POLICY_COLORS[(index + 1) % POLICY_COLORS.length]}
                        height={190}
                        footer={
                          <div className="text-center text-muted" style={{ fontSize: '0.66rem' }}>
                            {policy.used || 0} used
                            {policy.carry_forward ? ` · ${policy.carry_forward} carried` : ''}
                            {policy.is_paid === false ? ' · unpaid' : ''}
                          </div>
                        }
                      />
                    </Col>
                  )
                })}
              </Row>

              {policies.length > 3 && (
                <div className="mb-3">
                <RateBar
                  title="Every policy"
                  icon="solar:layers-minimalistic-broken"
                  totalLabel="Days available"
                  valueFormatter={fmtInt}
                  segments={policies.map((policy, index) => ({
                    key: policy.leave_policy_id || policy.leave_type,
                    label: policy.leave_type,
                    value: policy.available,
                    color: POLICY_COLORS[index % POLICY_COLORS.length],
                  }))}
                  emptyText="No balances opened yet."
                />
                </div>
              )}

              <Row className="g-3 mb-3">
                <Col xs={12} xl={7}>
                  <TrendChart
                    title="When you take leave"
                    icon="solar:chart-2-broken"
                    type="bar"
                    categories={usageTrend.categories}
                    series={usageTrend.series}
                    height={250}
                    valueFormatter={(value) => `${value} day${value === 1 ? '' : 's'}`}
                    axisFormatter={(value) => `${Math.round(value)}`}
                    emptyText="No leave taken this year."
                  />
                </Col>
                <Col xs={12} md={6} xl={5}>
                  <StatusDonut
                    title="Requests by outcome"
                    icon="solar:clipboard-list-broken"
                    data={statusDonut}
                    totalLabel="Requests"
                    height={250}
                    valueFormatter={fmtInt}
                    showDataLabels={false}
                    legendShowsValues
                    emptyText="No requests raised this year."
                  />
                </Col>
              </Row>

              {policyMix.length > 0 && (
                <div className="mb-3">
                <RateBar
                  title="What you spent it on"
                  icon="solar:pie-chart-broken"
                  totalLabel="Days taken"
                  valueFormatter={fmtInt}
                  segments={policyMix}
                  emptyText="No leave taken this year."
                />
                </div>
              )}

              <Card className="border shadow-none rounded-4 mb-0">
                <CardBody className="p-0">
                  <div className="d-flex align-items-center gap-2 px-3 py-2">
                    <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-16" />
                    <span className="fw-semibold" style={{ fontSize: '0.84rem' }}>Coming up</span>
                    {data?.upcoming?.length > 0 && (
                      <Badge bg="primary" style={{ fontSize: '0.64rem' }}>{data.upcoming.length}</Badge>
                    )}
                  </div>
                  {(data?.upcoming || []).length === 0 ? (
                    <div className="px-3 pb-3 text-muted" style={{ fontSize: '0.76rem' }}>
                      Nothing booked. Approved and pending leave appears here once you request it.
                    </div>
                  ) : (
                    data.upcoming.map((row) => <UpcomingRow key={row.record_id} row={row} />)
                  )}
                </CardBody>
              </Card>
            </>
          </WidgetBoundary>
        </div>
      </CardBody>
    </Card>
  )
}

export default LeaveSection
