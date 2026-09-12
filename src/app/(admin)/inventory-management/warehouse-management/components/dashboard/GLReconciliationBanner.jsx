'use client'

import { Badge } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtMoney } from './dashboardHelpers'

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
  const href = gl.open_reconciliation_id
    ? `${reconBase}/${gl.open_reconciliation_id}?company=${company}`
    : `${reconBase}?company=${company}&tab=preview`

  const isDanger = needsInvestigation
  const bannerBg = isDanger
    ? 'rgba(239, 68, 68, 0.08)'
    : 'rgba(96, 74, 227, 0.08)'
  const bannerBorder = isDanger
    ? 'rgba(239, 68, 68, 0.22)'
    : 'rgba(96, 74, 227, 0.22)'
  const iconBg = isDanger
    ? 'rgba(239, 68, 68, 0.15)'
    : 'rgba(96, 74, 227, 0.15)'
  const iconColor = isDanger ? '#f87171' : '#818cf8'
  const btnVariant = isDanger ? 'danger' : 'primary'

  return (
    <div
      className="d-flex align-items-center justify-content-between gap-3 flex-wrap p-3 mb-3 rounded-3"
      style={{
        backgroundColor: bannerBg,
        border: `1px solid ${bannerBorder}`,
        transition: 'all 0.2s ease',
      }}
    >
      <div className="d-flex align-items-start gap-2.5 min-w-0">
        <div
          className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 mt-0.5"
          style={{
            width: 34,
            height: 34,
            backgroundColor: iconBg,
            color: iconColor,
          }}
        >
          <IconifyIcon
            icon={isDanger ? 'solar:danger-triangle-bold-duotone' : 'solar:info-circle-bold-duotone'}
            className="fs-20"
          />
        </div>
        <div className="min-w-0">
          <strong className="fs-14 text-body d-block">
            {needsInvestigation ? 'Inventory does not tie out to the GL' : 'Inventory vs GL gap — fully explained'}
          </strong>

          <div className="fs-12 text-muted mt-1">
            {isMaterial(residual) && (
              <span className="me-3">
                Unexplained: <strong className="text-danger font-monospace">{fmtMoney(residual)}</strong>
              </span>
            )}
            {isMaterial(drift) && (
              <span className="me-3">
                Subledger drift: <strong className="text-danger font-monospace">{fmtMoney(drift)}</strong>
              </span>
            )}
            {!needsInvestigation && (
              <span className="me-3">
                Gap of <strong className="text-body font-monospace">{fmtMoney(gross)}</strong>, all of it attributed
              </span>
            )}
          </div>

          {gl.top_bucket_label && (
            <div className="fs-12 text-muted mt-1">
              Largest cause: <strong className="text-body">{gl.top_bucket_label}</strong>
              {gl.top_bucket_amount != null && <span className="font-monospace"> ({fmtMoney(gl.top_bucket_amount)})</span>}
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
          <Badge bg={`soft-${btnVariant}`} text={btnVariant} className="fw-semibold">
            {gl.open_reconciliation_no} · {gl.open_reconciliation_status}
          </Badge>
        )}
        <Link
          href={href}
          className={`btn btn-soft-${btnVariant} btn-sm rounded-pill fw-semibold d-inline-flex align-items-center gap-1 px-3`}
          style={{ height: 32 }}
        >
          <IconifyIcon icon="solar:scale-bold-duotone" className="fs-16" />
          {gl.open_reconciliation_id ? 'Open Reconciliation' : 'Review Reconciliation'}
        </Link>
      </div>
    </div>
  )
}

export default GLReconciliationBanner
