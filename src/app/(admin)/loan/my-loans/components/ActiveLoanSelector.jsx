'use client'

import { Badge, ProgressBar } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

/**
 * The picker above the repayment schedule.
 *
 * Rendered only when the borrower holds more than one open record — with a
 * single loan the strip would be a control with nothing to choose, so the
 * schedule stands alone instead.
 *
 * `getLabel` rather than a key: a loan is named by its type, while an advance
 * has no type and is best identified by the date it was taken.
 */
const defaultLabel = (item) => item.loan_type || formatDate(item.loan_date || item.advance_date, 'Advance')

const ActiveLoanSelector = ({ items = [], selectedId, onSelect, getLabel = defaultLabel }) => {
  if (items.length < 2) return null

  return (
    <div className="d-flex flex-wrap gap-2 mb-3">
      {items.map((item) => {
        const isActive = item.id === selectedId
        const progress = Number(item.repaid_percentage ?? item.recovered_percentage) || 0
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect?.(item.id)}
            className={`btn text-start p-2 rounded-3 border ${isActive ? 'border-primary' : ''}`}
            style={{
              minWidth: '210px',
              background: isActive ? 'var(--bs-primary-bg-subtle)' : 'var(--bs-tertiary-bg)',
            }}>
            <div className="d-flex align-items-center gap-2 mb-1">
              <IconifyIcon
                icon={isActive ? 'solar:check-circle-bold' : 'solar:wallet-broken'}
                className={`fs-16 ${isActive ? 'text-primary' : 'text-muted'}`}
              />
              <span className="fw-semibold fs-13 text-truncate">{getLabel(item)}</span>
              {item.is_settled && (
                <Badge bg="success-subtle" className="text-success fs-10 ms-auto">Cleared</Badge>
              )}
            </div>
            <div className="d-flex justify-content-between fs-12 text-muted">
              <span>Outstanding</span>
              <span className="font-monospace fw-semibold">
                {formatCurrency(item.remaining_balance)}
              </span>
            </div>
            <ProgressBar
              now={progress}
              style={{ height: '4px' }}
              className="mt-1"
              variant={item.is_settled ? 'success' : 'info'}
            />
          </button>
        )
      })}
    </div>
  )
}

export default ActiveLoanSelector
