import { useMemo } from 'react'
import { Badge, Form } from 'react-bootstrap'

export const useRfqDetailTableConfig = ({
  editingLineId,
  editLineQty,
  setEditLineQty,
  editLineDesc,
  setEditLineDesc,
  submitting,
  canEdit,
  can,
  handleSaveLine,
  handleCancelEditLine,
  handleStartEditLine,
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
      underlineOnHover: true,
      render: (val, record) => <span className="font-monospace text-muted">{record.item_sku || '—'}</span>
    },
    {
      key: 'item_name',
      label: 'Item Name',
      render: (val, record) => <span className="fw-medium text-dark">{record.item_name || '—'}</span>
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            type="number"
            step="0.001"
            min="0.001"
            size="sm"
            value={editLineQty}
            onChange={(e) => setEditLineQty(e.target.value)}
            disabled={submitting}
            style={{ width: '110px' }}
            required
          />
        ) : (
          <span className="fw-bold text-dark">{Number(record.quantity || 0).toFixed(3)}</span>
        )
      }
    },
    {
      key: 'source_quantity',
      label: 'Source Quantity',
      render: (val, record) => <span className="text-muted">{Number(record.source_quantity || 0).toFixed(4)}</span>
    },
    {
      key: 'source_type',
      label: 'Source Type',
      render: (val, record) => (
        <Badge bg={record.source_type === 'REQUISITION' ? 'info' : 'secondary'} className="text-capitalize">
          {record.source_type?.toLowerCase() || '—'}
        </Badge>
      )
    },
    {
      key: 'description',
      label: 'Description',
      render: (val, record) => {
        const isEditing = editingLineId === record.id
        return isEditing ? (
          <Form.Control
            as="textarea"
            rows={1}
            size="sm"
            value={editLineDesc}
            onChange={(e) => setEditLineDesc(e.target.value)}
            disabled={submitting}
            placeholder="Enter description..."
          />
        ) : (
          <span className="text-muted">{record.description || '—'}</span>
        )
      }
    }
  ], [editingLineId, editLineQty, editLineDesc, submitting, setEditLineQty, setEditLineDesc])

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
  ], [editingLineId, submitting, canEdit, can?.auditView, handleSaveLine, handleCancelEditLine, handleStartEditLine, setHistoryLineItemId, lineItemHistoryModal])

  return {
 columns,
actions 
}
}
