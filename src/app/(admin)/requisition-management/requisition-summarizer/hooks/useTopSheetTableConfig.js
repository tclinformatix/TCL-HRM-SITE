import { useLayoutEffect, useMemo, useRef } from 'react'
import { Form } from 'react-bootstrap'
import TypewriterText from '../components/generation/TypewriterText'
import { formatAmount } from '../utils/formatters'
import { IconifyIcon, defineColumn } from '@/core'

const STATUS_BADGES = {
  FALLBACK: {
    className: 'bg-info-subtle text-info border-info-subtle',
    icon: 'solar:shield-check-linear',
    label: 'Exact figures',
    title: 'Some wording came from the exact-figure template because the AI phrase did not carry every number.',
  },
  MANUAL: {
    className: 'bg-secondary-subtle text-secondary border-secondary-subtle',
    icon: 'solar:pen-2-linear',
    label: 'Edited manually',
    title: 'Written by hand. Generate leaves it as it is; use Regenerate summary on this row to replace it.',
  },
  FAILED: {
    className: 'bg-danger-subtle text-danger border-danger-subtle',
    icon: 'solar:danger-circle-linear',
    label: 'Not updated',
    title: 'The last run could not write this project; the previous summary is kept.',
  },
}

const AutoSizingTextarea = ({ value, onChange, disabled, className, style }) => {
  const textareaRef = useRef(null)

  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [value])

  return (
    <Form.Control
      ref={textareaRef}
      as="textarea"
      rows={1}
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={className}
      onInput={(e) => {
        e.currentTarget.style.height = 'auto'
        e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`
      }}
      style={{ resize: 'none', overflow: 'hidden', minHeight: '2.5rem', ...style }}
    />
  )
}

export const useTopSheetTableConfig = ({
  editingRowId,
  editParticulars,
  setEditParticulars,
  editRemarks,
  setEditRemarks,
  rowUpdating,
  handleSaveRow,
  handleCancelEdit,
  handleStartEdit,
  permissions,
  setSelectedHeaderId,
  setShowHistoryModal,
  freshIds,
  isRunning,
  onRegenerate,
}) => {

  const columns = useMemo(
    () => [
      defineColumn({
        key: 'sl',
        label: 'SL',
        align: 'center',
        width: 60,
        render: (val) => <span className="fw-semibold">{val ?? '—'}</span>,
      }),
      defineColumn({
        key: 'project',
        label: 'Project',
        width: 190,
        wrap: true,
        render: (val, row) => (
          <div>
            <span className="fw-semibold">{row.project_name || '—'}</span>
          </div>
        ),
      }),
      defineColumn({
        key: 'particulars',
        label: 'Particulars',
        // No fixed width: the column takes every pixel the fixed columns leave.
        wrap: true,
        render: (val, row) => {
          const isEditing = editingRowId === row.id
          if (isEditing) {
            return (
              <AutoSizingTextarea
                value={editParticulars}
                onChange={(e) => setEditParticulars(e.target.value)}
                disabled={rowUpdating}
                className="form-control-sm border-primary"
                style={{ minWidth: '150px', whiteSpace: 'pre-wrap' }}
              />
            )
          }
          const badge = STATUS_BADGES[row.summary_status]
          return (
            <div className="rs-particulars">
              {val ? <TypewriterText text={val} animate={freshIds?.has(row.id)} /> : <span className="text-muted">—</span>}
              {(badge || row.is_stale) && (
                <div className="d-flex flex-wrap gap-1 mt-1">
                  {badge && (
                    <span className={`badge border fw-medium d-inline-flex align-items-center gap-1 ${badge.className}`} title={badge.title}>
                      <IconifyIcon icon={badge.icon} />
                      {badge.label}
                    </span>
                  )}
                  {row.is_stale && (
                    <span
                      className="badge border fw-medium d-inline-flex align-items-center gap-1 bg-warning-subtle text-warning border-warning-subtle"
                      title="Lines were added, changed or re-staged after this summary was written."
                    >
                      <IconifyIcon icon="solar:refresh-circle-linear" />
                      Lines changed
                    </span>
                  )}
                </div>
              )}
            </div>
          )
        },
      }),
      defineColumn({
        key: 'total_requisition_amount',
        label: 'Amount (BDT)',
        align: 'end',
        width: 130,
        render: (val) => <span className="fw-semibold rs-amount rs-amount--req">{formatAmount(val)}</span>,
      }),
      defineColumn({
        key: 'alread_paid_amount',
        label: 'Paid Amount (BDT)',
        align: 'end',
        width: 130,
        render: (val, row) => <span className="fw-semibold rs-amount rs-amount--paid">{formatAmount(val ?? row?.already_paid_amount)}</span>,
      }),
      defineColumn({
        key: 'total_requisition_due_amount',
        label: 'Due Amount (BDT)',
        align: 'end',
        width: 130,
        render: (val) => <span className="fw-semibold rs-amount rs-amount--due">{formatAmount(val)}</span>,
      }),
      defineColumn({
        key: 'remarks',
        label: 'Remarks',
        width: 170,
        wrap: true,
        render: (val, row) => {
          const isEditing = editingRowId === row.id
          if (isEditing) {
            return (
              <AutoSizingTextarea
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                disabled={rowUpdating}
                className="form-control-sm border-primary"
                style={{ minWidth: '150px', whiteSpace: 'pre-wrap' }}
              />
            )
          }
          return <span className="text-muted small">{val || '—'}</span>
        },
      }),
    ],
    [editingRowId, editParticulars, editRemarks, rowUpdating, setEditParticulars, setEditRemarks, freshIds],
  )

  // Neutral actions first, the forward one last: History, Edit, Regenerate / Cancel, Save.
  const actions = useMemo(
    () => [
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-info',
        visible: permissions.canAuditView,
        visibleWhen: (row) => editingRowId !== row.id,
        onClick: (row) => {
          setSelectedHeaderId(row.id)
          setShowHistoryModal(true)
        },
      },
      {
        key: 'edit',
        label: 'Edit Inline',
        icon: 'solar:pen-2-broken',
        variant: 'soft-primary',
        visible: permissions.canUpdate,
        visibleWhen: (row) => editingRowId !== row.id,
        disabled: rowUpdating,
        onClick: (row) => handleStartEdit(row),
      },
      {
        // Any row, not only failed or stale ones: a hand-edited summary is skipped by
        // Generate, so this is the way to get an AI summary back for it.
        key: 'regenerate',
        label: 'Regenerate summary',
        icon: 'solar:magic-stick-3-broken',
        variant: 'soft-warning',
        visible: permissions.canCreate,
        visibleWhen: (row) => editingRowId !== row.id,
        disabled: isRunning,
        onClick: (row) => onRegenerate?.(row),
      },
      {
        key: 'cancel',
        label: 'Cancel Edit',
        icon: 'solar:close-circle-broken',
        variant: 'soft-secondary',
        visible: permissions.canUpdate,
        visibleWhen: (row) => editingRowId === row.id,
        disabled: rowUpdating,
        onClick: () => handleCancelEdit(),
      },
      {
        key: 'save',
        label: 'Save Changes',
        icon: 'solar:diskette-broken',
        variant: 'soft-success',
        visible: permissions.canUpdate,
        visibleWhen: (row) => editingRowId === row.id,
        disabled: rowUpdating,
        onClick: (row) => handleSaveRow(row.id),
      },
    ],
    [permissions, editingRowId, rowUpdating, handleSaveRow, handleCancelEdit, handleStartEdit, setSelectedHeaderId, setShowHistoryModal, isRunning, onRegenerate],
  )

  return { columns, actions }
}
export default useTopSheetTableConfig
