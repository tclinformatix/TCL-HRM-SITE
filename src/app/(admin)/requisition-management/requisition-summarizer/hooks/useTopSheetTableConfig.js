import { useMemo } from 'react'
import { Form, Badge } from 'react-bootstrap'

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
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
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
            <span className="fw-semibold text-dark">{row.project?.project_name || '—'}</span>
            <div className="small text-muted font-monospace">{row.project?.project_code || '—'}</div>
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
              <Form.Control
                type="text"
                value={editParticulars}
                onChange={(e) => setEditParticulars(e.target.value)}
                disabled={rowUpdating}
                size="sm"
                className="bg-light border-primary"
                style={{ minWidth: '150px' }}
              />
            )
          }
          return <span className="text-dark">{val || '—'}</span>
        },
      },
      {
        key: 'total_requisition_amount',
        label: ' Amount',
        align: 'end',
        width: 150,
        render: (val) => <span className="fw-semibold text-warning-emphasis">{formatCurrency(val)}</span>,
      },
      {
        key: 'alread_paid_amount',
        label: ' Paid Amount',
        align: 'end',
        width: 150,
        render: (val, row) => <span className="fw-semibold text-success">{formatCurrency(val ?? row?.already_paid_amount)}</span>,
      },
      {
        key: 'total_requisition_due_amount',
        label: ' Due Amount',
        align: 'end',
        width: 160,
        render: (val) => <span className="fw-semibold text-danger">{formatCurrency(val)}</span>,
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
              <Form.Control
                type="text"
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                disabled={rowUpdating}
                size="sm"
                className="bg-light border-primary"
                style={{ minWidth: '150px' }}
              />
            )
          }
          return <span className="text-muted small">{val || '—'}</span>
        },
      },
    ],
    [editingRowId, editParticulars, editRemarks, rowUpdating]
  )

  const actions = useMemo(
    () => [
      // 1. SAVE ACTION (ONLY WHEN EDITING)
      {
        key: 'save',
        label: 'Save Changes',
        icon: 'solar:check-circle-bold-duotone',
        variant: 'soft-success',
        visible: permissions.canUpdate,
        visibleWhen: (row) => editingRowId === row.id,
        disabled: rowUpdating,
        onClick: (row) => handleSaveRow(row.id),
      },
      // 2. CANCEL ACTION (ONLY WHEN EDITING)
      {
        key: 'cancel',
        label: 'Cancel Edit',
        icon: 'solar:close-circle-bold-duotone',
        variant: 'soft-secondary',
        visible: permissions.canUpdate,
        visibleWhen: (row) => editingRowId === row.id,
        disabled: rowUpdating,
        onClick: () => handleCancelEdit(),
      },
      // 3. EDIT ACTION (ONLY WHEN NOT EDITING)
      {
        key: 'edit',
        label: 'Edit Inline',
        icon: 'solar:pen-bold-duotone',
        variant: 'soft-primary',
        visible: permissions.canUpdate,
        visibleWhen: (row) => editingRowId !== row.id,
        disabled: editingRowId !== null,
        onClick: (row) => handleStartEdit(row),
      },
      // 4. HISTORY ACTION (ONLY WHEN NOT EDITING)
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-bold-duotone',
        variant: 'soft-info',
        visible: permissions.canAuditView,
        visibleWhen: (row) => editingRowId !== row.id,
        onClick: (row) => {
          setSelectedHeaderId(row.id)
          setShowHistoryModal(true)
        },
      },
    ],
    [permissions, editingRowId, rowUpdating, handleSaveRow, handleCancelEdit, handleStartEdit, setSelectedHeaderId, setShowHistoryModal]
  )

  return { columns, actions }
}
export default useTopSheetTableConfig
