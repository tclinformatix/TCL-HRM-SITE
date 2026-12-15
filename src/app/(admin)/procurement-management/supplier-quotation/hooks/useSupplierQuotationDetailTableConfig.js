import { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import { defineColumn } from '@/core'

export const useSupplierQuotationDetailTableConfig = ({
  editingLineId,
  editLineUnitPrice,
  setEditLineUnitPrice,
  editLineNotes,
  setEditLineNotes,
  editLineDiscountAmount,
  setEditLineDiscountAmount,
  editLineVatPercentage,
  setEditLineVatPercentage,
  editLineAitPercentage,
  setEditLineAitPercentage,
  submitting,
  canEdit,
  canDelete,
  can,
  handleSaveLine,
  handleCancelEditLine,
  handleStartEditLine,
  handleDeleteLine,
  setHistoryLineItemId,
  lineItemHistoryModal,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'line_no',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '25px', lineHeight: '1.2' }}>
          Line<br />No
        </div>
      ),
      width: editingLineId ? '25px' : '45px',
      render: (val, record) => <span className="fw-semibold text-dark">{record.line_no}</span>
    }),
    defineColumn({
      key: 'item_name',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '80px', lineHeight: '1.2' }}>
          Item<br />Name
        </div>
      ),
      width: editingLineId ? '100px' : '150px',
      render: (val, record) => (
        <div style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap', minWidth: '80px' }} className="fw-medium text-dark">
          {record.item_name || '—'}
        </div>
      )
    }),
    defineColumn({
      key: 'quoted_quantity',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '50px', lineHeight: '1.2' }}>
          Quoted<br />Qty
        </div>
      ),
      align: 'end',
      width: '65px',
      render: (val, record) => <span className="fw-bold text-dark">{Number(record.quoted_quantity || 0).toFixed(3)}</span>
    }),
    defineColumn({
      key: 'quoted_unit',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '40px', lineHeight: '1.2' }}>
          UOM
        </div>
      ),
      width: '40px',
      render: (val, record) => <span className="text-muted">{record.quoted_unit || '—'}</span>
    }),
    defineColumn({
      key: 'unit_price',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '60px', lineHeight: '1.2' }}>
          Unit<br />Price
        </div>
      ),
      align: 'end',
      width: '90px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="number"
            step="0.001"
            size="sm"
            value={editLineUnitPrice}
            onChange={(e) => setEditLineUnitPrice(e.target.value)}
            disabled={submitting}
            style={{ width: '70px', textAlign: 'right' }}
            required
          />
        ) : (
          <span className="text-dark">{Number(record.unit_price || 0).toFixed(3)}</span>
        )
      }
    }),
    defineColumn({
      key: 'line_sub_total',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '65px', lineHeight: '1.2' }}>
          Subtotal
        </div>
      ),
      align: 'end',
      width: '85px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          const qty = Number(record.quoted_quantity || 0)
          const price = Number(editLineUnitPrice || 0)
          return <span className="text-muted">{Number(qty * price).toFixed(3)}</span>
        }
        return <span className="text-dark">{Number(record.line_sub_total || 0).toFixed(3)}</span>
      }
    }),
    defineColumn({
      key: 'value_added_tax_percentage',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '45px', lineHeight: '1.2' }}>
          VAT<br />(%)
        </div>
      ),
      align: 'end',
      width: '70px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="number"
            step="0.001"
            size="sm"
            value={editLineVatPercentage}
            onChange={(e) => setEditLineVatPercentage(e.target.value)}
            disabled={submitting}
            style={{ width: '55px', textAlign: 'right' }}
          />
        ) : (
          <span className="text-muted">{Number(record.value_added_tax_percentage || 0).toFixed(2)}</span>
        )
      }
    }),
    defineColumn({
      key: 'value_added_tax_amount',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '65px', lineHeight: '1.2' }}>
          VAT<br />Amount
        </div>
      ),
      align: 'end',
      width: '85px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          const qty = Number(record.quoted_quantity || 0)
          const price = Number(editLineUnitPrice || 0)
          const vatPercent = Number(editLineVatPercentage || 0)
          const vatAmount = (qty * price * vatPercent) / 100
          return <span className="text-muted">{Number(vatAmount).toFixed(3)}</span>
        }
        return <span className="text-muted">{Number(record.value_added_tax_amount || 0).toFixed(3)}</span>
      }
    }),
    defineColumn({
      key: 'advance_income_tax_percentage',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '45px', lineHeight: '1.2' }}>
          AIT<br />(%)
        </div>
      ),
      align: 'end',
      width: editingLineId ? '85px' : '70px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="number"
            step="0.001"
            size="sm"
            value={editLineAitPercentage}
            onChange={(e) => setEditLineAitPercentage(e.target.value)}
            disabled={submitting}
            style={{ width: '70px', textAlign: 'right' }}
          />
        ) : (
          <span className="text-muted">{Number(record.advance_income_tax_percentage || 0).toFixed(2)}</span>
        )
      }
    }),
    defineColumn({
      key: 'advance_income_tax_amount',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '65px', lineHeight: '1.2' }}>
          AIT<br />Amount
        </div>
      ),
      align: 'end',
      width: '85px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          const qty = Number(record.quoted_quantity || 0)
          const price = Number(editLineUnitPrice || 0)
          const aitPercent = Number(editLineAitPercentage || 0)
          const aitAmount = (qty * price * aitPercent) / 100
          return <span className="text-muted">{Number(aitAmount).toFixed(3)}</span>
        }
        return <span className="text-muted">{Number(record.advance_income_tax_amount || 0).toFixed(3)}</span>
      }
    }),
    defineColumn({
      key: 'discount_amount',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '65px', lineHeight: '1.2' }}>
          Discount
        </div>
      ),
      align: 'end',
      width: '90px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="number"
            step="0.001"
            size="sm"
            value={editLineDiscountAmount}
            onChange={(e) => setEditLineDiscountAmount(e.target.value)}
            disabled={submitting}
            style={{ width: '70px', textAlign: 'right' }}
          />
        ) : (
          <span className="text-muted">{Number(record.discount_amount || 0).toFixed(3)}</span>
        )
      }
    }),
    defineColumn({
      key: 'line_total',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '65px', lineHeight: '1.2' }}>
          Total
        </div>
      ),
      align: 'end',
      width: '90px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        if (isEditing) {
          const qty = Number(record.quoted_quantity || 0)
          const price = Number(editLineUnitPrice || 0)
          const subtotal = qty * price
          const vatPercent = Number(editLineVatPercentage || 0)
          const aitPercent = Number(editLineAitPercentage || 0)
          const vatAmount = (subtotal * vatPercent) / 100
          const aitAmount = (subtotal * aitPercent) / 100
          const discount = Number(editLineDiscountAmount || 0)
          const total = subtotal + vatAmount + aitAmount - discount
          return <span className="fw-bold text-dark">{Number(total).toFixed(3)}</span>
        }
        return <span className="fw-bold text-dark">{Number(record.line_total || 0).toFixed(3)}</span>
      }
    }),
    defineColumn({
      key: 'notes',
      label: (
        <div style={{ whiteSpace: 'normal', minWidth: '100px', lineHeight: '1.2' }}>
          Notes
        </div>
      ),
      width: '300px',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            as="textarea"
            rows={2}
            size="sm"
            value={editLineNotes}
            onChange={(e) => setEditLineNotes(e.target.value)}
            disabled={submitting}
            placeholder="Notes..."
            style={{ width: '100%', minWidth: '100px', height: '31px', resize: 'none' }}
          />
        ) : (
          <div style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap', minWidth: '100px' }} className="text-muted">
            {record.notes || '—'}
          </div>
        )
      }
    })
  ], [
    editingLineId,
    editLineUnitPrice,
    editLineNotes,
    editLineDiscountAmount,
    editLineVatPercentage,
    editLineAitPercentage,
    submitting,
    setEditLineUnitPrice,
    setEditLineNotes,
    setEditLineDiscountAmount,
    setEditLineVatPercentage,
    setEditLineAitPercentage,
  ])

  const actions = useMemo(() => [
    {
      key: 'save',
      label: 'Save',
      icon: 'solar:diskette-broken',
      variant: 'soft-success',
      visibleWhen: (record) => editingLineId === record.id,
      onClick: (record) => handleSaveLine(record.id),
      disabled: submitting,
    },
    {
      key: 'cancel',
      label: 'Cancel',
      icon: 'solar:close-circle-broken',
      variant: 'soft-danger',
      visibleWhen: (record) => editingLineId === record.id,
      onClick: handleCancelEditLine,
      disabled: submitting,
    },
    {
      key: 'edit',
      label: 'Edit Line',
      icon: 'solar:pen-2-broken',
      variant: 'soft-warning',
      visibleWhen: (record) => editingLineId !== record.id && canEdit,
      onClick: (record) => handleStartEditLine(record),
    },
    {
      key: 'delete',
      label: 'Delete Line',
      icon: 'solar:trash-bin-minimalistic-broken',
      variant: 'soft-danger',
      visibleWhen: (record) => editingLineId !== record.id && canDelete,
      onClick: (record) => handleDeleteLine(record.id),
    },
    {
      key: 'history',
      label: 'Line Item History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visibleWhen: (record) => editingLineId !== record.id && can?.auditView,
      onClick: (record) => {
        setHistoryLineItemId(record.id)
        lineItemHistoryModal.show()
      },
    }
  ], [editingLineId, submitting, canEdit, canDelete, can?.auditView, handleSaveLine, handleCancelEditLine, handleStartEditLine, handleDeleteLine, setHistoryLineItemId, lineItemHistoryModal])

  return { columns, actions }
}
