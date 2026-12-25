import { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import { formatAmount, formatQuantity } from '../utils/formatters'
import { AppButton as Button, IconifyIcon, defineColumn } from '@/core'

const toNumber = (value) => {
  const number = Number.parseFloat(value)
  return Number.isNaN(number) ? null : number
}

/**
 * What staging `staged` of a line costs — the same rule the backend applies:
 * staged × unit price, or the line total scaled by the staged share when the line
 * has no unit price.
 */
export const stagedAmount = (row, staged) => {
  const requested = Number(row?.requisition_quantity || 0)
  const rate = Number(row?.unit_price || 0)
  const lineTotal = Number(row?.line_total || 0)
  if (staged === null || staged === undefined) return Number(row?.amount || 0)
  if (requested && Math.abs(staged - requested) < 0.0005) return lineTotal
  if (rate > 0) return staged * rate
  return requested > 0 ? (lineTotal * staged) / requested : lineTotal
}

export const useDailySiteTableConfig = ({
  permissions,
  editingRowId,
  editStagedQty,
  setEditStagedQty,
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
  const columns = useMemo(() => {
    const isEditing = (row) => editingRowId === row.id

    const draftAmount = (row) => (isEditing(row) ? stagedAmount(row, toNumber(editStagedQty)) : Number(row?.amount || 0))
    const draftDue = (row) => {
      if (!isEditing(row)) return Number(row?.due || 0)
      return draftAmount(row) - (toNumber(editPaidAmount) ?? 0)
    }

    const numberInput = (value, onChange, extra = {}) => (
      <div onClick={(e) => e.stopPropagation()}>
        <Form.Control
          type="number"
          size="sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={rowUpdating}
          className="text-end rs-num"
          style={{ fontSize: '0.78rem' }}
          {...extra}
        />
      </div>
    )

    return [
      defineColumn({
        key: 'project',
        label: 'Project',
        width: 110,
        wrap: true,
        render: (val, row) => <span className="fw-semibold">{row?.project_name || '—'}</span>,
      }),
      defineColumn({
        key: 'requisition_no',
        label: 'ERP Requisition No.',
        width: 130,
        render: (val, row) => <span className="fw-semibold rs-num fs-14">{row?.requistion_no || row?.requisition_no || '—'}</span>,
      }),
      defineColumn({
        key: 'description',
        label: 'Item & Description',
        // No fixed width: the description takes the room the figures don't need.
        wrap: true,
        render: (val, row) => (
          <div className="rs-line-description">
            {row?.item_name && <div className="fw-semibold text-body">{row.item_name}</div>}
            <div className={row?.item_name ? 'text-muted small' : ''}>{val || (row?.item_name ? '' : '—')}</div>
          </div>
        ),
      }),
      defineColumn({
        key: 'staged_quantity',
        label: 'Staged Qty',
        align: 'end',
        width: 130,
        render: (val, row) => {
          const requested = Number(row?.requisition_quantity || 0)
          const unit = row?.unit_name ? ` ${row.unit_name}` : ''
          if (isEditing(row)) {
            const staged = toNumber(editStagedQty)
            const invalid = staged === null || staged <= 0 || (requested > 0 && staged > requested + 0.0005)
            return (
              <div className="rs-qty-editor" onClick={(e) => e.stopPropagation()}>
                {numberInput(editStagedQty, setEditStagedQty, {
                  step: '0.001',
                  min: '0.001',
                  max: requested || undefined,
                  isInvalid: invalid,
                  'aria-label': 'Staged quantity',
                })}
                <div className="rs-qty-editor__hint">
                  of {formatQuantity(requested)}
                  {unit}
                  {!invalid && requested > 0 && staged < requested && (
                    <span className="rs-qty-editor__share"> · {Math.round((staged / requested) * 100)}%</span>
                  )}
                </div>
              </div>
            )
          }
          const staged = Number(row?.effective_staged_quantity ?? row?.requisition_quantity ?? 0)
          return (
            <div className="d-flex flex-column align-items-end">
              <span className="rs-num fw-semibold">
                {formatQuantity(staged)}
                <span className="text-muted fw-normal">{unit}</span>
              </span>
              {row?.is_partial && (
                <span className="rs-partial-badge" title={`${formatQuantity(requested)}${unit} requisitioned`}>
                  <IconifyIcon icon="solar:scissors-linear" />
                  of {formatQuantity(requested)}
                </span>
              )}
            </div>
          )
        },
      }),
      defineColumn({
        key: 'unit_price',
        label: 'Rate (BDT)',
        align: 'end',
        width: 95,
        render: (val) => <span className="rs-num text-muted">{Number(val) ? formatAmount(val) : '—'}</span>,
      }),
      defineColumn({
        key: 'amount',
        label: 'Amount (BDT)',
        align: 'end',
        width: 115,
        render: (val, row) => {
          const amount = draftAmount(row)
          const changed = isEditing(row) && Math.abs(amount - Number(row?.amount || 0)) > 0.005
          return <span className={`fw-semibold rs-num ${changed ? 'rs-live-value' : ''}`}>{formatAmount(amount)}</span>
        },
      }),
      defineColumn({
        key: 'paid',
        label: 'Paid (BDT)',
        align: 'end',
        width: 105,
        render: (val, row) =>
          isEditing(row) ? numberInput(editPaidAmount, setEditPaidAmount, { step: '0.01', min: '0', 'aria-label': 'Paid amount' }) : <span className="rs-num">{formatAmount(val)}</span>,
      }),
      defineColumn({
        key: 'due',
        label: 'Due (BDT)',
        align: 'end',
        width: 100,
        render: (val, row) => {
          const due = draftDue(row)
          return <span className={`rs-num ${due < 0 ? 'text-danger fw-semibold' : ''}`}>{formatAmount(due)}</span>
        },
      }),
      defineColumn({
        key: 'approved_amount',
        label: 'Approved (BDT)',
        align: 'end',
        width: 115,
        render: (val, row) =>
          isEditing(row)
            ? numberInput(editApprovedAmount, setEditApprovedAmount, { step: '0.01', min: '0', 'aria-label': 'Approved amount' })
            : <span className="rs-num">{formatAmount(val)}</span>,
      }),
      defineColumn({
        key: 'remarks',
        label: 'Remarks',
        width: 130,
        wrap: true,
        render: (val, row) => {
          if (isEditing(row)) {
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
          return <span>{val || '—'}</span>
        },
      }),
    ]
  }, [
    editApprovedAmount,
    editPaidAmount,
    editRemarks,
    editStagedQty,
    editingRowId,
    rowUpdating,
    setEditApprovedAmount,
    setEditPaidAmount,
    setEditRemarks,
    setEditStagedQty,
  ])

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit staging, payment and remarks',
        icon: 'solar:pen-2-broken',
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
              variant="soft-secondary"
              size="sm"
              title="Cancel Edit"
              onClick={handleCancelEdit}
              disabled={rowUpdating}
              className="d-inline-flex align-items-center justify-content-center"
              style={{ width: '32px', height: '32px', padding: 0 }}>
              <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
            </Button>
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
                <IconifyIcon icon="solar:diskette-broken" className="fs-18" />
              )}
            </Button>
          </div>
        ),
      },
      {
        key: 'delete',
        label: 'Delete Requisition',
        icon: 'solar:trash-bin-minimalistic-broken',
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
        icon: 'solar:history-broken',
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
