'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Collapse, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatTile from '@/components/dashboard/StatTile'
import StatusDonut from '@/components/dashboard/StatusDonut'
import TrendChart from '@/components/dashboard/TrendChart'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import {
  fmtAmount, fmtCompact, fmtInt, fmtPercent, usePersistedCollapse,
} from '@/components/dashboard/dashboardHelpers'
import { showToast } from '@/utils/toast'
import { getCompanySummary } from '@/utils/borrowingDashboardApi'

/**
 * BorrowingDashboardSection — the company overview above the loan / salary
 * advance list.
 *
 * Written once and bound per module: what a manager needs to see about money
 * lent to staff is the same question in both, and the two modules differ only in
 * whether a loan type exists. It replaces `/loan/loan-analytics`, which made
 * seven calls and computed its own arrears — these figures come from the same
 * `recovery` maths the arrears and exposure reports use, so the dashboard and
 * the report cannot disagree.
 *
 * Collapsible and persisted, so it never permanently buries the list below.
 */

const VARIANT_COLORS = {
  primary: '#4f46e5',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#0ea5e9',
  secondary: '#94a3b8',
}

const AGEING_VARIANT = {
  'Current': 'secondary',
  '1 period': 'warning',
  '2 periods': 'warning',
  '3 periods': 'danger',
  '4+ periods': 'danger',
}

export const BORROWING_MODULES = {
  LOAN: {
    module: 'LOAN',
    noun: 'Loan',
    nounPlural: 'Loans',
    title: 'Loan Overview',
    blurb: 'Outstanding position, recovery and who is behind',
    storageKey: 'loan-dash-company',
    listHref: '/loan/loan-management',
    reportsHref: '/loan/loan-reports',
    arrearsReport: 'loan-arrears',
    detailHref: (id) => `/loan/loan-management/${id}`,
    hasType: true,
    icon: 'solar:hand-money-bold',
  },
  SALARY_ADVANCE: {
    module: 'SALARY_ADVANCE',
    noun: 'Advance',
    nounPlural: 'Advances',
    title: 'Salary Advance Overview',
    blurb: 'Outstanding position, recovery and who is behind',
    storageKey: 'advance-dash-company',
    listHref: '/salary/salary-advance-management',
    reportsHref: '/salary/salary-advance-reports',
    arrearsReport: 'advance-arrears',
    detailHref: (id) => `/salary/salary-advance-management/${id}`,
    hasType: false,
    icon: 'solar:wallet-money-bold',
  },
}

