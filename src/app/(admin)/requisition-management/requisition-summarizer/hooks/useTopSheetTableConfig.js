import { useLayoutEffect, useMemo, useRef } from 'react'
import { Form } from 'react-bootstrap'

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
}) => {
  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0)
  }

  const columns = useMemo(
    () => [
      {
        key: 'sl',
        label: 'SL',
        align: 'center',
        width: 60,
        render: (val) => <span className="fw-semibold text-dark">{val ?? '—'}</span>,
      },
      {
        key: 'project',
        label: 'Project',
        width: 220,
        render: (val, row) => (
          <div>
            <span className="fw-semibold text-dark">{row.project_name || '—'}</span>
          </div>
        ),
      },
      {
        key: 'particulars',
        label: 'Particulars',
        width: 320,
        wrap: true,
        render: (val, row) => {
          const isEditing = editingRowId === row.id
          if (isEditing) {
            return (
              <AutoSizingTextarea
                value={editParticulars}
                onChange={(e) => setEditParticulars(e.target.value)}
                disabled={rowUpdating}
                className="bg-light border-primary"
                style={{ minWidth: '150px', whiteSpace: 'pre-wrap' }}
              />
            )
          }
          return <span className="text-dark">{val || '—'}</span>
        },
      },
      {
        key: 'total_requisition_amount',
        label: 'Amount (BDT)',
        align: 'end',
        width: 150,
        render: (val) => <span className="fw-semibold rs-amount rs-amount--req">{formatAmount(val)}</span>,
      },
      {
        key: 'alread_paid_amount',
        label: 'Paid Amount (BDT)',
        align: 'end',
        width: 150,
        render: (val, row) => <span className="fw-semibold rs-amount rs-amount--paid">{formatAmount(val ?? row?.already_paid_amount)}</span>,
      },
      {
        key: 'total_requisition_due_amount',
        label: 'Due Amount (BDT)',
        align: 'end',
        width: 160,
        render: (val) => <span className="fw-semibold rs-amount rs-amount--due">{formatAmount(val)}</span>,
      },
      {
        key: 'remarks',
        label: 'Remarks',
        width: 220,
        wrap: true,
        render: (val, row) => {
          const isEditing = editingRowId === row.id
          if (isEditing) {
            return (
              <AutoSizingTextarea
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                disabled={rowUpdating}
                className="bg-light border-primary"
                style={{ minWidth: '150px', whiteSpace: 'pre-wrap' }}
              />
            )
          }
          return <span className="text-muted small">{val || '—'}</span>
        },
      },
    ],
    [editingRowId, editParticulars, editRemarks, rowUpdating, setEditParticulars, setEditRemarks],
  )

  const actions = useMemo(
    () => [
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
    ],
    [permissions, editingRowId, rowUpdating, handleSaveRow, handleCancelEdit, handleStartEdit, setSelectedHeaderId, setShowHistoryModal],
  )

  return { columns, actions }
}
export default useTopSheetTableConfig
