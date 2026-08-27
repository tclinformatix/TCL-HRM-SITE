'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * KpiTile — one at-a-glance figure in a details page's stats strip.
 *
 * Theme-safe by construction: the background is `--bs-tertiary-bg` and the accent
 * is `--bs-{variant}`, both of which the theme redefines, so a tile needs no
 * dark-mode override and cannot end up with dark text on a dark card. That is
 * the whole reason this exists as a component — the pages that hand-rolled their
 * own version each grew a block of `html[data-bs-theme='dark'] …` rules to patch
 * colours they had hardcoded.
 *
 * `value` is rendered monospace so a column of figures aligns on the decimal
 * point; pass a string that is already formatted.
 */
const KpiTile = ({ label, value, icon, variant = 'primary', sub, onClick, title }) => (
  <div
    className={`rounded-3 p-3 h-100 border ${onClick ? 'cursor-pointer' : ''}`}
    role={onClick ? 'button' : undefined}
    title={title}
    onClick={onClick}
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

export default KpiTile
