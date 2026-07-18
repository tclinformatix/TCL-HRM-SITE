'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner, ProgressBar } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import { wipApi } from '../../../utils/wipApi'

import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ReportFilters from './components/ReportFilters'

const n = (v) => Number(v) || 0

// Standard KPI Widget with description/helper text
const KpiWidget = ({ title, value, icon, colorClass = 'primary', subtext, explainer }) => (
  <Card className="border-0 shadow-sm h-100 bg-white">
    <CardBody className="p-3 d-flex flex-column justify-content-between">
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="text-uppercase text-muted fw-semibold tracking-wider" style={{ fontSize: '0.62rem' }}>
          {title}
        </span>
        <div className={`rounded-3 bg-${colorClass}-subtle p-2 text-${colorClass} d-flex align-items-center justify-content-center`}>
          <IconifyIcon icon={icon} width={18} height={18} />
        </div>
      </div>
      <div>
        <h4 className="fw-extrabold text-dark mb-1 font-monospace">{value}</h4>
        {subtext && <span className="text-muted fw-medium d-block fs-8" style={{ fontSize: '0.72rem' }}>{subtext}</span>}
        {explainer && (
          <span className="text-muted d-block mt-1 fs-8 border-top pt-1 text-opacity-75" style={{
 fontSize: '0.68rem',
lineHeight: '1.2' 
}}>
            {explainer}
          </span>
        )}
      </div>
    </CardBody>
  </Card>
)

// Dotted-ledger-style line item row
const StatementLine = ({ label, value, money = true, highlight, accent, explainer }) => (
  <div 
    className="d-flex flex-column py-2.5 border-bottom"
    style={{ borderColor: '#f1f3f5' }}
  >
    <div className="d-flex align-items-center justify-content-between">
      <span className={`fs-7 ${highlight ? 'fw-bold text-dark' : 'text-secondary'}`}>{label}</span>
      <div 
        className="flex-grow-1 mx-2 border-bottom" 
        style={{
 borderStyle: 'dotted',
borderColor: '#dee2e6',
height: '1em' 
}}
      />
      <div className={`fs-7 font-monospace fw-bold ${accent ? `text-${accent}` : 'text-dark'}`}>
        {value == null ? '—' : money ? formatAmount(value) : value}
      </div>
    </div>
    {explainer && (
      <span className="text-muted fs-8 mt-0.5" style={{
 fontSize: '0.68rem',
opacity: 0.8 
}}>
        {explainer}
      </span>
    )}
  </div>
)

