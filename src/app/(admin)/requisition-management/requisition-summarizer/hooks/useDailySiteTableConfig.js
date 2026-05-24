import { useMemo } from 'react'
import { Button, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useDailySiteTableConfig = ({
  permissions,
  editingRowId,
  editPaidAmount,
  setEditPaidAmount,
  editApprovedAmount,
  setEditApprovedAmount,
  editRemarks,
  setEditRemarks,
  rowUpdating,
  handleStartEdit,
  handleCancelEdit,
  handleSaveRow,
  setSelectedLineItem,
  setDeletingItem,
  setShowDeleteModal,
  setShowHistoryModal,
}) => {
  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-BD', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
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

  const resolveDueAmount = (row) => {
    const amount = resolveAmount(row)
    const paidValue = editingRowId === row.id ? Number.parseFloat(editPaidAmount) : Number(row?.paid || 0)
    const paidAmount = Number.isNaN(paidValue) ? 0 : paidValue
    return amount - paidAmount
  }

  const columns = useMemo(
    () => [
      {
        key: 'project',
        label: 'Project',
        width: 110,
        render: (val, row) => <span className="fw-semibold text-dark">{resolveProject(row)}</span>,
      },
      {
        key: 'requisition_no',
        label: 'ERP No.',
        width: 130,
        render: (val, row) => <span className="text-dark rs-erp-link">{resolveRequisitionNo(row)}</span>,
      },
      {
        key: 'description',
        label: 'Description',
        width: 280,
        wrap: true,
        render: (val, row) => <span className="text-dark">{resolveDescription(row)}</span>,
      },
      {
        key: 'amount',
        label: 'Amount (BDT)',
        align: 'end',
        width: 110,
        render: (val, row) => <span className="fw-semibold text-dark">{formatAmount(resolveAmount(row, val))}</span>,
      },
      {
        key: 'paid',
        label: 'Paid (BDT)',
        align: 'end',
        width: 90,
        render: (val, row) => {
          if (editingRowId === row.id) {
            return (
              <div onClick={(e) => e.stopPropagation()}>
                <Form.Control
                  type="number"
                  size="sm"
                  step="0.01"
                  min="0"
                  value={editPaidAmount}
                  onChange={(e) => setEditPaidAmount(e.target.value)}
                  disabled={rowUpdating}
                  className="text-end"
                  style={{ fontSize: '0.78rem' }}
                />
              </div>
            )
          }

          return <span className="text-dark">{formatAmount(val)}</span>
        },
      },
      {
        key: 'due',
        label: 'Due (BDT)',
        align: 'end',
        width: 90,
        render: (val, row) => {
          const dueAmount = editingRowId === row.id ? resolveDueAmount(row) : Number(val || row?.due || 0)
          const isNegative = dueAmount < 0

          return (
            <span className={isNegative ? 'd-inline-block px-2 py-1 rounded bg-danger-subtle text-danger fw-semibold' : 'text-dark'}>
              {formatAmount(dueAmount)}
            </span>
          )
        },
      },
      {
        key: 'approved_amount',
        label: 'Approved Amount (BDT)',
        align: 'end',
        width: 130,
        render: (val, row) => {
          if (editingRowId === row.id) {
            return (
              <div onClick={(e) => e.stopPropagation()}>
                <Form.Control
                  type="number"
                  size="sm"
                  step="0.01"
                  min="0"
                  value={editApprovedAmount}
                  onChange={(e) => setEditApprovedAmount(e.target.value)}
                  disabled={rowUpdating}
                  className="text-end"
                  style={{ fontSize: '0.78rem' }}
                />
              </div>
            )
          }

          return <span className="text-dark">{formatAmount(val)}</span>
        },
      },
      {
        key: 'remarks',
        label: ' Remarks',
        width: 120,
        wrap: true,
        render: (val, row) => {
          if (editingRowId === row.id) {
            return (
              <div onClick={(e) => e.stopPropagation()}>
                <Form.Control
                  as="textarea"
                  rows={2}
                  size="sm"
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  disabled={rowUpdating}
                  style={{ fontSize: '0.78rem', minHeight: '2.6rem' }}
                />
              </div>
            )
          }

          return <span className="text-dark">{val || '—'}</span>
        },
      },
    ],
    [
      editApprovedAmount,
      editPaidAmount,
      editRemarks,
      editingRowId,
      rowUpdating,
      resolveDueAmount,
      setEditApprovedAmount,
      setEditPaidAmount,
      setEditRemarks,
    ],
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit Requisition',
        icon: 'solar:pen-bold-duotone',
        variant: 'soft-primary',
        visible: (row) => permissions.canUpdate && editingRowId !== row.id,
        onClick: (row) => {
          handleStartEdit(row)
        },
      },
      {
        key: 'save-edit',
        label: 'Save Changes',
        visible: (row) => permissions.canUpdate && editingRowId === row.id,
        render: (row) => (
          <div className="d-flex gap-1 align-items-center">
            <Button
              variant="soft-primary"
              size="sm"
              title="Save Changes"
              onClick={() => handleSaveRow(row.id)}
              disabled={rowUpdating}
              className="d-inline-flex align-items-center justify-content-center"
              style={{ width: '32px', height: '32px', padding: 0 }}>
              {rowUpdating ? (
                <span className="spinner-border spinner-border-sm" />
              ) : (
                <IconifyIcon icon="solar:diskette-bold-duotone" className="fs-18" />
              )}
            </Button>
            <Button
              variant="soft-secondary"
              size="sm"
              title="Cancel Edit"
              onClick={handleCancelEdit}
              disabled={rowUpdating}
              className="d-inline-flex align-items-center justify-content-center"
              style={{ width: '32px', height: '32px', padding: 0 }}>
              <IconifyIcon icon="solar:close-circle-bold-duotone" className="fs-18" />
            </Button>
          </div>
        ),
      },
      {
        key: 'delete',
        label: 'Delete Requisition',
        icon: 'solar:trash-bin-minimalistic-bold-duotone',
        variant: 'soft-danger',
        visible: (row) => permissions.canDelete && editingRowId !== row.id,
        onClick: (row) => {
          setDeletingItem(row)
          setShowDeleteModal(true)
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-bold-duotone',
        variant: 'soft-info',
        visible: (row) => permissions.canAuditView && editingRowId !== row.id,
        onClick: (row) => {
          setSelectedLineItem(row)
          setShowHistoryModal(true)
        },
      },
    ],
    [
      permissions,
      editingRowId,
      handleCancelEdit,
      handleSaveRow,
      handleStartEdit,
      rowUpdating,
      setDeletingItem,
      setSelectedLineItem,
      setShowDeleteModal,
      setShowHistoryModal,
    ],
  )

  return { columns, actions }
}
export default useDailySiteTableConfig
