'use client'

import { ProgressBar } from 'react-bootstrap'
import { formatCurrency } from '@/utils/numberFormatter'

const pct = (part, whole) => (whole > 0 ? Math.max(0, Math.min(100, (part / whole) * 100)) : 0)

/**
 * How far a payroll run's disbursement has got, as one stacked bar.
 *
 * Paid (green) is everything that has left, part-payments included; held (red) is what HR
 * has stopped; the grey remainder is still to pay. Amounts, not headcounts — a run with one
 * large salary held is not "95% done" because nineteen of twenty people were paid.
 *
 * Accepts the run-progress shape the disbursement API and the run detail both return
 * (`net_total`, `paid_total`, `held_amount`) — strings or numbers.
 */
const DisbursementProgress = ({
  netTotal,
  paidTotal,
  heldAmount = 0,
  partialCount = 0,
  heldCount = 0,
  compact = false,
  showLegend = !compact,
  className = '',
}) => {
  const net = parseFloat(netTotal) || 0
  const paid = parseFloat(paidTotal) || 0
  const held = parseFloat(heldAmount) || 0
  const remaining = Math.max(0, net - paid - held)
  const paidPct = pct(paid, net)

  return (
    <div className={className} style={{ minWidth: compact ? 140 : undefined }}>
      <div className="d-flex justify-content-between align-items-baseline mb-1">
        <span className={`fw-semibold ${compact ? 'fs-12' : 'fs-13'}`}>
          {net > 0 ? `${paidPct.toFixed(paidPct >= 99.95 || paidPct === 0 ? 0 : 1)}% paid` : 'Nothing to pay'}
        </span>
        {!compact && (
          <span className="text-muted fs-12 font-monospace">
            {formatCurrency(paid)} of {formatCurrency(net)}
          </span>
        )}
      </div>
      <ProgressBar style={{ height: compact ? 6 : 10 }} className="rounded-pill">
        <ProgressBar variant="success" now={paidPct} key="paid"
          title={`Paid ${formatCurrency(paid)}`} />
        <ProgressBar variant="danger" now={pct(held, net)} key="held"
          title={`On hold ${formatCurrency(held)}`} />
        <ProgressBar variant="secondary" now={pct(remaining, net)} key="rest"
          className="opacity-25" title={`To pay ${formatCurrency(remaining)}`} />
      </ProgressBar>
      {compact && (partialCount > 0 || heldCount > 0) && (
        <div className="fs-11 text-muted mt-1">
          {partialCount > 0 && <span className="text-warning">{partialCount} part-paid</span>}
          {partialCount > 0 && heldCount > 0 && ' · '}
          {heldCount > 0 && <span className="text-danger">{heldCount} held</span>}
        </div>
      )}
      {showLegend && (
        <div className="d-flex flex-wrap gap-3 fs-12 text-muted mt-2">
          <span><span className="badge bg-success rounded-circle p-1 me-1"> </span>Paid {formatCurrency(paid)}</span>
          <span><span className="badge bg-danger rounded-circle p-1 me-1"> </span>On hold {formatCurrency(held)}</span>
          <span><span className="badge bg-secondary bg-opacity-25 rounded-circle p-1 me-1"> </span>To pay {formatCurrency(remaining)}</span>
          {partialCount > 0 && <span className="text-warning">{partialCount} part-paid</span>}
        </div>
      )}
    </div>
  )
}

export default DisbursementProgress
