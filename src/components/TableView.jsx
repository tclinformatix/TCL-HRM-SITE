'use client'

import { memo, useState } from 'react'
import Button from '@/components/AppButton';
import { Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

// ─────────────────────────────────────────────────────────────────────────────
// CopyButton
// ─────────────────────────────────────────────────────────────────────────────
const CopyButton = memo(({ text, label }) => {
  const [copied, setCopied] = useState(false)
  const handleCopy = (e) => {
    e.stopPropagation()
    navigator.clipboard.writeText(text)
      .then(() => {
        setCopied(true)
        showToast(`${label || 'Value'} copied to clipboard!`, 'success')
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {
        showToast('Failed to copy to clipboard', 'danger')
      })
  }

  return (
    <button
      type="button"
      className="btn btn-link p-0 border-0 shadow-none d-inline-flex align-items-center text-muted"
      onClick={handleCopy}
      title={copied ? 'Copied!' : `Copy ${label || 'value'}`}
      style={{ cursor: 'pointer', transition: 'color 0.15s' }}
      onMouseOver={(e) => {
        e.currentTarget.style.color = 'var(--bs-primary)'
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.color = ''
      }}
    >
      <IconifyIcon icon={copied ? 'solar:check-read-broken' : 'solar:copy-broken'} className="fs-16" />
    </button>
  )
})
CopyButton.displayName = 'CopyButton'

// ─────────────────────────────────────────────────────────────────────────────
// ActionButton
// ─────────────────────────────────────────────────────────────────────────────
const ActionButton = memo(({ action, record }) => {
  const {
    label,
    icon,
    variant = 'light',
    visible,
    visibleWhen, // ← NEW: per-row guard (record) => boolean
    onClick,
    disabled = false,
    loading = false,
  } = action

  // 1. Global permission gate — if false, never render for any row
  const globalVisible = typeof visible === 'function' ? visible(record) : visible !== false
  if (!globalVisible) return null

  // 2. Per-row condition — if provided and returns false, hide for this row
  if (typeof visibleWhen === 'function' && !visibleWhen(record)) return null

  const isLoading = typeof loading === 'function' ? loading(record) : loading
  const isDisabled = (typeof disabled === 'function' ? disabled(record) : disabled) || isLoading

  const resolvedTitle = typeof action.title === 'function'
    ? action.title(record)
    : (action.title || label)

  return (
    <span title={resolvedTitle} className="d-inline-block">
      <Button
        variant={variant}
        size="sm"
        onClick={() => !isLoading && onClick?.(record)}
        disabled={isDisabled}
        className="d-inline-flex align-items-center justify-content-center"
        style={{ width: '32px', height: '32px', padding: 0, pointerEvents: isDisabled ? 'none' : 'auto' }}>
        {isLoading ? (
          <Spinner animation="border" size="sm" style={{ width: '1rem', height: '1rem' }} />
        ) : (
          icon && <IconifyIcon icon={icon} className="fs-18" />
        )}
      </Button>
    </span>
  )
})
ActionButton.displayName = 'ActionButton'

// ─────────────────────────────────────────────────────────────────────────────
// TableView
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Pure, stateless, reusable table.
 * No filtering or pagination — own those in the parent.
 */
const TableView = ({
  data = [],
  columns = [],
  actions = [],
  loading = false,
  emptyText = 'No records found.',
  emptyAction = null,
  striped = false,
  bordered = true,
  onRowClick = null,
  srStartsFrom = 0,
  showSerial = true,
  rowClassName = null, // (record) => string
  /**
   * footerCells: optional array of { content, colSpan, align, className }
   * Renders a <tfoot> row after all data rows.
   */
  footerCells = null,
  underlineColumn = '', // ← NEW: specify column key to underline on row hover
}) => {
  const hasActions = actions.length > 0
  const colSpan = columns.length + (hasActions ? 1 : 0) + (showSerial ? 1 : 0)

  const thStyle = {
    whiteSpace: 'nowrap',
    fontWeight: 600,
    fontSize: '0.78rem',
    letterSpacing: '0.05em',
    color: '#8a929d',
    backgroundColor: 'var(--bs-light-bg-subtle)',
    paddingTop: '0.75rem',
    paddingBottom: '0.75rem',
  }

  const renderBody = () => {
    if (loading) {
      return (
        <tr>
          <td colSpan={colSpan} className="text-center py-5 border-0">
            <Spinner animation="border" variant="primary" size="sm" className="me-2" />
            <span className="text-muted">Loading records…</span>
          </td>
        </tr>
      )
    }

    if (!data.length) {
      return (
        <tr>
          <td colSpan={colSpan} className="text-center py-5 border-0">
            <IconifyIcon icon="solar:inbox-broken" className="text-muted d-block mx-auto mb-1" style={{ fontSize: 38 }} />
            <span className="text-muted d-block">{emptyText}</span>
            {emptyAction?.onClick && (
              <Button variant={emptyAction.variant || 'primary'} size="sm" className="mt-3" onClick={emptyAction.onClick}>
                {emptyAction.icon && <IconifyIcon icon={emptyAction.icon} className="" />}
                {emptyAction.label || 'Create'}
              </Button>
            )}
          </td>
        </tr>
      )
    }

    return data.map((record, idx) => {
      const customClass = typeof rowClassName === 'function' ? rowClassName(record) : rowClassName || ''
      return (
        <tr
          key={record.id ?? idx}
          className={customClass}
          style={{ verticalAlign: 'middle', cursor: onRowClick ? 'pointer' : 'default' }}
          onClick={(e) => onRowClick?.(record, e)}>
          {showSerial && (
            <td className="text-muted" style={{ width: 40 }}>
              {underlineColumn === 'serial' || underlineColumn === '#' ? (
                <span className="row-hover-underline">{idx + srStartsFrom + 1}</span>
              ) : (
                idx + srStartsFrom + 1
              )}
            </td>
          )}

          {columns.map((col) => {
            const value = col.key != null ? record[col.key] : undefined
            let cellContent = typeof col.render === 'function' ? col.render(value, record) : <span className="text-dark">{value ?? '—'}</span>
            if (col.underlineOnHover || (underlineColumn && col.key === underlineColumn)) {
              cellContent = <span className="row-hover-underline">{cellContent}</span>
            }
            if (col.copyable && value != null && value !== '') {
              cellContent = (
                <div className="d-flex align-items-center justify-content-between gap-2 w-100">
                  <span className="text-wrap">{cellContent}</span>
                  <CopyButton text={String(value)} label={col.label} />
                </div>
              )
            }
            return (
              <td
                key={col.id ?? col.key}
                style={{
                  width: col.width,
                  textAlign: col.align ?? 'start',
                  whiteSpace: col.whiteSpace ?? 'nowrap',
                  verticalAlign: 'middle',
                }}>
                {cellContent}
              </td>
            )
          })}

          {hasActions && (
            <td style={{ whiteSpace: 'nowrap', width: 1 }} onClick={(e) => e.stopPropagation?.()}>
              <div className="d-flex gap-1 align-items-center justify-content-end">
                {actions.map((action) => (
                  <ActionButton key={action.key} action={action} record={record} />
                ))}
              </div>
            </td>
          )}
        </tr>
      )
    })
  }

  return (
    <div className="table-responsive">
      <table
        className={['table align-middle text-nowrap table-hover mb-0', striped ? 'table-striped' : '', bordered ? 'table-bordered' : '']
          .filter(Boolean)
          .join(' ')}>
        <thead className="bg-light-subtle">
          <tr>
            {showSerial && <th style={{ ...thStyle, width: 40 }}>#</th>}
            {columns.map((col, ind) => (
              <th
                key={ind}
                style={{
                  ...thStyle,
                  width: col.width,
                  textAlign: col.align ?? 'start',
                }}>
                {col.label}
              </th>
            ))}
            {hasActions && <th style={{ ...thStyle, textAlign: 'end' }}>Actions</th>}
          </tr>
        </thead>
        <tbody>{renderBody()}</tbody>
        {footerCells && footerCells.length > 0 && data.length > 0 && (
          <tfoot>
            <tr style={{ borderTop: '2px solid var(--bs-border-color)', backgroundColor: 'var(--bs-light-bg-subtle)', verticalAlign: 'middle' }}>
              {footerCells.map((cell, i) => (
                <td
                  key={i}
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

export default memo(TableView)
