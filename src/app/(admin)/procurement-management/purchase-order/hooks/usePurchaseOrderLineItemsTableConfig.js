import React, { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

export const usePurchaseOrderLineItemsTableConfig = ({
  editingLineItemId,
  lineItemIdVal,
  setLineItemIdVal,
  itemOptions,
  lineQty,
  setLineQty,
  uomOptions,
  lineUnitIdVal,
  setLineUnitIdVal,
  lineUnitPrice,
  setLineUnitPrice,
  lineVatPercent,
  setLineVatPercent,
  lineAitPercent,
  setLineAitPercent,
  lineDiscount,
  setLineDiscount,
  lineDesc,
  setLineDesc,
  formatCurrency,
  submitting,
  isEditable,
  creationMode,
  lineItemCan,
  record,
  handleStartEditRow,
  handleStartDeleteLineItem,
  handleViewLineItemHistory,
  // Excluded lines props
  isAllSelected,
  handleSelectAllToggle,
  actionLoading,
  selectedExcludedIds,
  handleRowSelectToggle,
  excludedRowEdits,
  handleExcludedRowEdit,
}) => {
  const columns = useMemo(() => [
    {
      key: 'item_name',
      label: 'Item Name',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <div style={{ minWidth: '150px' }}>
              <UniversalSearchableDropdown
                options={itemOptions}
                value={lineItemIdVal}
                onChange={(e) => setLineItemIdVal(e.target.value)}
                placeholder="Select item..."
                showIcon={false}
                required
                disabled={submitting}
              />
            </div>
          )
        }
        return <span className="fw-medium text-dark">{row.item_name || '—'}</span>
      }
    },
    {
      key: 'item_sku',
      label: 'SKU / Code',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return <span className="font-monospace text-muted">{row.item_sku || '—'}</span>
        }
        return <span className="font-monospace text-muted">{row.item_sku || '—'}</span>
      }
    },
    {
      key: 'ordered_quantity',
      label: 'Ordered Qty',
      align: 'end',
      width: '120px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <div style={{ minWidth: '100px' }}>
              <Form.Control
                type="number"
                step="0.001"
                min="0.001"
                size="sm"
                value={lineQty}
                onChange={(e) => setLineQty(e.target.value)}
                disabled={submitting}
                placeholder="Qty"
                required
              />
              <div className="mt-1">
                <UniversalSearchableDropdown
                  options={uomOptions}
                  value={lineUnitIdVal}
                  onChange={(e) => setLineUnitIdVal(e.target.value)}
                  placeholder="Unit"
                  showIcon={false}
                  required
                  compact
                  disabled={submitting}
                />
              </div>
            </div>
          )
        }
        const qty = row.ordered_quantity ?? 0
        const unitSymbol = row.unit_symbol || ''
        return (
          <span className="fw-semibold text-dark">
            {Number(qty).toFixed(3)} {unitSymbol && <span className="text-muted small fw-normal">({unitSymbol})</span>}
          </span>
        )
      }
    },
    {
      key: 'unit_price',
      label: 'Unit Price',
      align: 'end',
      width: '110px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <Form.Control
              type="number"
              step="0.001"
              min="0.000"
              size="sm"
              value={lineUnitPrice}
              onChange={(e) => setLineUnitPrice(e.target.value)}
              disabled={submitting}
              placeholder="Price"
              required
              style={{ width: '90px' }}
            />
          )
        }
        return <span className="text-muted">{formatCurrency(row.unit_price ?? 0)}</span>
      }
    },
    {
      key: 'value_added_tax_percentage',
      label: 'VAT %',
      align: 'end',
      width: '90px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <Form.Control
              type="number"
              step="0.001"
              min="0.000"
              size="sm"
              value={lineVatPercent}
              onChange={(e) => setLineVatPercent(e.target.value)}
              disabled={submitting}
              placeholder="VAT%"
              style={{ width: '70px' }}
            />
          )
        }
        return <span className="text-muted">{Number(row.value_added_tax_percentage ?? 0).toFixed(3)}%</span>
      }
    },
    {
      key: 'value_added_tax_amount',
      label: 'VAT Amount',
      align: 'end',
      width: '110px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <span className="text-muted">
              {formatCurrency((Number(lineQty || 0) * Number(lineUnitPrice || 0) * Number(lineVatPercent || 0)) / 100)}
            </span>
          )
        }
        return <span className="text-muted">{formatCurrency(row.value_added_tax_amount ?? 0)}</span>
      }
    },
    {
      key: 'advance_income_tax_percentage',
      label: 'AIT %',
      align: 'end',
      width: '90px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <Form.Control
              type="number"
              step="0.001"
              min="0.000"
              size="sm"
              value={lineAitPercent}
              onChange={(e) => setLineAitPercent(e.target.value)}
              disabled={submitting}
              placeholder="AIT%"
              style={{ width: '70px' }}
            />
          )
        }
        return <span className="text-muted">{Number(row.advance_income_tax_percentage ?? 0).toFixed(3)}%</span>
      }
    },
    {
      key: 'advance_income_tax_amount',
      label: 'AIT Amount',
      align: 'end',
      width: '110px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <span className="text-muted">
              {formatCurrency((Number(lineQty || 0) * Number(lineUnitPrice || 0) * Number(lineAitPercent || 0)) / 100)}
            </span>
          )
        }
        return <span className="text-muted">{formatCurrency(row.advance_income_tax_amount ?? 0)}</span>
      }
    },
    {
      key: 'discount_amount',
      label: 'Discount',
      align: 'end',
      width: '100px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <Form.Control
              type="number"
              step="0.001"
              min="0.000"
              size="sm"
              value={lineDiscount}
              onChange={(e) => setLineDiscount(e.target.value)}
              disabled={submitting}
              placeholder="Discount"
              style={{ width: '80px' }}
            />
          )
        }
        return <span className="text-muted">{formatCurrency(row.discount_amount ?? 0)}</span>
      }
    },
    {
      key: 'line_total',
      label: 'Line Total',
      align: 'end',
      width: '120px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          const base = Number(lineQty || 0) * Number(lineUnitPrice || 0)
          const vat = (base * Number(lineVatPercent || 0)) / 100
          const ait = (base * Number(lineAitPercent || 0)) / 100
          const disc = Number(lineDiscount || 0)
          return <span className="fw-semibold text-dark">{formatCurrency(base + vat + ait - disc)}</span>
        }
        return <span className="fw-semibold text-dark">{formatCurrency(row.line_total ?? 0)}</span>
      }
    },
    {
      key: 'description',
      label: 'Remarks',
      width: '300px',
      render: (val, row) => {
        const isEditing = editingLineItemId === row.id
        if (isEditing) {
          return (
            <Form.Control
              as="textarea"
              rows={2}
              style={{
 resize: 'vertical',
minWidth: '200px' 
}}
              value={lineDesc}
              onChange={(e) => setLineDesc(e.target.value)}
              placeholder="Remarks..."
              disabled={submitting}
            />
          )
        }
        return (
          <div style={{
 wordBreak: 'break-word',
whiteSpace: 'pre-wrap',
minWidth: '200px' 
}}>
            {row.description || '—'}
          </div>
        )
      }
    }
  ], [
    editingLineItemId,
    itemOptions,
    lineItemIdVal,
    setLineItemIdVal,
    submitting,
    lineQty,
    setLineQty,
    uomOptions,
    lineUnitIdVal,
    setLineUnitIdVal,
    lineUnitPrice,
    setLineUnitPrice,
    formatCurrency,
    lineVatPercent,
    setLineVatPercent,
    lineAitPercent,
    setLineAitPercent,
    lineDiscount,
    setLineDiscount,
    lineDesc,
    setLineDesc,
  ])

  const actions = useMemo(() => [
    {
      key: 'save',
      label: 'Save Line Item',
      icon: 'solar:diskette-broken',
      variant: 'soft-success',
      visibleWhen: (row) => editingLineItemId === row.id,
      onClick: () => {}, // Handled by form onSubmit
      disabled: submitting,
    },
    {
      key: 'cancel',
      label: 'Cancel',
      icon: 'solar:close-circle-broken',
      variant: 'soft-danger',
      visibleWhen: (row) => editingLineItemId === row.id,
      onClick: () => {
        if (editingLineItemId === 'new') {
          setLineItemIdVal('') // reset or clear
        }
        // This is handled by resetting/cancelling state in parent
      },
      disabled: submitting,
    },
    {
      key: 'edit',
      label: 'Edit Line Item',
      icon: 'solar:pen-2-broken',
      variant: 'soft-warning',
      visibleWhen: (row) => editingLineItemId !== row.id && lineItemCan.update && isEditable && row.id !== 'new',
      onClick: (row) => handleStartEditRow(row),
    },
    {
      key: 'delete',
      label: creationMode === 'direct' ? 'Delete Line Item' : 'Deselect Line Item',
      icon: creationMode === 'direct' ? 'solar:trash-bin-minimalistic-broken' : 'solar:close-circle-broken',
      variant: 'soft-danger',
      visibleWhen: (row) => editingLineItemId !== row.id && lineItemCan.delete && record?.status === 'DRAFT' && row.id !== 'new',
      onClick: (row) => handleStartDeleteLineItem(row),
    },
    {
      key: 'history',
      label: 'View Line Item History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visibleWhen: (row) => editingLineItemId !== row.id && lineItemCan.auditView && row.id !== 'new',
      onClick: (row) => handleViewLineItemHistory(row.id),
    }
  ], [
    editingLineItemId,
    submitting,
    lineItemCan.update,
    lineItemCan.delete,
    lineItemCan.auditView,
    isEditable,
    creationMode,
    record?.status,
    handleStartEditRow,
    handleStartDeleteLineItem,
    handleViewLineItemHistory,
  ])

  // Excluded lines columns definition
  const excludedColumns = useMemo(() => {
    const list = []

    if (record?.status === 'DRAFT' && lineItemCan.create) {
      list.push({
        key: 'checkbox',
        label: (
          <div className="d-flex justify-content-center align-items-center" style={{ width: '40px' }}>
            <Form.Check
              type="checkbox"
              checked={isAllSelected}
              onChange={handleSelectAllToggle}
              disabled={actionLoading}
            />
          </div>
        ),
        width: '40px',
        align: 'center',
        render: (val, row) => {
          const isSelected = selectedExcludedIds.includes(row.id)
          return (
            <div className="d-flex justify-content-center align-items-center">
              <Form.Check
                type="checkbox"
                checked={isSelected}
                onChange={() => handleRowSelectToggle(row)}
                disabled={actionLoading}
              />
            </div>
          )
        }
      })
    }

    list.push(
      {
        key: 'item_name',
        label: 'Item Name',
        render: (val, row) => <span className="fw-medium">{row.item_name || '—'}</span>
      },
      {
        key: 'item_sku',
        label: 'SKU / Code',
        render: (val, row) => <span className="font-monospace text-muted">{row.item_sku || '—'}</span>
      },
      {
        key: 'ordered_quantity',
        label: 'Ordered Qty',
        align: 'end',
        render: (val, row) => {
          const isSelected = selectedExcludedIds.includes(row.id)
          const edit = excludedRowEdits[row.id]
          if (isSelected) {
            return (
              <Form.Control
                type="number"
                step="0.001"
                min="0.001"
                size="sm"
                value={edit?.ordered_quantity ?? ''}
                onChange={(e) => handleExcludedRowEdit(row.id, 'ordered_quantity', e.target.value)}
                disabled={actionLoading}
                required
                style={{ width: '90px' }}
              />
            )
          }
          const unitSymbol = row.unit_symbol || ''
          return (
            <span>
              {Number(row.ordered_quantity ?? 0).toFixed(3)} {unitSymbol && <span>({unitSymbol})</span>}
            </span>
          )
        }
      },
      {
        key: 'unit_price',
        label: 'Unit Price',
        align: 'end',
        render: (val, row) => {
          const isSelected = selectedExcludedIds.includes(row.id)
          const edit = excludedRowEdits[row.id]
          if (isSelected) {
            return (
              <Form.Control
                type="number"
                step="0.001"
                min="0.000"
                size="sm"
                value={edit?.unit_price ?? ''}
                onChange={(e) => handleExcludedRowEdit(row.id, 'unit_price', e.target.value)}
                disabled={actionLoading}
                required
                style={{ width: '90px' }}
              />
            )
          }
          return <span>{formatCurrency(row.unit_price)}</span>
        }
      },
      {
        key: 'value_added_tax_percentage',
        label: 'VAT %',
        align: 'end',
        render: (val, row) => {
          const isSelected = selectedExcludedIds.includes(row.id)
          const edit = excludedRowEdits[row.id]
          if (isSelected) {
            return (
              <Form.Control
                type="number"
                step="0.001"
                min="0.000"
                size="sm"
                value={edit?.value_added_tax_percentage ?? ''}
                onChange={(e) => handleExcludedRowEdit(row.id, 'value_added_tax_percentage', e.target.value)}
                disabled={actionLoading}
                style={{ width: '80px' }}
              />
            )
          }
          return <span>{Number(row.value_added_tax_percentage ?? 0).toFixed(3)}%</span>
        }
      },
      {
        key: 'advance_income_tax_percentage',
        label: 'AIT %',
        align: 'end',
        render: (val, row) => {
          const isSelected = selectedExcludedIds.includes(row.id)
          const edit = excludedRowEdits[row.id]
          if (isSelected) {
            return (
              <Form.Control
                type="number"
                step="0.001"
                min="0.000"
                size="sm"
                value={edit?.advance_income_tax_percentage ?? ''}
                onChange={(e) => handleExcludedRowEdit(row.id, 'advance_income_tax_percentage', e.target.value)}
                disabled={actionLoading}
                style={{ width: '80px' }}
              />
            )
          }
          return <span>{Number(row.advance_income_tax_percentage ?? 0).toFixed(3)}%</span>
        }
      },
      {
        key: 'discount_amount',
        label: 'Discount',
        align: 'end',
        render: (val, row) => {
          const isSelected = selectedExcludedIds.includes(row.id)
          const edit = excludedRowEdits[row.id]
          if (isSelected) {
            return (
              <Form.Control
                type="number"
                step="0.001"
                min="0.000"
                size="sm"
                value={edit?.discount_amount ?? ''}
                onChange={(e) => handleExcludedRowEdit(row.id, 'discount_amount', e.target.value)}
                disabled={actionLoading}
                style={{ width: '90px' }}
              />
            )
          }
          return <span>{formatCurrency(row.discount_amount)}</span>
        }
      },
      {
        key: 'line_total',
        label: 'Line Total',
        align: 'end',
        render: (val, row) => {
          const edit = excludedRowEdits[row.id]
          const liveQty = Number(edit?.ordered_quantity !== undefined && edit.ordered_quantity !== '' ? edit.ordered_quantity : (row.ordered_quantity ?? 0))
          const liveRate = Number(edit?.unit_price !== undefined && edit.unit_price !== '' ? edit.unit_price : (row.unit_price ?? 0))
          const liveVatPercent = Number(edit?.value_added_tax_percentage !== undefined && edit.value_added_tax_percentage !== '' ? edit.value_added_tax_percentage : (row.value_added_tax_percentage ?? 0))
          const liveAitPercent = Number(edit?.advance_income_tax_percentage !== undefined && edit.advance_income_tax_percentage !== '' ? edit.advance_income_tax_percentage : (row.advance_income_tax_percentage ?? 0))
          const liveDiscount = Number(edit?.discount_amount !== undefined && edit.discount_amount !== '' ? edit.discount_amount : (row.discount_amount ?? 0))

          const baseAmount = liveQty * liveRate
          const calculatedVat = (baseAmount * liveVatPercent) / 100
          const calculatedAit = (baseAmount * liveAitPercent) / 100
          const calculatedLineTotal = baseAmount + calculatedVat + calculatedAit - liveDiscount
          return <span className="fw-semibold">{formatCurrency(calculatedLineTotal)}</span>
        }
      },
      {
        key: 'description',
        label: 'Remarks',
        width: '300px',
        render: (val, row) => {
          const isSelected = selectedExcludedIds.includes(row.id)
          const edit = excludedRowEdits[row.id]
          if (isSelected) {
            return (
              <Form.Control
                as="textarea"
                rows={2}
                style={{
 resize: 'vertical',
minWidth: '200px' 
}}
                value={edit?.description ?? ''}
                onChange={(e) => handleExcludedRowEdit(row.id, 'description', e.target.value)}
                disabled={actionLoading}
                placeholder="Remarks..."
              />
            )
          }
          return (
            <div style={{
 wordBreak: 'break-word',
whiteSpace: 'pre-wrap',
minWidth: '200px' 
}}>
              {row.description || '—'}
            </div>
          )
        }
      }
    )

    return list
  }, [
    record?.status,
    lineItemCan.create,
    isAllSelected,
    handleSelectAllToggle,
    actionLoading,
    selectedExcludedIds,
    handleRowSelectToggle,
    excludedRowEdits,
    handleExcludedRowEdit,
    formatCurrency,
  ])

  return {
 columns,
actions,
excludedColumns 
}
}
