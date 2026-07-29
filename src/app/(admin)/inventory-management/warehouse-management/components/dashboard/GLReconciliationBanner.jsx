'use client'

import { Alert, Badge } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtMoney } from './dashboardHelpers'

/**
 * GLReconciliationBanner — the inventory-vs-GL alert, made actionable.
 *
 * The previous version painted any non-zero difference red with a dead
 * "OUT OF BALANCE" badge, which is why it stopped being read: at month-end there is
 * almost always a legitimate gap (receipts whose vouchers are not posted yet), so a
 * permanent red banner carries no information.
 *
 * Three states instead of one:
 *   danger   unexplained residual, or the balance cache disagrees with the ledger
 *   warning  a gap exists but every taka of it is attributed to a named cause
 *   hidden   nothing to say
 *
 * And it always ends in a next step — the reconciliation that resolves it.
 */

const MATERIALITY = 0.005
const isMaterial = (v) => Math.abs(Number(v || 0)) >= MATERIALITY

const GLReconciliationBanner = ({ gl, company }) => {
  if (!gl) return null

  const residual = Number(gl.residual_variance ?? gl.difference ?? 0)
  const drift = Number(gl.subledger_drift || 0)
  const gross = Number(gl.difference || 0)

  const needsInvestigation = isMaterial(residual) || isMaterial(drift)
  const explainedGap = !needsInvestigation && isMaterial(gross)
  if (!needsInvestigation && !explainedGap) return null

  const variant = needsInvestigation ? 'danger' : 'warning'
  const reconBase = '/inventory-management/gl-reconciliation'
  // With an in-flight reconciliation, go straight to it; otherwise land on the live
  // preview, which explains the gap without committing anyone to opening a period.
  const href = gl.open_reconciliation_id
    ? `${reconBase}/${gl.open_reconciliation_id}?company=${company}`
    : `${reconBase}?company=${company}&tab=preview`

  return (
    <Alert variant={variant} className="d-flex align-items-center justify-content-between gap-3 flex-wrap p-3 mb-3 border-0 shadow-sm rounded-4">
      <div className="d-flex align-items-start gap-2 min-w-0">
        <IconifyIcon
          icon={needsInvestigation ? 'solar:danger-broken' : 'solar:info-circle-broken'}
          className={`fs-24 text-${variant} flex-shrink-0`}
        />
        <div className="min-w-0">
          <strong className="fs-14 text-dark">
            {needsInvestigation ? 'Inventory does not tie out to the GL' : 'Inventory vs GL gap — fully explained'}
          </strong>

          <div className="fs-12 text-muted mt-1">
            {isMaterial(residual) && (
              <span className="me-3">
                Unexplained: <strong className="text-danger">{fmtMoney(residual)}</strong>
              </span>
            )}
            {isMaterial(drift) && (
              <span className="me-3">
                Subledger drift: <strong className="text-danger">{fmtMoney(drift)}</strong>
              </span>
            )}
            {!needsInvestigation && (
              <span className="me-3">
                Gap of <strong>{fmtMoney(gross)}</strong>, all of it attributed
              </span>
            )}
          </div>

          {gl.top_bucket_label && (
            <div className="fs-12 text-muted mt-1">
              Largest cause: <strong>{gl.top_bucket_label}</strong>
              {gl.top_bucket_amount != null && ` (${fmtMoney(gl.top_bucket_amount)})`}
            </div>
          )}

          {gl.control_account_count === 0 && (
            <div className="fs-12 text-danger mt-1">
              No inventory control accounts are registered yet — the GL side of this comparison is empty until they are.
            </div>
          )}

          {gl.last_closed_period && (
            <div className="fs-11 text-muted mt-1">
              Last signed off: {gl.last_closed_period} ({gl.last_closed_as_of})
            </div>
          )}
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 flex-shrink-0">
        {gl.open_reconciliation_no && (
          <Badge bg={`soft-${variant}`} text={variant} className="fw-semibold">
            {gl.open_reconciliation_no} · {gl.open_reconciliation_status}
          </Badge>
        )}
        <Link href={href} className={`btn btn-${variant} btn-sm rounded-3 fw-semibold`}>
          <IconifyIcon icon="solar:scale-broken" className="fs-16 me-1" />
          {gl.open_reconciliation_id ? 'Open reconciliation' : 'Review reconciliation'}
        </Link>
      </div>
    </Alert>
  )
}

export default GLReconciliationBanner
