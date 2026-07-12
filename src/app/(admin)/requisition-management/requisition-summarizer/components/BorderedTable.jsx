'use client'

import { memo } from 'react'
import Button from '@/components/ui/AppButton';
import { Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ActionButton = memo(({ action, record }) => {
  const { label, icon, variant = 'light', visible, visibleWhen, onClick, disabled = false, render } = action

  const globalVisible = typeof visible === 'function' ? visible(record) : visible !== false
  if (!globalVisible) return null

  if (typeof visibleWhen === 'function' && !visibleWhen(record)) return null

  if (typeof render === 'function') {
    return render(record)
  }

  return (
    <Button
      variant={variant}
      size="sm"
      title={label}
      onClick={() => onClick?.(record)}
      disabled={typeof disabled === 'function' ? disabled(record) : disabled}
      className="d-inline-flex align-items-center justify-content-center"
      style={{
 width: '32px',
height: '32px',
padding: 0 
}}>
      {icon && <IconifyIcon icon={icon} className="fs-18" />}
    </Button>
  )
})
ActionButton.displayName = 'ActionButton'

const BorderedTable = ({
  columns = [],
  data = [],
  actions = [],
  loading = false,
  emptyText = 'No records found.',
  footerCells = null,
  className = null,
  showHeader = true,
  showEmpty = true,
  onRowClick = null,
}) => {
  const hasActions = actions.length > 0
  const colSpan = columns.length + (hasActions ? 1 : 0)

  const thStyle = {
    whiteSpace: 'nowrap',
    fontWeight: 600,
    fontSize: '0.78rem',
    letterSpacing: '0.05em',
    color: 'var(--rs-muted, #8a929d)',
    backgroundColor: 'var(--rs-surface-2, var(--bs-light-bg-subtle))',
    paddingTop: '0.75rem',
    paddingBottom: '0.75rem',
  }

  return (
    <div className={['table-responsive border ', className].filter(Boolean).join(' ')}>
      <table className="table table-bordered align-middle text-nowrap table-hover mb-0">
        <colgroup>
          {columns.map((col, index) => (
            <col key={col.id ?? col.key ?? index} style={{ width: col.width }} />
          ))}
          {hasActions && <col style={{ width: 96 }} />}
        </colgroup>
        {showHeader && (
          <thead className="bg-light-subtle">
            <tr>
              {columns.map((col, index) => (
                <th
                  key={col.id ?? col.key ?? index}
                  style={{
                    ...thStyle,
                    width: col.width,
                    textAlign: col.align ?? 'start',
                    whiteSpace: col.wrap ? 'normal' : 'nowrap',
                  }}>
                  {col.label}
                </th>
              ))}
              {hasActions && <th style={{
 ...thStyle,
textAlign: 'end',
width: 96,
minWidth: 96 
}}>Actions</th>}
            </tr>
          </thead>
        )}
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={colSpan} className="text-center py-4">
                <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                <span className="text-muted">Loading records...</span>
              </td>
            </tr>
          ) : data.length === 0 && showEmpty ? (
            <tr>
              <td colSpan={colSpan} className="text-center py-4 text-muted">
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((record, idx) => (
              <tr
                key={record.id ?? idx}
                style={{
 verticalAlign: 'middle',
cursor: onRowClick ? 'pointer' : 'default' 
}}
                onClick={(e) => onRowClick?.(record, e)}>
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
                      {typeof col.render === 'function' ? col.render(value, record) : <span>{value ?? '—'}</span>}
                    </td>
                  )
                })}
                {hasActions && (
                  <td
                    style={{
 whiteSpace: 'nowrap',
width: 96,
minWidth: 96 
}}
                    onClick={(e) => e.stopPropagation?.()}>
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
        {footerCells && footerCells.length > 0 && data.length > 0 && (
          <tfoot>
            <tr
              style={{
                borderTop: '2px solid var(--bs-border-color)',
                backgroundColor: 'var(--rs-surface-3, var(--bs-light-bg-subtle))',
                verticalAlign: 'middle',
              }}>
              {footerCells.map((cell, index) => (
                <td
                  key={index}
                  colSpan={cell.colSpan ?? 1}
                  className={cell.className ?? ''}
                  style={{
                    textAlign: cell.align ?? 'start',
                    whiteSpace: 'nowrap',
                    paddingTop: '0.6rem',
                    paddingBottom: '0.6rem',
                  }}>
                  {cell.content ?? null}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

export default memo(BorderedTable)