const BorrowingDashboardSection = ({ moduleConfig, company }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [open, toggleOpen] = usePersistedCollapse(moduleConfig.storageKey, false)

  const companyQS = company ? `?company=${company}` : ''

  const load = useCallback(async (companyId) => {
    if (!companyId) { setData(null); return }
    setLoading(true)
    try {
      setData(await getCompanySummary(moduleConfig.module, companyId))
    } catch (err) {
      showToast(err.message || `Failed to load the ${moduleConfig.noun.toLowerCase()} dashboard.`, 'danger')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [moduleConfig])

  useEffect(() => { load(company) }, [company, load])

  const kpis = data?.kpis || {}

  const statusData = useMemo(
    () => (data?.by_status || []).map((row) => ({
      label: row.label,
      value: row.value,
      color: VARIANT_COLORS[row.variant] || VARIANT_COLORS.secondary,
    })),
    [data],
  )

  const trend = useMemo(() => ({
    categories: (data?.trend || []).map((row) => row.period),
    series: [
      { name: 'Disbursed', color: '#4f46e5', data: (data?.trend || []).map((r) => r.disbursed) },
      { name: 'Recovered', color: '#10b981', data: (data?.trend || []).map((r) => r.collected) },
    ],
  }), [data])

  const forward = useMemo(() => ({
    categories: (data?.forward || []).map((row) => row.period),
    series: [{
      name: 'Committed recovery',
      color: '#0ea5e9',
      data: (data?.forward || []).map((row) => row.amount),
    }],
  }), [data])

  const alertChips = useMemo(() => [
    {
      key: 'arrears',
      icon: 'solar:danger-triangle-broken',
      label: 'In Arrears',
      value: fmtInt(kpis.arrears_count),
      variant: 'danger',
      href: `${moduleConfig.reportsHref}${companyQS}`,
    },
    {
      key: 'pending',
      icon: 'solar:clock-circle-broken',
      label: 'Awaiting Approval',
      value: fmtInt(kpis.pending_count),
      variant: 'warning',
      href: `${moduleConfig.listHref}${companyQS}`,
    },
    {
      key: 'open',
      icon: 'solar:card-recive-broken',
      label: 'Being Repaid',
      value: fmtInt(kpis.open_count),
      variant: 'primary',
      href: `${moduleConfig.listHref}${companyQS}`,
    },
  ], [kpis, moduleConfig, companyQS])

  const arrearsRows = useMemo(
    () => (data?.arrears || []).map((row) => ({
      key: row.id,
      title: row.employee,
      subtitle: row.employee_id,
      badge: fmtAmount(row.shortfall),
      badgeVariant: AGEING_VARIANT[row.ageing_bucket] || 'warning',
      note: `${row.periods_behind} period${row.periods_behind === 1 ? '' : 's'} behind · ${row.ageing_bucket}`,
      href: moduleConfig.detailHref(row.id),
    })),
    [data, moduleConfig],
  )

  const pendingRows = useMemo(
    () => (data?.pending || []).map((row) => ({
      key: row.id,
      title: row.employee,
      subtitle: row.employee_id,
      badge: fmtAmount(row.amount),
      badgeVariant: 'info',
      note: row.days_waiting === null
        ? row.stage
        : `${fmtInt(row.days_waiting)} days waiting · ${row.stage}`,
      noteVariant: 'muted',
      href: moduleConfig.detailHref(row.id),
    })),
    [data, moduleConfig],
  )

  if (!company) return null

  return (
    <Card className="border shadow-sm rounded-4 mb-3">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      <CardBody className="p-3">
        <div className="d-flex align-items-center justify-content-between mb-2">
          <div className="d-flex align-items-center gap-2">
            <div className="bg-soft-primary p-2 rounded-3 text-primary d-flex">
              <IconifyIcon icon={moduleConfig.icon} className="fs-22" />
            </div>
            <div className="min-w-0">
              <h5 className="mb-0 fw-bold text-dark text-truncate" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {moduleConfig.title}
              </h5>
              <small className="text-muted d-none d-sm-block">{moduleConfig.blurb}</small>
            </div>
          </div>
          <button
            className="btn btn-sm btn-soft-secondary rounded-3 d-inline-flex align-items-center gap-1 flex-shrink-0"
            onClick={toggleOpen}>
            <IconifyIcon
              icon={open ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
              className="fs-16"
            />
            <span className="d-none d-sm-inline">{open ? 'Collapse' : 'Show dashboard'}</span>
          </button>
        </div>

        <Collapse in={open}>
          <div>
            {loading && !data ? (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border spinner-border-sm me-2" role="status" />
                Loading the {moduleConfig.noun.toLowerCase()} dashboard…
              </div>
            ) : data ? (
              <>
                {/* KPI hero + tiles */}
                <Row className="g-3 mb-3">
                  <Col xl={4} md={12}>
                    <Card
                      className="border shadow-none rounded-4 h-100"
                      style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.10) 0%, rgba(99,102,241,0.04) 100%)' }}>
                      <CardBody className="p-3 p-md-4 d-flex align-items-center justify-content-between gap-2">
                        <div className="min-w-0">
                          <span className="text-muted fs-11 text-uppercase fw-bold" style={{ letterSpacing: '0.06em' }}>
                            Total Outstanding
                          </span>
                          <h2
                            className="mb-0 mt-1 fw-bold text-primary font-monospace text-truncate"
                            style={{ fontSize: 'clamp(1.4rem, 4vw, 1.9rem)', fontFamily: 'Outfit, sans-serif' }}
                            title={fmtAmount(kpis.outstanding)}>
                            {fmtAmount(kpis.outstanding)}
                          </h2>
                          <span className="text-muted fs-12 d-block mt-1">
                            {fmtInt(kpis.open_count)} {moduleConfig.nounPlural.toLowerCase()} still being repaid
                            by {fmtInt(kpis.borrower_count)} employees
                          </span>
                        </div>
                        <div
                          className="bg-soft-primary rounded-4 d-none d-sm-flex align-items-center justify-content-center flex-shrink-0"
                          style={{ width: 56, height: 56 }}>
                          <IconifyIcon icon={moduleConfig.icon} className="fs-32 text-primary" />
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col xl={8} md={12}>
                    <Row className="g-3 h-100">
                      <Col xs={6} lg={3}>
                        <StatTile
                          label="Disbursed"
                          value={fmtAmount(kpis.disbursed)}
                          icon="solar:card-send-broken"
                          variant="primary"
                          sub="lifetime"
                        />
                      </Col>
                      <Col xs={6} lg={3}>
                        <StatTile
                          label="Recovered"
                          value={fmtAmount(kpis.collected)}
                          icon="solar:card-recive-broken"
                          variant="success"
                          sub={`${fmtPercent(kpis.collection_rate)} collected`}
                        />
                      </Col>
                      <Col xs={6} lg={3}>
                        <StatTile
                          label="In Arrears"
                          value={fmtAmount(kpis.arrears_amount)}
                          icon="solar:danger-triangle-broken"
                          variant="danger"
                          sub={`${fmtInt(kpis.arrears_count)} behind on repayment`}
                          href={`${moduleConfig.reportsHref}${companyQS}`}
                        />
                      </Col>
                      <Col xs={6} lg={3}>
                        <StatTile
                          label="Due Next Period"
                          value={fmtAmount(kpis.due_next_period)}
                          icon="solar:calendar-mark-broken"
                          variant="info"
                          sub={kpis.next_period_name || 'no upcoming period'}
                        />
                      </Col>
                    </Row>
                  </Col>
                </Row>

                {/* Status + trend */}
                <Row className="g-3 mb-3">
                  <Col lg={4}>
                    <StatusDonut
                      data={statusData}
                      title={`${moduleConfig.nounPlural} by Status`}
                      totalLabel="Total Raised"
                      emptyText={`No ${moduleConfig.nounPlural.toLowerCase()} on record.`}
                    />
                  </Col>
                  <Col lg={8}>
                    <TrendChart
                      title="Disbursed vs Recovered"
                      categories={trend.categories}
                      series={trend.series}
                      emptyText="No activity in the trailing periods."
                    />
                  </Col>
                </Row>

                {/* Distributions */}
                <Row className="g-3 mb-3">
                  <Col lg={moduleConfig.hasType ? 4 : 6}>
                    <RankedBarChart
                      title="Outstanding by Department"
                      icon="solar:users-group-rounded-broken"
                      data={data.by_department}
                      color="#4f46e5"
                    />
                  </Col>
                  {moduleConfig.hasType && (
                    <Col lg={4}>
                      <RankedBarChart
                        title="Outstanding by Loan Type"
                        icon="solar:widget-4-broken"
                        data={data.by_type}
                        color="#8b5cf6"
                      />
                    </Col>
                  )}
                  <Col lg={moduleConfig.hasType ? 4 : 6}>
                    <RankedBarChart
                      title="Borrowed by Purpose"
                      icon="solar:notes-broken"
                      data={data.by_purpose}
                      color="#0ea5e9"
                      emptyText="No purpose recorded yet."
                    />
                  </Col>
                </Row>

                {/* Forward schedule + who is behind */}
                <Row className="g-3 mb-3">
                  <Col lg={7}>
                    <TrendChart
                      title="Committed Recovery Ahead"
                      icon="solar:calendar-broken"
                      categories={forward.categories}
                      series={forward.series}
                      axisFormatter={fmtCompact}
                      emptyText="Nothing scheduled — no future pay periods are defined."
                    />
                  </Col>
                  <Col lg={5}>
                    <AlertsPanel
                      title="Needs Attention"
                      chips={alertChips}
                      rows={arrearsRows}
                      rowsLabel="Furthest Behind"
                      emptyText={`Every ${moduleConfig.noun.toLowerCase()} is on schedule.`}
                    />
                  </Col>
                </Row>

                {/* Approval queue */}
                {pendingRows.length > 0 && (
                  <Row className="g-3">
                    <Col lg={12}>
                      <AlertsPanel
                        title="Awaiting Approval"
                        icon="solar:clock-circle-broken"
                        iconVariant="warning"
                        chips={[]}
                        rows={pendingRows}
                        rowsLabel="Oldest First"
                        maxRowsHeight={300}
                      />
                    </Col>
                  </Row>
                )}
              </>
            ) : (
              <div className="text-center py-5 text-muted">
                Select a company to load the {moduleConfig.noun.toLowerCase()} dashboard.
              </div>
            )}
          </div>
        </Collapse>
      </CardBody>
    </Card>
  )
}

export default BorrowingDashboardSection
