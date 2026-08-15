'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * One figure in the strip at the top of a self-service portal.
 *
 * Same visual language as the LoanKpiTile on the loan details page — a flat
 * tile with a coloured left edge — rather than the dashboard kit's StatTile,
 * which is a deep-link tile with a hover lift and would invite a click that
 * goes nowhere.
 */
const PortfolioKpiTile = ({ label, value, icon, variant = 'primary', sub }) => (
  <div
    className="rounded-3 p-3 h-100 border"
    style={{
      background: 'var(--bs-tertiary-bg)',
      borderLeft: `3px solid var(--bs-${variant})`,
    }}>
    <div className="d-flex align-items-center justify-content-between gap-2">
      <span
        className="text-muted fs-11 fw-semibold text-uppercase text-truncate"
        style={{ letterSpacing: '0.05em' }}>
        {label}
      </span>
      {icon && <IconifyIcon icon={icon} className={`text-${variant} fs-18 flex-shrink-0`} />}
    </div>
    <h4 className={`mb-0 mt-1 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    {sub && <small className="text-muted d-block text-truncate">{sub}</small>}
  </div>
)

export default PortfolioKpiTile