const ReportTab = ({ project, companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('wip-report')

  const dropdownConfig = useMemo(() => ({
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
  }), [companyId])

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    activeFilters,
    activeFilterCount,
    appliedFilters,
  } = useDependencyDropdowns(wipApi.wipReportUtils, dropdownConfig)

  // Synchronize parent tab project filter selection
  useEffect(() => {
    if (project !== undefined) {
      handleFilterChange('project_code', project)
    }
  }, [project, handleFilterChange])

  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)

  const activeProjectCode = activeFilters.project_code

  const load = useCallback(async () => {
    const projCode = activeProjectCode || project
    if (!projCode) {
      setReport(null)
      return
    }
    setLoading(true)
    try {
      const d = await wipApi.report({
        project_code: projCode,
        company_id: companyId || undefined,
      })
      setReport(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load WIP report.', 'danger')
      setReport(null)
    } finally {
      setLoading(false)
    }
  }, [project, activeProjectCode, companyId])

  useEffect(() => {
    load()
  }, [load])

  const net = report ? n(report.over_under_billed) : 0
  const gl = report?.gl_reconciliation || {}
  
  const unbilledDiff = Math.abs(n(report?.underbilled_unbilled_receivable) - n(gl.gl_unbilled_receivable))
  const deferredDiff = Math.abs(n(report?.overbilled_deferred_revenue) - n(gl.gl_deferred_revenue))
  const reconciled = gl.last_run_no && unbilledDiff < 1 && deferredDiff < 1

  // Project health and metrics calculations
  const totalContract = report ? n(report.total_contract_value) : 0
  const earnedRevenue = report ? n(report.earned_revenue) : 0
  const amountBilled = report ? n(report.amount_billed_to_date) : 0
  const totalCosts = report ? n(report.total_costs_to_date) : 0
  const revisedEstimate = report ? n(report.revised_estimated_cost) : 0
  const wipRelieved = report ? n(report.wip_relieved) : 0

  const costBurnRate = revisedEstimate > 0 ? (totalCosts / revisedEstimate) * 100 : 0
  const reliefRate = totalCosts > 0 ? (wipRelieved / totalCosts) * 100 : 0

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        <span>Verifying permissions...</span>
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="WIP Report" />
  }

  return (
    <>
      <ReportFilters
        fields={fields}
        filterKeys={['project_code']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
      />

      {loading ? (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" />
          <span>Generating WIP financial report...</span>
        </div>
      ) : !report ? (
        <InfoAlert variant="info" className="mb-0">
          {!companyId
            ? 'Select a company first.'
            : !(activeFilters.project_code || project)
            ? 'Select a project to generate its WIP report.'
            : 'No WIP data for this project yet.'}
        </InfoAlert>
      ) : (
        <>
          {/* Header Summary Banner */}
          <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between pb-3 border-bottom mb-4 gap-2">
            <div>
              <span className="text-uppercase text-muted fw-bold tracking-widest" style={{ fontSize: '0.62rem' }}>
                WIP Statement of Position
              </span>
              <h4 className="fw-extrabold text-dark mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary" />
                {report.project_code}
                {report.contract_no && (
                  <span className="badge bg-light text-muted border font-monospace fs-7 fw-normal py-1">
                    {report.contract_no}
                  </span>
                )}
              </h4>
            </div>
            <div>
              <Badge 
                bg={net >= 0 ? 'success-subtle' : 'danger-subtle'} 
                className={`text-${net >= 0 ? 'success' : 'danger'} py-2 px-3 fs-7 border`}
                style={{
                  borderColor: net >= 0 ? 'var(--bs-success-border-subtle)' : 'var(--bs-danger-border-subtle)',
                }}
              >
                <IconifyIcon icon={net >= 0 ? 'solar:verified-check-broken' : 'solar:shield-warning-broken'} className="me-1" />
                {net >= 0 ? 'Billing Position: Underbilled (Asset)' : 'Billing Position: Overbilled (Liability)'}
              </Badge>
            </div>
          </div>

          {/* Top Level Financial KPIs with simple business explanations */}
          <Row className="g-3 mb-4">
            <Col lg={4} md={6}>
              <Card 
                className="border-0 shadow-sm overflow-hidden h-100"
                style={{
                  background: net >= 0 
                    ? 'linear-gradient(135deg, rgba(25, 135, 84, 0.05) 0%, rgba(25, 135, 84, 0.01) 100%)'
                    : 'linear-gradient(135deg, rgba(220, 53, 69, 0.05) 0%, rgba(220, 53, 69, 0.01) 100%)',
                  borderLeft: `4px solid ${net >= 0 ? 'var(--bs-success)' : 'var(--bs-danger)'}`
                }}
              >
                <CardBody className="p-3 d-flex flex-column justify-content-between">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span className="text-uppercase text-muted fw-semibold tracking-wider" style={{ fontSize: '0.62rem' }}>
                      Net Billing Position
                    </span>
                    <div className={`p-2 rounded-3 bg-${net >= 0 ? 'success' : 'danger'}-subtle text-${net >= 0 ? 'success' : 'danger'}`}>
                      <IconifyIcon icon={net >= 0 ? 'solar:arrow-up-right-broken' : 'solar:arrow-down-left-broken'} width={18} height={18} />
                    </div>
                  </div>
                  <div>
                    <h3 className={`fw-extrabold mb-1 font-monospace text-${net >= 0 ? 'success' : 'danger'}`}>
                      {formatAmount(Math.abs(net))}
                    </h3>
                    <span className="fw-semibold text-dark fs-8 d-block mb-1" style={{ fontSize: '0.72rem' }}>
                      {net >= 0 ? 'Underbilled Asset (Unbilled Revenue)' : 'Overbilled Liability (Deferred Revenue)'}
                    </span>
                    <span className="text-muted d-block fs-8 border-top pt-1.5" style={{
 fontSize: '0.68rem',
lineHeight: '1.3' 
}}>
                      {net >= 0 
                        ? 'You have performed more work than billed. This is earned value that can be billed to the client.' 
                        : 'You have billed the client in advance of work progress. This represents future work obligations.'
                      }
                    </span>
                  </div>
                </CardBody>
              </Card>
            </Col>
            <Col lg={2.6} md={6}>
              <KpiWidget
                title="Total Contract Value"
                value={formatAmount(totalContract)}
                icon="solar:case-minimalistic-broken"
                colorClass="primary"
                subtext="Agreed budget scope"
                explainer="The total value of the contract, representing the maximum billable revenue."
              />
            </Col>
            <Col lg={2.6} md={6}>
              <KpiWidget
                title="Earned Revenue"
                value={formatAmount(earnedRevenue)}
                icon="solar:banknote-broken"
                colorClass="info"
                subtext="Work recognized to date"
                explainer="Contract Value multiplied by the Progress %. Represents value completed."
              />
            </Col>
            <Col lg={2.8} md={6}>
              <Card className="border-0 shadow-sm h-100 bg-white">
                <CardBody className="p-3 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <span className="text-uppercase text-muted fw-semibold tracking-wider" style={{ fontSize: '0.62rem' }}>
                        Progress Complete
                      </span>
                      <span className="fw-bold text-dark font-monospace fs-7">
                        {n(report.percent_complete).toFixed(1)}%
                      </span>
                    </div>
                    <ProgressBar 
                      now={n(report.percent_complete)} 
                      variant="primary" 
                      className="my-2" 
                      style={{ height: 6 }} 
                    />
                    <span className="text-muted small d-block" style={{ fontSize: '0.72rem' }}>
                      Cost Completion Method
                    </span>
                  </div>
                  <span className="text-muted d-block mt-2 fs-8 border-top pt-1 text-opacity-75" style={{
 fontSize: '0.68rem',
lineHeight: '1.2' 
}}>
                    Calculated as: Total Costs to Date divided by Revised Estimated Cost.
                  </span>
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row className="g-4">
            {/* Left Column: Cost & Revenue Statement */}
            <Col lg={7} md={12}>
              <Card className="border-0 shadow-sm bg-white mb-3">
                <CardBody className="p-4">
                  <div className="border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:bill-list-broken" className="text-primary" />
                      1. Revenue & Billings Statement
                    </h6>
                  </div>
                  <StatementLine 
                    label="Total Contract Value" 
                    value={totalContract} 
                    explainer="Approved contract amount plus change orders."
                  />
                  <StatementLine 
                    label="Earned Revenue" 
                    value={earnedRevenue} 
                    highlight 
                    explainer="Value of the work finished based on budget consumption."
                  />
                  <StatementLine 
                    label="Amount Billed to Date" 
                    value={amountBilled} 
                    explainer="Cumulative progress billings generated and sent to the client."
                  />
                  <StatementLine 
                    label="Revenue Received to Date" 
                    value={report.revenue_received_to_date} 
                    explainer="Actual cash collected from the client for issued billings."
                  />
                  
                  <div className="mt-4 border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:pie-chart-2-broken" className="text-primary" />
                      2. Cost & Budget Forecasting
                    </h6>
                  </div>
                  <StatementLine 
                    label="Original Estimated Cost" 
                    value={report.original_estimated_cost} 
                    explainer="The baseline project cost budget approved at the start."
                  />
                  <StatementLine 
                    label="Revised Estimated Cost" 
                    value={revisedEstimate} 
                    explainer="Current total estimated budget including all active adjustments."
                  />
                  <StatementLine 
                    label="Total Costs to Date (WIP)" 
                    value={totalCosts} 
                    highlight 
                    explainer="Actual costs recorded in General Ledger WIP accounts for the project."
                  />
                  <StatementLine 
                    label="Committed Costs" 
                    value={report.committed_costs} 
                    explainer="Outstanding commitments from open Purchase Orders or subcontractor agreements."
                  />
                  <StatementLine 
                    label="Cost to Complete" 
                    value={report.cost_to_complete} 
                    explainer="Estimated remaining expenditures needed to finalize the project scope."
                  />
                </CardBody>
              </Card>
            </Col>

            {/* Right Column: Audit trail & metrics */}
            <Col lg={5} md={12}>
              {/* Reconciliation Ledger Card */}
              <Card className="border-0 shadow-sm bg-white mb-4">
                <CardBody className="p-4">
                  <div className="d-flex align-items-center justify-content-between border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:check-square-broken" className="text-primary" />
                      GL Ledger Reconciliation
                    </h6>
                    {gl.last_run_no ? (
                      reconciled ? (
                        <Badge bg="success-subtle" className="text-success border border-success-subtle py-1 px-2 font-monospace fs-8">
                          RECONCILED
                        </Badge>
                      ) : (
                        <Badge bg="warning-subtle" className="text-warning border border-warning-subtle py-1 px-2 font-monospace fs-8">
                          UNBALANCED
                        </Badge>
                      )
                    ) : (
                      <Badge bg="light" className="text-muted border py-1 px-2 font-monospace fs-8">NO RUN</Badge>
                    )}
                  </div>

                  <p className="text-muted fs-8 mb-3" style={{
 fontSize: '0.72rem',
lineHeight: '1.3' 
}}>
                    Reconciles subledger WIP values with General Ledger balances to identify any missing postings or transaction journal errors.
                  </p>

                  <div className="p-3 bg-light rounded-3 mb-3 border">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted fs-8 fw-semibold uppercase">Account</span>
                      <div className="d-flex gap-4">
                        <span className="text-muted fs-8 fw-semibold uppercase text-end" style={{ width: 80 }}>Subledger</span>
                        <span className="text-muted fs-8 fw-semibold uppercase text-end" style={{ width: 80 }}>GL Balance</span>
                        <span className="text-muted fs-8 fw-semibold uppercase text-end" style={{ width: 80 }}>Variance</span>
                      </div>
                    </div>
                    
                    {/* Unbilled Asset Line */}
                    <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                      <span className="text-dark fs-7 fw-medium">Unbilled Asset</span>
                      <div className="d-flex gap-4 font-monospace fs-7 text-end">
                        <span className="text-dark fw-bold" style={{ width: 80 }}>
                          {formatAmount(report.underbilled_unbilled_receivable)}
                        </span>
                        <span className="text-secondary" style={{ width: 80 }}>
                          {gl.gl_unbilled_receivable != null ? formatAmount(gl.gl_unbilled_receivable) : '—'}
                        </span>
                        <span className={`fw-bold ${unbilledDiff < 1 ? 'text-success' : 'text-danger'}`} style={{ width: 80 }}>
                          {formatAmount(unbilledDiff)}
                        </span>
                      </div>
                    </div>

                    {/* Deferred Revenue Liability Line */}
                    <div className="d-flex justify-content-between align-items-center py-2">
                      <span className="text-dark fs-7 fw-medium">Deferred Liab.</span>
                      <div className="d-flex gap-4 font-monospace fs-7 text-end">
                        <span className="text-dark fw-bold" style={{ width: 80 }}>
                          {formatAmount(report.overbilled_deferred_revenue)}
                        </span>
                        <span className="text-secondary" style={{ width: 80 }}>
                          {gl.gl_deferred_revenue != null ? formatAmount(gl.gl_deferred_revenue) : '—'}
                        </span>
                        <span className={`fw-bold ${deferredDiff < 1 ? 'text-success' : 'text-danger'}`} style={{ width: 80 }}>
                          {formatAmount(deferredDiff)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex align-items-start gap-2 p-2.5 bg-light bg-opacity-50 border rounded-3 fs-8 text-secondary">
                    <IconifyIcon 
                      icon={reconciled ? 'solar:shield-check-broken' : 'solar:shield-warning-broken'} 
                      className={reconciled ? 'text-success mt-0.5' : 'text-warning mt-0.5'} 
                      width={16} 
                      height={16} 
                    />
                    <div style={{ lineHeight: '1.3' }}>
                      {reconciled ? (
                        <span>WIP subledger balances match General Ledger (Run: <strong>{gl.last_run_no}</strong>). Audit trail verified.</span>
                      ) : gl.last_run_no ? (
                        <span>Ledger balance mismatch of <strong>{formatAmount(Math.max(unbilledDiff, deferredDiff))}</strong> detected. Check for unposted journal entries.</span>
                      ) : (
                        <span>Run Revenue Recognition to post and reconcile balances to GL accounts.</span>
                      )}
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Performance Metrics Card */}
              <Card className="border-0 shadow-sm bg-white">
                <CardBody className="p-4">
                  <div className="border-bottom pb-2 mb-3">
                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:hand-stars-broken" className="text-primary" />
                      Profitability & Progress Rates
                    </h6>
                  </div>
                  
                  <StatementLine 
                    label="Estimated Gross Profit" 
                    value={report.estimated_gross_profit} 
                    explainer="Expected profit margin: (Revised Contract Value - Revised Budget Cost)."
                  />
                  <StatementLine 
                    label="Gross Profit to Date" 
                    value={report.gross_profit_to_date} 
                    highlight 
                    explainer="Realized gross profit recognized based on progress percentage."
                  />
                  
                  {/* Cost Burn progress */}
                  <div className="mt-4">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-secondary fs-7 fw-semibold">Cost Burn Rate</span>
                      <span className="fw-bold text-dark font-monospace fs-7">{costBurnRate.toFixed(1)}%</span>
                    </div>
                    <ProgressBar 
                      now={costBurnRate} 
                      variant={costBurnRate > 100 ? 'danger' : 'warning'} 
                      style={{ height: 5 }} 
                    />
                    <span className="text-muted fs-8 d-block mt-1.5" style={{
 fontSize: '0.68rem',
lineHeight: '1.2' 
}}>
                      Actual Spent Costs vs Revised Estimate Budget. Over 100% indicates project budget overrun.
                    </span>
                  </div>

                  {/* Relief Rate progress */}
                  <div className="mt-4">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-secondary fs-7 fw-semibold">WIP Costs Relieved</span>
                      <span className="fw-bold text-dark font-monospace fs-7">{reliefRate.toFixed(1)}%</span>
                    </div>
                    <ProgressBar 
                      now={reliefRate} 
                      variant="success" 
                      style={{ height: 5 }} 
                    />
                    <span className="text-muted fs-8 d-block mt-1.5" style={{
 fontSize: '0.68rem',
lineHeight: '1.2' 
}}>
                      Accumulated WIP asset costs relieved/transferred into cost-of-goods-sold (COGS) expenses.
                    </span>
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </>
  )
}

export default ReportTab
