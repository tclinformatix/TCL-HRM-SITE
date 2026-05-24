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

  const resolveProject = (row) => {
    return row?.project?.project_name || row?.project_name || row?.project?.project_code || row?.project_code || '—'
  }

  const resolveRequisitionNo = (row) => {
    return row?.requisition_no || row?.requistion_no || row?.requisition?.requisition_no || row?.erp_requisition_no || row?.requisition_number || '—'
  }

  const resolveDescription = (row) => {
    return (
      row?.description ||
      row?.particulars ||
      row?.requisition_line_description ||
      row?.line_description ||
      row?.item_name ||
      row?.requisition_line?.description ||
      row?.requisition_line?.item_name ||
      row?.boq_item?.description ||
      '—'
    )
  }

  const resolveAmount = (row, value) => {
    const amount = value ?? row?.requisition_amount ?? row?.req_amount ?? row?.line_amount ?? row?.total_amount ?? row?.amount
    return Number(amount || 0)
  }

  const columns = useMemo(
    () => [
      {
        key: 'project',
        label: 'Project',
        width: 120,
        render: (val, row) => <span className="fw-semibold text-dark">{resolveProject(row)}</span>,
      },
      {
        key: 'requisition_no',
        label: 'ERP No.',
        width: 150,
        render: (val, row) => <span className="text-dark rs-erp-link">{resolveRequisitionNo(row)}</span>,
      },
      {
        key: 'description',
        label: 'Description',
        width: 360,
        wrap: true,
        render: (val, row) => <span className="text-dark">{resolveDescription(row)}</span>,
      },
      {
        key: 'amount',
        label: 'Amount',
        align: 'end',
        width: 120,
        render: (val, row) => <span className="fw-semibold text-dark">{formatCurrency(resolveAmount(row, val))}</span>,
      },
      {
        key: 'paid',
        label: ' Paid',
        align: 'end',
        width: 110,
        render: (val) => <span className="text-dark">{formatCurrency(val)}</span>,
      },
      {
        key: 'due',
        label: ' Due',
        align: 'end',
        width: 110,
        render: (val) => <span className="text-dark">{formatCurrency(val)}</span>,
      },
      {
        key: 'approved_amount',
        label: ' Approved Amount',
        align: 'end',
        width: 140,
        render: (val) => <span className="text-dark">{formatCurrency(val)}</span>,
      },
      {
        key: 'remarks',
        label: ' Remarks',
        width: 160,
        wrap: true,
        render: (val) => <span className="text-dark">{val || '—'}</span>,
      },
    ],
    [],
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
    [permissions, setSelectedLineItem, setShowEditModal, setDeletingItem, setShowDeleteModal, setShowHistoryModal],
  )

  return { columns, actions }
}
export default useDailySiteTableConfig
