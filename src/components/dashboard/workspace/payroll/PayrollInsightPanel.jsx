'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import { buildPayrollInsights } from './payrollAnalytics'

/**
 * What the numbers on this page mean.
 *
 * Sits ABOVE the figures, deliberately and for the same reason the HR page does
 * it: a reader who opens this dashboard wants the finding — payroll is up 8% and
 * here is who accounts for it — not the dataset. The charts underneath are how
 * they check it.
 *
 * ## Findings and projections are visually distinct
 *
 * A finding is a statement about data on the page. A projection is a statement
 * about data that does not exist yet, and it is marked: a dashed border, the word
 * PROJECTION, and the confidence in the tooltip. The one projection this page can
 * make comes from `payroll.forecast`, which states its own base and names
 * everything it does not model on the response — and `buildPayrollInsights`
 * repeats those omissions rather than smoothing them over.
 *
 * ## Cost
 *
 * No request of its own. Every payload here is one a band on this page has already
 * asked for, and `useDashboardQuery` shares it.
 */

const CONFIDENCE_LABEL = {
  strong: 'Strong fit',
  moderate: 'Derived from records that already exist, not a model',
  weak: 'Weak — treat as a direction, not a number',
}

const InsightCard = ({ finding }) => (
  <div
    className={`h-100 d-flex gap-2 p-2 rounded-3 bg-${finding.tone}-subtle`}
    style={{
      // Dashed for a projection, solid for a finding. The one visual rule in this
      // component that carries meaning.
      border: `1px ${finding.projection ? 'dashed' : 'solid'} rgba(var(--bs-${finding.tone}-rgb), 0.4)`,
      minWidth: 0,
    }}>
    <IconifyIcon
      icon={finding.icon}
      className={`text-${finding.tone} flex-shrink-0 mt-1`}
      style={{ width: 16, height: 16 }}
    />
    <div className="min-w-0">
      <div className={`fw-semibold text-${finding.tone}-emphasis`}
           style={{ fontSize: '0.78rem', lineHeight: 1.3 }}>
        {finding.title}
        {finding.projection && (
          <Badge
            bg="light"
            text="dark"
            className="ms-1 align-middle fw-normal"
            title={CONFIDENCE_LABEL[finding.confidence] || ''}
            style={{ fontSize: '0.56rem', letterSpacing: '0.04em' }}>
            PROJECTION
          </Badge>
        )}
      </div>
      <div className="text-muted mt-1" style={{ fontSize: '0.7rem', lineHeight: 1.4 }}>
        {finding.detail}
      </div>
    </div>
  </div>
)

const VISIBLE = 4

const PayrollInsightPanel = ({ payroll }) => {
  const [expanded, setExpanded] = useState(false)

  // `useLastGood` keeps the previous answer on screen while a filter change
  // refetches, so changing the period repaints rather than blanking.
  const { value: summary } = useLastGood(payroll.summary.data)
  const { value: comparison } = useLastGood(payroll.comparison.data)
  const { value: exceptions } = useLastGood(payroll.exceptions.data)
  const { value: deductions } = useLastGood(payroll.deductions.data)
  const { value: disbursement } = useLastGood(payroll.disbursement.data)
  const { value: forecast } = useLastGood(payroll.forecast.data)

  const findings = useMemo(() => buildPayrollInsights({
    summary, comparison, exceptions, deductions, disbursement, forecast,
  }), [summary, comparison, exceptions, deductions, disbursement, forecast])

  // Nothing to say yet, or genuinely nothing to say. Either way an empty card is
  // noise — the page below it is already the answer.
  if (!findings.length) return null

  const shown = expanded ? findings : findings.slice(0, VISIBLE)
  const hidden = findings.length - shown.length

  return (
    <Card className="mb-3">
      <CardBody className="p-2">
        <div className="d-flex align-items-center gap-2 px-1 pb-2">
          <IconifyIcon icon="solar:lightbulb-bolt-broken" className="text-primary"
                       style={{ width: 16, height: 16 }} />
          <span className="fw-semibold" style={{ fontSize: '0.82rem' }}>
            What this is telling you
          </span>
          <span className="text-muted d-none d-md-inline" style={{ fontSize: '0.68rem' }}>
            derived from the figures below · dashed cards are projections
          </span>
          {hidden > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-link text-decoration-none p-0 ms-auto"
              style={{ fontSize: '0.7rem' }}
              onClick={() => setExpanded(true)}>
              {hidden} more
            </button>
          )}
          {expanded && findings.length > VISIBLE && (
            <button
              type="button"
              className="btn btn-sm btn-link text-decoration-none p-0 ms-auto"
              style={{ fontSize: '0.7rem' }}
              onClick={() => setExpanded(false)}>
              Show less
            </button>
          )}
        </div>

        <div className="d-grid gap-2"
             style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' }}>
          {shown.map((finding) => (
            <InsightCard key={finding.key} finding={finding} />
          ))}
        </div>
      </CardBody>
    </Card>
  )
}

export default PayrollInsightPanel
