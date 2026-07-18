'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import { wipApi } from '../../../utils/wipApi'

const n = (v) => Number(v) || 0

const ReportRow = ({ label, value, money = true, strong, tone }) => (
  <div className={`d-flex justify-content-between py-1 border-bottom ${strong ? 'fw-semibold' : ''}`}>
    <span className="text-muted small">{label}</span>
    <span className={tone ? `text-${tone}` : ''}>
      {value == null ? '—' : money ? formatAmount(value) : value}
    </span>
  </div>
)

const ReportTab = ({ project }) => {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!project) {
      setReport(null)
      return
    }
    setLoading(true)
    try {
      const d = await wipApi.report({ project_code: project })
      setReport(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load WIP report.', 'danger')
      setReport(null)
    } finally {
      setLoading(false)
    }
  }, [project])

  useEffect(() => {
    load()
  }, [load])

  if (!project) {
    return (
      <InfoAlert variant="info" className="mb-0">
        Select a project to generate its WIP report.
      </InfoAlert>
    )
  }

  if (loading) {
    return (
      <div className="text-center py-4 text-muted">
        <Spinner animation="border" size="sm" />
      </div>
    )
  }

  if (!report) {
    return (
      <InfoAlert variant="info" className="mb-0">
        No WIP data for this project yet.
      </InfoAlert>
    )
  }

  const net = n(report.over_under_billed)
  const gl = report.gl_reconciliation || {}
  const reconciled =
    gl.last_run_no &&
    Math.abs(n(gl.gl_unbilled_receivable) - n(report.underbilled_unbilled_receivable)) < 1 &&
    Math.abs(n(gl.gl_deferred_revenue) - n(report.overbilled_deferred_revenue)) < 1

  return (
    <Row>
      <Col lg={7}>
        <Card className="border mb-3">
          <CardBody>
            <h6 className="fw-semibold mb-2">
              {report.contract_no ? `${report.contract_no} · ` : ''}
              {report.project_code}
            </h6>
            <ReportRow label="Total Contract Value" value={report.total_contract_value} strong />
            <ReportRow label="Original Estimated Cost" value={report.original_estimated_cost} />
            <ReportRow label="Revised Estimated Cost" value={report.revised_estimated_cost} />
            <ReportRow
              label="% Complete"
              value={report.percent_complete != null ? `${Number(report.percent_complete).toFixed(1)}%` : '—'}
              money={false}
            />
            <ReportRow label="Total Costs to Date (WIP)" value={report.total_costs_to_date} />
            <ReportRow label="Committed Costs" value={report.committed_costs} />
            <ReportRow label="Cost to Complete" value={report.cost_to_complete} />
            <ReportRow label="Amount Billed to Date" value={report.amount_billed_to_date} />
            <ReportRow label="Revenue Received to Date" value={report.revenue_received_to_date} />
            <ReportRow label="Earned Revenue" value={report.earned_revenue} strong />
          </CardBody>
        </Card>
      </Col>
      <Col lg={5}>
        <Card
          className={`border mb-3 ${net >= 0 ? 'border-success-subtle bg-success-subtle' : 'border-danger-subtle bg-danger-subtle'} bg-opacity-10`}
        >
          <CardBody className="text-center">
            <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.66rem' }}>
              {net >= 0 ? 'Underbilled (asset)' : 'Overbilled (liability)'}
            </div>
            <div className={`fw-bold ${net >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: '1.6rem' }}>
              {formatAmount(Math.abs(net))}
            </div>
            <StatusBadge value={report.billing_status} variant={net >= 0 ? 'success' : 'danger'} />
          </CardBody>
        </Card>
        <Card className="border mb-3">
          <CardBody>
            <h6 className="fw-semibold mb-2 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:check-square-broken" className="text-primary" />
              GL Reconciliation
            </h6>
            <ReportRow label="Unbilled Receivable" value={report.underbilled_unbilled_receivable} />
            <ReportRow label="Deferred Revenue" value={report.overbilled_deferred_revenue} />
            <ReportRow label="GL Unbilled (last run)" value={gl.gl_unbilled_receivable} />
            <ReportRow label="GL Deferred (last run)" value={gl.gl_deferred_revenue} />
            <div className="mt-2">
              {gl.last_run_no ? (
                reconciled ? (
                  <Badge bg="success">
                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                    Reconciled to {gl.last_run_no}
                  </Badge>
                ) : (
                  <Badge bg="warning">Review vs {gl.last_run_no}</Badge>
                )
              ) : (
                <Badge bg="secondary">No posted POC run</Badge>
              )}
            </div>
          </CardBody>
        </Card>
        <Card className="border">
          <CardBody>
            <h6 className="fw-semibold mb-2">Profitability</h6>
            <ReportRow label="Estimated Gross Profit" value={report.estimated_gross_profit} />
            <ReportRow label="Gross Profit to Date" value={report.gross_profit_to_date} />
            <ReportRow label="WIP Outstanding" value={report.wip_outstanding} />
            <ReportRow label="WIP Relieved" value={report.wip_relieved} />
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default ReportTab
