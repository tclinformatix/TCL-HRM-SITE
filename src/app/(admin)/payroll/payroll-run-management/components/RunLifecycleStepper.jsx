'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'

/**
 * Where a payroll run is in its life: Draft → Calculated → Finalized → Approved → Paid.
 *
 * Each stage shows when it was reached where the run records it. The current stage is
 * highlighted, stages behind it are ticked, and a cancelled run says so instead of
 * pretending to be somewhere on the line. PROCESSING is shown as Calculated in progress.
 */
const STAGES = [
  { key: 'DRAFT', label: 'Draft', icon: 'solar:document-add-broken', at: 'created_at' },
  { key: 'CALCULATED', label: 'Calculated', icon: 'solar:calculator-broken', at: 'calculation_completed_at' },
  { key: 'FINALIZED', label: 'Finalized', icon: 'solar:check-read-broken', at: 'finalized_at' },
  { key: 'APPROVED', label: 'Approved', icon: 'solar:shield-check-broken', at: 'approved_at' },
  { key: 'PAID', label: 'Paid', icon: 'solar:wallet-money-broken', at: null },
]

const RunLifecycleStepper = ({ run }) => {
  const status = String(run?.status || 'DRAFT').toUpperCase()
  const cancelled = status === 'CANCELLED'
  const processing = status === 'PROCESSING'
  const currentIndex = processing
    ? 1
    : Math.max(0, STAGES.findIndex((stage) => stage.key === status))

  return (
    <div className="d-flex align-items-center flex-wrap gap-2 gap-md-0 px-3 py-3 rounded-3 border"
      style={{ background: 'var(--bs-tertiary-bg)' }}>
      {STAGES.map((stage, index) => {
        const done = !cancelled && index < currentIndex
        const current = !cancelled && index === currentIndex
        const tone = current ? 'primary' : done ? 'success' : 'secondary'
        const when = stage.at ? run?.[stage.at] : null
        return (
          <div key={stage.key} className="d-flex align-items-center flex-grow-1" style={{ minWidth: 140 }}>
            <div className="d-flex align-items-center gap-2">
              <span
                className={`d-inline-flex align-items-center justify-content-center rounded-circle border border-2 border-${tone} ${current ? `bg-${tone} text-white` : `text-${tone}`}`}
                style={{ width: 34, height: 34 }}>
                <IconifyIcon
                  icon={done ? 'solar:check-circle-bold' : (current && processing ? 'solar:refresh-circle-broken' : stage.icon)}
                  className="fs-18" />
              </span>
              <div className="lh-sm">
                <div className={`fw-semibold fs-13 ${current ? 'text-primary' : done ? 'text-body' : 'text-muted'}`}>
                  {stage.label}{current && processing && ' …'}
                </div>
                <small className="text-muted fs-11">
                  {when && (done || current) ? formatDate(when) : (current ? 'Current' : ' ')}
                </small>
              </div>
            </div>
            {index < STAGES.length - 1 && (
              <div className={`flex-grow-1 mx-2 d-none d-md-block border-top border-2 ${done ? 'border-success' : 'border-secondary-subtle'}`} />
            )}
          </div>
        )
      })}
      {cancelled && (
        <span className="badge bg-danger-subtle text-danger ms-auto fs-12">
          <IconifyIcon icon="solar:close-circle-broken" className="me-1" />Cancelled
        </span>
      )}
    </div>
  )
}

export default RunLifecycleStepper
