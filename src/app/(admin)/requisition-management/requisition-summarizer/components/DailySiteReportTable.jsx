'use client'

import { memo } from 'react'
import { Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ActionButton = memo(({ action, record }) => {
  const { label, icon, variant = 'light', visible, visibleWhen, onClick, disabled = false } = action

  const globalVisible = typeof visible === 'function' ? visible(record) : visible !== false
  if (!globalVisible) return null

  if (typeof visibleWhen === 'function' && !visibleWhen(record)) return null

  return (
    <Button
      variant={variant}
      size="sm"
      title={label}
      onClick={() => onClick?.(record)}
      disabled={typeof disabled === 'function' ? disabled(record) : disabled}
      className="d-inline-flex align-items-center justify-content-center"
      style={{ width: '32px', height: '32px', padding: 0 }}>
      {icon && <IconifyIcon icon={icon} className="fs-18" />}
    </Button>
  )
})
ActionButton.displayName = 'ActionButton'

const DailySiteReportTable = ({ title, data = [], columns = [], actions = [], loading = false, emptyText = 'No records found.' }) => {
  const hasActions = actions.length > 0
  const colSpan = columns.length + (hasActions ? 1 : 0)

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
    }).format(amount || 0)
  }

  const getLineAmount = (item) => {
    const amount = item?.amount ?? item?.requisition_amount ?? item?.req_amount ?? item?.line_amount ?? item?.total_amount
    return Number(amount || 0)
  }

  const totals = data.reduce(
    (acc, item) => {
      acc.amount += getLineAmount(item)
      acc.paid += Number(item?.paid || 0)
      acc.due += Number(item?.due || 0)
      acc.approved += Number(item?.approved_amount || 0)
      return acc
    },
    { amount: 0, paid: 0, due: 0, approved: 0 },
  )

  return (
    <div>
      {title && <div className="ds-report-section-title">{title}</div>}
      <div className="table-responsive">
        <table className="table ds-report-table table-bordered mb-0">
          <thead>
            <tr>
              {columns.map((col, index) => (
                <th
                  key={col.id ?? col.key ?? index}
                  style={{
                    width: col.width,
                    textAlign: col.align ?? 'start',
                    whiteSpace: col.wrap ? 'normal' : 'nowrap',
                    textTransform: 'uppercase',
                    fontSize: '0.72rem',
                    letterSpacing: '0.03em',
                    color: '#111',
                  }}>
                  {col.label}
                </th>
              ))}
              {hasActions && (
                <th
                  style={{
                    textAlign: 'end',
                    whiteSpace: 'nowrap',
                    textTransform: 'uppercase',
                    fontSize: '0.72rem',
                    letterSpacing: '0.03em',
                    color: '#111',
                  }}>
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={colSpan} className="text-center py-4">
                  <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                  <span className="text-muted">Loading records…</span>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="text-center py-4 text-muted">
                  {emptyText}
                </td>
              </tr>
            ) : (
              data.map((record, idx) => (
                <tr key={record.id ?? idx}>
                  {columns.map((col) => {
                    const value = col.key != null ? record[col.key] : undefined
                    return (
                      <td
                        key={col.id ?? col.key}
                        style={{
                          width: col.width,
                          textAlign: col.align ?? 'start',
                          whiteSpace: col.wrap ? 'normal' : 'nowrap',
                          verticalAlign: 'middle',
                        }}>
                        {typeof col.render === 'function' ? col.render(value, record) : <span className="text-dark">{value ?? '—'}</span>}
                      </td>
                    )
                  })}
                  {hasActions && (
                    <td style={{ whiteSpace: 'nowrap', width: 1 }}>
                      <div className="d-flex gap-1 align-items-center justify-content-end">
                        {actions.map((action) => (
                          <ActionButton key={action.key} action={action} record={record} />
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
          {data.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={3} className="ds-report-total-label fw-semibold">
                  Total
                </td>
                <td className="fw-semibold text-end">{formatCurrency(totals.amount)}</td>
                <td className="fw-semibold text-end">{formatCurrency(totals.paid)}</td>
                <td className="fw-semibold text-end">{formatCurrency(totals.due)}</td>
                <td className="fw-semibold text-end">{formatCurrency(totals.approved)}</td>
                <td className="text-muted">—</td>
                {hasActions && <td />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}

export default memo(DailySiteReportTable)
