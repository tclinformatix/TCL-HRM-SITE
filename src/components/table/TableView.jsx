'use client'

import { memo, useMemo, useState } from 'react'
import Button from '@/components/ui/AppButton';
import { Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import CopyButton from '@/components/ui/CopyButton'
import StatusBadge from '@/components/ui/StatusBadge'
import EditButton from '@/components/ui/buttons/EditButton'
import DeleteButton from '@/components/ui/buttons/DeleteButton'
import ViewButton from '@/components/ui/buttons/ViewButton'

// ─────────────────────────────────────────────────────────────────────────────
// ActionButton
// ─────────────────────────────────────────────────────────────────────────────
const STANDARD_ACTIONS = {
  view: {
    label: 'View',
    icon: 'solar:eye-broken',
    variant: 'soft-info',
    title: 'View Details'
  },
  edit: {
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    variant: 'soft-warning',
    title: 'Edit'
  },
  delete: {
    label: 'Delete',
    icon: 'solar:trash-bin-trash-broken',
    variant: 'soft-danger',
    title: 'Delete'
  },
  history: {
    label: 'History',
    icon: 'solar:history-broken',
    variant: 'soft-secondary',
    title: 'History'
  },
  acknowledge: {
    label: 'Acknowledge',
    icon: 'solar:check-read-broken',
    variant: 'soft-info',
    title: 'Acknowledge'
  },
  resolve: {
    label: 'Resolve',
    icon: 'solar:check-circle-broken',
    variant: 'soft-success',
    title: 'Resolve'
  },
  submit: {
    label: 'Submit',
    icon: 'solar:check-circle-broken',
    variant: 'soft-success',
    title: 'Submit'
  },
  assess: {
    label: 'Assess',
    icon: 'solar:tuning-square-broken',
    variant: 'soft-info',
    title: 'Assess'
  },
  close: {
    label: 'Close',
    icon: 'solar:check-circle-broken',
    variant: 'soft-success',
    title: 'Close'
  },
  budgeting: {
    label: 'Budget Management',
    icon: 'solar:dollar-minimalistic-broken',
    variant: 'soft-info',
    title: 'Budget Management'
  },
  raiseForPo: {
    label: 'Raise for PO',
    icon: 'solar:file-send-broken',
    variant: 'soft-primary',
    title: 'Raise for PO'
  },
  clone: {
    label: 'Clone',
    icon: 'solar:copy-broken',
    variant: 'soft-primary',
    title: 'Clone'
  }
}

// Canonical row-action render order: neutral/utility actions leftmost, negative/undo actions
// in the middle, forward/workflow-progressing actions rightmost (ending on the strongest
// positive action). Enforced regardless of the order the `actions` prop lists them in, so
// every table renders consistently. Unknown/custom keys fall through to the end (rightmost).
const ROW_ACTION_ORDER = [
  'view', 'edit', 'clone', 'export', 'exportPdf', 'download_pdf', 'download', // neutral / utility
  'cancel', 'delete', 'history', // negative / undo / history
  'save', 'acknowledge', 'assess', 'resolve', 'submit', 'close', 'budgeting', 'raiseForPo', // forward / positive
]

const ActionButton = memo(({ action, record, can }) => {
  const standard = STANDARD_ACTIONS[action.key] || {}

  // Enforce standard styles for known keys to guarantee design consistency.
  // If action.key is not in STANDARD_ACTIONS, fall back to action properties.
  const label = action.label ?? standard.label ?? ''
  const rawIcon = typeof action.icon === 'function' ? action.icon(record) : (action.icon ?? standard.icon)
  const icon = rawIcon === 'spinner' ? null : rawIcon
  const variant = typeof action.variant === 'function' ? action.variant(record) : (action.variant ?? standard.variant ?? 'light')

  const {
    visible,
    visibleWhen, // ← NEW: per-row guard (record) => boolean
    onClick,
    disabled = false,
    loading = false,
  } = action

  const [clickedLoading, setClickedLoading] = useState(false)

  // 1. Global permission gate — if false, never render for any row
  let globalVisible = true
  if (visible !== undefined) {
    globalVisible = typeof visible === 'function' ? visible(record) : visible !== false
  } else if (can) {
    if (action.key === 'edit') {
      globalVisible = !!can.update
    } else if (action.key === 'delete') {
      globalVisible = !!can.delete
    } else if (action.key === 'history') {
      globalVisible = !!(can.auditView || can.auditViewModel)
    } else if (action.key === 'view') {
      globalVisible = !!can.view
    } else if (action.key === 'submit') {
      globalVisible = !!can.submit
    } else if (action.key === 'raiseForPo') {
      globalVisible = !!can.raiseForPo
    } else if (action.key === 'acknowledge') {
      globalVisible = !!can.acknowledge
    } else if (action.key === 'resolve') {
      globalVisible = !!can.resolve
    } else if (action.key === 'assess') {
      globalVisible = !!can.assess
    } else if (action.key === 'close') {
      globalVisible = !!can.close
    } else if (action.key === 'clone') {
      globalVisible = !!can.create
    }
  }

  if (!globalVisible) return null

  // 2. Per-row condition — if provided and returns false, hide for this row
  if (typeof visibleWhen === 'function' && !visibleWhen(record)) return null

  const isLoading = (typeof loading === 'function' ? loading(record) : loading) || clickedLoading
  const isDisabled = (typeof disabled === 'function' ? disabled(record) : disabled) || isLoading

  const resolvedTitle = typeof action.title === 'function'
    ? action.title(record)
    : (action.title || standard.title || label)

  const handleClick = async () => {
    if (isDisabled) return
    
    const isNavigationAction =
      (action.key === 'view' || action.key === 'budgeting' || label?.toLowerCase() === 'view') &&
      action.isNavigation !== false
    
    if (isNavigationAction) {
      setClickedLoading(true)
      const timeoutId = setTimeout(() => {
        setClickedLoading(false)
      }, 3000)

      try {
        const result = onClick?.(record)
        if (result instanceof Promise) {
          await result
          clearTimeout(timeoutId)
          setClickedLoading(false)
        }
      } catch (err) {
        console.error('Action onClick error:', err)
        clearTimeout(timeoutId)
        setClickedLoading(false)
      }
    } else {
      // Standard instantaneous execution for modal trigger / dialog buttons
      try {
        const result = onClick?.(record)
        if (result instanceof Promise) {
          setClickedLoading(true)
          await result
        }
      } catch (err) {
        console.error('Action onClick error:', err)
      } finally {
        setClickedLoading(false)
      }
    }
  }

  const commonProps = {
    variant,
    size: 'sm',
    onClick: handleClick,
    disabled: isDisabled,
    loading: isLoading,
    iconOnly: true,
    style: { pointerEvents: isDisabled ? 'none' : 'auto' },
  }

  let renderedButton = null
  if (action.key === 'edit') {
    renderedButton = <EditButton {...commonProps} />
  } else if (action.key === 'delete') {
    renderedButton = <DeleteButton {...commonProps} />
  } else if (action.key === 'view') {
    renderedButton = <ViewButton {...commonProps} />
  } else {
    renderedButton = (
      <Button
        variant={variant}
        size="sm"
        onClick={handleClick}
        disabled={isDisabled}
        className="d-inline-flex align-items-center justify-content-center"
        style={{
 width: '32px',
height: '32px',
padding: 0,
pointerEvents: isDisabled ? 'none' : 'auto' 
}}>
        {isLoading ? (
          <Spinner animation="border" size="sm" style={{
 width: '1rem',
height: '1rem' 
}} />
        ) : (
          icon && <IconifyIcon icon={icon} className="fs-18" />
        )}
      </Button>
    )
  }

  return (
    <span title={resolvedTitle} className="d-inline-block">
      {renderedButton}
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
  rowLoading = null,
  srStartsFrom = 0,
  showSerial = true,
  rowClassName = null, // (record) => string
  /**
   * footerCells: optional array of { content, colSpan, align, className }
   * Renders a <tfoot> row after all data rows.
   */
  footerCells = null,
  underlineColumn = '', // ← NEW: specify column key to underline on row hover
  can = null, // ← NEW: pass can object for standard permission checking
  wrapperStyle = null,
  isNavigation = true,
}) => {
  const orderedActions = useMemo(() => {
    return [...actions].sort((a, b) => {
      if (a.key === 'history' && b.key !== 'history') return 1
      if (b.key === 'history' && a.key !== 'history') return -1
      if (a.key === 'delete' && b.key !== 'delete') return 1
      if (b.key === 'delete' && a.key !== 'delete') return -1
      const ai = ROW_ACTION_ORDER.indexOf(a.key)
      const bi = ROW_ACTION_ORDER.indexOf(b.key)
      return (ai === -1 ? Infinity : ai) - (bi === -1 ? Infinity : bi)
    })
  }, [actions])

  const [clickedRowId, setClickedRowId] = useState(null)

  const handleRowClick = async (record, idx, e) => {
    if (clickedRowId !== null) return

    // Don't trigger loading on clicks to interactive elements (buttons, links, selects, inputs, checkboxes)
    const tagName = e.target.tagName?.toLowerCase()
    if (
      tagName === 'button' ||
      tagName === 'a' ||
      tagName === 'input' ||
      tagName === 'select' ||
      tagName === 'textarea' ||
      e.target.closest('.btn') ||
      e.target.closest('.dropdown') ||
      e.target.closest('a') ||
      e.target.closest('input')
    ) {
      return
    }

    if (!isNavigation) {
      onRowClick?.(record, e)
      return
    }

    const rowId = record.id ?? idx
    setClickedRowId(rowId)

    // Safety timeout: clear loading spinner after 4 seconds in case there is no page unmount/navigation
    const timeoutId = setTimeout(() => {
      setClickedRowId((prev) => (prev === rowId ? null : prev))
    }, 4000)

    try {
      const result = onRowClick?.(record, e)
      if (result instanceof Promise) {
        await result
        clearTimeout(timeoutId)
        setClickedRowId((prev) => (prev === rowId ? null : prev))
      }
    } catch (err) {
      console.error('Row click handler error:', err)
      clearTimeout(timeoutId)
      setClickedRowId((prev) => (prev === rowId ? null : prev))
    }
  }

  const isRowLoading = (record, idx) => {
    return (rowLoading === true) || 
      (typeof rowLoading === 'function' ? rowLoading(record, idx) : rowLoading === (record.id ?? idx)) ||
      (clickedRowId === (record.id ?? idx))
  }

  const hasActions = actions.length > 0
  const colSpan = columns.length + (hasActions ? 1 : 0) + (showSerial ? 1 : 0)

  const checkboxCol = columns.find((col) => col.key === 'checkbox')
  const otherColumns = columns.filter((col) => col.key !== 'checkbox')

  const thStyle = {
    whiteSpace: 'nowrap',
    fontWeight: 600,
    fontSize: '0.78rem',
    letterSpacing: '0.05em',
    color: '#8a929d',
    backgroundColor: 'var(--bs-light)',
    paddingTop: '0.75rem',
    paddingBottom: '0.75rem',
    position: 'sticky',
    top: 0,
    zIndex: 1,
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
      const loadingRow = isRowLoading(record, idx)
      return (
        <tr
          key={record.id ?? idx}
          className={customClass}
          style={{
            verticalAlign: 'middle',
            cursor: loadingRow ? 'wait' : (onRowClick ? 'pointer' : 'default'),
            opacity: loadingRow ? 0.7 : 1,
            pointerEvents: loadingRow ? 'none' : 'auto',
          }}
          onClick={onRowClick && !loadingRow ? (e) => handleRowClick(record, idx, e) : undefined}>
          {checkboxCol && (
            <td
              key={checkboxCol.id ?? checkboxCol.key}
              style={{
                width: checkboxCol.width,
                textAlign: checkboxCol.align ?? 'start',
                whiteSpace: 'nowrap',
                verticalAlign: 'middle',
              }}>
              {typeof checkboxCol.render === 'function' ? checkboxCol.render(record[checkboxCol.key], record) : <span className="text-dark">{record[checkboxCol.key] ?? '—'}</span>}
            </td>
          )}

          {showSerial && (
            <td className="text-muted" style={{ width: 40 }}>
              {loadingRow ? (
                <Spinner
                  animation="border"
                  variant="primary"
                  size="sm"
                  style={{ width: '1rem', height: '1rem' }}
                />
              ) : underlineColumn === 'serial' || underlineColumn === '#' ? (
                <span className="row-hover-underline">{idx + srStartsFrom + 1}</span>
              ) : (
                idx + srStartsFrom + 1
              )}
            </td>
          )}

          {otherColumns.map((col, colIdx) => {
            const value = col.key != null ? record[col.key] : undefined
            let cellContent
            if (typeof col.render === 'function') {
              cellContent = col.render(value, record)
            } else if (
              col.key &&
              (col.key.toLowerCase().endsWith('status') ||
                col.key.toLowerCase() === 'status_display' ||
                col.key.toLowerCase() === 'is_active' ||
                col.key.toLowerCase() === 'active' ||
                col.key.toLowerCase() === 'is_current')
            ) {
              cellContent = <StatusBadge value={value} status_display={record?.status_display} />
            } else {
              cellContent = <span className="text-dark">{value ?? '—'}</span>
            }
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
            if (colIdx === 0 && !showSerial && loadingRow) {
              cellContent = (
                <div className="d-flex align-items-center gap-2">
                  <Spinner
                    animation="border"
                    variant="primary"
                    size="sm"
                    style={{ width: '1rem', height: '1rem', flexShrink: 0 }}
                  />
                  {cellContent}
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
            <td className="sticky-action-col" style={{
              whiteSpace: 'nowrap',
              width: 1
            }} onClick={(e) => e.stopPropagation?.()}>
              <div className="d-flex gap-1 align-items-center justify-content-end">
                {orderedActions.map((action) => (
                  <ActionButton key={action.key} action={action} record={record} can={can} />
                ))}
              </div>
            </td>
          )}
        </tr>
      )
    })
  }

  return (
    <div className="table-responsive" style={wrapperStyle}>
      <style>{`
        .sticky-action-header {
            position: sticky !important;
            right: 0 !important;
            top: 0 !important;
            background-color: var(--bs-light, #f8fafc) !important;
            z-index: 12 !important;
            border-left: 1px solid var(--bs-border-color, #e2e8f0) !important;
            white-space: nowrap !important;
            box-shadow: -4px 0 8px -4px rgba(0,0,0,0.15), inset 0 0 0 9999px var(--bs-table-accent-bg, transparent) !important;
        }
        .sticky-action-col {
            position: sticky !important;
            right: 0 !important;
            background-color: var(--bs-card-bg, var(--bs-body-bg, #fff)) !important;
            z-index: 10 !important;
            border-left: 1px solid var(--bs-border-color, #e2e8f0) !important;
            box-shadow: -4px 0 8px -4px rgba(0,0,0,0.15), inset 0 0 0 9999px var(--bs-table-accent-bg, transparent) !important;
        }
      `}</style>
      <table
        className={['table align-middle text-nowrap table-hover mb-0', striped ? 'table-striped' : '', bordered ? 'table-bordered' : '']
          .filter(Boolean)
          .join(' ')}>
        <thead className="bg-light-subtle">
          <tr>
            {checkboxCol && (
              <th
                key={checkboxCol.id ?? checkboxCol.key}
                style={{
                  ...thStyle,
                  width: checkboxCol.width,
                  textAlign: checkboxCol.align ?? 'start',
                }}>
                {checkboxCol.label}
              </th>
            )}
            {showSerial && <th style={{
 ...thStyle,
width: 40 
}}>#</th>}
            {otherColumns.map((col, ind) => (
              <th
                key={col.id ?? col.key ?? ind}
                style={{
                  ...thStyle,
                  // Headers are nowrap by default, which makes a long label — not `width` —
                  // the column's real minimum. `headerWhiteSpace: 'normal'` lets a column opt
                  // into wrapping its header onto two lines so `width` is honoured.
                  whiteSpace: col.headerWhiteSpace ?? thStyle.whiteSpace,
                  width: col.width,
                  textAlign: col.align ?? 'start',
                }}>
                {col.label}
              </th>
            ))}
            {hasActions && <th className="sticky-action-header" style={{
            ...thStyle,
            textAlign: 'center' 
            }}>Actions</th>}
          </tr>
        </thead>
        <tbody>{renderBody()}</tbody>
        {footerCells && footerCells.length > 0 && data.length > 0 && (
          <tfoot>
            <tr style={{
              verticalAlign: 'middle',
            }}>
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
                    borderTop: '2px solid var(--bs-border-color)',
                    backgroundColor: 'var(--bs-light)',
                    position: 'sticky',
                    bottom: 0,
                    zIndex: 1,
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
