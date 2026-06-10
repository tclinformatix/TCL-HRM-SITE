import { useMemo } from 'react'
import { Form } from 'react-bootstrap'

export const useSupplierQuotationDetailTableConfig = ({
  editingLineId,
  editLineUnitPrice,
  setEditLineUnitPrice,
  editLineVatPercentage,
  setEditLineVatPercentage,
  editLineAitPercentage,
  setEditLineAitPercentage,
  editLineDiscount,
  setEditLineDiscount,
  editLineNotes,
  setEditLineNotes,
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
    {
      key: 'line_no',
      label: 'Line No',
      width: '80px',
      render: (val, record) => <span className="fw-semibold text-dark">{record.line_no}</span>
    },
    {
      key: 'item_sku',
      label: 'SKU',
      render: (val, record) => <span className="font-monospace text-muted">{record.item_sku || '—'}</span>
    },
    {
      key: 'item_name',
      label: 'Item Name',
      render: (val, record) => <span className="fw-medium text-dark">{record.item_name || '—'}</span>
    },
    {
      key: 'quoted_quantity',
      label: 'Quoted Qty',
      render: (val, record) => <span className="fw-bold text-dark">{Number(record.quoted_quantity || 0).toFixed(3)}</span>
    },
    {
      key: 'unit_price',
      label: 'Unit Price',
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
            style={{ width: '100px' }}
            required
          />
        ) : (
          <span className="text-dark">{Number(record.unit_price || 0).toFixed(3)}</span>
        )
      }
    },
    {
      key: 'value_added_tax_percentage',
      label: 'VAT (%)',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="number"
            step="0.01"
            size="sm"
            value={editLineVatPercentage}
            onChange={(e) => setEditLineVatPercentage(e.target.value)}
            disabled={submitting}
            style={{ width: '80px' }}
          />
        ) : (
          <span className="text-muted">{Number(record.value_added_tax_percentage || 0).toFixed(2)}</span>
        )
      }
    },
    {
      key: 'value_added_tax_amount',
      label: 'VAT Amt',
      render: (val, record) => <span className="text-muted">{Number(record.value_added_tax_amount || 0).toFixed(3)}</span>
    },
    {
      key: 'advance_income_tax_percentage',
      label: 'AIT (%)',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="number"
            step="0.01"
            size="sm"
            value={editLineAitPercentage}
            onChange={(e) => setEditLineAitPercentage(e.target.value)}
            disabled={submitting}
            style={{ width: '80px' }}
          />
        ) : (
          <span className="text-muted">{Number(record.advance_income_tax_percentage || 0).toFixed(2)}</span>
        )
      }
    },
    {
      key: 'advance_income_tax_amount',
      label: 'AIT Amt',
      render: (val, record) => <span className="text-muted">{Number(record.advance_income_tax_amount || 0).toFixed(3)}</span>
    },
    {
      key: 'discount_amount',
      label: 'Discount',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="number"
            step="0.01"
            size="sm"
            value={editLineDiscount}
            onChange={(e) => setEditLineDiscount(e.target.value)}
            disabled={submitting}
            style={{ width: '90px' }}
          />
        ) : (
          <span className="text-muted">{Number(record.discount_amount || 0).toFixed(3)}</span>
        )
      }
    },
    {
      key: 'line_total',
      label: 'Line Total',
      render: (val, record) => <span className="fw-bold text-dark">{Number(record.line_total || 0).toFixed(3)}</span>
    },
    {
      key: 'notes',
      label: 'Notes',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="text"
            size="sm"
            value={editLineNotes}
            onChange={(e) => setEditLineNotes(e.target.value)}
            disabled={submitting}
            placeholder="Notes..."
          />
        ) : (
          <span className="text-muted">{record.notes || '—'}</span>
        )
      }
    }
  ], [editingLineId, editLineUnitPrice, editLineVatPercentage, editLineAitPercentage, editLineDiscount, editLineNotes, submitting, setEditLineUnitPrice, setEditLineVatPercentage, setEditLineAitPercentage, setEditLineDiscount, setEditLineNotes])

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
