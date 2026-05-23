import { useMemo } from 'react'

export const useDailySiteTableConfig = ({
  permissions,
  setSelectedLineItem,
  setShowEditModal,
  setDeletingItem,
  setShowDeleteModal,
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
        key: 'requisition_line',
        label: 'Requisition Line',
        render: (val) => <span className="small font-monospace text-muted">{val || '—'}</span>,
      },
      {
        key: 'amount',
        label: 'Req Amount',
        render: (val) => <span className="fw-semibold text-primary">{formatCurrency(val)}</span>,
      },
      {
        key: 'approved_amount',
        label: 'Approved Amount',
        render: (val) => <span className="fw-semibold text-info">{formatCurrency(val)}</span>,
      },
      {
        key: 'paid',
        label: 'Paid Amount',
        render: (val) => <span className="fw-semibold text-success">{formatCurrency(val)}</span>,
      },
      {
        key: 'due',
        label: 'Due Amount',
        render: (val) => <span className="fw-semibold text-danger">{formatCurrency(val)}</span>,
      },
      {
        key: 'remarks',
        label: 'Remarks',
        render: (val) => <span className="small text-muted">{val || '—'}</span>,
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      // 1. EDIT ACTION
      {
        key: 'edit',
        label: 'Edit Requisition',
        icon: 'solar:pen-bold-duotone',
        variant: 'soft-primary',
        visible: permissions.canUpdate,
        onClick: (row) => {
          setSelectedLineItem(row)
          setShowEditModal(true)
        },
      },
      // 2. DELETE ACTION
      {
        key: 'delete',
        label: 'Delete Requisition',
        icon: 'solar:trash-bin-minimalistic-bold-duotone',
        variant: 'soft-danger',
        visible: permissions.canDelete,
        onClick: (row) => {
          setDeletingItem(row)
          setShowDeleteModal(true)
        },
      },
      // 3. HISTORY ACTION
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-bold-duotone',
        variant: 'soft-info',
        visible: permissions.canAuditView,
        onClick: (row) => {
          setSelectedLineItem(row)
          setShowHistoryModal(true)
        },
      },
    ],
    [permissions, setSelectedLineItem, setShowEditModal, setDeletingItem, setShowDeleteModal, setShowHistoryModal]
  )

  return { columns, actions }
}
export default useDailySiteTableConfig
